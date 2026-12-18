# PROJECT REPORT: AyuMeet – AI Powered Interview Preparation Platform

---

## 1. Abstract

**AyuMeet** (*"Prepare Today. Perform Tomorrow."*) is a full-stack academic web application built with **Python 3**, **Flask**, **SQLite**, **HTML5**, **CSS3**, **Vanilla JavaScript**, **Jinja2**, and **Werkzeug**. Designed for BCA and B.Tech students preparing for campus placements, AyuMeet integrates secure account authentication, a database-driven student dashboard, user profile management, a multi-category mock interview module with keyword-based evaluation, and a PDF resume analyzer using `PyPDF2` with rule-based 100-mark scoring.

---

## 2. Introduction

Campus placement preparation requires students to practice core technical subjects, prepare HR answers, refine their resumes, and track steady improvement. Most college students rely on disconnected PDFs, scattered notes, and unguided self-practice. AyuMeet addresses this challenge by offering a unified, lightweight, and transparent web workspace where every student can register securely, take category-wise mock interviews, analyze their PDF resumes, and track all historical scores in one SQLite database.

---

## 3. Problem Statement

Students preparing for placements often face three practical issues:
1. Lack of structured, category-wise technical and HR mock interview practice with immediate feedback.
2. Uncertainty over whether their resume contains essential sections (Contact, Education, Skills, Projects, Experience, Certifications) and relevant technical keywords.
3. No centralized, persistent personal tracker to record mock interview progress and resume review scores over time.

---

## 4. Objectives

- Build an accessible, responsive web application using standard Python/Flask full-stack architecture without heavy third-party frameworks.
- Implement secure user authentication (`signup`, `login`, `logout`) with Werkzeug password hashing and Flask session cookies.
- Maintain relational data integrity in SQLite across `users`, `interviews`, `resume_analyses`, and `practice_sessions` tables.
- Implement an interactive Mock Interview runner covering 6 placement categories (30 questions) with answer preservation and keyword evaluation.
- Implement a secure PDF Resume Analyzer supporting file validation (`.pdf`, max 5 MB), `PyPDF2` text extraction, rule-based 100-mark scoring, and improvement recommendations.

---

## 5. Existing System

In traditional preparation workflows:
- Students read static question lists without practicing written explanations or receiving structured point-by-point feedback.
- Resume checks depend on manual peer reviews or commercial online tools that hide scoring rules behind paywalls.
- Scores and past attempts are not saved per student account in an organized database.

---

## 6. Proposed System

AyuMeet provides:
- **Role-Free Student Workspace:** Dedicated private accounts protected by `@login_required`.
- **Interactive Mock Interview Engine:** One-question-at-a-time interface with client-side answer preservation, review screen, keyword-matching scoring (`0–10` marks per question, converted to `%`), and SQLite storage.
- **Transparent Rule-Based Resume Analyzer:** Extracts text from uploaded PDFs via `PyPDF2` and computes an interpretable score out of 100 across 7 weighted criteria.
- **Live SQLite Dashboard:** Dynamically aggregates `COUNT()` and `AVG()` metrics, recent activity across modules, and user-isolated resume history.

---

## 7. Software Requirements

- **Operating System:** Windows 10/11, macOS, or Linux (Ubuntu/Debian)
- **Programming Language:** Python 3.10 or higher
- **Web Framework:** Flask 3.0.3 (with Jinja2 template engine)
- **Security & Utilities:** Werkzeug 3.0.3
- **PDF Library:** PyPDF2 3.0.1
- **Database:** SQLite 3 (built into Python `sqlite3`)
- **Frontend Technologies:** HTML5, CSS3, Vanilla JavaScript
- **Code Editor / Browser:** Visual Studio Code, modern web browser (Chrome, Edge, Firefox, Safari)

---

## 8. Hardware Requirements

- **Processor:** Dual-core CPU (Intel Core i3 / AMD Ryzen 3 or higher)
- **RAM:** Minimum 4 GB (8 GB recommended)
- **Storage:** 200 MB free disk space for source files, virtual environment, SQLite database, and uploaded PDFs
- **Display:** 1280×720 or higher resolution (responsive down to mobile viewports)

---

