# AyuMeet – Viva Questions & Answers

A curated set of **45 college viva questions and clear answers** covering every layer of the AyuMeet project, including practical code references from `app.py`, `questions.py`, `resume_analyzer.py`, `templates/`, and `static/`.

---

## Section A: Python & Project Architecture

**1. What is AyuMeet and what problem does it solve?**
AyuMeet is a college-level full-stack interview preparation platform built with Python, Flask, and SQLite. It helps students practice placement mock interviews, analyze PDF resumes, manage their profiles, and track scores in one place.

**2. Why did you split the backend across `app.py`, `questions.py`, and `resume_analyzer.py`?**
Separating concerns makes the project modular and easier to maintain: `app.py` handles Flask routes, sessions, and SQLite queries; `questions.py` stores the question bank and keyword evaluator; `resume_analyzer.py` handles PDF extraction and rule-based resume scoring.

**3. What Python libraries are listed in `requirements.txt` and why?**
- `Flask==3.0.3` for routing, Jinja2 templates, sessions, and request handling.
- `Werkzeug==3.0.3` for password hashing and `secure_filename()`.
- `PyPDF2==3.0.1` for extracting text from uploaded PDF resumes.

**4. Why is `sqlite3` not listed in `requirements.txt`?**
`sqlite3` is part of Python's built-in standard library, so no separate `pip install` is needed.

**5. What does `if __name__ == "__main__":` do in `app.py`?**
It ensures `app.run(...)` only starts the Flask server when `app.py` is run directly (`python3 app.py`), not when `app.py` is imported as a module during testing.

**6. Why do you use `os.path.abspath(os.path.dirname(__file__))` for file paths?**
It resolves the exact directory containing `app.py` so `instance/ayumeet.db` and `uploads/` are always found regardless of which folder the user runs the terminal command from.

---

## Section B: Flask Framework, Routing & Sessions

**7. What is Flask and why is it called a micro-framework?**
Flask is a lightweight Python web framework that gives developers core tools (routing, Jinja2 templating, request/response objects, sessions) without forcing heavy built-in ORMs or rigid boilerplate.

**8. How does `@app.route("/signup", methods=["GET", "POST"])` work?**
A `GET` request renders `signup.html` to show the form, while a `POST` request processes submitted form data (`request.form.get(...)`), validates it, inserts the user into SQLite, and redirects to `/login`.

**9. What is Jinja2 and how does AyuMeet use it?**
Jinja2 is Flask's template engine. It lets HTML templates render backend data dynamically, such as `{{ user['name'] }}`, loops (`{% for q in questions %}`), conditions (`{% if recent_activity %}`), and URLs (`{{ url_for('dashboard') }}`).

**10. Why do we use `url_for('dashboard')` instead of hardcoding `/dashboard` in HTML?**
`url_for()` generates URLs dynamically from the Flask function name, preventing broken links if a route path changes and working properly with static assets like `url_for('static', filename='css/style.css')`.

**11. How do Flask sessions work and how are they secured?**
Flask stores session data (`session["user_id"]`, `session["user_name"]`) in a browser cookie cryptographically signed using `app.secret_key`. Users can read the cookie, but they cannot tamper with it without invalidating the signature.

**12. How do you protect routes like `/dashboard` and `/resume-analysis` from unauthorized access?**
We wrote a custom `@login_required` decorator in `app.py`:
```python
def login_required(route_function):
    @wraps(route_function)
    def wrapped_route(*args, **kwargs):
        if "user_id" not in session:
            flash("Please log in to access this page.", "error")
            return redirect(url_for("login"))
        return route_function(*args, **kwargs)
    return wrapped_route
```

**13. Why does `app.py` add `Cache-Control: no-store` headers on protected pages?**
In `prevent_protected_page_caching()`, adding `no-store, no-cache, must-revalidate` prevents the browser from displaying a cached `/dashboard` or `/profile` page when the user clicks the Back button after logging out.

**14. What does `flash()` do in Flask?**
`flash(message, category)` temporarily stores a one-time notification in the session (such as `"success"` or `"error"`) so it can be rendered on the redirected page using `get_flashed_messages(with_categories=true)`.

**15. Why do `POST` routes use `redirect(url_for(...))` after saving data?**
This follows the **Post/Redirect/Get (PRG)** pattern so refreshing the browser after submitting a form or uploading a PDF does not accidentally resubmit the `POST` request.

