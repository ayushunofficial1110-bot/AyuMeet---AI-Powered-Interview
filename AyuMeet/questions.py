"""
AyuMeet - Mock Interview Question Bank (Part 6)
Stores placement-focused interview questions across 6 categories using simple
Python data structures, along with a word-boundary keyword evaluation helper.
"""

import re

INTERVIEW_CATEGORIES = [
    "Python Programming",
    "Database Management System",
    "SQL",
    "Web Development",
    "Computer Fundamentals",
    "HR Interview",
]

QUESTION_BANK = {
    "Python Programming": [
        {
            "id": 1,
            "category": "Python Programming",
            "question": "What is the difference between a list and a tuple in Python?",
            "keywords": ["mutable", "immutable", "square brackets", "parentheses", "change"],
        },
        {
            "id": 2,
            "category": "Python Programming",
            "question": "Explain how Python dictionaries store data and why key lookup is fast.",
            "keywords": ["key", "value", "hash", "unique", "mapping"],
        },
        {
            "id": 3,
            "category": "Python Programming",
            "question": "What is the purpose of the __init__ method in a Python class?",
            "keywords": ["constructor", "object", "initialize", "attributes", "self"],
        },
        {
            "id": 4,
            "category": "Python Programming",
            "question": "How do try, except, and finally blocks work in Python exception handling?",
            "keywords": ["error", "exception", "catch", "always", "cleanup"],
        },
        {
            "id": 5,
            "category": "Python Programming",
            "question": "What is a Python virtual environment and why should developers use it?",
            "keywords": ["isolated", "dependencies", "packages", "versions", "project"],
        },
    ],
    "Database Management System": [
        {
            "id": 6,
            "category": "Database Management System",
            "question": "What is normalization in a DBMS, and why is it important?",
            "keywords": ["redundancy", "duplicate", "tables", "integrity", "dependency"],
        },
        {
            "id": 7,
            "category": "Database Management System",
            "question": "Explain the difference between a Primary Key and a Foreign Key.",
            "keywords": ["unique", "null", "reference", "relationship", "table"],
        },
        {
            "id": 8,
            "category": "Database Management System",
            "question": "What are the ACID properties of a database transaction?",
            "keywords": ["atomicity", "consistency", "isolation", "durability", "transaction"],
        },
        {
            "id": 9,
            "category": "Database Management System",
            "question": "What is the difference between DBMS and RDBMS?",
            "keywords": ["relational", "tables", "rows", "columns", "foreign key"],
        },
        {
            "id": 10,
            "category": "Database Management System",
            "question": "What is database indexing and what trade-off does it introduce?",
            "keywords": ["search", "faster", "lookup", "storage", "insert"],
        },
    ],
    "SQL": [
        {
            "id": 11,
            "category": "SQL",
            "question": "What is the difference between the WHERE and HAVING clauses in SQL?",
            "keywords": ["rows", "group by", "aggregate", "filter", "before"],
        },
        {
            "id": 12,
            "category": "SQL",
            "question": "Explain the difference between INNER JOIN and LEFT JOIN.",
            "keywords": ["matching", "left", "null", "unmatched", "tables"],
        },
        {
            "id": 13,
            "category": "SQL",
            "question": "What is the difference between DELETE, TRUNCATE, and DROP commands?",
            "keywords": ["rows", "where", "rollback", "structure", "table"],
        },
        {
            "id": 14,
            "category": "SQL",
            "question": "What are SQL aggregate functions? Give at least three examples.",
            "keywords": ["count", "sum", "avg", "min", "max"],
        },
        {
            "id": 15,
            "category": "SQL",
            "question": "Why should parameterized queries be used instead of string concatenation in SQL?",
            "keywords": ["sql injection", "security", "placeholder", "input", "safe"],
        },
    ],
    "Web Development": [
        {
            "id": 16,
            "category": "Web Development",
            "question": "What is the difference between HTTP GET and POST requests?",
            "keywords": ["url", "body", "data", "submit", "sensitive"],
        },
        {
            "id": 17,
            "category": "Web Development",
            "question": "Explain the roles of HTML, CSS, and JavaScript in a web application.",
            "keywords": ["structure", "style", "layout", "behavior", "interactive"],
        },
        {
            "id": 18,
            "category": "Web Development",
            "question": "What is a session in web development, and how does Flask use cookies for sessions?",
            "keywords": ["user", "state", "cookie", "server", "signed"],
        },
        {
            "id": 19,
            "category": "Web Development",
            "question": "What is responsive web design and how do CSS media queries help achieve it?",
            "keywords": ["screen", "mobile", "breakpoint", "layout", "viewport"],
        },
        {
            "id": 20,
            "category": "Web Development",
            "question": "What do HTTP status codes 200, 302, 404, and 500 mean?",
            "keywords": ["ok", "redirect", "not found", "server error", "response"],
        },
    ],
    "Computer Fundamentals": [
        {
            "id": 21,
            "category": "Computer Fundamentals",
            "question": "What is the difference between a process and a thread in an operating system?",
            "keywords": ["memory", "independent", "lightweight", "shared", "execution"],
        },
        {
            "id": 22,
            "category": "Computer Fundamentals",
            "question": "Explain the four main pillars of Object-Oriented Programming (OOP).",
            "keywords": ["encapsulation", "inheritance", "polymorphism", "abstraction", "class"],
        },
        {
            "id": 23,
            "category": "Computer Fundamentals",
            "question": "What is the difference between RAM and ROM?",
            "keywords": ["volatile", "temporary", "permanent", "read", "boot"],
        },
        {
            "id": 24,
            "category": "Computer Fundamentals",
            "question": "What is the difference between a stack and a queue data structure?",
            "keywords": ["lifo", "fifo", "push", "pop", "order"],
        },
        {
            "id": 25,
            "category": "Computer Fundamentals",
            "question": "What happens when you type a URL into a browser and press Enter (DNS and TCP/IP)?",
            "keywords": ["dns", "ip address", "server", "http", "response"],
        },
    ],
    "HR Interview": [
        {
            "id": 26,
            "category": "HR Interview",
            "question": "How would you introduce yourself effectively in a campus placement interview?",
            "keywords": ["education", "skills", "project", "strength", "goal"],
        },
        {
            "id": 27,
            "category": "HR Interview",
            "question": "Describe a technical challenge you faced in a college project and how you solved it.",
            "keywords": ["problem", "solution", "debug", "learned", "team"],
        },
        {
            "id": 28,
            "category": "HR Interview",
            "question": "What are your key strengths and one area you are actively improving?",
            "keywords": ["strength", "example", "improve", "learning", "practice"],
        },
        {
            "id": 29,
            "category": "HR Interview",
            "question": "Why do you want to join our company and start your career in this role?",
            "keywords": ["company", "growth", "skills", "contribute", "learn"],
        },
        {
            "id": 30,
            "category": "HR Interview",
            "question": "How do you handle tight deadlines or disagreements when working in a team?",
            "keywords": ["communication", "prioritize", "listen", "collaborate", "deadline"],
        },
    ],
}


