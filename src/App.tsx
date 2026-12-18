import React, { useState } from 'react';
import { Eye, EyeOff, Menu, X } from 'lucide-react';

import {
  INTERVIEW_CATEGORIES,
  QUESTION_BANK,
  evaluateAnswerText,
  type InterviewRecord,
  type QuestionEvaluation,
} from './mockInterviewData';
import {
  analyzeResumeTextPreview,
  extractBasicTextFromPdfBytes,
  type ResumeAnalysisRecord,
} from './resumeAnalyzerPreview';

type Route =
  | '/'
  | '/signup'
  | '/login'
  | '/dashboard'
  | '/profile'
  | '/mock-interview'
  | '/interview-result'
  | '/resume-analysis'
  | '/resume-result';

interface UserRecord {
  id: number;
  name: string;
  email: string;
  password: string;
  createdAt: string;
}

interface FlashMessage {
  category: 'success' | 'error' | 'info';
  text: string;
}

export default function App() {
  const [route, setRoute] = useState<Route>('/');
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [currentUser, setCurrentUser] = useState<UserRecord | null>(null);
  const [interviews, setInterviews] = useState<InterviewRecord[]>([]);
  const [activeResultId, setActiveResultId] = useState<number | null>(null);
  const [resumeAnalyses, setResumeAnalyses] = useState<ResumeAnalysisRecord[]>([]);
  const [activeResumeId, setActiveResumeId] = useState<number | null>(null);
  const [selectedResumeFile, setSelectedResumeFile] = useState<File | null>(null);
  const [flash, setFlash] = useState<FlashMessage | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Signup form state
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirm, setSignupConfirm] = useState('');
  const [showSignupPass, setShowSignupPass] = useState(false);
  const [showSignupConfirm, setShowSignupConfirm] = useState(false);

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPass, setShowLoginPass] = useState(false);

  // Edit profile form state
  const [profileName, setProfileName] = useState('');
  const [profileEmail, setProfileEmail] = useState('');

  // Mock Interview state
  const [selectedCategoryChoice, setSelectedCategoryChoice] = useState(INTERVIEW_CATEGORIES[0]);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [interviewAnswers, setInterviewAnswers] = useState<Record<number, string>>({});
  const [reviewMode, setReviewMode] = useState(false);

  const navigate = (target: Route, nextFlash?: FlashMessage | null) => {
    setMobileMenuOpen(false);
    setSidebarOpen(false);
    if (
      (target === '/dashboard' ||
        target === '/profile' ||
        target === '/mock-interview' ||
        target === '/interview-result' ||
        target === '/resume-analysis' ||
        target === '/resume-result') &&
      !currentUser
    ) {
      setFlash({ category: 'error', text: 'Please sign in to access your account.' });
      setRoute('/login');
      return;
    }
    if ((target === '/login' || target === '/signup') && currentUser) {
      setRoute('/dashboard');
      return;
    }
    if (nextFlash !== undefined) {
      setFlash(nextFlash);
    } else {
      setFlash(null);
    }
    if (target === '/profile' && currentUser) {
      setProfileName(currentUser.name);
      setProfileEmail(currentUser.email);
    }
    if (target === '/mock-interview') {
      setActiveCategory(null);
      setCurrentQuestionIdx(0);
      setInterviewAnswers({});
      setReviewMode(false);
    }
    setRoute(target);
  };

  const scrollToSection = (sectionId: string) => {
    setMobileMenuOpen(false);
    setSidebarOpen(false);
    if (route !== '/') {
      setRoute('/');
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSignup = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = signupName.trim();
    const normalizedEmail = signupEmail.trim().toLowerCase();

    if (trimmedName.length < 2) {
      setFlash({ category: 'error', text: 'Full name must be at least 2 characters long.' });
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(normalizedEmail)) {
      setFlash({ category: 'error', text: 'Please enter a valid email address.' });
      return;
    }
    if (signupPassword.length < 8) {
      setFlash({ category: 'error', text: 'Password must be at least 8 characters long.' });
      return;
    }
    if (signupPassword !== signupConfirm) {
      setFlash({ category: 'error', text: 'Passwords do not match. Please try again.' });
      return;
    }
    if (users.some((u) => u.email === normalizedEmail)) {
      setFlash({ category: 'error', text: 'An account with this email address is already registered.' });
      return;
    }

    const newUser: UserRecord = {
      id: users.length + 1,
      name: trimmedName,
      email: normalizedEmail,
      password: signupPassword,
      createdAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
    };
    setUsers((prev) => [...prev, newUser]);
    setSignupName('');
    setSignupEmail('');
    setSignupPassword('');
    setSignupConfirm('');
    setFlash({ category: 'success', text: 'Account created successfully! Please log in to continue.' });
    setRoute('/login');
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedEmail = loginEmail.trim().toLowerCase();
    const matched = users.find((u) => u.email === normalizedEmail);

    if (!matched) {
      setFlash({ category: 'error', text: 'No account found with this email address. Please sign up first.' });
      return;
    }

    if (matched.password !== loginPassword) {
      setFlash({ category: 'error', text: 'Incorrect password. Please try again.' });
      return;
    }

    setCurrentUser(matched);
    setProfileName(matched.name);
    setProfileEmail(matched.email);
    setLoginPassword('');
    setFlash({ category: 'success', text: `Welcome back, ${matched.name}!` });
    setRoute('/dashboard');
  };

  const handleProfileUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    const trimmedName = profileName.trim();
    const normalizedEmail = profileEmail.trim().toLowerCase();

    if (trimmedName.length < 2) {
      setFlash({ category: 'error', text: 'Full name must be at least 2 characters long.' });
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(normalizedEmail)) {
      setFlash({ category: 'error', text: 'Please enter a valid email address.' });
      return;
    }
    if (users.some((u) => u.email === normalizedEmail && u.id !== currentUser.id)) {
      setFlash({ category: 'error', text: 'This email address is already registered to another account.' });
      return;
    }

    const updatedUser: UserRecord = {
      ...currentUser,
      name: trimmedName,
      email: normalizedEmail,
    };
    setUsers((prev) => prev.map((u) => (u.id === currentUser.id ? updatedUser : u)));
    setCurrentUser(updatedUser);
    setFlash({ category: 'success', text: 'Profile updated successfully!' });
  };

  const handleStartMockInterview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!INTERVIEW_CATEGORIES.includes(selectedCategoryChoice)) {
      setFlash({ category: 'error', text: 'Please select a valid interview category.' });
      return;
    }
    setActiveCategory(selectedCategoryChoice);
    setCurrentQuestionIdx(0);
    setInterviewAnswers({});
    setReviewMode(false);
    setFlash(null);
  };

  const handleSubmitMockInterview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !activeCategory) return;

    const questions = QUESTION_BANK[activeCategory] ?? [];
    let totalScore = 0;
    const maxTotalScore = questions.length * 10;

    const questionResults: QuestionEvaluation[] = questions.map((q) => {
      const submittedAnswer = (interviewAnswers[q.id] ?? '').trim();
      const evaluation = evaluateAnswerText(submittedAnswer, q.keywords);
      totalScore += evaluation.score;
      return {
        id: q.id,
        question: q.question,
        answer: submittedAnswer,
        score: evaluation.score,
        maxMarks: evaluation.maxMarks,
        feedback: evaluation.feedback,
        feedbackDetail: evaluation.feedbackDetail,
        matchedKeywords: evaluation.matchedKeywords,
        missingKeywords: evaluation.missingKeywords,
      };
    });

    const percentage = maxTotalScore > 0 ? Math.round((totalScore / maxTotalScore) * 100) : 0;
    let overallMessage = 'Keep practicing! Focus on including the expected technical terms in your answers.';
    if (percentage >= 75) {
      overallMessage = 'Strong performance! You covered most expected placement concepts clearly.';
    } else if (percentage >= 45) {
      overallMessage = 'Fair effort. Review the missing keywords below to strengthen your explanations.';
    }

    const recordId = interviews.length + 1;
    const newRecord: InterviewRecord = {
      id: recordId,
      userId: currentUser.id,
      interviewType: 'Mock Interview',
      topic: activeCategory,
      score: percentage,
      totalQuestions: questions.length,
      totalScore,
      maxTotalScore,
      overallMessage,
      questionResults,
      createdAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
    };

    setInterviews((prev) => [newRecord, ...prev]);
    setActiveResultId(recordId);
    setActiveCategory(null);
    setReviewMode(false);
    setFlash({ category: 'success', text: 'Mock interview submitted and saved to your dashboard!' });
    setRoute('/interview-result');
  };

  const handleResumeUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    if (!selectedResumeFile) {
      setFlash({ category: 'error', text: 'Please select a PDF resume file to upload.' });
      return;
    }

    const fileName = selectedResumeFile.name;
    if (!fileName.toLowerCase().endsWith('.pdf')) {
      setFlash({ category: 'error', text: 'Invalid file type. Only PDF (.pdf) resume files are allowed.' });
      return;
    }

    if (selectedResumeFile.size === 0 || selectedResumeFile.size > 5 * 1024 * 1024) {
      setFlash({ category: 'error', text: 'Resume file must be non-empty and under 5 MB.' });
      return;
    }

    const buffer = await selectedResumeFile.arrayBuffer();
    const extracted = extractBasicTextFromPdfBytes(buffer);
    if (extracted.replace(/\s+/g, '').length < 20) {
      setFlash({
        category: 'error',
        text: 'No readable text could be extracted from this PDF. It appears to be empty or a scanned image PDF (OCR is not supported).',
      });
      return;
    }

    const result = analyzeResumeTextPreview(extracted);
    const nextId = resumeAnalyses.length + 1;
    const record: ResumeAnalysisRecord = {
      id: nextId,
      userId: currentUser.id,
      fileName,
      score: result.score,
      detectedSkills: result.detectedSkills,
      presentSections: result.presentSections,
      missingSections: result.missingSections,
      suggestions: result.suggestions,
      scoreBreakdown: result.scoreBreakdown,
      summaryMessage: result.summaryMessage,
      createdAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
    };

    setResumeAnalyses((prev) => [record, ...prev]);
    setActiveResumeId(nextId);
    setSelectedResumeFile(null);
    setFlash({ category: 'success', text: 'Resume uploaded and analyzed successfully!' });
    setRoute('/resume-result');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setSidebarOpen(false);
    setActiveCategory(null);
    setActiveResultId(null);
    setActiveResumeId(null);
    setSelectedResumeFile(null);
    setFlash({ category: 'info', text: 'You have been logged out safely.' });
    setRoute('/');
  };

  const renderFlash = (padded = true) =>
    flash ? (
      <div className={padded ? 'max-w-[1160px] w-full mx-auto px-6 pt-5' : 'max-w-[1120px] w-full px-8 pt-5'}>
        <div
          role="alert"
          className={`flex items-center justify-between gap-4 px-4 py-3 rounded-md border text-sm font-medium ${
            flash.category === 'success'
              ? 'bg-green-50 border-green-200 text-green-800'
              : flash.category === 'error'
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-blue-50 border-blue-200 text-blue-800'
          }`}
        >
          <span>{flash.text}</span>
          <button
            type="button"
            onClick={() => setFlash(null)}
            className="px-2 py-0.5 rounded hover:bg-slate-900/5 text-base leading-none cursor-pointer"
            aria-label="Close notification"
          >
            &times;
          </button>
        </div>
      </div>
    ) : null;

  // Authenticated Workspace Layout (Sidebar + Main Area)
  if (
    (route === '/dashboard' ||
      route === '/profile' ||
      route === '/mock-interview' ||
      route === '/interview-result' ||
      route === '/resume-analysis' ||
      route === '/resume-result') &&
    currentUser
  ) {
    const userInterviews = interviews.filter((item) => item.userId === currentUser.id);
    const userResumes = resumeAnalyses.filter((item) => item.userId === currentUser.id);
    const totalInterviewsCount = userInterviews.length;
    const totalResumesCount = userResumes.length;
    const avgInterviewScore =
      totalInterviewsCount > 0
        ? Math.round(
            (userInterviews.reduce((acc, item) => acc + item.score, 0) / totalInterviewsCount) * 10
          ) / 10
        : 0;
    const activeQuestions = activeCategory ? QUESTION_BANK[activeCategory] ?? [] : [];
    const currentQuestion = activeQuestions[currentQuestionIdx];
    const answeredCount = activeQuestions.filter((q) => (interviewAnswers[q.id] ?? '').trim().length > 0).length;
    const activeResult =
      userInterviews.find((item) => item.id === activeResultId) ?? userInterviews[0] ?? null;
    const activeResume =
      userResumes.find((item) => item.id === activeResumeId) ?? userResumes[0] ?? null;
    const combinedRecentActivity = [
      ...userInterviews.map((item) => ({
        kind: 'interview' as const,
        id: item.id,
        title: item.interviewType,
        detail: `${item.topic} · ${item.score}%`,
        createdAt: item.createdAt,
      })),
      ...userResumes.map((item) => ({
        kind: 'resume' as const,
        id: item.id,
        title: 'Resume Analysis',
        detail: `${item.fileName} · ${item.score} / 100`,
        createdAt: item.createdAt,
      })),
    ]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 5);

    return (
      <div className="min-h-screen flex bg-slate-50 text-slate-900">
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-slate-900/40 z-40 md:hidden"
          />
        )}

        <aside
          className={`fixed md:sticky top-0 left-0 z-50 h-screen w-[260px] bg-white border-r border-slate-200 flex flex-col shrink-0 transition-transform duration-200 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
          }`}
        >
          <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="text-xl font-bold tracking-tight text-blue-700 cursor-pointer"
            >
              AyuMeet
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="md:hidden p-1.5 rounded border border-slate-200 text-slate-700"
              aria-label="Close sidebar"
            >
              <X size={16} />
            </button>
          </div>

          <p className="px-6 pt-3.5 pb-2 text-xs font-semibold text-slate-500">
            Prepare Today. Perform Tomorrow.
          </p>

          <nav className="flex-1 px-3.5 py-2 flex flex-col gap-1 overflow-y-auto">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex items-center justify-between px-3 py-2.5 rounded-md text-[15px] font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 text-left cursor-pointer"
            >
              <span>Home</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className={`flex items-center justify-between px-3 py-2.5 rounded-md text-[15px] text-left cursor-pointer ${
                route === '/dashboard'
                  ? 'bg-blue-50 text-blue-700 font-semibold'
                  : 'text-slate-600 font-medium hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span>Dashboard</span>
            </button>

            <button
              type="button"
              onClick={() => {
                navigate('/dashboard');
                setTimeout(() => document.getElementById('module-ai-prep')?.scrollIntoView({ behavior: 'smooth' }), 40);
              }}
              className="flex items-center justify-between px-3 py-2.5 rounded-md text-[15px] font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 text-left cursor-pointer"
            >
              <span>AI Interview Prep</span>
              <span className="text-xs font-medium text-slate-400">Soon</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/mock-interview')}
              className={`flex items-center justify-between px-3 py-2.5 rounded-md text-[15px] text-left cursor-pointer ${
                route === '/mock-interview' || route === '/interview-result'
                  ? 'bg-blue-50 text-blue-700 font-semibold'
                  : 'text-slate-600 font-medium hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span>Mock Interview</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/resume-analysis')}
              className={`flex items-center justify-between px-3 py-2.5 rounded-md text-[15px] text-left cursor-pointer ${
                route === '/resume-analysis' || route === '/resume-result'
                  ? 'bg-blue-50 text-blue-700 font-semibold'
                  : 'text-slate-600 font-medium hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span>Resume Analysis</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/profile')}
              className={`flex items-center justify-between px-3 py-2.5 rounded-md text-[15px] text-left cursor-pointer ${
                route === '/profile'
                  ? 'bg-blue-50 text-blue-700 font-semibold'
                  : 'text-slate-600 font-medium hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span>My Profile</span>
            </button>
          </nav>

          <div className="p-4 border-t border-slate-200 flex flex-col gap-3">
            <div className="text-xs text-slate-600 truncate">
              <span className="block font-semibold text-slate-900 truncate">{currentUser.name}</span>
              <span className="truncate">{currentUser.email}</span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full py-2 px-3 rounded-md border border-red-200 text-red-700 hover:bg-red-50 text-sm font-semibold cursor-pointer"
            >
              Logout
            </button>
          </div>
        </aside>

        <div className="flex-1 flex flex-col min-w-0">
          <header className="bg-white border-b border-slate-200 px-5 md:px-8 py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="md:hidden px-3 py-1.5 rounded-md border border-slate-200 text-sm font-semibold text-slate-800"
              >
                Menu
              </button>
              <span className="text-[15px] font-semibold text-slate-900">
                {route === '/dashboard'
                  ? 'Student Dashboard'
                  : route === '/profile'
                  ? 'My Profile'
                  : route === '/mock-interview'
                  ? 'Mock Interview'
                  : route === '/interview-result'
                  ? 'Interview Result'
                  : route === '/resume-analysis'
                  ? 'Resume Analysis'
                  : 'Resume Analysis Result'}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => navigate(route === '/dashboard' ? '/profile' : '/dashboard')}
                className="px-3.5 py-2 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-sm font-semibold text-slate-800 cursor-pointer"
              >
                {route === '/dashboard' ? 'My Profile' : 'Dashboard'}
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="px-3.5 py-2 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
              >
                Logout
              </button>
            </div>
          </header>

          {renderFlash(false)}

          <main className="flex-1 p-5 md:p-8 max-w-[1120px] w-full">
            {route === '/dashboard' && (
              <>
                <section className="bg-white border border-slate-200 rounded-lg px-7 py-6 flex items-center justify-between gap-5 flex-wrap mb-6 shadow-xs">
                  <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 mb-1">Welcome, {currentUser.name}</h1>
                    <p className="text-sm text-slate-600">
                      Prepare Today. Perform Tomorrow. Review your readiness summary and upcoming modules below.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/profile')}
                    className="px-4 py-2.5 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-sm font-semibold text-slate-800 cursor-pointer"
                  >
                    View Account Details
                  </button>
                </section>

                <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                  <article className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs">
                    <p className="text-xs font-semibold text-slate-500 mb-2">Total Interviews</p>
                    <p className="text-3xl font-bold text-slate-900 tabular-nums mb-1">{totalInterviewsCount}</p>
                    <p className="text-xs text-slate-500">Completed mock interviews</p>
                  </article>
                  <article className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs">
                    <p className="text-xs font-semibold text-slate-500 mb-2">Resume Analyses</p>
                    <p className="text-3xl font-bold text-slate-900 tabular-nums mb-1">{totalResumesCount}</p>
                    <p className="text-xs text-slate-500">Saved resume reviews</p>
                  </article>
                  <article className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs">
                    <p className="text-xs font-semibold text-slate-500 mb-2">Practice Sessions</p>
                    <p className="text-3xl font-bold text-slate-900 tabular-nums mb-1">0</p>
                    <p className="text-xs text-slate-500">Topic practice logs</p>
                  </article>
                  <article className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs">
                    <p className="text-xs font-semibold text-slate-500 mb-2">Average Interview Score</p>
                    <p className="text-3xl font-bold text-slate-900 tabular-nums mb-1">{avgInterviewScore}%</p>
                    <p className="text-xs text-slate-500">Mean score across interviews</p>
                  </article>
                </section>

                <section className="mb-8">
                  <div className="mb-4">
                    <h2 className="text-lg font-bold text-slate-900">Preparation Modules</h2>
                    <p className="text-sm text-slate-600">
                      Explore core AyuMeet modules. Database tracking is active; interactive AI practice modules arrive next.
                    </p>
                  </div>

                  <div className="grid md:grid-cols-2 gap-5">
                    <article id="module-ai-prep" className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between gap-4 shadow-xs">
                      <div>
                        <div className="flex items-center justify-between text-xs mb-2.5">
                          <span className="font-bold text-blue-700">01. AI Interview Preparation</span>
                          <span className="font-semibold text-slate-500">Coming Soon</span>
                        </div>
                        <h3 className="text-lg font-semibold text-slate-900 mb-1.5">AI Interview Preparation</h3>
                        <p className="text-sm text-slate-600">Prepare for interviews with topic-based questions.</p>
                      </div>
                      <div className="pt-3.5 border-t border-slate-200 text-xs font-semibold text-slate-500">
                        Available in upcoming release
                      </div>
                    </article>

                    <article id="module-mock" className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between gap-4 shadow-xs">
                      <div>
                        <div className="flex items-center justify-between text-xs mb-2.5">
                          <span className="font-bold text-blue-700">02. Mock Interview</span>
                          <span className="font-semibold text-blue-700">Active</span>
                        </div>
                        <h3 className="text-lg font-semibold text-slate-900 mb-1.5">Mock Interview</h3>
                        <p className="text-sm text-slate-600">Practice interview questions and evaluate your answers.</p>
                      </div>
                      <div className="pt-3.5 border-t border-slate-200">
                        <button
                          type="button"
                          onClick={() => navigate('/mock-interview')}
                          className="px-4 py-2 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
                        >
                          Start Mock Interview
                        </button>
                      </div>
                    </article>

                    <article id="module-resume" className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between gap-4 shadow-xs">
                      <div>
                        <div className="flex items-center justify-between text-xs mb-2.5">
                          <span className="font-bold text-blue-700">03. Resume Analysis</span>
                          <span className="font-semibold text-blue-700">Active</span>
                        </div>
                        <h3 className="text-lg font-semibold text-slate-900 mb-1.5">Resume Analysis</h3>
                        <p className="text-sm text-slate-600">Upload your PDF resume to check core sections, technical skills, and improvement tips.</p>
                      </div>
                      <div className="pt-3.5 border-t border-slate-200">
                        <button
                          type="button"
                          onClick={() => navigate('/resume-analysis')}
                          className="px-4 py-2 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
                        >
                          Analyze Resume
                        </button>
                      </div>
                    </article>

                    <article className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between gap-4 shadow-xs">
                      <div>
                        <div className="flex items-center justify-between text-xs mb-2.5">
                          <span className="font-bold text-blue-700">04. Account</span>
                          <span className="font-semibold text-blue-700">Active</span>
                        </div>
                        <h3 className="text-lg font-semibold text-slate-900 mb-1.5">My Profile</h3>
                        <p className="text-sm text-slate-600">View and manage your account information.</p>
                      </div>
                      <div className="pt-3.5 border-t border-slate-200">
                        <button
                          type="button"
                          onClick={() => navigate('/profile')}
                          className="px-4 py-2 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
                        >
                          Open My Profile
                        </button>
                      </div>
                    </article>
                  </div>
                </section>

                <section>
                  <div className="mb-4">
                    <h2 className="text-lg font-bold text-slate-900">Recent Activity</h2>
                    <p className="text-sm text-slate-600">Latest five records loaded from SQLite for your account.</p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-xs">
                    {combinedRecentActivity.length > 0 ? (
                      <ul className="divide-y divide-slate-200">
                        {combinedRecentActivity.map((item) => (
                          <li key={`${item.kind}-${item.id}`} className="px-6 py-4 flex items-center justify-between gap-4">
                            <div>
                              <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                              <p className="text-xs text-slate-600">{item.detail}</p>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="text-xs text-slate-500 tabular-nums">{item.createdAt}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  if (item.kind === 'interview') {
                                    setActiveResultId(item.id);
                                    setRoute('/interview-result');
                                  } else {
                                    setActiveResumeId(item.id);
                                    setRoute('/resume-result');
                                  }
                                }}
                                className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                              >
                                {item.kind === 'interview' ? 'View Result' : 'View Report'}
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="px-6 py-7">
                        <p className="text-sm font-semibold text-slate-900 mb-1">No activity yet</p>
                        <p className="text-sm text-slate-600 mb-4">
                          You have not completed any mock interviews, resume analyses, or practice sessions yet.
                        </p>
                        <div className="flex flex-wrap gap-3">
                          <button
                            type="button"
                            onClick={() => navigate('/mock-interview')}
                            className="px-3.5 py-2 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
                          >
                            Start Mock Interview
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate('/resume-analysis')}
                            className="px-3.5 py-2 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-sm font-semibold text-slate-800 cursor-pointer"
                          >
                            Analyze Resume
                          </button>
                          <button
                            type="button"
                            onClick={() => document.getElementById('module-ai-prep')?.scrollIntoView({ behavior: 'smooth' })}
                            className="px-3.5 py-2 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-sm font-semibold text-slate-800 cursor-pointer"
                          >
                            Explore Available Modules
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate('/profile')}
                            className="px-3.5 py-2 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-sm font-semibold text-slate-800 cursor-pointer"
                          >
                            Manage My Profile
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </section>

                <section className="mt-8">
                  <div className="mb-4">
                    <h2 className="text-lg font-bold text-slate-900">Resume Analysis History</h2>
                    <p className="text-sm text-slate-600">Your uploaded PDF resume reports loaded from SQLite.</p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-xs">
                    {userResumes.length > 0 ? (
                      <ul className="divide-y divide-slate-200">
                        {userResumes.slice(0, 5).map((item) => (
                          <li key={item.id} className="px-6 py-4 flex items-center justify-between gap-4">
                            <div>
                              <p className="text-sm font-semibold text-slate-900">{item.fileName}</p>
                              <p className="text-xs text-slate-600 tabular-nums">
                                Score: {item.score} / 100 &middot; {item.createdAt}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveResumeId(item.id);
                                setRoute('/resume-result');
                              }}
                              className="px-3.5 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer"
                            >
                              View Report
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="px-6 py-7">
                        <p className="text-sm font-semibold text-slate-900 mb-1">No resume analyses recorded yet</p>
                        <p className="text-sm text-slate-600 mb-4">
                          Upload a PDF resume to check your technical skills, section coverage, and score out of 100.
                        </p>
                        <button
                          type="button"
                          onClick={() => navigate('/resume-analysis')}
                          className="px-3.5 py-2 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
                        >
                          Analyze Resume
                        </button>
                      </div>
                    )}
                  </div>
                </section>
              </>
            )}

            {route === '/profile' && (
              <>
                <section className="bg-white border border-slate-200 rounded-lg px-7 py-6 flex items-center justify-between gap-5 flex-wrap mb-6 shadow-xs">
                  <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 mb-1">My Profile</h1>
                    <p className="text-sm text-slate-600">View your stored account record and keep your name or email up to date.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/dashboard')}
                    className="px-4 py-2.5 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-sm font-semibold text-slate-800 cursor-pointer"
                  >
                    Back to Dashboard
                  </button>
                </section>

                <div className="grid lg:grid-cols-[1.05fr_0.95fr] gap-6 items-start">
                  <article className="bg-white border border-slate-200 rounded-xl p-7 shadow-xs">
                    <div className="flex items-center gap-4 pb-6 mb-5 border-b border-slate-200">
                      <div className="w-14 h-14 rounded-full bg-blue-700 text-white flex items-center justify-center text-xl font-bold shrink-0">
                        {currentUser.name.slice(0, 1).toUpperCase()}
                      </div>
                      <div>
                        <h2 className="text-lg font-semibold text-slate-900">{currentUser.name}</h2>
                        <p className="text-sm text-slate-600">{currentUser.email}</p>
                      </div>
                    </div>

                    <div className="divide-y divide-slate-200">
                      <div className="py-3.5 flex justify-between items-center gap-4">
                        <span className="text-sm font-semibold text-slate-500">User ID</span>
                        <span className="text-sm font-medium text-slate-900 font-mono tabular-nums">#{currentUser.id}</span>
                      </div>
                      <div className="py-3.5 flex justify-between items-center gap-4">
                        <span className="text-sm font-semibold text-slate-500">Full Name</span>
                        <span className="text-sm font-medium text-slate-900">{currentUser.name}</span>
                      </div>
                      <div className="py-3.5 flex justify-between items-center gap-4">
                        <span className="text-sm font-semibold text-slate-500">Email Address</span>
                        <span className="text-sm font-medium text-slate-900">{currentUser.email}</span>
                      </div>
                      <div className="py-3.5 flex justify-between items-center gap-4">
                        <span className="text-sm font-semibold text-slate-500">Account Creation Date</span>
                        <span className="text-sm font-medium text-slate-900 tabular-nums">{currentUser.createdAt}</span>
                      </div>
                    </div>

                    <div className="mt-6 pt-5 border-t border-slate-200 flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => navigate('/dashboard')}
                        className="px-4 py-2.5 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-sm font-semibold text-slate-800 cursor-pointer"
                      >
                        Go to Dashboard
                      </button>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="px-4 py-2.5 rounded-md border border-red-200 bg-white hover:bg-red-50 text-sm font-semibold text-red-700 cursor-pointer"
                      >
                        Logout
                      </button>
                    </div>
                  </article>

                  <section className="bg-white border border-slate-200 rounded-xl p-7 shadow-xs">
                    <div className="mb-5">
                      <h2 className="text-lg font-semibold text-slate-900 mb-1">Edit Profile</h2>
                      <p className="text-sm text-slate-600">
                        Update your full name or email address. Your User ID and creation date remain fixed.
                      </p>
                    </div>

                    <form onSubmit={handleProfileUpdate} className="space-y-4">
                      <div>
                        <label htmlFor="preview-profile-name" className="block text-sm font-semibold text-slate-900 mb-1.5">
                          Full Name
                        </label>
                        <input
                          id="preview-profile-name"
                          type="text"
                          value={profileName}
                          onChange={(e) => setProfileName(e.target.value)}
                          required
                          minLength={2}
                          className="w-full px-3.5 py-2.5 border border-slate-200 rounded-md text-sm focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
                        />
                      </div>

                      <div>
                        <label htmlFor="preview-profile-email" className="block text-sm font-semibold text-slate-900 mb-1.5">
                          Email Address
                        </label>
                        <input
                          id="preview-profile-email"
                          type="email"
                          value={profileEmail}
                          onChange={(e) => setProfileEmail(e.target.value)}
                          required
                          className="w-full px-3.5 py-2.5 border border-slate-200 rounded-md text-sm focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full py-2.5 px-5 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
                      >
                        Save Profile Changes
                      </button>
                    </form>
                  </section>
                </div>
              </>
            )}

            {route === '/mock-interview' && (
              <>
                {!activeCategory ? (
                  <>
                    <section className="bg-white border border-slate-200 rounded-lg px-7 py-6 flex items-center justify-between gap-5 flex-wrap mb-6 shadow-xs">
                      <div>
                        <h1 className="text-2xl font-bold tracking-tight text-slate-900 mb-1">Start a Mock Interview</h1>
                        <p className="text-sm text-slate-600">
                          Choose an interview category below to answer 5 placement-focused questions one at a time.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate('/dashboard')}
                        className="px-4 py-2.5 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-sm font-semibold text-slate-800 cursor-pointer"
                      >
                        Back to Dashboard
                      </button>
                    </section>

                    <section>
                      <div className="mb-4">
                        <h2 className="text-lg font-bold text-slate-900">Select Interview Category</h2>
                        <p className="text-sm text-slate-600">
                          Each session evaluates your written answers using basic keyword matching against core placement concepts.
                        </p>
                      </div>

                      <form onSubmit={handleStartMockInterview}>
                        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                          {INTERVIEW_CATEGORIES.map((category, idx) => {
                            const selected = selectedCategoryChoice === category;
                            return (
                              <label
                                key={category}
                                className={`bg-white border rounded-lg p-5 cursor-pointer transition-colors shadow-xs ${
                                  selected
                                    ? 'border-blue-700 bg-blue-50/40 ring-2 ring-blue-700/15'
                                    : 'border-slate-200 hover:border-blue-300'
                                }`}
                              >
                                <input
                                  type="radio"
                                  name="category"
                                  value={category}
                                  checked={selected}
                                  onChange={() => setSelectedCategoryChoice(category)}
                                  className="sr-only"
                                />
                                <span className="block text-xs font-bold text-blue-700 mb-1.5">
                                  Category 0{idx + 1}
                                </span>
                                <h3 className="text-base font-semibold text-slate-900 mb-1">{category}</h3>
                                <p className="text-xs text-slate-500">5 questions &middot; Keyword evaluation</p>
                              </label>
                            );
                          })}
                        </div>

                        <button
                          type="submit"
                          className="px-5 py-2.5 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
                        >
                          Start Interview
                        </button>
                      </form>
                    </section>
                  </>
                ) : (
                  <>
                    <section className="bg-white border border-slate-200 rounded-lg px-7 py-6 flex items-center justify-between gap-5 flex-wrap mb-6 shadow-xs">
                      <div>
                        <h1 className="text-2xl font-bold tracking-tight text-slate-900 mb-1">{activeCategory}</h1>
                        <p className="text-sm text-slate-600">
                          Answer each question clearly. Your typed responses stay saved as you move between questions.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveCategory(null);
                          setReviewMode(false);
                        }}
                        className="px-4 py-2.5 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-sm font-semibold text-slate-800 cursor-pointer"
                      >
                        Change Category
                      </button>
                    </section>

                    <section className="bg-white border border-slate-200 rounded-xl p-7 shadow-xs">
                      <form onSubmit={handleSubmitMockInterview}>
                        {!reviewMode && currentQuestion ? (
                          <div>
                            <div className="flex items-center justify-between gap-4 pb-4 mb-4 border-b border-slate-200">
                              <span className="text-xs font-bold text-blue-700 tabular-nums">
                                Question {currentQuestionIdx + 1} of {activeQuestions.length}
                              </span>
                              <span className="text-xs text-slate-500 tabular-nums">
                                {answeredCount} of {activeQuestions.length} answered
                              </span>
                            </div>

                            <div className="flex flex-wrap gap-2 mb-5">
                              {activeQuestions.map((q, idx) => {
                                const isAnswered = (interviewAnswers[q.id] ?? '').trim().length > 0;
                                const isActive = idx === currentQuestionIdx;
                                return (
                                  <button
                                    key={q.id}
                                    type="button"
                                    onClick={() => setCurrentQuestionIdx(idx)}
                                    className={`px-3 py-1.5 rounded-md text-xs font-semibold border cursor-pointer ${
                                      isActive
                                        ? 'bg-blue-700 border-blue-700 text-white'
                                        : isAnswered
                                        ? 'bg-blue-50 border-blue-200 text-blue-700'
                                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                    }`}
                                  >
                                    Q{idx + 1}
                                  </button>
                                );
                              })}
                            </div>

                            <h2 className="text-lg font-semibold text-slate-900 mb-4">
                              {currentQuestion.question}
                            </h2>

                            <div className="mb-6">
                              <label htmlFor="preview-answer-box" className="block text-sm font-semibold text-slate-900 mb-1.5">
                                Your Answer
                              </label>
                              <textarea
                                id="preview-answer-box"
                                rows={6}
                                value={interviewAnswers[currentQuestion.id] ?? ''}
                                onChange={(e) =>
                                  setInterviewAnswers((prev) => ({
                                    ...prev,
                                    [currentQuestion.id]: e.target.value,
                                  }))
                                }
                                placeholder="Write your explanation here, including relevant technical concepts and examples..."
                                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-md text-sm focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
                              />
                            </div>

                            <div className="flex items-center justify-between gap-3 flex-wrap pt-4 border-t border-slate-200">
                              <button
                                type="button"
                                disabled={currentQuestionIdx === 0}
                                onClick={() => setCurrentQuestionIdx((i) => Math.max(0, i - 1))}
                                className="px-4 py-2 rounded-md border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-45 disabled:cursor-not-allowed text-sm font-semibold text-slate-800 cursor-pointer"
                              >
                                Previous Question
                              </button>

                              <div className="flex flex-wrap gap-2.5">
                                {currentQuestionIdx < activeQuestions.length - 1 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setCurrentQuestionIdx((i) => Math.min(activeQuestions.length - 1, i + 1))
                                    }
                                    className="px-4 py-2 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
                                  >
                                    Next Question
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setReviewMode(true)}
                                  className={`px-4 py-2 rounded-md text-sm font-semibold cursor-pointer ${
                                    currentQuestionIdx === activeQuestions.length - 1
                                      ? 'bg-blue-700 hover:bg-blue-800 text-white'
                                      : 'border border-slate-200 bg-white hover:bg-slate-100 text-slate-800'
                                  }`}
                                >
                                  Review Answers
                                </button>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div>
                            <div className="flex items-center justify-between gap-4 pb-4 mb-5 border-b border-slate-200">
                              <span className="text-xs font-bold text-blue-700">Review Your Answers</span>
                              <span className="text-xs text-slate-500">{activeCategory}</span>
                            </div>

                            <div className="space-y-4 mb-6">
                              {activeQuestions.map((q, idx) => {
                                const ans = (interviewAnswers[q.id] ?? '').trim();
                                return (
                                  <article key={q.id} className="border border-slate-200 rounded-lg p-4 bg-slate-50/70">
                                    <div className="flex items-center justify-between gap-3 mb-2">
                                      <span className="text-xs font-bold text-blue-700">Question 0{idx + 1}</span>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setReviewMode(false);
                                          setCurrentQuestionIdx(idx);
                                        }}
                                        className="px-3 py-1 rounded border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer"
                                      >
                                        Edit Answer
                                      </button>
                                    </div>
                                    <h3 className="text-sm font-semibold text-slate-900 mb-1.5">{q.question}</h3>
                                    <p className="text-xs text-slate-600 whitespace-pre-wrap">
                                      {ans || 'No answer entered yet.'}
                                    </p>
                                  </article>
                                );
                              })}
                            </div>

                            <div className="flex items-center justify-between gap-3 flex-wrap pt-4 border-t border-slate-200">
                              <button
                                type="button"
                                onClick={() => setReviewMode(false)}
                                className="px-4 py-2 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-sm font-semibold text-slate-800 cursor-pointer"
                              >
                                Back to Questions
                              </button>
                              <button
                                type="submit"
                                className="px-5 py-2 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
                              >
                                Submit Interview
                              </button>
                            </div>
                          </div>
                        )}
                      </form>
                    </section>
                  </>
                )}
              </>
            )}

            {route === '/interview-result' && activeResult && (
              <>
                <section className="bg-white border border-slate-200 rounded-lg px-7 py-6 flex items-center justify-between gap-5 flex-wrap mb-6 shadow-xs">
                  <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 mb-1">
                      {activeResult.topic} Result
                    </h1>
                    <p className="text-sm text-slate-600">{activeResult.overallMessage}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/dashboard')}
                    className="px-4 py-2.5 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
                  >
                    Return to Dashboard
                  </button>
                </section>

                <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
                  <article className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs">
                    <p className="text-xs font-semibold text-slate-500 mb-2">Interview Category</p>
                    <p className="text-lg font-bold text-slate-900 mb-1">{activeResult.topic}</p>
                    <p className="text-xs text-slate-500 tabular-nums">{activeResult.createdAt}</p>
                  </article>
                  <article className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs">
                    <p className="text-xs font-semibold text-slate-500 mb-2">Total Questions</p>
                    <p className="text-3xl font-bold text-slate-900 tabular-nums mb-1">{activeResult.totalQuestions}</p>
                    <p className="text-xs text-slate-500">Placement questions attempted</p>
                  </article>
                  <article className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs">
                    <p className="text-xs font-semibold text-slate-500 mb-2">Correctness Score</p>
                    <p className="text-3xl font-bold text-slate-900 tabular-nums mb-1">
                      {activeResult.totalScore} / {activeResult.maxTotalScore}
                    </p>
                    <p className="text-xs text-slate-500">Based on keyword coverage</p>
                  </article>
                  <article className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs">
                    <p className="text-xs font-semibold text-slate-500 mb-2">Percentage</p>
                    <p className="text-3xl font-bold text-slate-900 tabular-nums mb-1">{activeResult.score}%</p>
                    <p className="text-xs text-slate-500">Saved to your dashboard</p>
                  </article>
                </section>

                <p className="bg-slate-100 border border-slate-200 rounded-md px-4 py-3 text-xs text-slate-600 mb-7">
                  Evaluation Method: Scores are generated using basic keyword matching against expected placement concepts (not an external AI model).
                </p>

                <section className="mb-7">
                  <div className="mb-4">
                    <h2 className="text-lg font-bold text-slate-900">Individual Question Feedback</h2>
                    <p className="text-sm text-slate-600">
                      Review how your answers matched expected concepts for each question.
                    </p>
                  </div>

                  <div className="space-y-4">
                    {activeResult.questionResults.map((item, idx) => (
                      <article key={item.id} className="bg-white border border-slate-200 rounded-lg p-6 shadow-xs">
                        <div className="flex items-center justify-between gap-3 flex-wrap mb-2.5">
                          <span className="text-xs font-bold text-blue-700">Question 0{idx + 1}</span>
                          <span
                            className={`text-xs font-semibold px-2.5 py-1 rounded ${
                              item.feedback === 'Good answer'
                                ? 'bg-green-50 text-green-800 border border-green-200'
                                : item.feedback === 'Partially correct'
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : 'bg-red-50 text-red-800 border border-red-200'
                            }`}
                          >
                            {item.feedback} &middot; {item.score}/{item.maxMarks}
                          </span>
                        </div>
                        <h3 className="text-base font-semibold text-slate-900 mb-3">{item.question}</h3>
                        <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 mb-2.5">
                          <p className="text-xs font-semibold text-slate-500 mb-1">Your Submitted Answer</p>
                          <p className="text-sm text-slate-700 whitespace-pre-wrap">
                            {item.answer || 'No answer provided.'}
                          </p>
                        </div>
                        <p className="text-xs text-slate-500 mb-2">{item.feedbackDetail}</p>
                        <div className="space-y-1 text-xs text-slate-600">
                          {item.matchedKeywords.length > 0 && (
                            <p>
                              <strong className="text-slate-900">Matched concepts:</strong>{' '}
                              {item.matchedKeywords.join(', ')}
                            </p>
                          )}
                          {item.missingKeywords.length > 0 && (
                            <p>
                              <strong className="text-slate-900">Suggested concepts to review:</strong>{' '}
                              {item.missingKeywords.join(', ')}
                            </p>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                </section>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('/dashboard')}
                    className="px-4 py-2.5 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
                  >
                    Return to Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/mock-interview')}
                    className="px-4 py-2.5 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-sm font-semibold text-slate-800 cursor-pointer"
                  >
                    Take Another Mock Interview
                  </button>
                </div>
              </>
            )}

            {route === '/resume-analysis' && (
              <>
                <section className="bg-white border border-slate-200 rounded-lg px-7 py-6 flex items-center justify-between gap-5 flex-wrap mb-6 shadow-xs">
                  <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 mb-1">Resume Analysis</h1>
                    <p className="text-sm text-slate-600">
                      Upload a text-based PDF resume (up to 5 MB) to evaluate core placement sections and detected technical skills.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/dashboard')}
                    className="px-4 py-2.5 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-sm font-semibold text-slate-800 cursor-pointer"
                  >
                    Back to Dashboard
                  </button>
                </section>

                <div className="grid lg:grid-cols-[1.05fr_0.95fr] gap-6 items-start mb-8">
                  <section className="bg-white border border-slate-200 rounded-xl p-7 shadow-xs">
                    <h2 className="text-lg font-semibold text-slate-900 mb-1">Upload PDF Resume</h2>
                    <p className="text-sm text-slate-600 mb-5">
                      Only standard PDF (.pdf) documents up to 5 MB are accepted. Scanned image-only PDFs are not supported (OCR is not included).
                    </p>

                    <form onSubmit={handleResumeUpload} className="space-y-4">
                      <div>
                        <label htmlFor="preview-resume-file" className="block text-sm font-semibold text-slate-900 mb-1.5">
                          Select Resume File (.pdf)
                        </label>
                        <div className="border border-dashed border-blue-300 bg-blue-50/40 rounded-lg p-5">
                          <input
                            id="preview-resume-file"
                            type="file"
                            accept=".pdf,application/pdf"
                            onChange={(e) => setSelectedResumeFile(e.target.files?.[0] ?? null)}
                            className="w-full text-sm text-slate-700 cursor-pointer"
                          />
                          <p className="text-xs text-slate-500 mt-2">
                            {selectedResumeFile
                              ? `${selectedResumeFile.name} (${Math.max(1, Math.round(selectedResumeFile.size / 1024))} KB)`
                              : 'No file selected · Maximum size: 5 MB'}
                          </p>
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="w-full py-2.5 px-5 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
                      >
                        Analyze Resume
                      </button>
                    </form>

                    <p className="mt-5 p-3.5 rounded-md bg-slate-100 border border-slate-200 text-xs text-slate-600">
                      Disclaimer: This is a rule-based academic resume analyzer built for college placement practice. Scores do not represent a certified commercial ATS or advanced AI evaluation.
                    </p>
                  </section>

                  <section className="bg-white border border-slate-200 rounded-xl p-7 shadow-xs">
                    <h2 className="text-lg font-semibold text-slate-900 mb-1">100-Mark Scoring Breakdown</h2>
                    <p className="text-sm text-slate-600 mb-4">
                      Scores are calculated transparently using rule-based checks across 7 areas:
                    </p>
                    <div className="divide-y divide-slate-200 text-sm">
                      {[
                        ['Contact Information', '10 marks'],
                        ['Education', '15 marks'],
                        ['Technical Skills', '20 marks'],
                        ['Projects', '20 marks'],
                        ['Work Experience', '15 marks'],
                        ['Certifications', '10 marks'],
                        ['Readability & Completeness', '10 marks'],
                      ].map(([label, marks]) => (
                        <div key={label} className="py-3 flex justify-between gap-4">
                          <span className="font-semibold text-slate-600">{label}</span>
                          <span className="font-medium text-slate-900 tabular-nums">{marks}</span>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>

                <section>
                  <div className="mb-4">
                    <h2 className="text-lg font-bold text-slate-900">Your Resume Analysis History</h2>
                    <p className="text-sm text-slate-600">Previously analyzed resumes saved strictly for your account.</p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-xs">
                    {userResumes.length > 0 ? (
                      <ul className="divide-y divide-slate-200">
                        {userResumes.map((item) => (
                          <li key={item.id} className="px-6 py-4 flex items-center justify-between gap-4">
                            <div>
                              <p className="text-sm font-semibold text-slate-900">{item.fileName}</p>
                              <p className="text-xs text-slate-600 tabular-nums">
                                Score: {item.score} / 100 &middot; {item.createdAt}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveResumeId(item.id);
                                setRoute('/resume-result');
                              }}
                              className="px-3.5 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer"
                            >
                              View Report
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="px-6 py-7">
                        <p className="text-sm font-semibold text-slate-900 mb-1">No resumes analyzed yet</p>
                        <p className="text-sm text-slate-600">
                          Upload your first PDF resume above to receive section checks, detected technical skills, and improvement suggestions.
                        </p>
                      </div>
                    )}
                  </div>
                </section>
              </>
            )}

            {route === '/resume-result' && activeResume && (
              <>
                <section className="bg-white border border-slate-200 rounded-lg px-7 py-6 flex items-center justify-between gap-5 flex-wrap mb-6 shadow-xs">
                  <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 mb-1">
                      {activeResume.fileName}
                    </h1>
                    <p className="text-sm text-slate-600">{activeResume.summaryMessage}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/dashboard')}
                    className="px-4 py-2.5 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
                  >
                    Return to Dashboard
                  </button>
                </section>

                <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
                  <article className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs">
                    <p className="text-xs font-semibold text-slate-500 mb-2">Uploaded Resume</p>
                    <p className="text-base font-bold text-slate-900 mb-1 truncate">{activeResume.fileName}</p>
                    <p className="text-xs text-slate-500 tabular-nums">Analyzed: {activeResume.createdAt}</p>
                  </article>
                  <article className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs">
                    <p className="text-xs font-semibold text-slate-500 mb-2">Resume Score</p>
                    <p className="text-3xl font-bold text-slate-900 tabular-nums mb-1">{activeResume.score} / 100</p>
                    <p className="text-xs text-slate-500">Rule-based section &amp; skill score</p>
                  </article>
                  <article className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs">
                    <p className="text-xs font-semibold text-slate-500 mb-2">Detected Skills</p>
                    <p className="text-3xl font-bold text-slate-900 tabular-nums mb-1">
                      {activeResume.detectedSkills.length}
                    </p>
                    <p className="text-xs text-slate-500">Technical keywords matched</p>
                  </article>
                  <article className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs">
                    <p className="text-xs font-semibold text-slate-500 mb-2">Sections Found</p>
                    <p className="text-3xl font-bold text-slate-900 tabular-nums mb-1">
                      {activeResume.presentSections.length} / 6
                    </p>
                    <p className="text-xs text-slate-500">Core resume sections detected</p>
                  </article>
                </section>

                <p className="bg-slate-100 border border-slate-200 rounded-md px-4 py-3 text-xs text-slate-600 mb-7">
                  Evaluation Method: This report is generated by a rule-based academic resume analyzer. It is not a certified commercial ATS or external AI evaluation service.
                </p>

                <div className="grid lg:grid-cols-2 gap-6 items-start mb-7">
                  <section className="bg-white border border-slate-200 rounded-xl p-7 shadow-xs space-y-4">
                    <div>
                      <h2 className="text-lg font-semibold text-slate-900 mb-1">Detected Skills &amp; Sections</h2>
                      <p className="text-sm text-slate-600">Keywords and section headings identified from extracted PDF text.</p>
                    </div>
                    <div className="pt-2 border-t border-slate-200">
                      <p className="text-xs font-semibold text-slate-500 mb-1">Detected Technical Skills</p>
                      <p className="text-sm font-semibold text-blue-700">
                        {activeResume.detectedSkills.length > 0
                          ? activeResume.detectedSkills.join(' · ')
                          : 'No common technical skills from our placement checklist were detected.'}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-slate-200">
                      <p className="text-xs font-semibold text-slate-500 mb-1.5">Present Sections</p>
                      {activeResume.presentSections.length > 0 ? (
                        <ul className="space-y-1 text-sm font-medium text-green-800">
                          {activeResume.presentSections.map((sec) => (
                            <li key={sec}>{sec}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-slate-600">No standard resume sections were detected.</p>
                      )}
                    </div>
                    <div className="pt-3 border-t border-slate-200">
                      <p className="text-xs font-semibold text-slate-500 mb-1.5">Missing Sections</p>
                      {activeResume.missingSections.length > 0 ? (
                        <ul className="space-y-1 text-sm font-medium text-red-700">
                          {activeResume.missingSections.map((sec) => (
                            <li key={sec}>{sec}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-slate-600">All 6 core placement sections were detected in your resume.</p>
                      )}
                    </div>
                  </section>

                  <section className="bg-white border border-slate-200 rounded-xl p-7 shadow-xs">
                    <h2 className="text-lg font-semibold text-slate-900 mb-1">Section Score Breakdown</h2>
                    <p className="text-sm text-slate-600 mb-4">
                      How your {activeResume.score}/100 score was calculated across each criterion.
                    </p>
                    <div className="divide-y divide-slate-200 text-sm">
                      {activeResume.scoreBreakdown.map((item) => (
                        <div key={item.section} className="py-3 flex justify-between gap-4">
                          <span className="font-semibold text-slate-600">{item.section}</span>
                          <span className="font-medium text-slate-900 tabular-nums">
                            {item.score} / {item.maxMarks}
                          </span>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>

                <section className="mb-7">
                  <div className="mb-4">
                    <h2 className="text-lg font-bold text-slate-900">Improvement Suggestions</h2>
                    <p className="text-sm text-slate-600">Actionable recommendations to strengthen your resume.</p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-xs">
                    <ul className="divide-y divide-slate-200">
                      {activeResume.suggestions.map((tip, idx) => (
                        <li key={idx} className="px-6 py-4 text-sm text-slate-700">
                          {idx + 1}. {tip}
                        </li>
                      ))}
                    </ul>
                  </div>
                </section>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('/dashboard')}
                    className="px-4 py-2.5 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
                  >
                    Return to Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/resume-analysis')}
                    className="px-4 py-2.5 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-sm font-semibold text-slate-800 cursor-pointer"
                  >
                    Upload Another Resume
                  </button>
                </div>
              </>
            )}
          </main>

          <footer className="bg-white border-t border-slate-200 px-8 py-4 text-xs text-slate-500 flex justify-between gap-3 flex-wrap">
            <span>AyuMeet &ndash; Prepare Today. Perform Tomorrow.</span>
            <span>&copy; 2026 AyuMeet</span>
          </footer>
        </div>
      </div>
    );
  }

  // Public Layout (Home, Signup, Login)
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="max-w-[1160px] mx-auto px-6 min-h-[68px] flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-xl font-bold tracking-tight text-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            AyuMeet
          </button>

          <nav className="hidden md:flex items-center gap-7" aria-label="Main navigation">
            <button
              type="button"
              onClick={() => navigate('/')}
              className={`text-[15px] font-medium whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors cursor-pointer ${
                route === '/' ? 'text-blue-700 border-blue-700' : 'text-slate-600 border-transparent hover:text-blue-700'
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="text-[15px] font-medium text-slate-600 hover:text-blue-700 whitespace-nowrap shrink-0 py-1.5 border-b-2 border-transparent cursor-pointer"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('about')}
              className="text-[15px] font-medium text-slate-600 hover:text-blue-700 whitespace-nowrap shrink-0 py-1.5 border-b-2 border-transparent cursor-pointer"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('contact')}
              className="text-[15px] font-medium text-slate-600 hover:text-blue-700 whitespace-nowrap shrink-0 py-1.5 border-b-2 border-transparent cursor-pointer"
            >
              Contact
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            {currentUser ? (
              <>
                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className="px-3.5 py-2 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-sm font-semibold text-slate-800 cursor-pointer"
                >
                  Dashboard
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-3.5 py-2 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="px-3.5 py-2 rounded-md text-slate-600 hover:text-blue-700 hover:bg-blue-50 text-sm font-semibold cursor-pointer"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/signup')}
                  className="px-3.5 py-2 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
                >
                  Sign Up
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden p-2 rounded-md border border-slate-200 text-slate-700"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 px-6 py-3 flex flex-col gap-2 bg-white">
            <button type="button" onClick={() => navigate('/')} className="text-left py-1.5 text-sm font-medium text-slate-700">
              Home
            </button>
            <button type="button" onClick={() => scrollToSection('features')} className="text-left py-1.5 text-sm font-medium text-slate-700">
              Features
            </button>
            <button type="button" onClick={() => scrollToSection('about')} className="text-left py-1.5 text-sm font-medium text-slate-700">
              About
            </button>
            <button type="button" onClick={() => scrollToSection('contact')} className="text-left py-1.5 text-sm font-medium text-slate-700">
              Contact
            </button>
          </div>
        )}
      </header>

      {renderFlash(true)}

      <main className="flex-1">
        {route === '/' && (
          <>
            <section className="bg-white border-b border-slate-200 py-16">
              <div className="max-w-[1160px] mx-auto px-6 grid lg:grid-cols-[1.05fr_0.95fr] gap-12 items-center">
                <div>
                  <p className="text-sm font-semibold text-blue-700 mb-3">Prepare Today. Perform Tomorrow.</p>
                  <h1 className="text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-[1.15] mb-4 text-balance">
                    Prepare Smarter for Your Next Interview
                  </h1>
                  <p className="text-lg text-slate-600 max-w-[54ch] mb-7">
                    AyuMeet is a structured interview preparation platform built for students and job seekers to practice technical concepts, analyze resumes, and track readiness in one focused workspace.
                  </p>

                  <div className="flex flex-wrap items-center gap-3.5">
                    <button
                      type="button"
                      onClick={() => navigate(currentUser ? '/dashboard' : '/signup')}
                      className="px-5 py-2.5 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-[15px] font-semibold cursor-pointer"
                    >
                      {currentUser ? 'Go to Dashboard' : 'Get Started'}
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollToSection('features')}
                      className="px-5 py-2.5 rounded-md bg-white border border-slate-200 hover:bg-slate-100 text-slate-900 text-[15px] font-semibold cursor-pointer"
                    >
                      Explore Features
                    </button>
                  </div>

                  <div className="mt-6 flex flex-wrap gap-2.5 text-sm text-slate-500">
                    <span>Structured Practice</span>
                    <span aria-hidden="true">&middot;</span>
                    <span>Mock Interviews</span>
                    <span aria-hidden="true">&middot;</span>
                    <span>Resume Feedback</span>
                  </div>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-100 shadow-sm">
                  <img
                    src="/src/assets/images/ayumeet_hero_prep_1797175808104.jpg"
                    alt="Student preparing for a technical interview at a clean desk"
                    referrerPolicy="no-referrer"
                    className="w-full aspect-video object-cover"
                  />
                  <div className="px-4 py-3.5 bg-white border-t border-slate-200 text-sm text-slate-600">
                    Focused preparation environment for campus placements, technical rounds, and HR interviews.
                  </div>
                </div>
              </div>
            </section>

            <section id="features" className="py-16">
              <div className="max-w-[1160px] mx-auto px-6">
                <div className="max-w-2xl mb-9">
                  <h2 className="text-3xl font-bold tracking-tight text-slate-900 mb-2">Platform Features</h2>
                  <p className="text-slate-600">
                    Four core modules designed to guide you from initial topic review to interview-day confidence.
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  <article className="bg-white border border-slate-200 rounded-lg p-6 shadow-xs">
                    <p className="text-xs font-bold text-blue-700 mb-2">01. Core Concepts</p>
                    <h3 className="text-lg font-semibold text-slate-900 mb-2">AI Interview Preparation</h3>
                    <p className="text-sm text-slate-600">
                      Study topic-based technical and behavioral questions tailored for programming, database, and software engineering roles.
                    </p>
                  </article>

                  <article className="bg-white border border-slate-200 rounded-lg p-6 shadow-xs">
                    <p className="text-xs font-bold text-blue-700 mb-2">02. Practice Mode</p>
                    <h3 className="text-lg font-semibold text-slate-900 mb-2">Mock Interview</h3>
                    <p className="text-sm text-slate-600">
                      Simulate realistic interview rounds and review structured responses before facing campus recruiters.
                    </p>
                  </article>

                  <article className="bg-white border border-slate-200 rounded-lg p-6 shadow-xs">
                    <p className="text-xs font-bold text-blue-700 mb-2">03. Document Check</p>
                    <h3 className="text-lg font-semibold text-slate-900 mb-2">Resume Analysis</h3>
                    <p className="text-sm text-slate-600">
                      Evaluate your resume structure, project descriptions, and technical keywords to identify clear improvements.
                    </p>
                  </article>

                  <article className="bg-white border border-slate-200 rounded-lg p-6 shadow-xs">
                    <p className="text-xs font-bold text-blue-700 mb-2">04. Progress Review</p>
                    <h3 className="text-lg font-semibold text-slate-900 mb-2">Performance Tracking</h3>
                    <p className="text-sm text-slate-600">
                      Keep track of completed sessions, reviewed topics, and steady readiness milestones from your student dashboard.
                    </p>
                  </article>
                </div>
              </div>
            </section>

            <section id="about" className="py-16 bg-white border-y border-slate-200">
              <div className="max-w-[1160px] mx-auto px-6 grid lg:grid-cols-[1.1fr_0.9fr] gap-10 items-start">
                <div>
                  <h2 className="text-3xl font-bold tracking-tight text-slate-900 mb-3">About AyuMeet</h2>
                  <p className="text-slate-600 mb-4">
                    Built as an academic full-stack platform for BCA and B.Tech students, AyuMeet brings interview preparation tools together in a straightforward, distraction-free interface.
                  </p>
                  <p className="text-sm text-slate-600">
                    Instead of scattering notes across spreadsheets and disconnected sites, students can create a personal account, manage their profile securely, and prepare consistently—living by our motto: <strong>Prepare Today. Perform Tomorrow.</strong>
                  </p>
                </div>

                <div className="grid gap-4">
                  <article className="bg-white border border-slate-200 rounded-lg p-6 shadow-xs">
                    <h3 className="text-lg font-semibold text-slate-900 mb-1.5">Student-Centered Workflow</h3>
                    <p className="text-sm text-slate-600">
                      Simple account registration, secure password hashing, and an organized dashboard tailored for placement preparation.
                    </p>
                  </article>
                  <article className="bg-white border border-slate-200 rounded-lg p-6 shadow-xs">
                    <h3 className="text-lg font-semibold text-slate-900 mb-1.5">Built on Proven Foundations</h3>
                    <p className="text-sm text-slate-600">
                      Powered by Python, Flask, and SQLite so data remains lightweight, transparent, and easy to maintain.
                    </p>
                  </article>
                </div>
              </div>
            </section>

            <section id="contact" className="py-16 bg-slate-100 border-t border-slate-200">
              <div className="max-w-[1160px] mx-auto px-6 grid lg:grid-cols-[1.15fr_0.85fr] gap-8 items-center">
                <div>
                  <h2 className="text-3xl font-bold tracking-tight text-slate-900 mb-2">Contact &amp; Support</h2>
                  <p className="text-slate-600 mb-5">
                    Have questions about AyuMeet or campus placement preparation modules? Reach out using the academic project support details.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    {currentUser ? (
                      <button
                        type="button"
                        onClick={() => navigate('/dashboard')}
                        className="px-5 py-2.5 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
                      >
                        Open Your Dashboard
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => navigate('/signup')}
                          className="px-5 py-2.5 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
                        >
                          Create Free Account
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate('/login')}
                          className="px-5 py-2.5 rounded-md bg-white border border-slate-200 hover:bg-slate-50 text-slate-900 text-sm font-semibold cursor-pointer"
                        >
                          Member Login
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-xs">
                  <div className="divide-y divide-slate-200 text-sm">
                    <div className="py-3 flex justify-between gap-4">
                      <span className="font-semibold text-slate-500">Project Name</span>
                      <span className="font-medium text-slate-900">AyuMeet</span>
                    </div>
                    <div className="py-3 flex justify-between gap-4">
                      <span className="font-semibold text-slate-500">Tagline</span>
                      <span className="font-medium text-slate-900">Prepare Today. Perform Tomorrow.</span>
                    </div>
                    <div className="py-3 flex justify-between gap-4">
                      <span className="font-semibold text-slate-500">Support Email</span>
                      <span className="font-medium text-slate-900">support@ayumeet.edu</span>
                    </div>
                    <div className="py-3 flex justify-between gap-4">
                      <span className="font-semibold text-slate-500">Availability</span>
                      <span className="font-medium text-slate-900">Mon – Sat, 9:00 AM – 6:00 PM</span>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        {route === '/signup' && (
          <section className="py-14 px-6">
            <div className="max-w-[460px] mx-auto bg-white border border-slate-200 rounded-xl p-8 shadow-sm">
              <div className="mb-6">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 mb-1.5">Create your AyuMeet account</h1>
                <p className="text-sm text-slate-600">
                  Prepare Today. Perform Tomorrow. Register to begin your interview preparation.
                </p>
              </div>

              <form onSubmit={handleSignup} className="space-y-4">
                <div>
                  <label htmlFor="preview-name" className="block text-sm font-semibold text-slate-900 mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="preview-name"
                    type="text"
                    value={signupName}
                    onChange={(e) => setSignupName(e.target.value)}
                    placeholder="e.g., Aarav Sharma"
                    required
                    minLength={2}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-md text-sm focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
                  />
                </div>

                <div>
                  <label htmlFor="preview-email" className="block text-sm font-semibold text-slate-900 mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="preview-email"
                    type="email"
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    placeholder="student@college.edu"
                    required
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-md text-sm focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
                  />
                </div>

                <div>
                  <label htmlFor="preview-password" className="block text-sm font-semibold text-slate-900 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="preview-password"
                      type={showSignupPass ? 'text' : 'password'}
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      required
                      minLength={8}
                      className="w-full px-3.5 py-2.5 pr-11 border border-slate-200 rounded-md text-sm focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignupPass((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-blue-700 p-1 cursor-pointer"
                      aria-label="Toggle password visibility"
                    >
                      {showSignupPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="preview-confirm" className="block text-sm font-semibold text-slate-900 mb-1.5">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <input
                      id="preview-confirm"
                      type={showSignupConfirm ? 'text' : 'password'}
                      value={signupConfirm}
                      onChange={(e) => setSignupConfirm(e.target.value)}
                      placeholder="Re-enter your password"
                      required
                      minLength={8}
                      className="w-full px-3.5 py-2.5 pr-11 border border-slate-200 rounded-md text-sm focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignupConfirm((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-blue-700 p-1 cursor-pointer"
                      aria-label="Toggle confirm password visibility"
                    >
                      {showSignupConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-5 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
                >
                  Create Account
                </button>
              </form>

              <div className="mt-5 pt-4 border-t border-slate-200 text-center text-sm text-slate-600">
                Already have an account?{' '}
                <button type="button" onClick={() => navigate('/login')} className="text-blue-700 font-semibold hover:underline cursor-pointer">
                  Login here
                </button>
              </div>
            </div>
          </section>
        )}

        {route === '/login' && (
          <section className="py-14 px-6">
            <div className="max-w-[460px] mx-auto bg-white border border-slate-200 rounded-xl p-8 shadow-sm">
              <div className="mb-6">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 mb-1.5">Login to AyuMeet</h1>
                <p className="text-sm text-slate-600">Enter your registered email and password to access your dashboard.</p>
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label htmlFor="preview-login-email" className="block text-sm font-semibold text-slate-900 mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="preview-login-email"
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="student@college.edu"
                    required
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-md text-sm focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
                  />
                </div>

                <div>
                  <label htmlFor="preview-login-password" className="block text-sm font-semibold text-slate-900 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="preview-login-password"
                      type={showLoginPass ? 'text' : 'password'}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter your password"
                      required
                      className="w-full px-3.5 py-2.5 pr-11 border border-slate-200 rounded-md text-sm focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPass((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-blue-700 p-1 cursor-pointer"
                      aria-label="Toggle password visibility"
                    >
                      {showLoginPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-5 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
                >
                  Login
                </button>
              </form>

              <div className="mt-5 pt-4 border-t border-slate-200 text-center text-sm text-slate-600">
                Don&apos;t have an account?{' '}
                <button type="button" onClick={() => navigate('/signup')} className="text-blue-700 font-semibold hover:underline cursor-pointer">
                  Create one now
                </button>
              </div>
            </div>
          </section>
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 py-6 mt-auto">
        <div className="max-w-[1160px] mx-auto px-6 flex items-center justify-between gap-4 flex-wrap text-sm text-slate-500">
          <p>
            <span className="font-semibold text-slate-900">AyuMeet</span> &ndash; Prepare Today. Perform Tomorrow. &copy; 2026 AyuMeet. All rights reserved.
          </p>
          <div className="flex items-center gap-5">
            <button type="button" onClick={() => navigate('/')} className="hover:text-blue-700 cursor-pointer">
              Home
            </button>
            <button type="button" onClick={() => scrollToSection('features')} className="hover:text-blue-700 cursor-pointer">
              Features
            </button>
            <button type="button" onClick={() => scrollToSection('about')} className="hover:text-blue-700 cursor-pointer">
              About
            </button>
            {currentUser ? (
              <>
                <button type="button" onClick={() => navigate('/dashboard')} className="hover:text-blue-700 cursor-pointer">
                  Dashboard
                </button>
                <button type="button" onClick={handleLogout} className="hover:text-blue-700 cursor-pointer">
                  Logout
                </button>
              </>
            ) : (
              <>
                <button type="button" onClick={() => navigate('/login')} className="hover:text-blue-700 cursor-pointer">
                  Login
                </button>
                <button type="button" onClick={() => navigate('/signup')} className="hover:text-blue-700 cursor-pointer">
                  Sign Up
                </button>
              </>
            )}
            <a
              href="/AyuMeet.zip"
              download="AyuMeet.zip"
              className="text-blue-700 font-semibold hover:underline cursor-pointer"
            >
              Download Source ZIP
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
