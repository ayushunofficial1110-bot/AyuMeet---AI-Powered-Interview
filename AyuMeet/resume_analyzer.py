"""
AyuMeet - Rule-Based Resume Analyzer (Part 7)
Provides PDF validation, PyPDF2 text extraction, rule-based section and skill detection,
and transparent scoring out of 100 for academic placement preparation.

Note: This is a rule-based academic resume analyzer, not a certified ATS or external AI service.
"""

import os
import re
from PyPDF2 import PdfReader

MAX_RESUME_FILE_SIZE = 5 * 1024 * 1024  # 5 MB
ALLOWED_EXTENSIONS = {".pdf"}

# Common technical skills checked against extracted resume text
TECHNICAL_SKILLS = [
    ("Python", re.compile(r"\bpython\b", re.IGNORECASE)),
    ("Java", re.compile(r"\bjava\b(?!script)", re.IGNORECASE)),
    ("C++", re.compile(r"(?<![a-z0-9])c\+\+(?![a-z0-9])", re.IGNORECASE)),
    ("SQL", re.compile(r"\bsql\b", re.IGNORECASE)),
    ("HTML", re.compile(r"\bhtml5?\b", re.IGNORECASE)),
    ("CSS", re.compile(r"\bcss3?\b", re.IGNORECASE)),
    ("JavaScript", re.compile(r"\bjavascript\b|\bjs\b", re.IGNORECASE)),
    ("Flask", re.compile(r"\bflask\b", re.IGNORECASE)),
    ("React", re.compile(r"\breact(?:\.js|js)?\b", re.IGNORECASE)),
    ("MySQL", re.compile(r"\bmysql\b", re.IGNORECASE)),
    ("SQLite", re.compile(r"\bsqlite3?\b", re.IGNORECASE)),
]

EMAIL_REGEX = re.compile(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}")
PHONE_REGEX = re.compile(r"(?:\+?\d[\d\s\-()]{7,15}\d)")
METRIC_OR_ACTION_REGEX = re.compile(
    r"\b(built|developed|designed|implemented|created|improved|reduced|increased|led|managed|automated|tested)\b|\d+%",
    re.IGNORECASE,
)


def is_allowed_pdf_filename(filename):
    """Verify the uploaded filename has a .pdf extension."""
    if not filename or "." not in filename:
        return False
    _, ext = os.path.splitext(filename.lower())
    return ext in ALLOWED_EXTENSIONS


def is_valid_pdf_header(file_stream):
    """Check the beginning of the uploaded stream for the standard %PDF- file signature."""
    pos = file_stream.tell()
    header = file_stream.read(5)
    file_stream.seek(pos)
    return header == b"%PDF-"


def extract_pdf_text(file_path):
    """
    Extract text from all pages of a PDF using PyPDF2.
    Returns (extracted_text, error_message).
    Does not perform OCR on scanned image-only PDFs.
    """
    try:
        reader = PdfReader(file_path)
    except Exception:
        return "", "Unable to read the uploaded PDF file. Please upload a valid, non-corrupted PDF."

    if getattr(reader, "is_encrypted", False):
        return "", "The uploaded PDF is password-protected. Please upload an unlocked PDF resume."

    if len(reader.pages) == 0:
        return "", "The uploaded PDF contains no pages."

    extracted_pages = []
    for page in reader.pages:
        try:
            page_text = page.extract_text() or ""
        except Exception:
            page_text = ""
        if page_text.strip():
            extracted_pages.append(page_text.strip())

    combined_text = "\n".join(extracted_pages).strip()
    readable_chars = re.sub(r"\s+", "", combined_text)

    if len(readable_chars) < 20:
        return (
            "",
            "No readable text could be extracted from this PDF. It appears to be empty or a scanned image PDF (OCR is not supported).",
        )

    return combined_text, None


def _has_term(text, term):
    """Check whether a term appears with word boundaries (prevents 'intern' matching 'internal')."""
    cleaned_term = re.sub(r"\s+", " ", (term or "").strip().lower())
    if not cleaned_term:
        return False
    pattern = re.compile(r"(?<![a-z0-9])" + re.escape(cleaned_term) + r"(?![a-z0-9])", re.IGNORECASE)
    return bool(pattern.search(text))


