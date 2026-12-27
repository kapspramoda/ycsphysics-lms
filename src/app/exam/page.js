"use client";
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Laptop,
  Timer,
  Rocket,
  FileText,
  ListChecks,
  AlertTriangle,
  Trophy,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  ArrowRight,
  Send,
  Lock,
  Inbox,
  SearchCheck,
} from 'lucide-react';
import StudentShell, { useStudentUI } from '@/components/student/StudentShell';
import { siteConfig, activeTheme } from '@/config/siteConfig';

const EXAM_DURATION_SECONDS = 600; // 10 minutes

const TEXT = {
  si: {
    pageTitle: 'Online විභාගය',
    disabledTitle: 'Online විභාග පහසුකම දැනට අක්‍රිය කර ඇත.',
    loading: 'විභාගය පූරණය වෙමින් පවතී...',
    errLoad: 'ප්‍රශ්න ලබාගැනීමේදී දෝෂයක් මතු විය.',
    errNetwork: 'තාක්ෂණික දෝෂයක් මතු විය. නැවත උත්සාහ කරන්න.',
    errSubmit: 'පිළිතුරු පරීක්ෂා කිරීමේදී දෝෂයක් මතු විය.',
    errSubmitConn: 'සම්බන්ධතා දෝෂයකි. කරුණාකර නැවත Submit කරන්න.',
    noExamsTitle: 'දැනට Online විභාග කිසිවක් නොමැත.',
    noExamsSub: 'පසුව නැවත පරීක්ෂා කරන්න.',
    readyTitle: 'විභාගය සඳහා සූදානම්ද?',
    selectPaper: 'ප්‍රශ්න පත්‍රය තෝරන්න:',
    questionsUnit: 'ප්‍රශ්න',
    paperLabel: 'ප්‍රශ්න පත්‍රය:',
    countLabel: 'ප්‍රශ්න ගණන:',
    timeLabel: 'ලබා දී ඇති කාලය:',
    timeValue: 'විනාඩි 10 යි',
    refreshWarn: 'විභාගය අතරතුර පිටුව Refresh කිරීමෙන් වළකින්න.',
    startBtn: 'විභාගය ආරම්භ කරන්න',
    finishedTitle: 'විභාගය අවසන්!',
    savedDesc: 'ඔබේ පිළිතුරු පත්‍රය සාර්ථකව පරීක්ෂා කර ලකුණු සටහන් කරන ලදී.',
    previewDesc: 'ඔබේ පිළිතුරු පත්‍රය පරීක්ෂා කරන ලදී. (Preview Mode — ලකුණු සුරැකී නැත.)',
    scoreLabel: 'ලකුණු',
    percentLabel: 'ප්‍රතිශතය',
    viewProgressBtn: 'ප්‍රගති වාර්තාව බලන්න',
    backToExamBtn: 'ආපසු විභාග තිරයට',
    reviewTitle: 'පිළිතුරු සමාලෝචනය',
    yourAnswer: 'ඔබේ පිළිතුර :',
    unanswered: 'පිළිතුරු දී නැත',
    correctAnswer: 'නිවැරදි පිළිතුර :',
    questionPrefix: 'ප්‍රශ්නය',
    prevBtn: 'පෙර ප්‍රශ්නය',
    nextBtn: 'ඊළඟ ප්‍රශ්නය',
    submitting: 'පරීක්ෂා කරමින්...',
    submitBtn: 'පිළිතුරු යවන්න',
    questionList: 'ප්‍රශ්න ලැයිස්තුව',
    answered: 'පිළිතුරු දුන්',
    notAnswered: 'පිළිතුරු නොදුන්',
    submitNow: 'දැන්ම Submit කරන්න',
  },
  en: {
    pageTitle: 'Online Exam',
    disabledTitle: 'Online exams are currently disabled.',
    loading: 'Loading exam...',
    errLoad: 'Failed to load questions.',
    errNetwork: 'A network error occurred. Please try again.',
    errSubmit: 'Failed to grade your answers.',
    errSubmitConn: 'Connection error. Please try submitting again.',
    noExamsTitle: 'No Online Exams Available',
    noExamsSub: 'Please check back later.',
    readyTitle: 'Ready to Start the Exam?',
    selectPaper: 'Select Question Paper:',
    questionsUnit: 'Questions',
    paperLabel: 'Question Paper:',
    countLabel: 'Total Questions:',
    timeLabel: 'Time Allowed:',
    timeValue: '10 Minutes',
    refreshWarn: 'Do not refresh or close this tab during the exam.',
    startBtn: 'Start Exam',
    finishedTitle: 'Exam Completed!',
    savedDesc: 'Your answers have been graded and your score has been saved.',
    previewDesc: 'Your answers have been graded. (Preview Mode — score not saved.)',
    scoreLabel: 'Score',
    percentLabel: 'Percentage',
    viewProgressBtn: 'View Progress Report',
    backToExamBtn: 'Back to Exam Menu',
    reviewTitle: 'Answer Review',
    yourAnswer: 'Your Answer:',
    unanswered: 'Not Answered',
    correctAnswer: 'Correct Answer:',
    questionPrefix: 'Question',
    prevBtn: 'Previous',
    nextBtn: 'Next',
    submitting: 'Grading...',
    submitBtn: 'Submit Answers',
    questionList: 'Question Navigator',
    answered: 'Answered',
    notAnswered: 'Unanswered',
    submitNow: 'Submit Now',
  },
};

