"""
AyuMeet - AI Powered Interview Preparation Platform
Main Flask application handling SQLite database connectivity, session-based authentication,
dashboard analytics, profile management, mock interviews, and rule-based PDF resume analysis.
"""

from functools import wraps
import json
import os
import re
import secrets
import sqlite3
import uuid

from flask import Flask, flash, redirect, render_template, request, session, url_for
from werkzeug.security import check_password_hash, generate_password_hash
from werkzeug.utils import secure_filename

from questions import (
    evaluate_answer,
    get_categories,
    get_public_questions_by_category,
    get_questions_by_category,
)
from resume_analyzer import (
    MAX_RESUME_FILE_SIZE,
    analyze_resume_text,
    extract_pdf_text,
    is_allowed_pdf_filename,
    is_valid_pdf_header,
)

# ---------------------------------------------------------------------------
# Application & Database Configuration
# ---------------------------------------------------------------------------

app = Flask(__name__)

# Build the absolute path to instance/ayumeet.db relative to this project directory.
# Using os.path.abspath ensures the database is always found regardless of where Python is launched.
BASE_DIR = os.path.abspath(os.path.dirname(__file__))
INSTANCE_DIR = os.path.join(BASE_DIR, "instance")
UPLOAD_FOLDER = os.path.join(BASE_DIR, "uploads")
DATABASE_PATH = os.path.join(INSTANCE_DIR, "ayumeet.db")
SECRET_KEY_FILE = os.path.join(INSTANCE_DIR, ".flask_secret_key")


def get_persistent_secret_key():
    """
    Load a persistent Flask secret key from FLASK_SECRET_KEY (recommended for production).
    For local academic runs without an environment variable, create and reuse a local
    secret file inside instance/ so sessions stay valid across restarts without changing keys.
    """
    env_secret = os.environ.get("FLASK_SECRET_KEY", "").strip()
    if env_secret:
        return env_secret

    os.makedirs(INSTANCE_DIR, exist_ok=True)
    if os.path.isfile(SECRET_KEY_FILE):
        with open(SECRET_KEY_FILE, "r", encoding="utf-8") as secret_file:
            stored_secret = secret_file.read().strip()
            if stored_secret:
                return stored_secret

    generated_secret = secrets.token_hex(32)
    with open(SECRET_KEY_FILE, "w", encoding="utf-8") as secret_file:
        secret_file.write(generated_secret)
    try:
        os.chmod(SECRET_KEY_FILE, 0o600)
    except OSError:
        pass
    return generated_secret


# Persistent secret key ensures session cookies survive application restarts.
app.secret_key = get_persistent_secret_key()

app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER
app.config["MAX_CONTENT_LENGTH"] = MAX_RESUME_FILE_SIZE

EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
MIN_PASSWORD_LENGTH = 8


# ---------------------------------------------------------------------------
# Reusable SQLite Database Connection & Initialization
# ---------------------------------------------------------------------------