def get_categories():
    """Return the ordered list of available mock interview categories."""
    return list(INTERVIEW_CATEGORIES)


def get_questions_by_category(category):
    """Return full question records (including backend grading keywords) for a valid category."""
    return list(QUESTION_BANK.get(category, []))


def get_public_questions_by_category(category):
    """
    Return only safe frontend fields (id, category, question) without grading keywords
    so expected keywords are never exposed in client-side HTML or JavaScript.
    """
    return [
        {
            "id": question["id"],
            "category": question["category"],
            "question": question["question"],
        }
        for question in QUESTION_BANK.get(category, [])
    ]


def _normalize_text(text):
    """Normalize whitespace and casing for consistent keyword matching."""
    return re.sub(r"\s+", " ", (text or "").strip().lower())


def _keyword_matches(normalized_text, keyword):
    """
    Match a keyword using word boundaries so short terms (e.g., 'ok', 'min', 'sum')
    do not falsely match inside unrelated words (e.g., 'book', 'admin', 'assume').
    """
    cleaned_keyword = _normalize_text(keyword)
    if not cleaned_keyword:
        return False
    pattern = re.compile(r"(?<![a-z0-9])" + re.escape(cleaned_keyword) + r"(?![a-z0-9])")
    return bool(pattern.search(normalized_text))


def evaluate_answer(answer_text, keywords):
    """
    Evaluate a single answer using word-boundary keyword matching.
    Note: This is an academic rule-based check, not an external semantic AI model.
    Each question is scored out of 10 marks based on matched keywords.
    """
    cleaned = _normalize_text(answer_text)
    total_keywords = len(keywords)
    max_marks = 10

    if not cleaned:
        return {
            "score": 0,
            "max_marks": max_marks,
            "matched_keywords": [],
            "missing_keywords": list(keywords),
            "feedback": "Needs improvement",
            "feedback_detail": "No answer was entered. Review the suggested keywords to structure a response.",
        }

    matched = [kw for kw in keywords if _keyword_matches(cleaned, kw)]
    missing = [kw for kw in keywords if not _keyword_matches(cleaned, kw)]
    ratio = len(matched) / total_keywords if total_keywords > 0 else 0
    marks = round(ratio * max_marks)

    if ratio >= 0.6:
        feedback = "Good answer"
        detail = f"Covered {len(matched)} of {total_keywords} expected key points."
    elif ratio >= 0.25 or len(matched) >= 1:
        feedback = "Partially correct"
        detail = f"Mentioned {len(matched)} of {total_keywords} key points. Try including missing concepts."
    else:
        feedback = "Needs improvement"
        detail = "Expected technical or structured keywords were missing from this response."

    return {
        "score": marks,
        "max_marks": max_marks,
        "matched_keywords": matched,
        "missing_keywords": missing,
        "feedback": feedback,
        "feedback_detail": detail,
    }