def _has_section_heading(lines, heading_terms):
    """
    Detect whether a resume contains a dedicated section heading (e.g., 'Projects',
    'Work Experience', 'Technical Skills') rather than an incidental generic word in prose.
    """
    for line in lines:
        cleaned_line = line.strip(" :|-•*\t").lower()
        if not cleaned_line:
            continue
        words = cleaned_line.split()
        # A heading typically stands on a short line (<= 5 words) or begins with 'Heading:'
        for term in heading_terms:
            term_lower = term.lower()
            if len(words) <= 5 and _has_term(cleaned_line, term_lower):
                return True
            if re.match(r"^" + re.escape(term_lower) + r"\s*[:\-]", line.strip().lower()):
                return True
    return False


def analyze_resume_text(text):
    """
    Perform rule-based evaluation on extracted resume text.
    Uses word-boundary matching and section-heading detection to avoid false positives.
    Scoring rubric (Total = 100 marks):
      - Contact Information: 10 marks
      - Education: 15 marks
      - Technical Skills: 20 marks
      - Projects: 20 marks
      - Work Experience: 15 marks
      - Certifications: 10 marks
      - Readability & Completeness: 10 marks
    """
    lines = [re.sub(r"\s+", " ", line).strip() for line in text.splitlines() if line.strip()]
    normalized_text = "\n".join(lines)
    words = re.findall(r"\b\w+\b", normalized_text)
    word_count = len(words)

    present_sections = []
    missing_sections = []
    suggestions = []
    score_breakdown = []

    # 1. Contact Information (10 marks)
    has_email = bool(EMAIL_REGEX.search(normalized_text))
    has_phone = bool(PHONE_REGEX.search(normalized_text))
    has_profile_link = any(_has_term(normalized_text, term) for term in ("linkedin", "github", "portfolio"))
    contact_score = 0
    if has_email:
        contact_score += 5
    if has_phone or has_profile_link:
        contact_score += 5
    if contact_score > 0:
        present_sections.append("Contact Information")
    else:
        missing_sections.append("Contact Information")
    if not has_email or not has_phone:
        suggestions.append("Ensure clear contact details (email address and phone number) are placed at the top.")
    score_breakdown.append({"section": "Contact Information", "score": contact_score, "max_marks": 10})

    # 2. Education (15 marks)
    has_edu_heading = _has_section_heading(
        lines, ("education", "academic background", "academic qualifications", "qualifications")
    )
    has_degree = any(
        _has_term(normalized_text, term)
        for term in ("b.tech", "btech", "bca", "mca", "b.sc", "bsc", "b.e", "bachelor", "master", "diploma", "degree")
    )
    has_institution = any(
        _has_term(normalized_text, term) for term in ("university", "college", "institute", "school")
    )
    has_grade_or_grad = any(
        _has_term(normalized_text, term) for term in ("cgpa", "gpa", "percentage", "graduation")
    )
    edu_signals = sum([has_edu_heading, has_degree, has_institution, has_grade_or_grad])

    if edu_signals >= 3:
        education_score = 15
    elif edu_signals >= 1:
        education_score = 10
    else:
        education_score = 0

    if education_score > 0:
        present_sections.append("Education")
        if edu_signals < 3:
            suggestions.append("Improve education details by mentioning your degree, college name, graduation year, and CGPA/percentage.")
    else:
        missing_sections.append("Education")
        suggestions.append("Add an Education section with your degree, institution name, and graduation timeline.")
    score_breakdown.append({"section": "Education", "score": education_score, "max_marks": 15})

    # 3. Technical Skills (20 marks)
    detected_skills = [label for label, pattern in TECHNICAL_SKILLS if pattern.search(normalized_text)]
    has_skills_heading = _has_section_heading(
        lines, ("skills", "technical skills", "technologies", "programming languages", "tech stack")
    )

    if len(detected_skills) >= 5:
        skills_score = 20
    elif len(detected_skills) >= 3:
        skills_score = 15
    elif len(detected_skills) >= 1:
        skills_score = 10
    elif has_skills_heading:
        skills_score = 5
    else:
        skills_score = 0

    if skills_score > 0:
        present_sections.append("Technical Skills")
        if len(detected_skills) < 4:
            suggestions.append("Include more relevant technical skills (such as Python, SQL, HTML, CSS, JavaScript, or Flask) matched to your target role.")
    else:
        missing_sections.append("Technical Skills")
        suggestions.append("Include a dedicated Technical Skills section listing your programming languages, frameworks, and databases.")
    score_breakdown.append({"section": "Technical Skills", "score": skills_score, "max_marks": 20})

    # 4. Projects (20 marks)
    has_projects_header = _has_section_heading(
        lines,
        ("projects", "academic projects", "personal projects", "capstone projects", "project work", "major projects", "project"),
    )
    has_explicit_project_phrase = any(
        _has_term(normalized_text, term)
        for term in ("academic project", "personal project", "capstone project", "mini project", "major project")
    )
    project_action_count = sum(
        1
        for verb in ("built", "developed", "designed", "implemented", "created")
        if _has_term(normalized_text, verb)
    )

    if (has_projects_header or has_explicit_project_phrase) and project_action_count >= 2:
        projects_score = 20
    elif has_projects_header or has_explicit_project_phrase:
        projects_score = 12
    else:
        projects_score = 0

    if projects_score > 0:
        present_sections.append("Projects")
        if projects_score < 20:
            suggestions.append("Expand project descriptions to explain the tech stack used and what you personally built.")
    else:
        missing_sections.append("Projects")
        suggestions.append("Add a Projects section highlighting 2–3 academic or personal software projects with technologies used.")
    score_breakdown.append({"section": "Projects", "score": projects_score, "max_marks": 20})

    # 5. Work Experience (15 marks)
    has_exp_heading = _has_section_heading(
        lines,
        ("work experience", "experience", "professional experience", "employment history", "internship", "internships", "industrial training"),
    )
    has_exp_role = any(
        _has_term(normalized_text, term)
        for term in ("intern", "internship", "internships", "trainee", "industrial training", "software engineer", "web developer", "software developer")
    )
    has_exp_action = any(
        _has_term(normalized_text, term)
        for term in ("built", "developed", "designed", "implemented", "tested", "managed", "led", "worked", "collaborated")
    )

    if has_exp_heading and (has_exp_role or has_exp_action):
        experience_score = 15
    elif has_exp_heading or has_exp_role:
        experience_score = 10
    else:
        experience_score = 0

    if experience_score > 0:
        present_sections.append("Work Experience")
    else:
        missing_sections.append("Work Experience")
        suggestions.append("Include internships, industrial training, or part-time work experience if available.")
    score_breakdown.append({"section": "Work Experience", "score": experience_score, "max_marks": 15})

    # 6. Certifications (10 marks)
    cert_keywords = ("certifications", "certification", "certificate", "certified", "coursera", "udemy", "nptel", "workshop")
    cert_hits = sum(1 for kw in cert_keywords if _has_term(normalized_text, kw))
    if cert_hits >= 1:
        certifications_score = 10
        present_sections.append("Certifications")
    else:
        certifications_score = 0
        missing_sections.append("Certifications")
        suggestions.append("Include relevant certifications, completed workshops, or verified online courses if available.")
    score_breakdown.append({"section": "Certifications", "score": certifications_score, "max_marks": 10})

    # 7. Resume Readability & Completeness (10 marks)
    action_matches = len(METRIC_OR_ACTION_REGEX.findall(normalized_text))
    readability_score = 0
    if word_count >= 120:
        readability_score += 4
    elif word_count >= 60:
        readability_score += 2
    if len(lines) >= 12:
        readability_score += 3
    if action_matches >= 2:
        readability_score += 3
    else:
        suggestions.append("Add measurable achievements and strong action verbs (such as built, improved, or reduced by X%).")

    if word_count < 120:
        suggestions.append("Improve resume completeness with fuller bullet points describing your academic work and skills.")

    score_breakdown.append({"section": "Readability & Completeness", "score": readability_score, "max_marks": 10})

    total_score = (
        contact_score
        + education_score
        + skills_score
        + projects_score
        + experience_score
        + certifications_score
        + readability_score
    )

    if not suggestions:
        suggestions.append("Great structure! Keep tailoring your skills and project impact statements for each job description.")

    if total_score >= 75:
        summary_message = "Well-structured resume with strong section coverage across key placement areas."
    elif total_score >= 50:
        summary_message = "Good foundation. Addressing the missing sections and suggestions below will strengthen your resume."
    else:
        summary_message = "Needs improvement. Add missing core sections and technical keywords to make your resume placement-ready."

    return {
        "score": total_score,
        "max_score": 100,
        "detected_skills": detected_skills,
        "present_sections": present_sections,
        "missing_sections": missing_sections,
        "suggestions": suggestions,
        "score_breakdown": score_breakdown,
        "word_count": word_count,
        "summary_message": summary_message,
    }