def get_db_connection():
    """
    Create and return a reusable SQLite database connection.

    How Python connects to SQLite:
    1. sqlite3.connect(DATABASE_PATH) opens the existing database file (or creates it if missing).
    2. connection.row_factory = sqlite3.Row lets us read columns by name (e.g., row["name"]).
    3. PRAGMA foreign_keys = ON activates foreign key checks so child records must reference a valid user.
    """
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def init_db():
    """
    Ensure the instance directory and all required SQLite tables exist.
    Uses CREATE TABLE IF NOT EXISTS so existing user records are never deleted on restart.
    """
    os.makedirs(INSTANCE_DIR, exist_ok=True)
    os.makedirs(UPLOAD_FOLDER, exist_ok=True)
    connection = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        # 1. Users table (core account records from Part 1)
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
            """
        )

        # 2. Interviews table (linked to users.id via foreign key)
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS interviews (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                interview_type TEXT NOT NULL,
                topic TEXT,
                score INTEGER,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id)
            )
            """
        )

        # 3. Resume analyses table (linked to users.id via foreign key)
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS resume_analyses (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                file_name TEXT NOT NULL,
                score INTEGER,
                feedback TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id)
            )
            """
        )

        # 4. Practice sessions table (linked to users.id via foreign key)
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS practice_sessions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                topic TEXT,
                questions_answered INTEGER DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id)
            )
            """
        )

        # 5. Interview answers table (stores per-question answers and feedback in SQLite
        # instead of large session cookies so older interview results remain accessible)
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS interview_answers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                interview_id INTEGER NOT NULL,
                question_id INTEGER NOT NULL,
                question_text TEXT NOT NULL,
                submitted_answer TEXT NOT NULL,
                score INTEGER NOT NULL,
                max_marks INTEGER NOT NULL,
                feedback TEXT NOT NULL,
                feedback_detail TEXT NOT NULL,
                matched_keywords TEXT NOT NULL,
                missing_keywords TEXT NOT NULL,
                FOREIGN KEY (interview_id) REFERENCES interviews(id) ON DELETE CASCADE
            )
            """
        )

        connection.commit()
    except sqlite3.Error as error:
        print(f"Database initialization error: {error}")
        raise
    finally:
        if connection is not None:
            connection.close()


# ---------------------------------------------------------------------------
# User & Dashboard Data Query Helpers (Strict User Data Isolation)
# ---------------------------------------------------------------------------

def get_current_user():
    """Fetch only public profile fields for the currently logged-in user_id."""
    user_id = session.get("user_id")
    if not user_id:
        return None

    connection = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor()
        user = cursor.execute(
            "SELECT id, name, email, created_at FROM users WHERE id = ?",
            (user_id,),
        ).fetchone()
        return user
    except sqlite3.Error as error:
        print(f"Error fetching current user: {error}")
        return None
    finally:
        if connection is not None:
            connection.close()


def get_dashboard_stats(user_id):
    """
    Query COUNT() and AVG() statistics from SQLite strictly filtered by user_id.
    Returns zeros when the user has no activity records yet.
    """
    stats = {
        "total_interviews": 0,
        "total_resumes": 0,
        "total_practice": 0,
        "avg_score": 0,
    }

    connection = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        interviews_row = cursor.execute(
            "SELECT COUNT(*) AS total FROM interviews WHERE user_id = ?",
            (user_id,),
        ).fetchone()
        stats["total_interviews"] = interviews_row["total"] if interviews_row else 0

        resumes_row = cursor.execute(
            "SELECT COUNT(*) AS total FROM resume_analyses WHERE user_id = ?",
            (user_id,),
        ).fetchone()
        stats["total_resumes"] = resumes_row["total"] if resumes_row else 0

        practice_row = cursor.execute(
            "SELECT COUNT(*) AS total FROM practice_sessions WHERE user_id = ?",
            (user_id,),
        ).fetchone()
        stats["total_practice"] = practice_row["total"] if practice_row else 0

        avg_row = cursor.execute(
            "SELECT AVG(score) AS average_score FROM interviews WHERE user_id = ? AND score IS NOT NULL",
            (user_id,),
        ).fetchone()
        if avg_row and avg_row["average_score"] is not None:
            rounded = round(float(avg_row["average_score"]), 1)
            stats["avg_score"] = int(rounded) if rounded.is_integer() else rounded

        return stats
    except sqlite3.Error as error:
        print(f"Error loading dashboard statistics: {error}")
        return stats
    finally:
        if connection is not None:
            connection.close()


def get_user_resume_history(user_id, limit=10):
    """Fetch saved resume analysis history strictly for the logged-in user_id."""
    connection = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor()
        rows = cursor.execute(
            """
            SELECT id, file_name, score, created_at
            FROM resume_analyses
            WHERE user_id = ?
            ORDER BY created_at DESC, id DESC
            LIMIT ?
            """,
            (user_id, limit),
        ).fetchall()
        return rows
    except sqlite3.Error as error:
        print(f"Error loading resume analysis history: {error}")
        return []
    finally:
        if connection is not None:
            connection.close()


def get_recent_activity(user_id, limit=5):
    """
    Fetch the latest five activity records across interviews, resume_analyses,
    and practice_sessions strictly for the given user_id.
    """
    connection = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor()
        rows = cursor.execute(
            """
            SELECT record_id, activity_type, detail, score, created_at
            FROM (
                SELECT
                    id AS record_id,
                    'Mock Interview' AS activity_type,
                    COALESCE(NULLIF(TRIM(topic), ''), interview_type) AS detail,
                    score,
                    created_at
                FROM interviews
                WHERE user_id = ?

                UNION ALL

                SELECT
                    id AS record_id,
                    'Resume Analysis' AS activity_type,
                    file_name AS detail,
                    score,
                    created_at
                FROM resume_analyses
                WHERE user_id = ?

                UNION ALL

                SELECT
                    id AS record_id,
                    'Practice Session' AS activity_type,
                    COALESCE(NULLIF(TRIM(topic), ''), 'General Practice') AS detail,
                    NULL AS score,
                    created_at
                FROM practice_sessions
                WHERE user_id = ?
            )
            ORDER BY created_at DESC, record_id DESC
            LIMIT ?
            """,
            (user_id, user_id, user_id, limit),
        ).fetchall()
        return rows
    except sqlite3.Error as error:
        print(f"Error loading recent activity: {error}")
        return []
    finally:
        if connection is not None:
            connection.close()


# ---------------------------------------------------------------------------
# Authentication Decorator & Cache Control
# ---------------------------------------------------------------------------

def login_required(route_function):
    """Protect routes so only authenticated users with an active session can access them."""
    @wraps(route_function)
    def wrapped_route(*args, **kwargs):
        if "user_id" not in session:
            flash("Please log in to access this page.", "error")
            return redirect(url_for("login"))
        return route_function(*args, **kwargs)

    return wrapped_route


@app.after_request
def prevent_protected_page_caching(response):
    """Prevent browsers from showing cached protected pages after logout."""
    if request.endpoint in (
        "dashboard",
        "profile",
        "mock_interview",
        "interview_result",
        "resume_analysis",
        "resume_result",
    ):
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
        response.headers["Pragma"] = "no-cache"
    return response


# ---------------------------------------------------------------------------
# Application Routes
# ---------------------------------------------------------------------------

@app.route("/")
def index():
    """Public homepage for AyuMeet."""
    return render_template("index.html")


@app.route("/signup", methods=["GET", "POST"])
def signup():
    """Handle new user registration with server-side validation and password hashing."""
    if "user_id" in session:
        return redirect(url_for("dashboard"))

    if request.method == "POST":
        name = request.form.get("name", "").strip()
        email = request.form.get("email", "").strip().lower()
        password = request.form.get("password", "")
        confirm_password = request.form.get("confirm_password", "")

        if not name or not email or not password or not confirm_password:
            flash("All fields are required to create an account.", "error")
            return render_template("signup.html", name=name, email=email), 400

        if len(name) < 2:
            flash("Full name must be at least 2 characters long.", "error")
            return render_template("signup.html", name=name, email=email), 400

        if not EMAIL_PATTERN.match(email):
            flash("Please enter a valid email address.", "error")
            return render_template("signup.html", name=name, email=email), 400

        if len(password) < MIN_PASSWORD_LENGTH:
            flash("Password must be at least 8 characters long.", "error")
            return render_template("signup.html", name=name, email=email), 400

        if password != confirm_password:
            flash("Passwords do not match. Please try again.", "error")
            return render_template("signup.html", name=name, email=email), 400

        connection = None
        try:
            connection = get_db_connection()
            cursor = connection.cursor()

            existing_user = cursor.execute(
                "SELECT id FROM users WHERE email = ?",
                (email,),
            ).fetchone()
            if existing_user is not None:
                flash("An account with this email address is already registered.", "error")
                return render_template("signup.html", name=name, email=email), 409

            hashed_password = generate_password_hash(password)
            cursor.execute(
                "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
                (name, email, hashed_password),
            )
            connection.commit()

            flash("Account created successfully! Please log in to continue.", "success")
            return redirect(url_for("login"))

        except sqlite3.IntegrityError:
            flash("An account with this email address is already registered.", "error")
            return render_template("signup.html", name=name, email=email), 409
        except sqlite3.Error as error:
            print(f"Signup database error: {error}")
            flash("A database error occurred while creating your account. Please try again.", "error")
            return render_template("signup.html", name=name, email=email), 500
        finally:
            if connection is not None:
                connection.close()

    return render_template("signup.html")


@app.route("/login", methods=["GET", "POST"])
def login():
    """Authenticate a registered user and store user_id and user_name in the Flask session."""
    if "user_id" in session:
        return redirect(url_for("dashboard"))

    if request.method == "POST":
        email = request.form.get("email", "").strip().lower()
        password = request.form.get("password", "")

        if not email or not password:
            flash("Please enter both your email address and password.", "error")
            return render_template("login.html", email=email), 400

        if not EMAIL_PATTERN.match(email):
            flash("Please enter a valid email address.", "error")
            return render_template("login.html", email=email), 400

        connection = None
        try:
            connection = get_db_connection()
            cursor = connection.cursor()
            user = cursor.execute(
                "SELECT id, name, email, password FROM users WHERE email = ?",
                (email,),
            ).fetchone()
        except sqlite3.Error as error:
            print(f"Login database error: {error}")
            flash("A database error occurred while signing in. Please try again.", "error")
            return render_template("login.html", email=email), 500
        finally:
            if connection is not None:
                connection.close()

        if user is None:
            flash("No account found with this email address. Please sign up first.", "error")
            return render_template("login.html", email=email), 401

        if not check_password_hash(user["password"], password):
            flash("Incorrect password. Please try again.", "error")
            return render_template("login.html", email=email), 401

        session.clear()
        session["user_id"] = user["id"]
        session["user_name"] = user["name"]

        flash(f"Welcome back, {user['name']}!", "success")
        return redirect(url_for("dashboard"))

    return render_template("login.html")


@app.route("/dashboard")
@login_required
def dashboard():
    """Protected dashboard displaying real SQLite statistics and recent activity for the logged-in user."""
    user = get_current_user()
    if user is None:
        session.clear()
        flash("Your session has expired or your account was not found. Please log in again.", "error")
        return redirect(url_for("login"))

    stats = get_dashboard_stats(user["id"])
    recent_activity = get_recent_activity(user["id"], limit=5)
    resume_history = get_user_resume_history(user["id"], limit=5)

    return render_template(
        "dashboard.html",
        user=user,
        stats=stats,
        recent_activity=recent_activity,
        resume_history=resume_history,
    )


@app.route("/profile", methods=["GET", "POST"])
@login_required
def profile():
    """Protected profile page displaying user details and handling profile updates."""
    user = get_current_user()
    if user is None:
        session.clear()
        flash("Your session has expired or your account was not found. Please log in again.", "error")
        return redirect(url_for("login"))

    if request.method == "POST":
        name = request.form.get("name", "").strip()
        email = request.form.get("email", "").strip().lower()

        if not name or not email:
            flash("Full name and email address are both required.", "error")
            return render_template("profile.html", user=user, form_name=name, form_email=email), 400

        if len(name) < 2:
            flash("Full name must be at least 2 characters long.", "error")
            return render_template("profile.html", user=user, form_name=name, form_email=email), 400

        if not EMAIL_PATTERN.match(email):
            flash("Please enter a valid email address.", "error")
            return render_template("profile.html", user=user, form_name=name, form_email=email), 400

        connection = None
        try:
            connection = get_db_connection()
            cursor = connection.cursor()

            # Check whether another user already uses this email address.
            duplicate = cursor.execute(
                "SELECT id FROM users WHERE email = ? AND id != ?",
                (email, user["id"]),
            ).fetchone()
            if duplicate is not None:
                flash("This email address is already registered to another account.", "error")
                return render_template("profile.html", user=user, form_name=name, form_email=email), 409

            # Update only name and email strictly for the logged-in user's ID.
            cursor.execute(
                "UPDATE users SET name = ?, email = ? WHERE id = ?",
                (name, email, user["id"]),
            )
            connection.commit()

            # Keep Flask session in sync after a name update.
            session["user_name"] = name

            flash("Profile updated successfully!", "success")
            return redirect(url_for("profile"))

        except sqlite3.IntegrityError:
            flash("This email address is already registered to another account.", "error")
            return render_template("profile.html", user=user, form_name=name, form_email=email), 409
        except sqlite3.Error as error:
            print(f"Profile update error: {error}")
            flash("A database error occurred while updating your profile.", "error")
            return render_template("profile.html", user=user, form_name=name, form_email=email), 500
        finally:
            if connection is not None:
                connection.close()

    return render_template("profile.html", user=user, form_name=user["name"], form_email=user["email"])


def get_interview_overall_message(percentage):
    """Return a consistent summary message based on percentage score."""
    if percentage >= 75:
        return "Strong performance! You covered most expected placement concepts clearly."
    if percentage >= 45:
        return "Fair effort. Review the missing keywords below to strengthen your explanations."
    return "Keep practicing! Focus on including the expected technical terms in your answers."


@app.route("/mock-interview", methods=["GET", "POST"])
@login_required
def mock_interview():
    """Protected Mock Interview page for selecting a category, answering questions, and submitting."""
    user = get_current_user()
    if user is None:
        session.clear()
        flash("Your session has expired or your account was not found. Please log in again.", "error")
        return redirect(url_for("login"))

    categories = get_categories()

    if request.method == "POST":
        action = request.form.get("action", "").strip()
        category = request.form.get("category", "").strip()

        if action not in ("start_interview", "submit_interview"):
            flash("Invalid or missing interview action. Please select a category and start again.", "error")
            return (
                render_template(
                    "mock_interview.html",
                    user=user,
                    categories=categories,
                    selected_category=None,
                    questions=[],
                ),
                400,
            )

        if category not in categories:
            flash("Please select a valid interview category.", "error")
            return (
                render_template(
                    "mock_interview.html",
                    user=user,
                    categories=categories,
                    selected_category=None,
                    questions=[],
                ),
                400,
            )

        # If user is starting an interview from the category selection form,
        # send ONLY public fields (id, category, question) — never grading keywords.
        if action == "start_interview":
            public_questions = get_public_questions_by_category(category)
            return render_template(
                "mock_interview.html",
                user=user,
                categories=categories,
                selected_category=category,
                questions=public_questions,
            )

        # Backend grading: load full question bank (with keywords) strictly on the server.
        questions = get_questions_by_category(category)
        question_results = []
        total_score = 0
        max_total_score = len(questions) * 10

        for q in questions:
            answer_key = f"answer_{q['id']}"
            submitted_answer = request.form.get(answer_key, "").strip()
            evaluation = evaluate_answer(submitted_answer, q["keywords"])
            total_score += evaluation["score"]

            question_results.append(
                {
                    "id": q["id"],
                    "question": q["question"],
                    "answer": submitted_answer,
                    "score": evaluation["score"],
                    "max_marks": evaluation["max_marks"],
                    "feedback": evaluation["feedback"],
                    "feedback_detail": evaluation["feedback_detail"],
                    "matched_keywords": evaluation["matched_keywords"],
                    "missing_keywords": evaluation["missing_keywords"],
                }
            )

        percentage = round((total_score / max_total_score) * 100) if max_total_score > 0 else 0

        connection = None
        try:
            connection = get_db_connection()
            cursor = connection.cursor()
            cursor.execute(
                """
                INSERT INTO interviews (user_id, interview_type, topic, score)
                VALUES (?, ?, ?, ?)
                """,
                (user["id"], "Mock Interview", category, percentage),
            )
            interview_id = cursor.lastrowid

            for item in question_results:
                cursor.execute(
                    """
                    INSERT INTO interview_answers (
                        interview_id,
                        question_id,
                        question_text,
                        submitted_answer,
                        score,
                        max_marks,
                        feedback,
                        feedback_detail,
                        matched_keywords,
                        missing_keywords
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        interview_id,
                        item["id"],
                        item["question"],
                        item["answer"],
                        item["score"],
                        item["max_marks"],
                        item["feedback"],
                        item["feedback_detail"],
                        json.dumps(item["matched_keywords"]),
                        json.dumps(item["missing_keywords"]),
                    ),
                )

            connection.commit()
        except sqlite3.Error as error:
            print(f"Error saving mock interview: {error}")
            flash("Could not save your interview result to the database. Please try again.", "error")
            return redirect(url_for("mock_interview"))
        finally:
            if connection is not None:
                connection.close()

        flash("Mock interview submitted and saved to your dashboard!", "success")
        return redirect(url_for("interview_result", interview_id=interview_id))

    selected_category = request.args.get("category", "").strip()
    if selected_category and selected_category in categories:
        public_questions = get_public_questions_by_category(selected_category)
        return render_template(
            "mock_interview.html",
            user=user,
            categories=categories,
            selected_category=selected_category,
            questions=public_questions,
        )

    return render_template(
        "mock_interview.html",
        user=user,
        categories=categories,
        selected_category=None,
        questions=[],
    )