---

## Section C: Authentication & Security

**16. Why should passwords never be stored in plain text?**
If the database file is exposed, attackers could immediately read every user's password. Hashing converts passwords into irreversible cryptographic digests.

**17. How does AyuMeet hash and verify passwords?**
In `app.py`:
- At signup: `hashed_password = generate_password_hash(password)`
- At login: `check_password_hash(user["password"], password)`

**18. Why does `get_current_user()` omit the `password` column in its SQL query?**
`SELECT id, name, email, created_at FROM users WHERE id = ?` ensures the password hash is never passed to HTML templates or exposed unnecessarily in memory.

**19. What is SQL injection and how does AyuMeet prevent it?**
SQL injection happens when user input is concatenated directly into SQL strings (`f"... WHERE email = '{email}'"`). AyuMeet uses parameterized queries with `?` placeholders:
```python
cursor.execute("SELECT id FROM users WHERE email = ?", (email,))
```
SQLite treats parameters strictly as data values, never as executable SQL commands.

**20. How do you prevent one user from viewing another user's interview or resume result?**
Both `/interview-result/<int:interview_id>` and `/resume-result/<int:analysis_id>` filter strictly by both the record ID and the logged-in `session["user_id"]`:
```sql
SELECT id, user_id, file_name, score, feedback, created_at
FROM resume_analyses
WHERE id = ? AND user_id = ?;
```
If no matching row exists, access is denied and the user is redirected to `/dashboard`.

**21. How do you stop users from changing their email on `/profile` to someone else's email?**
`app.py` checks `SELECT id FROM users WHERE email = ? AND id != ?` before running `UPDATE users SET name = ?, email = ? WHERE id = ?`.

---

## Section D: SQLite & Database Connectivity

**22. How does Python connect to SQLite in `app.py`?**
Through `get_db_connection()`:
```python
def get_db_connection():
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection
```

**23. What does `connection.row_factory = sqlite3.Row` do?**
By default, SQLite returns rows as plain tuples (`row[0]`). Setting `sqlite3.Row` lets us access columns by name (`row["name"]`, `row["score"]`), making code clearer.

**24. What is a Primary Key (PK)?**
A Primary Key uniquely identifies each record in a table (`id INTEGER PRIMARY KEY AUTOINCREMENT` in all 4 tables).

**25. What is a Foreign Key (FK) and why is `PRAGMA foreign_keys = ON` needed in SQLite?**
A Foreign Key links a child record to a parent record (`FOREIGN KEY (user_id) REFERENCES users(id)` in `interviews`, `resume_analyses`, and `practice_sessions`). SQLite disables foreign key enforcement by default, so `PRAGMA foreign_keys = ON` activates it per connection.

**26. How does `init_db()` avoid deleting existing users when the server restarts?**
It uses `CREATE TABLE IF NOT EXISTS` for all tables, so existing rows in `instance/ayumeet.db` remain untouched.

**27. Which SQL aggregate functions power the Dashboard statistics?**
`COUNT(*)` counts completed interviews, resume analyses, and practice sessions (`WHERE user_id = ?`), while `AVG(score)` calculates the student's average interview score.

**28. How does `get_recent_activity()` combine records from three tables?**
It uses `UNION ALL` across `interviews`, `resume_analyses`, and `practice_sessions` (each filtered by `WHERE user_id = ?`), sorts by `created_at DESC, record_id DESC`, and takes `LIMIT 5`.

**29. Why do we close database connections inside a `finally` block?**
Putting `connection.close()` inside `finally:` guarantees the connection is always released even if a SQL error occurs inside `try:`.

---

## Section E: HTML5, CSS3 & Vanilla JavaScript

**30. How is the AyuMeet frontend made responsive for mobile and tablet screens?**
`static/css/style.css` uses CSS Grid (`overview-grid`, `module-grid`, `category-grid`, `profile-grid`) and `@media` breakpoints at `1024px` and `768px` to collapse multi-column grids to 2 or 1 column and convert the sidebar into a slide-in drawer.

**31. Why does AyuMeet validate forms in both JavaScript and Flask?**
JavaScript (`script.js`) provides instant user feedback without reloading the page, while Flask server-side validation enforces security even if a user bypasses browser JavaScript.

