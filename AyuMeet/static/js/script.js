/**
 * AyuMeet – Part 2 Client-Side JavaScript
 * Implements mobile navigation toggle, dashboard sidebar toggle,
 * flash alert dismissal, password visibility toggle, and form validation.
 * Note: Passwords are never stored in JavaScript variables or localStorage.
 */

document.addEventListener("DOMContentLoaded", function () {
  var EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  // 1. Public Header Mobile Navigation Toggle
  var menuToggle = document.getElementById("menu-toggle");
  var navLinks = document.getElementById("nav-links");

  if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", function () {
      var isOpen = navLinks.classList.toggle("open");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
    });
  }

  // 2. Dashboard / Profile Sidebar Drawer Toggle on Mobile
  var sidebarToggle = document.getElementById("sidebar-toggle");
  var sidebarClose = document.getElementById("sidebar-close");
  var sidebar = document.getElementById("workspace-sidebar");
  var backdrop = document.getElementById("sidebar-backdrop");

  function closeSidebar() {
    if (sidebar) {
      sidebar.classList.remove("open");
    }
    if (backdrop) {
      backdrop.classList.remove("open");
    }
    if (sidebarToggle) {
      sidebarToggle.setAttribute("aria-expanded", "false");
    }
  }

  if (sidebarToggle && sidebar) {
    sidebarToggle.addEventListener("click", function () {
      var isOpen = sidebar.classList.toggle("open");
      if (backdrop) {
        backdrop.classList.toggle("open", isOpen);
      }
      sidebarToggle.setAttribute("aria-expanded", String(isOpen));
    });
  }

  if (sidebarClose) {
    sidebarClose.addEventListener("click", closeSidebar);
  }

  if (backdrop) {
    backdrop.addEventListener("click", closeSidebar);
  }

  // Close mobile sidebar when clicking any sidebar anchor link
  if (sidebar) {
    var sidebarAnchors = sidebar.querySelectorAll("a");
    sidebarAnchors.forEach(function (link) {
      link.addEventListener("click", function () {
        if (window.innerWidth <= 768) {
          closeSidebar();
        }
      });
    });
  }

  // 3. Dismiss Flask Flash Notification Banners
  var closeButtons = document.querySelectorAll(".flash-close");
  closeButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      var alertBox = button.closest(".flash-alert");
      if (alertBox) {
        alertBox.remove();
      }
    });
  });

  // 4. Password Visibility Toggle
  var toggleButtons = document.querySelectorAll(".toggle-password-btn");
  toggleButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      var targetId = button.getAttribute("data-target");
      var input = document.getElementById(targetId);
      if (!input) {
        return;
      }

      if (input.type === "password") {
        input.type = "text";
        button.textContent = "Hide";
      } else {
        input.type = "password";
        button.textContent = "Show";
      }
    });
  });

  // Helper to show/clear inline field validation errors
  function setFieldError(inputEl, errorEl, message) {
    if (!inputEl || !errorEl) {
      return;
    }
    if (message) {
      errorEl.textContent = message;
      errorEl.classList.add("visible");
      inputEl.classList.add("input-invalid");
    } else {
      errorEl.classList.remove("visible");
      inputEl.classList.remove("input-invalid");
    }
  }

  // 5. Signup Form Validation
  var signupForm = document.getElementById("signup-form");
  if (signupForm) {
    var nameInput = document.getElementById("name");
    var emailInput = document.getElementById("email");
    var passwordInput = document.getElementById("password");
    var confirmInput = document.getElementById("confirm_password");

    var nameError = document.getElementById("name-error");
    var emailError = document.getElementById("email-error");
    var passwordError = document.getElementById("password-error");
    var matchError = document.getElementById("password-match-error");

    signupForm.addEventListener("submit", function (event) {
      var hasError = false;

      if (nameInput && nameInput.value.trim().length < 2) {
        setFieldError(nameInput, nameError, "Please enter your full name (at least 2 characters).");
        hasError = true;
      } else {
        setFieldError(nameInput, nameError, "");
      }

      if (emailInput && !EMAIL_REGEX.test(emailInput.value.trim())) {
        setFieldError(emailInput, emailError, "Please enter a valid email address.");
        hasError = true;
      } else {
        setFieldError(emailInput, emailError, "");
      }

      if (passwordInput && passwordInput.value.length < 8) {
        setFieldError(passwordInput, passwordError, "Password must be at least 8 characters long.");
        hasError = true;
      } else {
        setFieldError(passwordInput, passwordError, "");
      }

      if (passwordInput && confirmInput && passwordInput.value !== confirmInput.value) {
        setFieldError(confirmInput, matchError, "Passwords do not match.");
        hasError = true;
      } else {
        setFieldError(confirmInput, matchError, "");
      }

      if (hasError) {
        event.preventDefault();
      }
    });

    if (confirmInput && passwordInput) {
      confirmInput.addEventListener("input", function () {
        if (passwordInput.value === confirmInput.value) {
          setFieldError(confirmInput, matchError, "");
        }
      });
    }
  }

  // 6. Login Form Validation
  var loginForm = document.getElementById("login-form");
  if (loginForm) {
    var loginEmail = document.getElementById("email");
    var loginPassword = document.getElementById("password");
    var loginEmailError = document.getElementById("login-email-error");
    var loginPasswordError = document.getElementById("login-password-error");

    loginForm.addEventListener("submit", function (event) {
      var hasError = false;

      if (loginEmail && !EMAIL_REGEX.test(loginEmail.value.trim())) {
        setFieldError(loginEmail, loginEmailError, "Please enter a valid email address.");
        hasError = true;
      } else {
        setFieldError(loginEmail, loginEmailError, "");
      }

      if (loginPassword && loginPassword.value.length === 0) {
        setFieldError(loginPassword, loginPasswordError, "Please enter your password.");
        hasError = true;
      } else {
        setFieldError(loginPassword, loginPasswordError, "");
      }

      if (hasError) {
        event.preventDefault();
      }
    });
  }

  // 7. Edit Profile Form Validation
  var profileForm = document.getElementById("profile-form");
  if (profileForm) {
    var profileName = document.getElementById("profile-name");
    var profileEmail = document.getElementById("profile-email");
    var profileNameError = document.getElementById("profile-name-error");
    var profileEmailError = document.getElementById("profile-email-error");

    profileForm.addEventListener("submit", function (event) {
      var hasError = false;

      if (profileName && profileName.value.trim().length < 2) {
        setFieldError(profileName, profileNameError, "Please enter your full name (at least 2 characters).");
        hasError = true;
      } else {
        setFieldError(profileName, profileNameError, "");
      }

      if (profileEmail && !EMAIL_REGEX.test(profileEmail.value.trim())) {
        setFieldError(profileEmail, profileEmailError, "Please enter a valid email address.");
        hasError = true;
      } else {
        setFieldError(profileEmail, profileEmailError, "");
      }

      if (hasError) {
        event.preventDefault();
      }
    });
  }

  // 8. Mock Interview Sequential Navigation & Answer Preservation
  var interviewRunner = document.getElementById("interview-runner");
  var questionsDataEl = document.getElementById("questions-data");

  if (interviewRunner && questionsDataEl) {
    var questionsList = JSON.parse(questionsDataEl.textContent || "[]");
    var answersMap = {};
    var currentIndex = 0;

    var questionStepView = document.getElementById("question-step-view");
    var reviewStepView = document.getElementById("review-step-view");
    var questionCounter = document.getElementById("question-counter");
    var answeredCounter = document.getElementById("answered-counter");
    var activeQuestionText = document.getElementById("active-question-text");
    var answerTextarea = document.getElementById("answer-textarea");
    var prevBtn = document.getElementById("prev-question-btn");
    var nextBtn = document.getElementById("next-question-btn");
    var reviewBtn = document.getElementById("review-answers-btn");
    var backToQuestionsBtn = document.getElementById("back-to-questions-btn");
    var reviewList = document.getElementById("review-list");
    var dotButtons = document.querySelectorAll(".question-step-btn");

    function saveCurrentAnswer() {
      if (!questionsList[currentIndex] || !answerTextarea) {
        return;
      }
      var qId = questionsList[currentIndex].id;
      var value = answerTextarea.value;
      answersMap[qId] = value;

      var hiddenInput = document.getElementById("hidden-answer-" + qId);
      if (hiddenInput) {
        hiddenInput.value = value;
      }
    }

    function updateCountersAndDots() {
      var answeredCount = 0;
      questionsList.forEach(function (q, idx) {
        var text = (answersMap[q.id] || "").trim();
        if (text.length > 0) {
          answeredCount += 1;
        }
        if (dotButtons[idx]) {
          dotButtons[idx].classList.toggle("active", idx === currentIndex);
          dotButtons[idx].classList.toggle("answered", text.length > 0 && idx !== currentIndex);
        }
      });

      if (questionCounter) {
        questionCounter.textContent = "Question " + (currentIndex + 1) + " of " + questionsList.length;
      }
      if (answeredCounter) {
        answeredCounter.textContent = answeredCount + " of " + questionsList.length + " answered";
      }
    }

    function renderQuestion(index) {
      if (index < 0 || index >= questionsList.length) {
        return;
      }
      currentIndex = index;
      var currentQuestion = questionsList[currentIndex];

      if (activeQuestionText) {
        activeQuestionText.textContent = currentQuestion.question;
      }
      if (answerTextarea) {
        answerTextarea.value = answersMap[currentQuestion.id] || "";
      }
      if (prevBtn) {
        prevBtn.disabled = currentIndex === 0;
      }
      if (nextBtn) {
        nextBtn.textContent = currentIndex === questionsList.length - 1 ? "Review & Submit" : "Next Question";
      }

      updateCountersAndDots();
    }

    function openReviewScreen() {
      saveCurrentAnswer();
      if (!reviewList || !questionStepView || !reviewStepView) {
        return;
      }

      reviewList.innerHTML = "";
      questionsList.forEach(function (q, idx) {
        var card = document.createElement("div");
        card.className = "review-item";

        var header = document.createElement("div");
        header.className = "review-item-header";

        var label = document.createElement("span");
        label.className = "module-number";
        label.textContent = "Question 0" + (idx + 1);

        var editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "btn btn-secondary btn-sm";
        editBtn.textContent = "Edit Answer";
        editBtn.addEventListener("click", function () {
          reviewStepView.classList.add("hidden-panel");
          questionStepView.classList.remove("hidden-panel");
          renderQuestion(idx);
        });

        header.appendChild(label);
        header.appendChild(editBtn);

        var qTitle = document.createElement("p");
        qTitle.className = "review-question-text";
        qTitle.textContent = q.question;

        var ansText = document.createElement("p");
        ansText.className = "review-answer-text";
        var savedText = (answersMap[q.id] || "").trim();
        ansText.textContent = savedText ? savedText : "No answer entered yet.";

        card.appendChild(header);
        card.appendChild(qTitle);
        card.appendChild(ansText);
        reviewList.appendChild(card);
      });

      questionStepView.classList.add("hidden-panel");
      reviewStepView.classList.remove("hidden-panel");
    }

    if (answerTextarea) {
      answerTextarea.addEventListener("input", function () {
        saveCurrentAnswer();
        updateCountersAndDots();
      });
    }

    if (prevBtn) {
      prevBtn.addEventListener("click", function () {
        saveCurrentAnswer();
        if (currentIndex > 0) {
          renderQuestion(currentIndex - 1);
        }
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        saveCurrentAnswer();
        if (currentIndex < questionsList.length - 1) {
          renderQuestion(currentIndex + 1);
        } else {
          openReviewScreen();
        }
      });
    }

    if (reviewBtn) {
      reviewBtn.addEventListener("click", openReviewScreen);
    }

    if (backToQuestionsBtn && questionStepView && reviewStepView) {
      backToQuestionsBtn.addEventListener("click", function () {
        reviewStepView.classList.add("hidden-panel");
        questionStepView.classList.remove("hidden-panel");
        renderQuestion(currentIndex);
      });
    }

    dotButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        saveCurrentAnswer();
        var idx = parseInt(btn.getAttribute("data-index"), 10);
        if (!isNaN(idx)) {
          renderQuestion(idx);
        }
      });
    });

    if (questionsList.length > 0) {
      renderQuestion(0);
    }
  }

  // 9. Resume Analysis PDF Upload Validation (Client-Side Pre-Check)
  var resumeForm = document.getElementById("resume-upload-form");
  var resumeInput = document.getElementById("resume_file");
  var resumeLabel = document.getElementById("selected-file-label");
  var resumeError = document.getElementById("resume-file-error");
  var MAX_PDF_BYTES = 5 * 1024 * 1024;

  function validateSelectedPdf() {
    if (!resumeInput || !resumeInput.files || resumeInput.files.length === 0) {
      setFieldError(resumeInput, resumeError, "Please select a PDF resume file to upload.");
      return false;
    }

    var file = resumeInput.files[0];
    var fileName = (file.name || "").toLowerCase();
    if (!fileName.endsWith(".pdf")) {
      setFieldError(resumeInput, resumeError, "Invalid file type. Only .pdf files are accepted.");
      return false;
    }

    if (file.size === 0) {
      setFieldError(resumeInput, resumeError, "The selected PDF file is empty.");
      return false;
    }

    if (file.size > MAX_PDF_BYTES) {
      setFieldError(resumeInput, resumeError, "File exceeds the 5 MB maximum upload limit.");
      return false;
    }

    setFieldError(resumeInput, resumeError, "");
    return true;
  }

  if (resumeInput) {
    resumeInput.addEventListener("change", function () {
      if (resumeInput.files && resumeInput.files.length > 0) {
        var f = resumeInput.files[0];
        var sizeKb = Math.max(1, Math.round(f.size / 1024));
        if (resumeLabel) {
          resumeLabel.textContent = f.name + " (" + sizeKb + " KB)";
        }
        validateSelectedPdf();
      } else if (resumeLabel) {
        resumeLabel.textContent = "No file selected \u00b7 Maximum size: 5 MB";
      }
    });
  }

  if (resumeForm) {
    resumeForm.addEventListener("submit", function (event) {
      if (!validateSelectedPdf()) {
        event.preventDefault();
      }
    });
  }
});
