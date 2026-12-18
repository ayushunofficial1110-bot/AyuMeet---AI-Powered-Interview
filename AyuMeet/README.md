# AyuMeet – AI Powered Interview Preparation Platform

**Tagline:** *Prepare Today. Perform Tomorrow.*

---

## 1. Project Introduction

**AyuMeet** is a college-level full-stack web application designed for BCA and B.Tech students preparing for campus placements, technical interviews, and HR rounds. It brings user account management, topic-based mock interviews, PDF resume analysis, and database-driven progress tracking together in a clean, distraction-free workspace built with Python, Flask, and SQLite.

---

## 2. Project Objectives

- Provide students with a single structured platform to practice placement interview questions and check resume readiness.
- Implement secure user registration, login, session management, and profile updates using Flask and Werkzeug password hashing.
- Store and query user records, mock interview scores, and resume analysis reports safely in a relational SQLite database.
- Build a transparent, beginner-friendly rule-based evaluation engine for mock interview responses and PDF resumes without paid external APIs.
- Maintain strict user data isolation so every student only views their own dashboard statistics, interview results, and resume reports.

---

## 3. Technologies Used

- **Backend:** Python 3, Flask (`3.0.3`)
- **Database:** SQLite (`sqlite3` built into Python standard library)
- **Templating:** Jinja2
- **Security & Utilities:** Werkzeug (`3.0.3`) for password hashing (`generate_password_hash`, `check_password_hash`) and `secure_filename()`
- **PDF Processing:** `PyPDF2` (`3.0.1`)
- **Frontend:** HTML5, CSS3, Vanilla JavaScript

---

## 4. Project Features

1. **Homepage (`/`):** Responsive landing page with Hero section, Features, About, Contact, and session-aware Login/Sign Up or Dashboard/Logout controls.
2. **User Authentication (`/signup`, `/login`, `/logout`):** Email format validation, 8+ character password policy, duplicate email prevention, hashed passwords, and Flask cookie sessions.
3. **Student Dashboard (`/dashboard`):** Live SQLite metrics (`COUNT()` and `AVG()`), Preparation Modules, Recent Activity feed, and Resume Analysis History.
4. **Profile Management (`/profile`):** Displays User ID, Full Name, Email, and Account Creation Date with an Edit Profile form that enforces unique emails.
5. **Mock Interview Module (`/mock-interview`, `/interview-result/<id>`):** 6 placement categories (`Python Programming`, `Database Management System`, `SQL`, `Web Development`, `Computer Fundamentals`, `HR Interview`), 5 questions per category, sequential one-question-at-a-time JavaScript stepper with answer preservation and review screen, keyword-matching evaluation, and per-question feedback.
6. **Resume Analysis Module (`/resume-analysis`, `/resume-result/<id>`):** Secure PDF upload (`.pdf`, <= 5 MB, `%PDF-` header check), `PyPDF2` text extraction, rule-based evaluation across 6 resume sections and 11 technical skills, transparent 100-mark score breakdown, and actionable improvement suggestions.

---

## 5. Folder Structure

```text
AyuMeet/
│
├── app.py                  # Main Flask application, routes, auth, DB queries, and error handlers
├── questions.py            # Placement question bank (30 questions) and keyword evaluator
├── resume_analyzer.py      # PDF validation, PyPDF2 text extraction, and 100-mark rule-based analyzer
├── requirements.txt        # Python dependencies (Flask, Werkzeug, PyPDF2)
├── README.md               # Setup, usage, architecture, and testing guide
├── PROJECT_REPORT.md       # Complete academic project report with ER & DFD diagrams
├── VIVA_QUESTIONS.md       # 45 college viva questions & answers with code examples
│
├── instance/
│   └── ayumeet.db          # SQLite database (auto-created/initialized on startup)
│
├── uploads/                # Private directory for validated uploaded PDF resumes (not publicly served)
│
├── templates/
│   ├── index.html
│   ├── signup.html
│   ├── login.html
│   ├── dashboard.html
│   ├── profile.html
│   ├── mock_interview.html
│   ├── interview_result.html
│   ├── resume_analysis.html
│   └── resume_result.html
│
└── static/
    ├── css/
    │   └── style.css       # Responsive blue/white/light-grey design system
    ├── js/
    │   └── script.js       # Mobile drawer, form validation, mock interview stepper, PDF pre-checks
    └── images/
        └── hero-prep.jpg
```

---

## 6. Installation Instructions

Ensure **Python 3.10+** and `pip` are installed on your system. Open the project folder (`AyuMeet`) inside **VS Code** or your terminal.

---

## 7. Virtual Environment Setup

### macOS / Linux
```bash
cd AyuMeet
python3 -m venv venv
source venv/bin/activate
```

### Windows (PowerShell / Command Prompt)
```bat
cd AyuMeet
python -m venv venv
venv\Scripts\activate
```

---

## 8. Dependency Installation

With the virtual environment activated, install the exact libraries from `requirements.txt`:

```bash
pip install -r requirements.txt
```

`requirements.txt` contains:
- `Flask==3.0.3`
- `Werkzeug==3.0.3`
- `PyPDF2==3.0.1`

---

## 9. Database Initialization

No separate database server setup is needed. When `app.py` starts, `init_db()` automatically creates `instance/` and `uploads/`, connects to `instance/ayumeet.db`, enables foreign keys (`PRAGMA foreign_keys = ON`), and runs `CREATE TABLE IF NOT EXISTS` for `users`, `interviews`, `interview_answers`, `resume_analyses`, and `practice_sessions` while preserving all existing user records.

---

## 10. Configuration & How to Run the Application

### Secret Key Setup (`FLASK_SECRET_KEY`)