@app.route("/interview-result/<int:interview_id>")
@login_required
def interview_result(interview_id):
    """Display the saved mock interview result from SQLite strictly for the logged-in user."""
    user = get_current_user()
    if user is None:
        session.clear()
        flash("Your session has expired or your account was not found. Please log in again.", "error")
        return redirect(url_for("login"))

    connection = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor()
        interview_record = cursor.execute(
            """
            SELECT id, user_id, interview_type, topic, score, created_at
            FROM interviews
            WHERE id = ? AND user_id = ?
            """,
            (interview_id, user["id"]),
        ).fetchone()

        answer_rows = []
        if interview_record is not None:
            answer_rows = cursor.execute(
                """
                SELECT question_id, question_text, submitted_answer, score, max_marks,
                       feedback, feedback_detail, matched_keywords, missing_keywords
                FROM interview_answers
                WHERE interview_id = ?
                ORDER BY id ASC
                """,
                (interview_id,),
            ).fetchall()
    except sqlite3.Error as error:
        print(f"Error loading interview result: {error}")
        flash("Unable to load the requested interview result.", "error")
        return redirect(url_for("dashboard"))
    finally:
        if connection is not None:
            connection.close()

    if interview_record is None:
        flash("Interview record not found or access denied.", "error")
        return redirect(url_for("dashboard"))

    saved_percentage = interview_record["score"] if interview_record["score"] is not None else 0

    if answer_rows:
        question_results = []
        total_score = 0
        max_total_score = 0
        for row in answer_rows:
            total_score += row["score"]
            max_total_score += row["max_marks"]
            try:
                matched_kw = json.loads(row["matched_keywords"])
            except (ValueError, TypeError):
                matched_kw = []
            try:
                missing_kw = json.loads(row["missing_keywords"])
            except (ValueError, TypeError):
                missing_kw = []

            question_results.append(
                {
                    "id": row["question_id"],
                    "question": row["question_text"],
                    "answer": row["submitted_answer"],
                    "score": row["score"],
                    "max_marks": row["max_marks"],
                    "feedback": row["feedback"],
                    "feedback_detail": row["feedback_detail"],
                    "matched_keywords": matched_kw,
                    "missing_keywords": missing_kw,
                }
            )

        result_data = {
            "interview_id": interview_record["id"],
            "user_id": user["id"],
            "category": interview_record["topic"],
            "total_questions": len(question_results),
            "total_score": total_score,
            "max_total_score": max_total_score,
            "percentage": saved_percentage,
            "overall_message": get_interview_overall_message(saved_percentage),
            "question_results": question_results,
        }
    else:
        # Backward-compatible fallback for older interview rows without interview_answers rows
        questions = get_questions_by_category(interview_record["topic"])
        total_questions = len(questions) if questions else 5
        max_total_score = total_questions * 10
        result_data = {
            "interview_id": interview_record["id"],
            "user_id": user["id"],
            "category": interview_record["topic"],
            "total_questions": total_questions,
            "total_score": round((saved_percentage / 100) * max_total_score),
            "max_total_score": max_total_score,
            "percentage": saved_percentage,
            "overall_message": "Saved interview summary loaded from the SQLite database.",
            "question_results": [],
        }

    return render_template(
        "interview_result.html",
        user=user,
        interview=interview_record,
        result=result_data,
    )