## 9. Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend Markup | HTML5 & Jinja2 | Semantic templates and server-side dynamic rendering |
| Styling | CSS3 (`style.css`) | Responsive blue/white/light-grey theme and mobile drawer |
| Client Logic | Vanilla JavaScript (`script.js`) | Form validation, mock interview stepper, PDF pre-checks |
| Backend Framework | Python 3 & Flask | HTTP routing, request handling, flash messaging, sessions |
| Security | Werkzeug & Flask Sessions | `generate_password_hash`, `check_password_hash`, `secure_filename` |
| PDF Extraction | PyPDF2 | Multi-page text extraction from standard PDF resumes |
| Database | SQLite (`instance/ayumeet.db`) | Lightweight relational database with foreign key constraints |

---

## 10. System Architecture

AyuMeet follows a **Model–View–Controller (MVC) / Template-Driven** Flask architecture:
1. **Presentation Layer (`templates/`, `static/`):** Jinja2 HTML templates styled by `style.css` and enhanced by `script.js` send `GET`/`POST` requests to Flask routes.
2. **Application & Business Logic Layer (`app.py`, `questions.py`, `resume_analyzer.py`):** Validates sessions, checks form inputs and uploaded PDFs, evaluates interview answers or resume text, and handles errors (`404`, `413`, `500`).
3. **Data Access Layer (`get_db_connection()`, `init_db()`):** Connects to `instance/ayumeet.db` using parameterized SQL queries (`?`) with `PRAGMA foreign_keys = ON`.

---

## 11. Database Design

### Table 1: `users`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | Unique user identifier |
| `name` | `TEXT` | `NOT NULL` | Student full name |
| `email` | `TEXT` | `UNIQUE NOT NULL` | Registered lowercase email |
| `password` | `TEXT` | `NOT NULL` | Werkzeug hashed password |
| `created_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Account creation timestamp |

### Table 2: `interviews`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | Unique interview record ID |
| `user_id` | `INTEGER` | `NOT NULL, FK -> users(id)` | Owning student ID |
| `interview_type` | `TEXT` | `NOT NULL` | Interview mode (`Mock Interview`) |
| `topic` | `TEXT` | Nullable | Selected category name |
| `score` | `INTEGER` | Nullable | Percentage score (`0–100`) |
| `created_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Submission timestamp |

### Table 3: `resume_analyses`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | Unique resume analysis ID |
| `user_id` | `INTEGER` | `NOT NULL, FK -> users(id)` | Owning student ID |
| `file_name` | `TEXT` | `NOT NULL` | Sanitized PDF filename |
| `score` | `INTEGER` | Nullable | Rule-based score (`0–100`) |
| `feedback` | `TEXT` | Nullable | Non-PII structured JSON feedback |
| `created_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Analysis timestamp |

### Table 4: `practice_sessions`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | Unique practice session ID |
| `user_id` | `INTEGER` | `NOT NULL, FK -> users(id)` | Owning student ID |
| `topic` | `TEXT` | Nullable | Practice topic name |
| `questions_answered` | `INTEGER` | `DEFAULT 0` | Count of answered items |
| `created_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Session timestamp |

---

## 12. ER Diagram (Mermaid)

```mermaid
erDiagram
    USERS ||--o{ INTERVIEWS : completes
    USERS ||--o{ RESUME_ANALYSES : uploads
    USERS ||--o{ PRACTICE_SESSIONS : logs

    USERS {
        int id PK
        string name
        string email UK
        string password
        timestamp created_at
    }

    INTERVIEWS {
        int id PK
        int user_id FK
        string interview_type
        string topic
        int score
        timestamp created_at
    }

    RESUME_ANALYSES {
        int id PK
        int user_id FK
        string file_name
        int score
        text feedback
        timestamp created_at
    }

    PRACTICE_SESSIONS {
        int id PK
        int user_id FK
        string topic
        int questions_answered
        timestamp created_at
    }
```

---

## 13. Data Flow Diagram (DFD)

```mermaid
flowchart TD
    Student([Student User]) -->|Signup / Login| Auth[Authentication & Session Layer]
    Auth -->|Parameterized SQL| DB[(SQLite: ayumeet.db)]
    Student -->|Authenticated Request| Dash[Dashboard / Profile]
    Dash -->|COUNT / AVG / History| DB

    Student -->|Select Category & Answers| Mock[Mock Interview Engine: questions.py]
    Mock -->|Keyword Score & %| DB
    Mock -->|Redirect| MockRes[Interview Result View]

    Student -->|Upload PDF <= 5 MB| ResUp[Resume Upload & PyPDF2 Extractor]
    ResUp -->|Save Safe Filename| Uploads[(Private uploads/ Folder)]
    ResUp -->|Extracted Text| Analyzer[Rule-Based Analyzer: resume_analyzer.py]
    Analyzer -->|Score & Non-PII JSON Feedback| DB
    Analyzer -->|Redirect| ResView[Resume Result View]
```

