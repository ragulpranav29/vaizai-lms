import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import DashboardSidebar from '../components/layout/DashboardSidebar';
import api from '../services/api';

const QuizPage = () => {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector(state => state.auth);
  const isInstructor = user?.role === 'instructor' || user?.role === 'admin' || user?.role === 'superadmin';

  // State for quiz-taking (when quizId is present)
  const [quiz, setQuiz] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({}); // questionId -> [selectedOptionIndexes]
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [timeLeft, setTimeLeft] = useState(null);
  const [phase, setPhase] = useState('intro'); // intro | taking | result

  // State for quiz list & management (when quizId is NOT present)
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [quizzes, setQuizzes] = useState([]);
  const [loadingQuizzes, setLoadingQuizzes] = useState(false);
  const [message, setMessage] = useState('');

  // Instructor specific state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newQuiz, setNewQuiz] = useState({
    title: '',
    description: '',
    timeLimit: 30,
    passScore: 60,
    randomize: false,
    negativeMarking: false,
    negativeMarkMultiplier: 0.25
  });
  const [creatingQuiz, setCreatingQuiz] = useState(false);

  // Instructor questions manager state
  const [selectedQuizDetails, setSelectedQuizDetails] = useState(null);
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [showAddQuestionForm, setShowAddQuestionForm] = useState(false);
  const [newQuestion, setNewQuestion] = useState({
    text: '',
    type: 'mcq',
    options: ['', '', '', ''],
    correctAnswers: [],
    points: 10
  });
  const [addingQuestion, setAddingQuestion] = useState(false);

  // 1. Fetch courses depending on role (for list view)
  useEffect(() => {
    if (quizId) return; // Don't fetch courses if we are taking a quiz
    const fetchCourses = async () => {
      try {
        if (isInstructor) {
          const res = await api.get('/analytics/faculty');
          if (res.data?.success) {
            const list = res.data.data.coursesPerformance?.map(c => ({
              _id: c.courseId,
              title: c.title
            })) || [];
            setCourses(list);
            if (list.length > 0) setSelectedCourse(list[0]._id);
          }
        } else {
          const res = await api.get('/enrollments/my-courses');
          if (res.data?.success) {
            const list = res.data.data.map(e => e.course).filter(Boolean);
            setCourses(list);
            if (list.length > 0) setSelectedCourse(list[0]._id);
          }
        }
      } catch (_) {}
    };
    fetchCourses();
  }, [isInstructor, quizId]);

  // 2. Fetch quizzes when selected course changes (for list view)
  useEffect(() => {
    if (quizId || !selectedCourse) return;
    const fetchQuizzes = async () => {
      setLoadingQuizzes(true);
      try {
        const res = await api.get(`/quizzes?course=${selectedCourse}`);
        if (res.data?.success) {
          setQuizzes(res.data.data);
        }
      } catch (_) {}
      setLoadingQuizzes(false);
    };
    fetchQuizzes();
  }, [selectedCourse, quizId]);

  // 3. Fetch single quiz details (for quiz taking)
  useEffect(() => {
    if (!quizId) return;
    const fetchQuiz = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/quizzes/${quizId}`);
        if (res.data?.success) {
          setQuiz(res.data.quiz);
          setQuestions(res.data.questions);
          setTimeLeft(res.data.quiz.timeLimit * 60);
        }
      } catch (err) {
        console.error('Failed to load quiz:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchQuiz();
  }, [quizId]);

  // Countdown timer for taking quiz
  useEffect(() => {
    if (phase !== 'taking' || timeLeft === null) return;
    if (timeLeft <= 0) { handleSubmit(); return; }
    const timer = setInterval(() => setTimeLeft(t => t - 1), 1000);
    return () => clearInterval(timer);
  }, [phase, timeLeft]);

  // Create new quiz handler
  const handleCreateQuiz = async (e) => {
    e.preventDefault();
    if (!selectedCourse || !newQuiz.title) return;
    setCreatingQuiz(true);
    setMessage('');
    try {
      const res = await api.post('/quizzes', {
        ...newQuiz,
        course: selectedCourse
      });
      if (res.data?.success) {
        setQuizzes(prev => [res.data.data, ...prev]);
        setNewQuiz({
          title: '',
          description: '',
          timeLimit: 30,
          passScore: 60,
          randomize: false,
          negativeMarking: false,
          negativeMarkMultiplier: 0.25
        });
        setShowCreateForm(false);
        setMessage('✓ Quiz created successfully!');
      }
    } catch (err) {
      setMessage(err.response?.data?.error || 'Failed to create quiz.');
    } finally {
      setCreatingQuiz(false);
    }
  };

  // View questions handler (for instructor)
  const handleViewQuestions = async (targetQuiz) => {
    setSelectedQuizDetails(targetQuiz);
    setLoadingQuestions(true);
    setQuizQuestions([]);
    setShowAddQuestionForm(false);
    try {
      const res = await api.get(`/quizzes/${targetQuiz._id}`);
      if (res.data?.success) {
        setQuizQuestions(res.data.questions);
      }
    } catch (_) {}
    setLoadingQuestions(false);
  };

  // Add question handler
  const handleAddQuestion = async (e) => {
    e.preventDefault();
    if (!selectedQuizDetails || !newQuestion.text) return;
    setAddingQuestion(true);
    setMessage('');
    try {
      let finalOptions = [...newQuestion.options];
      let finalCorrectAnswers = [...newQuestion.correctAnswers];

      if (newQuestion.type === 'boolean') {
        finalOptions = ['True', 'False'];
      } else {
        // Filter out empty options
        finalOptions = finalOptions.filter(Boolean);
      }
      
      const res = await api.post(`/quizzes/${selectedQuizDetails._id}/questions`, {
        text: newQuestion.text,
        type: newQuestion.type,
        options: finalOptions,
        correctAnswers: finalCorrectAnswers,
        points: parseInt(newQuestion.points, 10) || 10
      });

      if (res.data?.success) {
        setQuizQuestions(prev => [...prev, res.data.data]);
        setNewQuestion({
          text: '',
          type: 'mcq',
          options: ['', '', '', ''],
          correctAnswers: [],
          points: 10
        });
        setShowAddQuestionForm(false);
        setMessage('✓ Question added successfully!');
      }
    } catch (err) {
      setMessage(err.response?.data?.error || 'Failed to add question.');
    } finally {
      setAddingQuestion(false);
    }
  };

  const handleOptionSelect = (questionId, optionIdx, type) => {
    setAnswers(prev => {
      const current = prev[questionId] || [];
      if (type === 'multiselect') {
        const updated = current.includes(optionIdx)
          ? current.filter(i => i !== optionIdx)
          : [...current, optionIdx];
        return { ...prev, [questionId]: updated };
      } else {
        return { ...prev, [questionId]: [optionIdx] };
      }
    });
  };

  const handleSubmit = async () => {
    try {
      setSubmitting(true);
      const formattedAnswers = Object.entries(answers).map(([questionId, selectedOptions]) => ({
        questionId,
        selectedOptions
      }));
      const res = await api.post(`/quizzes/${quizId}/attempts`, { answers: formattedAnswers });
      if (res.data?.success) {
        setResult(res.data.data);
        setPhase('result');
      }
    } catch (err) {
      console.error('Quiz submission failed:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  // If quizId is provided, render the quiz taking screen
  if (quizId) {
    const answeredCount = Object.keys(answers).length;
    const progressPct = questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;

    return (
      <div className="flex min-h-screen bg-[#0b0f19] text-[#f8fafc] font-sans">
        <DashboardSidebar />
        <main className="flex-1 p-8 overflow-auto">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <p className="text-gray-500">Loading quiz engine...</p>
            </div>
          ) : !quiz ? (
            <div className="text-center py-24 text-gray-500">
              <p>Quiz not found. <button onClick={() => navigate(-1)} className="text-amber-400 font-semibold">Go Back</button></p>
            </div>
          ) : phase === 'intro' ? (
            /* ── Intro Screen ─────────────────────────────────────────── */
            <div className="max-w-2xl mx-auto space-y-8 animate-slide-up">
              <div className="glass-panel p-10 rounded-3xl border border-gray-800 text-center space-y-6">
                <span className="text-5xl block">🎯</span>
                <h1 className="text-3xl font-extrabold tracking-tight">{quiz.title}</h1>
                {quiz.description && <p className="text-gray-400 text-sm leading-relaxed">{quiz.description}</p>}
                <div className="grid grid-cols-2 gap-4 text-xs text-center">
                  {[
                    { label: 'Questions', value: questions.length },
                    { label: 'Time Limit', value: `${quiz.timeLimit} min` },
                    { label: 'Pass Score', value: `${quiz.passScore}%` },
                    { label: 'Negative Marking', value: quiz.negativeMarking ? '✗ Yes' : '✓ No' },
                  ].map(({ label, value }) => (
                    <div key={label} className="bg-gray-900/50 border border-gray-800 rounded-2xl p-4 space-y-1">
                      <p className="text-gray-500 font-semibold uppercase tracking-wider text-[10px]">{label}</p>
                      <p className="font-bold text-lg text-gray-100">{value}</p>
                    </div>
                  ))}
                </div>
                {quiz.negativeMarking && (
                  <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs text-amber-400 font-semibold">
                    ⚠️ Negative marking is active. Wrong answers deduct {quiz.negativeMarkMultiplier * 100}% of question points.
                  </div>
                )}
                <button
                  onClick={() => setPhase('taking')}
                  className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#f59e0b] to-[#d97706] text-[#0b0f19] font-bold text-base hover:opacity-90 shadow-[0_4px_20px_rgba(245,158,11,0.2)] transition-opacity"
                >
                  Start Quiz →
                </button>
              </div>
            </div>
          ) : phase === 'taking' ? (
            /* ── Quiz Taking Screen ────────────────────────────────────── */
            <div className="max-w-3xl mx-auto space-y-8">
              {/* Timer & Progress Header */}
              <div className="glass-panel p-4 rounded-2xl border border-gray-800 flex justify-between items-center">
                <div className="flex items-center space-x-3">
                  <span className="text-sm font-bold text-gray-300">{quiz.title}</span>
                  <span className="text-xs text-gray-500">{answeredCount}/{questions.length} answered</span>
                </div>
                <div className={`font-mono text-lg font-extrabold ${timeLeft < 60 ? 'text-red-400 animate-pulse' : 'text-amber-400'}`}>
                  ⏱ {formatTime(timeLeft)}
                </div>
              </div>

              {/* Progress bar */}
              <div className="h-1.5 bg-gray-900 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-amber-500 to-amber-400 rounded-full transition-all duration-500"
                  style={{ width: `${progressPct}%` }} />
              </div>

              {/* Questions */}
              {questions.map((q, idx) => {
                const selected = answers[q._id] || [];
                return (
                  <div key={q._id} className="glass-panel p-6 rounded-2xl border border-gray-800 space-y-5 animate-slide-up">
                    <div className="flex items-start space-x-3">
                      <span className="shrink-0 w-7 h-7 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-xs font-bold text-amber-400">{idx + 1}</span>
                      <div className="flex-1 space-y-1">
                        <p className="font-semibold text-gray-100 text-sm leading-relaxed">{q.text}</p>
                        <div className="flex items-center space-x-2 text-[10px]">
                          <span className={`px-2 py-0.5 rounded font-bold uppercase ${q.type === 'mcq' ? 'bg-blue-500/10 text-blue-400' : q.type === 'multiselect' ? 'bg-purple-500/10 text-purple-400' : 'bg-emerald-500/10 text-emerald-400'}`}>{q.type}</span>
                          <span className="text-gray-600">{q.points} pts</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {q.options.map((opt, oIdx) => {
                        const isSelected = selected.includes(oIdx);
                        return (
                          <button
                            key={oIdx}
                            onClick={() => handleOptionSelect(q._id, oIdx, q.type)}
                            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl border text-left text-sm transition-all ${
                              isSelected
                                ? 'bg-amber-500/10 border-amber-500/30 text-amber-100'
                                : 'bg-gray-900/40 border-gray-800 text-gray-300 hover:border-gray-700 hover:text-white'
                            }`}
                          >
                            <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 text-[10px] ${isSelected ? 'border-amber-500 bg-amber-500 text-black font-bold' : 'border-gray-700'}`}>
                              {isSelected && '✓'}
                            </span>
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {/* Submit */}
              <div className="flex justify-end pb-8">
                <button
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="px-10 py-4 rounded-2xl bg-gradient-to-r from-[#f59e0b] to-[#d97706] text-[#0b0f19] font-bold text-base hover:opacity-90 disabled:opacity-50 shadow-[0_4px_20px_rgba(245,158,11,0.2)] transition-opacity"
                >
                  {submitting ? 'Scoring...' : 'Submit Answers →'}
                </button>
              </div>
            </div>
          ) : (
            /* ── Results Screen ────────────────────────────────────────── */
            <div className="max-w-2xl mx-auto space-y-8 animate-slide-up">
              <div className={`glass-panel p-10 rounded-3xl border text-center space-y-6 ${result?.passed ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-red-500/30 bg-red-500/5'}`}>
                <span className="text-6xl block">{result?.passed ? '🎉' : '📉'}</span>
                <h1 className="text-3xl font-extrabold tracking-tight">
                  {result?.passed ? 'Quiz Passed!' : 'Try Again'}
                </h1>
                <div className="text-7xl font-black text-gradient-gold">{result?.score}%</div>
                <p className="text-gray-400 text-sm">
                  You scored <strong className="text-white">{result?.pointsEarned}</strong> out of <strong className="text-white">{result?.pointsTotal}</strong> points.
                </p>
                {!result?.passed && (
                  <p className="text-xs text-gray-500">Passing score: {quiz.passScore}%. Review the lessons and try again!</p>
                )}
                {result?.passed && (
                  <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-xs text-emerald-400 font-semibold">
                    ✓ Well done! This score has been recorded to your analytics profile.
                  </div>
                )}
                <div className="flex space-x-4 justify-center">
                  <button onClick={() => navigate('/dashboard')} className="px-6 py-3 rounded-xl border border-gray-700 text-sm font-semibold hover:border-gray-500 transition-colors">
                    Back to Dashboard
                  </button>
                  <button onClick={() => { setPhase('intro'); setAnswers({}); setResult(null); setTimeLeft(quiz.timeLimit * 60); }}
                    className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#f59e0b] to-[#d97706] text-[#0b0f19] text-sm font-bold hover:opacity-90 transition-opacity">
                    Retry Quiz
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    );
  }

  // Render Quiz List Dashboard (when quizId is NOT present)
  return (
    <div className="flex min-h-screen bg-[#0b0f19] text-[#f8fafc] font-sans">
      <DashboardSidebar />
      <main className="flex-1 p-8 overflow-auto space-y-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">Quizzes & Assessments</h1>
            <p className="text-gray-400 text-sm mt-1">
              {isInstructor ? 'Create new quizzes, configure grading parameters, and add questions.' : 'Select a course to view available quizzes and start tests.'}
            </p>
          </div>
          {isInstructor && (
            <button onClick={() => setShowCreateForm(!showCreateForm)}
              className="px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 text-black font-bold text-sm hover:opacity-90 transition-opacity">
              {showCreateForm ? '✕ Cancel' : '+ New Quiz'}
            </button>
          )}
        </div>

        {message && (
          <div className={`p-4 rounded-2xl text-xs font-semibold border ${message.startsWith('✓') ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-red-500/10 border-red-500/20 text-red-400'}`}>
            {message}
          </div>
        )}

        {/* Course Selector */}
        <div>
          <select
            value={selectedCourse}
            onChange={e => { setSelectedCourse(e.target.value); setQuizzes([]); setSelectedQuizDetails(null); }}
            className="bg-[#080b13] border border-gray-800 px-4 py-3 rounded-2xl text-sm focus:outline-none focus:border-amber-500 transition-colors w-full max-w-sm"
          >
            <option value="">— Select Course —</option>
            {courses.map(c => (
              <option key={c._id} value={c._id}>{c.title}</option>
            ))}
          </select>
        </div>

        {/* Instructor: Create Quiz Form */}
        {isInstructor && showCreateForm && (
          <form onSubmit={handleCreateQuiz} className="glass-panel p-6 rounded-2xl border border-gray-800 space-y-4 max-w-xl animate-slide-up">
            <h3 className="font-bold text-base text-gray-200">New Quiz Details</h3>
            <div className="space-y-3">
              <input
                type="text" placeholder="Quiz Title *" required value={newQuiz.title}
                onChange={e => setNewQuiz(prev => ({ ...prev, title: e.target.value }))}
                className="w-full bg-[#080b13] border border-gray-800 px-3.5 py-2.5 rounded-xl text-xs focus:outline-none focus:border-amber-500 text-gray-200"
              />
              <textarea
                rows={3} placeholder="Describe instructions or guidelines..." value={newQuiz.description}
                onChange={e => setNewQuiz(prev => ({ ...prev, description: e.target.value }))}
                className="w-full bg-[#080b13] border border-gray-800 px-3.5 py-2.5 rounded-xl text-xs focus:outline-none focus:border-amber-500 text-gray-200 resize-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-500 uppercase font-semibold">Time Limit (mins)</label>
                  <input
                    type="number" required value={newQuiz.timeLimit}
                    onChange={e => setNewQuiz(prev => ({ ...prev, timeLimit: parseInt(e.target.value, 10) || 0 }))}
                    className="w-full bg-[#080b13] border border-gray-800 px-3.5 py-2.5 rounded-xl text-xs focus:outline-none focus:border-amber-500 text-gray-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-500 uppercase font-semibold">Pass Score (%)</label>
                  <input
                    type="number" required value={newQuiz.passScore} min="0" max="100"
                    onChange={e => setNewQuiz(prev => ({ ...prev, passScore: parseInt(e.target.value, 10) || 0 }))}
                    className="w-full bg-[#080b13] border border-gray-800 px-3.5 py-2.5 rounded-xl text-xs focus:outline-none focus:border-amber-500 text-gray-200"
                  />
                </div>
              </div>

              <div className="flex flex-col space-y-2 pt-2">
                <label className="flex items-center space-x-2 text-xs text-gray-300 cursor-pointer">
                  <input
                    type="checkbox" checked={newQuiz.randomize}
                    onChange={e => setNewQuiz(prev => ({ ...prev, randomize: e.target.checked }))}
                    className="rounded border-gray-800 bg-[#080b13] text-amber-500 focus:ring-0"
                  />
                  <span>Randomize question sequence for each attempt</span>
                </label>

                <label className="flex items-center space-x-2 text-xs text-gray-300 cursor-pointer">
                  <input
                    type="checkbox" checked={newQuiz.negativeMarking}
                    onChange={e => setNewQuiz(prev => ({ ...prev, negativeMarking: e.target.checked }))}
                    className="rounded border-gray-800 bg-[#080b13] text-amber-500 focus:ring-0"
                  />
                  <span>Enable negative marking</span>
                </label>
              </div>

              {newQuiz.negativeMarking && (
                <div className="space-y-1 animate-fade-in">
                  <label className="text-[10px] text-gray-500 uppercase font-semibold">Negative Mark Multiplier (e.g. 0.25 = deduct 25%)</label>
                  <input
                    type="number" step="0.05" min="0" max="1" value={newQuiz.negativeMarkMultiplier}
                    onChange={e => setNewQuiz(prev => ({ ...prev, negativeMarkMultiplier: parseFloat(e.target.value) || 0.25 }))}
                    className="w-full bg-[#080b13] border border-gray-800 px-3.5 py-2.5 rounded-xl text-xs focus:outline-none focus:border-amber-500 text-gray-200"
                  />
                </div>
              )}

              <button type="submit" disabled={creatingQuiz} className="w-full py-2.5 bg-amber-500 text-black font-bold text-xs rounded-xl hover:opacity-90 transition-opacity">
                {creatingQuiz ? 'Creating...' : 'Create Quiz'}
              </button>
            </div>
          </form>
        )}

        {/* Main List */}
        {loadingQuizzes ? (
          <p className="text-gray-500 text-sm">Loading quizzes...</p>
        ) : !selectedCourse ? (
          <div className="glass-panel p-10 text-center rounded-2xl border border-dashed border-gray-800 text-gray-500">
            <span className="text-3xl block mb-3">🎯</span>
            <p className="text-sm">Select a course above to manage quizzes.</p>
          </div>
        ) : quizzes.length === 0 ? (
          <div className="glass-panel p-10 text-center rounded-2xl border border-dashed border-gray-800 text-gray-500">
            <span className="text-3xl block mb-3">📭</span>
            <p className="text-sm">No quizzes created for this course yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {quizzes.map(q => (
              <div key={q._id} className="glass-panel p-6 rounded-2xl border border-gray-800 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between items-start">
                    <h2 className="font-bold text-lg text-gray-100">{q.title}</h2>
                    {q.negativeMarking && (
                      <span className="text-[9px] font-bold bg-red-500/10 border border-red-500/20 text-red-400 px-2 py-0.5 rounded">
                        Negative Marking
                      </span>
                    )}
                  </div>
                  <p className="text-gray-400 text-xs leading-relaxed">{q.description || 'No description provided.'}</p>
                  
                  <div className="grid grid-cols-3 gap-2 pt-2 text-[10px] text-gray-500">
                    <div>⏱ {q.timeLimit} mins</div>
                    <div>🎯 {q.passScore}% pass</div>
                    <div>🎲 {q.randomize ? 'Random order' : 'Sequential'}</div>
                  </div>
                </div>

                <div className="pt-2 flex space-x-3">
                  {isInstructor ? (
                    <button
                      onClick={() => handleViewQuestions(q)}
                      className="flex-1 py-2 bg-gray-900 border border-gray-800 text-gray-300 font-semibold text-xs rounded-xl hover:text-white"
                    >
                      Manage Questions
                    </button>
                  ) : (
                    <button
                      onClick={() => navigate(`/dashboard/quizzes/${q._id}`)}
                      className="flex-1 py-2 bg-amber-500 text-black font-bold text-xs rounded-xl hover:opacity-90 text-center"
                    >
                      Take Quiz →
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Instructor questions manager modal */}
        {isInstructor && selectedQuizDetails && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fade-in">
            <div className="glass-panel p-6 rounded-3xl border border-gray-800 max-w-4xl w-full space-y-5 relative max-h-[85vh] flex flex-col overflow-hidden animate-scale-up">
              <button
                onClick={() => setSelectedQuizDetails(null)}
                className="absolute top-4 right-5 text-gray-400 hover:text-white text-lg font-bold"
              >
                ✕
              </button>

              <div className="flex justify-between items-center">
                <div>
                  <span className="text-[10px] font-bold text-amber-500 uppercase tracking-widest">Quiz Syllabus</span>
                  <h2 className="text-lg font-extrabold text-gray-100">{selectedQuizDetails.title}</h2>
                </div>
                {!showAddQuestionForm && (
                  <button
                    onClick={() => setShowAddQuestionForm(true)}
                    className="px-4 py-2 bg-amber-500 text-black font-bold text-xs rounded-xl hover:opacity-90"
                  >
                    + Add Question
                  </button>
                )}
              </div>

              {/* Add Question Form */}
              {showAddQuestionForm && (
                <form onSubmit={handleAddQuestion} className="p-4 bg-gray-900/50 border border-gray-800 rounded-2xl space-y-4 animate-slide-up max-h-[50vh] overflow-y-auto shrink-0">
                  <div className="flex justify-between items-center">
                    <h4 className="font-bold text-xs text-gray-300">New Question Form</h4>
                    <button type="button" onClick={() => setShowAddQuestionForm(false)} className="text-xs text-gray-500 hover:text-white">Cancel</button>
                  </div>
                  
                  <div className="space-y-3">
                    <input
                      type="text" placeholder="Question Text *" required value={newQuestion.text}
                      onChange={e => setNewQuestion(p => ({ ...p, text: e.target.value }))}
                      className="w-full bg-[#080b13] border border-gray-800 px-3 py-2 rounded-xl text-xs focus:outline-none focus:border-amber-500 text-gray-200"
                    />

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[10px] text-gray-500 uppercase font-semibold">Question Type</label>
                        <select
                          value={newQuestion.type}
                          onChange={e => {
                            const t = e.target.value;
                            setNewQuestion(p => ({
                              ...p,
                              type: t,
                              options: t === 'boolean' ? ['True', 'False'] : ['', '', '', ''],
                              correctAnswers: []
                            }));
                          }}
                          className="w-full bg-[#080b13] border border-gray-800 px-3 py-2 rounded-xl text-xs focus:outline-none focus:border-amber-500 text-gray-200"
                        >
                          <option value="mcq">Single-choice (MCQ)</option>
                          <option value="multiselect">Multi-choice (Select All)</option>
                          <option value="boolean">True / False</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[10px] text-gray-500 uppercase font-semibold">Points</label>
                        <input
                          type="number" required value={newQuestion.points}
                          onChange={e => setNewQuestion(p => ({ ...p, points: parseInt(e.target.value, 10) || 10 }))}
                          className="w-full bg-[#080b13] border border-gray-800 px-3 py-2 rounded-xl text-xs focus:outline-none focus:border-amber-500 text-gray-200"
                        />
                      </div>
                    </div>

                    {/* Options UI */}
                    {newQuestion.type !== 'boolean' && (
                      <div className="space-y-2">
                        <label className="text-[10px] text-gray-500 uppercase font-semibold block">Options & Correct Answer Selection</label>
                        {newQuestion.options.map((opt, oIdx) => {
                          const isCorrect = newQuestion.correctAnswers.includes(oIdx);
                          return (
                            <div key={oIdx} className="flex items-center space-x-2">
                              <input
                                type={newQuestion.type === 'mcq' ? 'radio' : 'checkbox'}
                                name="correct-option"
                                checked={isCorrect}
                                onChange={() => {
                                  if (newQuestion.type === 'mcq') {
                                    setNewQuestion(p => ({ ...p, correctAnswers: [oIdx] }));
                                  } else {
                                    setNewQuestion(p => {
                                      const prevCorrect = p.correctAnswers;
                                      const updated = prevCorrect.includes(oIdx)
                                        ? prevCorrect.filter(idx => idx !== oIdx)
                                        : [...prevCorrect, oIdx];
                                      return { ...p, correctAnswers: updated };
                                    });
                                  }
                                }}
                                className="rounded border-gray-800 bg-[#080b13] text-amber-500 focus:ring-0"
                              />
                              <input
                                type="text" placeholder={`Option ${oIdx + 1} *`} required
                                value={opt}
                                onChange={e => {
                                  const val = e.target.value;
                                  setNewQuestion(p => {
                                    const nextOpts = [...p.options];
                                    nextOpts[oIdx] = val;
                                    return { ...p, options: nextOpts };
                                  });
                                }}
                                className="flex-1 bg-[#080b13] border border-gray-800 px-3 py-2 rounded-xl text-xs focus:outline-none focus:border-amber-500 text-gray-200"
                              />
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {newQuestion.type === 'boolean' && (
                      <div className="space-y-2">
                        <label className="text-[10px] text-gray-500 uppercase font-semibold block">Select Correct Answer</label>
                        <div className="flex space-x-4">
                          {['True', 'False'].map((lbl, oIdx) => {
                            const isCorrect = newQuestion.correctAnswers.includes(oIdx);
                            return (
                              <label key={oIdx} className="flex items-center space-x-2 text-xs text-gray-300 cursor-pointer">
                                <input
                                  type="radio"
                                  name="boolean-correct"
                                  checked={isCorrect}
                                  onChange={() => setNewQuestion(p => ({ ...p, correctAnswers: [oIdx] }))}
                                  className="rounded border-gray-800 bg-[#080b13] text-amber-500 focus:ring-0"
                                />
                                <span>{lbl}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <button type="submit" disabled={addingQuestion} className="w-full py-2 bg-amber-500 text-black font-bold text-xs rounded-xl hover:opacity-90">
                      {addingQuestion ? 'Adding Question...' : 'Save Question'}
                    </button>
                  </div>
                </form>
              )}

              {/* Questions List */}
              <div className="flex-1 overflow-y-auto space-y-4">
                {loadingQuestions ? (
                  <p className="text-gray-500 text-xs">Loading questions...</p>
                ) : quizQuestions.length === 0 ? (
                  <p className="text-gray-500 text-xs py-10 text-center">No questions added to this quiz yet.</p>
                ) : (
                  <div className="space-y-4">
                    {quizQuestions.map((q, idx) => (
                      <div key={q._id} className="p-4 bg-gray-900/30 border border-gray-850 rounded-2xl space-y-3">
                        <div className="flex justify-between items-start">
                          <div className="flex items-start space-x-2">
                            <span className="shrink-0 w-6 h-6 rounded-lg bg-gray-800 border border-gray-750 flex items-center justify-center text-[10px] font-bold text-gray-400">{idx + 1}</span>
                            <div>
                              <p className="font-semibold text-gray-200 text-sm">{q.text}</p>
                              <div className="flex items-center space-x-2 text-[9px] mt-0.5">
                                <span className="text-gray-500 uppercase font-mono">{q.type}</span>
                                <span className="text-gray-600">•</span>
                                <span className="text-gray-500">{q.points} points</span>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-xs pl-8">
                          {q.options.map((opt, oIdx) => {
                            const isCorrect = q.correctAnswers?.includes(oIdx);
                            return (
                              <div key={oIdx} className={`px-3 py-1.5 rounded-lg border ${isCorrect ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-black/20 border-transparent text-gray-400'}`}>
                                <span className="font-mono text-[10px] mr-1.5">{isCorrect ? '✓' : '•'}</span>
                                {opt}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default QuizPage;