@app.route("/resume-analysis", methods=["GET", "POST"])
@login_required
def resume_analysis():
    """Protected Resume Analysis page for uploading PDF resumes and viewing past history."""
    user = get_current_user()
    if user is None:
        session.clear()
        flash("Your session has expired or your account was not found. Please log in again.", "error")
        return redirect(url_for("login"))

    if request.method == "POST":
        if "resume_file" not in request.files:
            flash("Please choose a PDF resume file to upload.", "error")
            return redirect(url_for("resume_analysis"))

        uploaded_file = request.files["resume_file"]
        raw_filename = uploaded_file.filename or ""

        if not raw_filename.strip():
            flash("No file selected. Please upload a PDF resume.", "error")
            return redirect(url_for("resume_analysis"))

        safe_name = secure_filename(raw_filename)
        if not safe_name or not is_allowed_pdf_filename(safe_name):
            flash("Invalid file type. Only PDF (.pdf) resume files are allowed.", "error")
            return redirect(url_for("resume_analysis"))

        if not is_valid_pdf_header(uploaded_file.stream):
            flash("The uploaded file does not appear to be a valid PDF document.", "error")
            return redirect(url_for("resume_analysis"))

        os.makedirs(UPLOAD_FOLDER, exist_ok=True)
        unique_disk_name = f"user_{user['id']}_{uuid.uuid4().hex}_{safe_name}"
        uploads_root = os.path.abspath(UPLOAD_FOLDER)
        saved_path = os.path.abspath(os.path.join(uploads_root, unique_disk_name))

        # Verify resolved path remains strictly inside UPLOAD_FOLDER
        if not saved_path.startswith(uploads_root + os.sep):
            flash("Invalid upload filename.", "error")
            return redirect(url_for("resume_analysis"))

        uploaded_file.save(saved_path)

        # Enforce strict 5 MB file size limit after saving
        try:
            file_size = os.path.getsize(saved_path)
        except OSError:
            file_size = 0

        if file_size == 0 or file_size > MAX_RESUME_FILE_SIZE:
            if os.path.exists(saved_path):
                os.remove(saved_path)
            flash("Resume file must be non-empty and under 5 MB.", "error")
            return redirect(url_for("resume_analysis"))

        # Extract text via PyPDF2; remove unreadable/empty files so invalid uploads are not retained
        extracted_text, extract_error = extract_pdf_text(saved_path)
        if extract_error:
            if os.path.exists(saved_path):
                os.remove(saved_path)
            flash(extract_error, "error")
            return redirect(url_for("resume_analysis"))

        analysis = analyze_resume_text(extracted_text)

        # Store only structured non-PII feedback JSON (never raw resume text) in SQLite
        feedback_payload = json.dumps(
            {
                "detected_skills": analysis["detected_skills"],
                "present_sections": analysis["present_sections"],
                "missing_sections": analysis["missing_sections"],
                "suggestions": analysis["suggestions"],
                "score_breakdown": analysis["score_breakdown"],
                "summary_message": analysis["summary_message"],
            }
        )

        connection = None
        try:
            connection = get_db_connection()
            cursor = connection.cursor()
            cursor.execute(
                """
                INSERT INTO resume_analyses (user_id, file_name, score, feedback)
                VALUES (?, ?, ?, ?)
                """,
                (user["id"], safe_name, analysis["score"], feedback_payload),
            )
            connection.commit()
            analysis_id = cursor.lastrowid
        except sqlite3.Error as error:
            if os.path.exists(saved_path):
                os.remove(saved_path)
            print(f"Error saving resume analysis: {error}")
            flash("Could not save resume analysis to the database. Please try again.", "error")
            return redirect(url_for("resume_analysis"))
        finally:
            if connection is not None:
                connection.close()

        flash("Resume uploaded and analyzed successfully!", "success")
        return redirect(url_for("resume_result", analysis_id=analysis_id))

    history = get_user_resume_history(user["id"], limit=10)
    return render_template("resume_analysis.html", user=user, history=history)