Flask uses `app.secret_key` to cryptographically sign session cookies.
- **Recommended (Production & Custom Setups):** Set `FLASK_SECRET_KEY` as an environment variable before running the app so sessions stay valid across restarts:
  ```bash
  # macOS / Linux
  export FLASK_SECRET_KEY="replace-with-a-long-random-secret-string"
  ```
  ```bat
  :: Windows Command Prompt
  set FLASK_SECRET_KEY=replace-with-a-long-random-secret-string
  ```
  ```powershell
  # Windows PowerShell
  $env:FLASK_SECRET_KEY="replace-with-a-long-random-secret-string"
  ```
- **Local Academic Default:** If `FLASK_SECRET_KEY` is not set, `app.py` creates and reuses a persistent secret inside `instance/.flask_secret_key` once so student login sessions still survive server restarts.

### Development vs. Production Configuration

- **Development Mode (local testing with auto-reload & debugger):**
  ```bash
  # macOS / Linux
  FLASK_DEBUG=1 python3 app.py
  ```
  ```powershell
  # Windows PowerShell
  $env:FLASK_DEBUG="1"; python app.py
  ```
- **Production Mode (debug mode strictly disabled):**
  Never run `debug=True` in production. By default (`FLASK_DEBUG` unset or `0`), `app.py` starts with `debug=False`. Always set a strong `FLASK_SECRET_KEY` and serve behind a production WSGI server (such as `gunicorn` or `waitress`), or run with debug off:
  ```bash
  FLASK_DEBUG=0 python3 app.py
  ```

Open **`http://127.0.0.1:5000`** in your web browser.

---

## 11. How to Test Each Module

1. **Homepage & Auth (Workflow A):** Visit `/`, click **Sign Up**, register a new account (8+ character password), log in on `/login`, confirm `/dashboard` opens with `0` metrics, and click **Logout**.
2. **Unauthorized Access:** While logged out, try opening `/dashboard`, `/profile`, `/mock-interview`, or `/resume-analysis` and confirm Flask redirects to `/login`.
3. **Mock Interview (Workflow B):** Log in, open **Mock Interview**, select any of the 6 categories, type answers using **Next Question** / **Previous Question**, open **Review Answers**, submit, verify the score and keyword feedback on `/interview-result/<id>`, and return to `/dashboard` to see **Total Interviews**, **Average Interview Score**, and **Recent Activity** updated.
4. **Resume Analysis (Workflow C):** Open **Resume Analysis**, try uploading a `.txt` file or a blank PDF to confirm validation errors, then upload a text-based `.pdf` resume (<= 5 MB). Confirm `/resume-result/<id>` displays the filename, score out of 100, detected technical skills, present/missing sections, and suggestions, and verify `/dashboard` updates **Resume Analyses** and **Resume Analysis History**.
5. **Profile Management (Workflow D):** Open **My Profile**, update your Full Name or Email, click **Save Profile Changes**, and confirm the dashboard greeting updates immediately. Verify that trying to use another registered user's email is blocked.

---

## 12. Database Schema

1. **`users`**: `id` (PK), `name`, `email` (`UNIQUE`), `password` (Werkzeug hash), `created_at`
2. **`interviews`**: `id` (PK), `user_id` (`FK -> users.id`), `interview_type`, `topic`, `score`, `created_at`
3. **`interview_answers`**: `id` (PK), `interview_id` (`FK -> interviews.id ON DELETE CASCADE`), `question_id`, `question_text`, `submitted_answer`, `score`, `max_marks`, `feedback`, `feedback_detail`, `matched_keywords`, `missing_keywords`
4. **`resume_analyses`**: `id` (PK), `user_id` (`FK -> users.id`), `file_name`, `score`, `feedback` (JSON summary without raw PII text), `created_at`
5. **`practice_sessions`**: `id` (PK), `user_id` (`FK -> users.id`), `topic`, `questions_answered`, `created_at`

---

## 13. SQL Connectivity Explanation

Python connects to SQLite using the built-in `sqlite3` module via `get_db_connection()` in `app.py`:
- Builds an absolute path to `instance/ayumeet.db` using `os.path.dirname(__file__)`.
- Sets `connection.row_factory = sqlite3.Row` so columns can be read cleanly by name (`user["name"]`).
- Runs `PRAGMA foreign_keys = ON` on every connection to enforce referential integrity.
- Executes parameterized SQL (`?` placeholders) inside `try ... except sqlite3.Error ... finally` blocks so connections always close safely and SQL injection is prevented.

---

## 14. Project Limitations

- **Rule-Based Evaluation (Not External AI):** Both Mock Interview scoring (`questions.py`) and Resume Analysis (`resume_analyzer.py`) use deterministic keyword and section rules rather than external LLM/AI models or a certified commercial ATS.
- **No OCR for Scanned PDFs:** `PyPDF2` extracts embedded text from standard PDFs; image-only scanned PDFs return a readable error instead of performing OCR.
- **Static Practice Module:** The *AI Interview Preparation* card on the dashboard and the `practice_sessions` table are prepared structurally for future expansion, while active interactive practice runs through Mock Interview and Resume Analysis.
- **Local SQLite & Development Server:** Designed for single-node local/academic demonstrations with Flask's built-in server.

---

## 15. Future Scope

- Activate the **AI Interview Preparation** practice module linked to the `practice_sessions` table.
- Add optional OCR (e.g., Tesseract) for scanned image-based resumes and semantic NLP/LLM evaluation behind a server-side API.
- Add downloadable PDF reports for completed Mock Interviews and Resume Analyses.
- Support password reset via email and timed mock interview rounds with audio/speech practice.