---

## 14. Module Description

1. **Authentication & Session Module (`app.py`):** Handles `/signup`, `/login`, `/logout`, `@login_required` access guard, and `Cache-Control: no-store` response headers on protected pages.
2. **Dashboard & Profile Module (`dashboard.html`, `profile.html`):** Fetches live SQLite `COUNT`/`AVG` statistics, displays combined recent activity and resume history, and validates profile name/email edits without altering `id` or `created_at`.
3. **Mock Interview Module (`questions.py`, `mock_interview.html`, `interview_result.html`):** Presents 6 categories with 5 questions each. `script.js` preserves typed answers across `Q1–Q5` navigation and `Review Answers`, while `evaluate_answer()` scores responses out of 10 marks per question using keyword matching.
4. **Resume Analysis Module (`resume_analyzer.py`, `resume_analysis.html`, `resume_result.html`):** Validates `.pdf` extension, `%PDF-` header, and 5 MB limit; extracts text via `PyPDF2`; scores Contact (10), Education (15), Technical Skills (20), Projects (20), Work Experience (15), Certifications (10), and Readability/Completeness (10) = 100 marks; and saves structured feedback in SQLite.

---

## 15. Implementation Details

- **Password Security:** `generate_password_hash()` hashes passwords before `INSERT`; `check_password_hash()` verifies credentials at login.
- **SQL Injection Prevention:** Every query uses `?` placeholders (`cursor.execute("SELECT ... WHERE id = ?", (user_id,))`).
- **Upload Security:** `secure_filename()` removes directory traversal characters, `saved_path.startswith(uploads_root + os.sep)` enforces path confinement, `MAX_CONTENT_LENGTH = 5 * 1024 * 1024` caps upload payloads, and `uploads/` is never mapped to a public Flask route.
- **Data Privacy:** Only structured analysis metadata (detected skills, sections, suggestions, breakdown) is saved in `resume_analyses.feedback`, avoiding storage of raw personal resume text.

---

## 16. Testing

All core workflows and security boundaries were verified using Flask's `test_client()` and real SQLite database operations:
- **Workflow A (Signup → Login → Dashboard → Logout):** Verified account creation, duplicate email rejection, password hash verification, dashboard access, and post-logout redirect protection.
- **Workflow B (Mock Interview):** Tested all 6 categories, sequential navigation/answer preservation in JavaScript, keyword scoring (`Good answer`, `Partially correct`, `Needs improvement`), SQLite storage, and dashboard average score updates.
- **Workflow C (Resume Analysis):** Tested valid text PDFs, partial PDFs, `.txt` rejection, fake `.pdf` header rejection, `> 5 MB` 413 rejection, blank/scanned PDF handling, path-traversal filename sanitization, SQLite storage, and dashboard history updates.
- **Workflow D (Profile Management):** Verified profile display, valid name/email updates, and duplicate email conflict blocking.
- **User Isolation:** Verified User B cannot access User A's `/interview-result/<id>` or `/resume-result/<id>` URLs and sees only their own dashboard metrics.

---

## 17. Results

- All 9 Jinja2 HTML templates, 3 Python backend modules (`app.py`, `questions.py`, `resume_analyzer.py`), CSS (`style.css`), and Vanilla JS (`script.js`) run cleanly together on Flask (`127.0.0.1:5000`).
- Database relationships (`users` linked to `interviews`, `resume_analyses`, and `practice_sessions`) function with `PRAGMA foreign_keys = ON`, and all statistics update dynamically from SQLite.

---

## 18. Limitations

- Mock interview and resume scoring rely on **rule-based keyword/section checks**, not commercial ATS engines or external LLM/AI models.
- Scanned image-only PDFs are not supported because OCR is not integrated.
- The *AI Interview Preparation* module and `practice_sessions` table remain placeholders for future implementation.

---

## 19. Future Scope

- Implement the interactive *AI Interview Preparation* module using the existing `practice_sessions` table.
- Add optional OCR (Tesseract) for scanned resumes and semantic NLP/LLM scoring via secure server-side APIs.
- Add exportable PDF scorecards, timed interview mode, and password recovery.

---

## 20. Conclusion

AyuMeet successfully fulfills the goals of a clean, maintainable, college-level full-stack web application. By combining Python, Flask, SQLite, PyPDF2, HTML5, CSS3, and Vanilla JavaScript with disciplined security checks and transparent rule-based scoring, the project demonstrates end-to-end software engineering principles ready for academic demonstration and viva defense.