@app.route("/resume-result/<int:analysis_id>")
@login_required
def resume_result(analysis_id):
    """Display saved resume analysis results strictly for the owning logged-in user."""
    user = get_current_user()
    if user is None:
        session.clear()
        flash("Your session has expired or your account was not found. Please log in again.", "error")
        return redirect(url_for("login"))

    connection = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor()
        record = cursor.execute(
            """
            SELECT id, user_id, file_name, score, feedback, created_at
            FROM resume_analyses
            WHERE id = ? AND user_id = ?
            """,
            (analysis_id, user["id"]),
        ).fetchone()
    except sqlite3.Error as error:
        print(f"Error loading resume analysis result: {error}")
        flash("Unable to load the requested resume analysis.", "error")
        return redirect(url_for("dashboard"))
    finally:
        if connection is not None:
            connection.close()

    if record is None:
        flash("Resume analysis record not found or access denied.", "error")
        return redirect(url_for("dashboard"))

    parsed_feedback = {
        "detected_skills": [],
        "present_sections": [],
        "missing_sections": [],
        "suggestions": [],
        "score_breakdown": [],
        "summary_message": "Saved resume analysis loaded from the SQLite database.",
    }
    raw_feedback = record["feedback"] or ""
    try:
        loaded = json.loads(raw_feedback)
        if isinstance(loaded, dict):
            parsed_feedback.update(loaded)
    except (ValueError, TypeError):
        if raw_feedback:
            parsed_feedback["suggestions"] = [raw_feedback]

    return render_template(
        "resume_result.html",
        user=user,
        record=record,
        analysis=parsed_feedback,
    )