function ExamPageContent() {
  const router = useRouter();
  const { user, lang } = useStudentUI();
  const L = TEXT[lang === 'en' ? 'en' : 'si'];

  const [authError, setAuthError] = useState('');
  const [allQuestions, setAllQuestions] = useState([]);
  const [selectedPaperName, setSelectedPaperName] = useState('');
  const [examLoading, setExamLoading] = useState(true);

  const [examStarted, setExamStarted] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(EXAM_DURATION_SECONDS);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submitResult, setSubmitResult] = useState(null);

  const answersRef = useRef({});
  const submittingRef = useRef(false);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  const paperGroups = useMemo(() => {
    const groups = new Map();
    allQuestions.forEach((q) => {
      const name = String(q.paperName || 'Online MCQ Exam').trim() || 'Online MCQ Exam';
      if (!groups.has(name)) groups.set(name, []);
      groups.get(name).push(q);
    });
    return Array.from(groups.entries()).map(([name, items]) => ({ name, items }));
  }, [allQuestions]);

  const activeQuestions = useMemo(() => {
    if (!paperGroups.length) return [];
    const found = paperGroups.find((g) => g.name === selectedPaperName);
    return found ? found.items : paperGroups[0].items;
  }, [paperGroups, selectedPaperName]);

  const resultsByQuestionId = useMemo(() => {
    const map = new Map();
    if (Array.isArray(submitResult?.results)) {
      submitResult.results.forEach((item) => {
        map.set(String(item.questionId), item);
      });
    }
    return map;
  }, [submitResult]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    const loadQuestions = async () => {
      if (!siteConfig.features?.enableOnlineExams) {
        setExamLoading(false);
        return;
      }

      try {
        const qRes = await fetch('/api/questions', { cache: 'no-store' });
        if (qRes.status === 401) {
          if (!cancelled) router.replace('/');
          return;
        }
        const qData = await qRes.json().catch(() => ({}));
        if (!qRes.ok) {
          if (!cancelled) setAuthError(qData.message || L.errLoad);
          return;
        }

        const loaded = Array.isArray(qData.questions) ? qData.questions : [];
        if (!cancelled && loaded.length > 0) {
          setAllQuestions(loaded);
          const firstPaper = String(loaded[0].paperName || 'Online MCQ Exam').trim() || 'Online MCQ Exam';
          setSelectedPaperName(firstPaper);
        }
      } catch (error) {
        console.error('Exam load error:', error);
        if (!cancelled) setAuthError(L.errNetwork);
      } finally {
        if (!cancelled) setExamLoading(false);
      }
    };

    loadQuestions();
    return () => {
      cancelled = true;
    };
  }, [user, router, L.errLoad, L.errNetwork]);

  // Warn before closing/refreshing during active exam
  useEffect(() => {
    if (!examStarted || isSubmitted) return;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [examStarted, isSubmitted]);

  const handleSubmit = useCallback(async () => {
    if (submittingRef.current || isSubmitted || activeQuestions.length === 0) return;
    submittingRef.current = true;
    setIsSubmitting(true);
    setSubmitError('');

    const paperNameToSubmit =
      selectedPaperName || String(activeQuestions[0]?.paperName || 'Online MCQ Exam').trim();

    try {
      const res = await fetch('/api/exam/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paperName: paperNameToSubmit,
          answers: answersRef.current,
        }),
      });

      if (res.status === 401) {
        router.replace('/');
        return;
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || L.errSubmit);
      }

      setSubmitResult(data);
      setIsSubmitted(true);
    } catch (error) {
      console.error('Exam submit error:', error);
      setSubmitError(error.message || L.errSubmitConn);
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }, [activeQuestions, isSubmitted, router, selectedPaperName, L.errSubmit, L.errSubmitConn]);

  // Countdown Timer
  useEffect(() => {
    if (examLoading || activeQuestions.length === 0 || !examStarted || isSubmitted) return;

    if (timeLeft <= 0) {
      handleSubmit();
      return;
    }

    const timerId = setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timerId);
  }, [timeLeft, isSubmitted, examLoading, activeQuestions.length, examStarted, handleSubmit]);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleStartExam = () => {
    setAnswers({});
    answersRef.current = {};
    setCurrentQuestion(0);
    setTimeLeft(EXAM_DURATION_SECONDS);
    setSubmitError('');
    setSubmitResult(null);
    setIsSubmitted(false);
    setExamStarted(true);
  };

  const handleSelectAnswer = (optionIndex) => {
    if (isSubmitted || isSubmitting || !activeQuestions[currentQuestion]) return;
    const qId = String(activeQuestions[currentQuestion]._id);
    setAnswers((prev) => {
      const next = { ...prev, [qId]: optionIndex };
      answersRef.current = next;
      return next;
    });
  };

  const percentage = submitResult?.percentage ?? 0;
  const score = submitResult?.score ?? 0;
  const totalQuestions = submitResult?.total ?? activeQuestions.length;
  const cardBase = 'rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 shadow-sm';

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header + Live Timer */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
          <Laptop className={`w-6 h-6 ${activeTheme.primaryText}`} />
          {L.pageTitle}
        </h1>

        {examStarted && !isSubmitted && activeQuestions.length > 0 && (
          <div
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl font-mono text-lg font-extrabold border shadow-sm ${
              timeLeft < 60
                ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-500/30 animate-pulse'
                : 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-slate-200 dark:border-white/10'
            }`}
          >
            <Timer className="w-5 h-5" />
            {formatTime(timeLeft)}
          </div>
        )}
      </div>

      {/* Main Body */}
      {!siteConfig.features?.enableOnlineExams ? (
        <div className={`${cardBase} p-14 text-center`}>
          <Lock className="w-12 h-12 mx-auto mb-3 text-slate-300 dark:text-slate-700" />
          <h2 className="text-lg font-bold text-slate-800 dark:text-white">{L.disabledTitle}</h2>
        </div>
      ) : examLoading ? (
        <div className={`${cardBase} p-16 text-center flex flex-col items-center`}>
          <div
            className="w-10 h-10 border-4 border-slate-200 dark:border-slate-700 rounded-full animate-spin mb-4"
            style={{ borderTopColor: activeTheme.accentHex }}
          />
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">{L.loading}</p>
        </div>
      ) : authError ? (
        <div className="rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 p-8 text-center max-w-xl mx-auto">
          <p className="font-bold text-sm">{authError}</p>
        </div>
      ) : activeQuestions.length === 0 ? (
        <div className={`${cardBase} p-14 text-center`}>
          <Inbox className="w-12 h-12 mx-auto mb-3 text-slate-300 dark:text-slate-700" />
          <h2 className="text-lg font-bold text-slate-800 dark:text-white">{L.noExamsTitle}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{L.noExamsSub}</p>
        </div>
      ) : !examStarted ? (
        /* Start Screen */
        <div className={`${cardBase} p-6 sm:p-10 text-center max-w-2xl mx-auto`}>
          <div className={`w-14 h-14 mx-auto rounded-2xl flex items-center justify-center mb-4 ${activeTheme.primarySoftBg} ${activeTheme.primaryText}`}>
            <Rocket className="w-7 h-7" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mb-6">
            {L.readyTitle}
          </h2>

          {paperGroups.length > 1 && (
            <div className="mb-6 text-left">
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">
                {L.selectPaper}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {paperGroups.map((group) => {
                  const isSelected = selectedPaperName === group.name;
                  return (
                    <button
                      key={group.name}
                      type="button"
                      onClick={() => setSelectedPaperName(group.name)}
                      className={`p-3.5 rounded-xl border-2 text-left transition ${
                        isSelected
                          ? `${activeTheme.activeNav} border-transparent`
                          : 'bg-slate-50 dark:bg-slate-800/60 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-white/10 hover:border-slate-400'
                      }`}
                    >
                      <p className="font-bold text-sm truncate">{group.name}</p>
                      <p className={`text-xs mt-0.5 ${isSelected ? 'text-white/80' : 'text-slate-500 dark:text-slate-400'}`}>
                        {group.items.length} {L.questionsUnit}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="bg-slate-50 dark:bg-slate-800/50 p-5 rounded-2xl text-left mb-7 border border-slate-200/80 dark:border-white/10">
            <ul className="space-y-3 text-sm text-slate-700 dark:text-slate-200 font-medium">
              <li className="flex items-center gap-2.5">
                <FileText className={`w-4 h-4 shrink-0 ${activeTheme.primaryText}`} />
                {L.paperLabel} <strong className="text-slate-900 dark:text-white">{selectedPaperName}</strong>
              </li>
              <li className="flex items-center gap-2.5">
                <ListChecks className={`w-4 h-4 shrink-0 ${activeTheme.primaryText}`} />
                {L.countLabel} <strong className="text-slate-900 dark:text-white">{activeQuestions.length}</strong>
              </li>
              <li className="flex items-center gap-2.5">
                <Timer className={`w-4 h-4 shrink-0 ${activeTheme.primaryText}`} />
                {L.timeLabel} <strong className="text-slate-900 dark:text-white">{L.timeValue}</strong>
              </li>
              <li className="flex items-center gap-2.5 text-amber-700 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-500" />
                {L.refreshWarn}
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={handleStartExam}
            className={`text-white font-bold text-base px-9 py-3.5 rounded-2xl shadow-lg transition hover:opacity-95 w-full sm:w-auto ${activeTheme.primaryBg}`}
          >
            {L.startBtn}
          </button>
        </div>
      ) : isSubmitted ? (
        /* Result + Review Screen */
        <div className="space-y-6 max-w-4xl mx-auto">
          <div className={`${cardBase} p-6 sm:p-9 text-center border-t-4 border-t-emerald-500`}>
            <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3">
              <Trophy className="w-7 h-7" />
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mb-1.5">
              {L.finishedTitle}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
              {submitResult?.saved ? L.savedDesc : L.previewDesc}
            </p>

            <div className="flex flex-wrap justify-center gap-4 mb-7">
              <div className="bg-slate-50 dark:bg-slate-800/60 p-5 rounded-2xl w-40 border border-slate-200 dark:border-white/10">
                <p className="text-xs text-slate-500 dark:text-slate-400 font-bold mb-1">{L.scoreLabel}</p>
                <p className="text-3xl font-black text-slate-900 dark:text-white">
                  {score}/{totalQuestions}
                </p>
              </div>
              <div
                className={`p-5 rounded-2xl w-40 border ${
                  percentage >= 50
                    ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/30'
                    : 'bg-rose-50 dark:bg-rose-500/15 border-rose-200 dark:border-rose-500/30'
                }`}
              >
                <p className={`text-xs font-bold mb-1 ${percentage >= 50 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                  {L.percentLabel}
                </p>
                <p className={`text-3xl font-black ${percentage >= 50 ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}`}>
                  {percentage}%
                </p>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-3">
              {siteConfig.features?.enableMarks && (
                <button
                  type="button"
                  onClick={() => router.push('/dashboard/marks')}
                  className={`text-white px-6 py-2.5 rounded-xl text-sm font-bold shadow-sm transition ${activeTheme.primaryBg}`}
                >
                  {L.viewProgressBtn}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setExamStarted(false);
                  setIsSubmitted(false);
                  setSubmitResult(null);
                  setAnswers({});
                  answersRef.current = {};
                  setTimeLeft(EXAM_DURATION_SECONDS);
                }}
                className="px-6 py-2.5 rounded-xl text-sm font-bold border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
              >
                {L.backToExamBtn}
              </button>
            </div>
          </div>

          {/* Review Section */}
          <div className={`${cardBase} p-5 sm:p-7`}>
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white mb-5 pb-3 border-b border-slate-200/80 dark:border-white/10 flex items-center gap-2">
              <SearchCheck className={`w-5 h-5 ${activeTheme.primaryText}`} />
              {L.reviewTitle}
            </h3>

            <div className="space-y-4">
              {activeQuestions.map((q, index) => {
                const graded = resultsByQuestionId.get(String(q._id));
                const userAnswerIndex = graded ? graded.userAnswer : answers[q._id] ?? null;
                const correctAnswerIndex = graded ? graded.correctAnswer : null;
                const isUnanswered = graded ? graded.isUnanswered : userAnswerIndex === null;
                const isCorrect = graded ? graded.isCorrect : false;

                return (
                  <div
                    key={q._id}
                    className={`p-4 sm:p-5 rounded-2xl border ${
                      isCorrect
                        ? 'border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/60 dark:bg-emerald-500/10'
                        : isUnanswered
                        ? 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/40'
                        : 'border-rose-200 dark:border-rose-500/30 bg-rose-50/60 dark:bg-rose-500/10'
                    }`}
                  >
                    <h4 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base mb-3 leading-relaxed">
                      {index + 1}. {q.text}
                    </h4>
                    <div className="space-y-2 text-xs sm:text-sm">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                        <span className="font-semibold text-slate-500 dark:text-slate-400 w-32 shrink-0">
                          {L.yourAnswer}
                        </span>
                        {isUnanswered ? (
                          <span className="inline-flex items-center gap-1.5 font-bold px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-white/15 text-slate-600 dark:text-slate-300 w-fit">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-500" /> {L.unanswered}
                          </span>
                        ) : (
                          <span
                            className={`inline-flex items-center gap-1.5 font-bold px-3 py-1.5 rounded-lg text-white w-fit ${
                              isCorrect ? 'bg-emerald-600' : 'bg-rose-600'
                            }`}
                          >
                            {isCorrect ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                            {q.options?.[userAnswerIndex] ?? ''}
                          </span>
                        )}
                      </div>

                      {!isCorrect && correctAnswerIndex !== null && q.options?.[correctAnswerIndex] !== undefined && (
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                          <span className="font-semibold text-slate-500 dark:text-slate-400 w-32 shrink-0">
                            {L.correctAnswer}
                          </span>
                          <span className="inline-flex items-center gap-1.5 font-bold px-3 py-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/30 w-fit">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {q.options[correctAnswerIndex]}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* Active Exam Interface */
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 items-start">
          <div className="lg:col-span-3 space-y-5">
            {submitError && (
              <div className="bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 px-4 py-3 rounded-xl text-sm font-bold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {submitError}
              </div>
            )}

            <div className={`${cardBase} p-5 sm:p-8`}>
              <div className="flex flex-wrap justify-between items-center gap-2 mb-5 pb-4 border-b border-slate-200/80 dark:border-white/10">
                <span
                  className="text-white font-bold px-3.5 py-1 rounded-full text-xs"
                  style={{ backgroundColor: activeTheme.accentHex }}
                >
                  {L.questionPrefix} {currentQuestion + 1} / {activeQuestions.length}
                </span>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {selectedPaperName}
                </span>
              </div>

              <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mb-6 leading-relaxed whitespace-pre-wrap">
                {currentQuestion + 1}. {activeQuestions[currentQuestion].text}
              </h2>

              <div className="space-y-3">
                {activeQuestions[currentQuestion].options.map((option, index) => {
                  const isSelected = answers[activeQuestions[currentQuestion]._id] === index;
                  return (
                    <button
                      key={index}
                      type="button"
                      onClick={() => handleSelectAnswer(index)}
                      className={`w-full text-left p-4 rounded-2xl border-2 transition flex items-center gap-3.5 ${
                        isSelected
                          ? `${activeTheme.primarySoftBg} ${activeTheme.primaryBorder} shadow-sm`
                          : 'border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-slate-800/40 hover:bg-slate-100/70 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 shrink-0 transition ${
                          isSelected
                            ? 'text-white border-transparent'
                            : 'border-slate-300 dark:border-slate-600 text-slate-500 dark:text-slate-400'
                        }`}
                        style={isSelected ? { backgroundColor: activeTheme.accentHex } : undefined}
                      >
                        {index + 1}
                      </div>
                      <span className={`text-sm sm:text-base ${isSelected ? 'text-slate-900 dark:text-white font-bold' : 'text-slate-700 dark:text-slate-200 font-medium'}`}>
                        {option}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-between items-center gap-3">
              <button
                type="button"
                onClick={() => setCurrentQuestion((prev) => Math.max(0, prev - 1))}
                disabled={currentQuestion === 0}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-bold border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition"
              >
                <ArrowLeft className="w-4 h-4" /> {L.prevBtn}
              </button>

              {currentQuestion === activeQuestions.length - 1 ? (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleSubmit}
                  className="inline-flex items-center gap-2 px-7 py-2.5 rounded-xl text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition disabled:opacity-60"
                >
                  <Send className="w-4 h-4" />
                  {isSubmitting ? L.submitting : L.submitBtn}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setCurrentQuestion((prev) => Math.min(activeQuestions.length - 1, prev + 1))}
                  className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-bold text-white shadow-sm transition ${activeTheme.primaryBg}`}
                >
                  {L.nextBtn} <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Question Navigator Sidebar */}
          <div className={`${cardBase} p-5 sticky top-20`}>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4 pb-2 border-b border-slate-200/80 dark:border-white/10">
              {L.questionList}
            </h3>
            <div className="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-4 gap-2">
              {activeQuestions.map((question, index) => {
                const isAnswered = answers[question._id] !== undefined;
                const isCurrent = currentQuestion === index;
                return (
                  <button
                    key={question._id}
                    type="button"
                    onClick={() => setCurrentQuestion(index)}
                    className={`w-10 h-10 rounded-xl text-xs font-bold flex items-center justify-center transition border-2 ${
                      isCurrent ? 'border-amber-500 ring-2 ring-amber-500/20' : 'border-transparent'
                    } ${
                      isAnswered
                        ? 'text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                    style={isAnswered ? { backgroundColor: activeTheme.accentHex } : undefined}
                  >
                    {index + 1}
                  </button>
                );
              })}
            </div>

            <div className="mt-5 space-y-2 text-xs bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-xl border border-slate-200/70 dark:border-white/5">
              <div className="flex items-center gap-2">
                <div className="w-3.5 h-3.5 rounded" style={{ backgroundColor: activeTheme.accentHex }} />
                <span className="text-slate-600 dark:text-slate-300 font-medium">{L.answered}</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3.5 h-3.5 rounded bg-slate-200 dark:bg-slate-700" />
                <span className="text-slate-600 dark:text-slate-300 font-medium">{L.notAnswered}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleSubmit}
              className="w-full mt-5 bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 font-bold py-2.5 rounded-xl hover:bg-rose-100 dark:hover:bg-rose-500/25 transition border border-rose-200 dark:border-rose-500/30 text-xs disabled:opacity-60"
            >
              {isSubmitting ? L.submitting : L.submitNow}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ExamPage() {
  return (
    <StudentShell>
      <ExamPageContent />
    </StudentShell>
  );
}