**32. How does the Mock Interview page show one question at a time without reloading?**
`mock_interview.html` embeds the category's 5 questions as JSON inside `<script id="questions-data" type="application/json">` and uses JavaScript (`script.js`) to swap the displayed question text and sync each answer into hidden inputs (`hidden-answer-<id>`) until the final `POST` submission.

**33. How are typed answers preserved when clicking Previous Question or Next Question?**
`script.js` stores every keystroke inside an `answersMap[questionId]` object and mirrors it into the corresponding `<input type="hidden" id="hidden-answer-<id>">`. Switching questions restores `answerTextarea.value = answersMap[currentQuestion.id] || ""`.

**34. Why did you avoid inline `style="..."` attributes in HTML templates?**
Keeping all layout and color rules in `static/css/style.css` improves maintainability, keeps HTML clean, and prevents duplicate styling logic.

---

## Section F: Mock Interview & Resume Analysis Modules

**35. How are questions stored in `questions.py`?**
`QUESTION_BANK` is a Python dictionary keyed by the 6 category names, where each value is a list of 5 question dictionaries containing `id`, `category`, `question`, and `keywords`.

**36. How does `evaluate_answer()` calculate the Mock Interview score?**
It converts the student's answer to lowercase, counts how many expected `keywords` appear in the text, computes `round((matched / total_keywords) * 10)` marks per question (out of 10), sums the 5 questions (out of 50), and converts the total to a percentage (`0–100`) stored in `interviews.score`.

**37. Does AyuMeet use an external AI model to grade Mock Interviews or Resumes?**
No. Both modules use transparent, rule-based Python logic (keyword matching in `questions.py` and regex/section checks in `resume_analyzer.py`), clearly documented as academic evaluation methods.

**38. What security checks run when a user uploads a resume on `/resume-analysis`?**
1. Route requires `@login_required`.
2. Checks file extension (`.pdf` only).
3. Sanitizes filename with `werkzeug.utils.secure_filename()`.
4. Checks the `%PDF-` file header signature.
5. Enforces a 5 MB upload cap (`MAX_CONTENT_LENGTH` + file size check + `413` error handler).
6. Verifies the saved path stays inside the private `uploads/` directory (`saved_path.startswith(uploads_root + os.sep)`), which is never publicly served.

**39. How does `PyPDF2` extract text from the uploaded PDF?**
`extract_pdf_text()` opens the file with `PyPDF2.PdfReader(file_path)`, loops through `reader.pages`, calls `page.extract_text()`, and joins the text across all pages.

**40. What happens if a user uploads an empty PDF or a scanned image-only PDF?**
If the extracted non-whitespace text is fewer than 20 characters (or the PDF is encrypted/corrupted), `extract_pdf_text()` returns an error explaining that readable text could not be extracted and that OCR is not supported, and the invalid file is deleted from `uploads/`.

**41. How is the 100-mark Resume Score calculated in `resume_analyzer.py`?**
- Contact Information: 10 marks
- Education: 15 marks
- Technical Skills: 20 marks
- Projects: 20 marks
- Work Experience: 15 marks
- Certifications: 10 marks
- Readability & Completeness: 10 marks
Total = **100 marks**.

**42. Which technical skills does the Resume Analyzer detect?**
It checks word-boundary regex patterns for 11 placement skills: `Python`, `Java`, `C++`, `SQL`, `HTML`, `CSS`, `JavaScript`, `Flask`, `React`, `MySQL`, and `SQLite`.

**43. Why does `resume_analyses` store structured JSON in `feedback` instead of raw resume text?**
Storing only non-PII structured data (`detected_skills`, `present_sections`, `missing_sections`, `suggestions`, `score_breakdown`) avoids storing unnecessary personal resume text in SQLite while allowing `/resume-result/<id>` to render full reports anytime.

**44. What are the main limitations of the current AyuMeet project?**
1. Evaluation is rule-based (not an external LLM or commercial ATS).
2. Scanned image PDFs cannot be read because OCR is not implemented.
3. *AI Interview Preparation* (`practice_sessions`) is structurally wired in the database but marked *Coming Soon* in the UI.

**45. What future enhancements could extend AyuMeet?**
Adding interactive topic practice under `practice_sessions`, integrating optional OCR (e.g., Tesseract) for scanned resumes, adding downloadable PDF reports, and optionally connecting a server-side AI evaluation API.