@app.route("/logout")
def logout():
    """Clear the active Flask session and redirect to the homepage."""
    session.clear()
    flash("You have been logged out successfully.", "info")
    return redirect(url_for("index"))


# ---------------------------------------------------------------------------
# Error Handlers
# ---------------------------------------------------------------------------

@app.errorhandler(404)
def page_not_found(error):
    """Handle missing routes gracefully."""
    flash("The requested page was not found.", "error")
    return redirect(url_for("index"))


@app.errorhandler(413)
def file_too_large(error):
    """Handle uploads exceeding the 5 MB MAX_CONTENT_LENGTH limit."""
    flash("File is too large. Maximum allowed resume size is 5 MB.", "error")
    if "user_id" in session:
        return redirect(url_for("resume_analysis"))
    return redirect(url_for("login"))


@app.errorhandler(500)
def internal_server_error(error):
    """Handle unexpected server errors gracefully."""
    flash("An unexpected server error occurred. Please try again.", "error")
    return redirect(url_for("index"))


# ---------------------------------------------------------------------------
# Initialize Database & Run Application
# ---------------------------------------------------------------------------

init_db()

if __name__ == "__main__":
    # Debug mode is disabled by default so production runs are never exposed to the Werkzeug debugger.
    # For local development only, set FLASK_DEBUG=1 before running app.py.
    debug_mode = os.environ.get("FLASK_DEBUG", "0").strip().lower() in ("1", "true", "yes")
    host = os.environ.get("FLASK_HOST", "127.0.0.1")
    port = int(os.environ.get("FLASK_PORT", "5000"))
    app.run(host=host, port=port, debug=debug_mode)
