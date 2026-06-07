import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import DashboardSidebar from '../components/layout/DashboardSidebar';
import api from '../services/api';

/**
 * AITutor - Course-specific AI Doubt Assistant with real-time streaming chat UI.
 * Sends messages to OpenAI via the backend with course context injection.
 */
const AITutor = () => {
  const [courseId, setCourseId] = useState('');
  const [message, setMessage] = useState('');
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [courses, setCourses] = useState([]);
  const chatEndRef = useRef(null);
  const { user } = useSelector(state => state.auth);

  useEffect(() => {
    // Fetch enrolled courses to pick context
    const fetchCourses = async () => {
      try {
        const res = await api.get('/enrollments/my-courses');
        if (res.data?.success) setCourses(res.data.data);
      } catch (_) {}
    };
    fetchCourses();
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history]);

  // Load chat history when course changes
  useEffect(() => {
    if (!courseId) return;
    const fetchHistory = async () => {
      try {
        const res = await api.get(`/ai/history/${courseId}`);
        if (res.data?.success) setHistory(res.data.data);
      } catch (_) {}
    };
    fetchHistory();
  }, [courseId]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!message.trim() || !courseId) return;

    const userMsg = { role: 'user', content: message, timestamp: new Date() };
    setHistory(prev => [...prev, userMsg]);
    setMessage('');
    setLoading(true);

    try {
      const res = await api.post('/ai/chat', { courseId, message });
      if (res.data?.success) {
        setHistory(res.data.data.history || []);
      }
    } catch (err) {
      setHistory(prev => [...prev, {
        role: 'assistant',
        content: '⚠️ AI Tutor is temporarily unavailable. Please check your OpenAI API key configuration.',
        timestamp: new Date()
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickQuestion = (q) => {
    setMessage(q);
  };

  const quickQuestions = [
    'Explain the core concepts of this topic',
    'Give me a practical example',
    'What are common mistakes to avoid?',
    'How is this applied in real-world projects?',
  ];

  return (
    <div className="flex min-h-screen bg-[#0b0f19] text-[#f8fafc] font-sans">
      <DashboardSidebar />
      <main className="flex-1 flex flex-col max-h-screen">
        {/* Header */}
        <div className="p-6 border-b border-gray-900 space-y-2 bg-[#090d16]">
          <h1 className="text-2xl font-extrabold tracking-tight flex items-center space-x-3">
            <span className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-xl">🤖</span>
            <span>AI Doubt Assistant</span>
          </h1>
          <p className="text-gray-400 text-xs">Contextually aware academic tutor trained on your course materials.</p>

          {/* Course selector */}
          <select
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            className="mt-3 bg-[#080b13] border border-gray-800 px-4 py-2.5 rounded-xl text-sm focus:outline-none focus:border-purple-500 transition-colors w-full max-w-md"
          >
            <option value="">— Select a Course Context —</option>
            {courses.map((enroll) => (
              <option key={enroll._id} value={enroll.course?._id}>
                {enroll.course?.title}
              </option>
            ))}
          </select>
        </div>

        {/* Chat Messages Area */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {history.length === 0 && !loading && (
            <div className="flex flex-col items-center justify-center h-full space-y-8 text-center">
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-purple-500/20 to-purple-500/5 border border-purple-500/20 flex items-center justify-center text-4xl">
                🤖
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-bold">Ready to Answer Your Questions</h2>
                <p className="text-gray-400 text-sm max-w-sm leading-relaxed">
                  {courseId ? `Ask anything about your selected course. I have full context loaded.` : `Select a course above to enable contextual academic support.`}
                </p>
              </div>
              {courseId && (
                <div className="grid grid-cols-2 gap-3 w-full max-w-lg">
                  {quickQuestions.map((q) => (
                    <button key={q} onClick={() => handleQuickQuestion(q)}
                      className="glass-panel p-3 rounded-xl border border-gray-800 text-xs text-gray-300 hover:border-purple-500/30 hover:text-white text-left transition-all">
                      💡 {q}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {history.filter(m => m.role !== 'system').map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] space-y-1`}>
                <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-amber-500/10 border border-amber-500/20 text-amber-100 rounded-br-sm'
                    : 'bg-[#0f172a] border border-gray-800 text-gray-200 rounded-bl-sm'
                }`}>
                  {msg.role === 'assistant' && (
                    <div className="flex items-center space-x-2 mb-2 pb-2 border-b border-gray-800">
                      <span className="text-purple-400 text-xs font-bold">🤖 AI Tutor</span>
                    </div>
                  )}
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                </div>
                <p className="text-[10px] text-gray-600 px-1">
                  {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                </p>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-[#0f172a] border border-gray-800 rounded-2xl rounded-bl-sm px-5 py-4 flex items-center space-x-3">
                <div className="flex space-x-1">
                  <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
                <span className="text-xs text-gray-400">AI is generating a response...</span>
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Message Input */}
        <form onSubmit={handleSend} className="px-6 py-4 border-t border-gray-900 bg-[#090d16] flex space-x-3 items-end">
          <textarea
            rows={2}
            placeholder={courseId ? 'Ask your AI Tutor anything about this course...' : 'Please select a course first...'}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            disabled={!courseId}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(e); } }}
            className="flex-1 bg-[#080b13] border border-gray-800 px-4 py-3 rounded-2xl text-sm resize-none focus:outline-none focus:border-purple-500 transition-colors disabled:opacity-40"
          />
          <button
            type="submit"
            disabled={!courseId || !message.trim() || loading}
            className="px-6 py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-purple-700 text-white font-bold text-sm hover:opacity-90 disabled:opacity-40 transition-all shadow-[0_4px_15px_rgba(139,92,246,0.2)]"
          >
            {loading ? '⏳' : 'Ask →'}
          </button>
        </form>
      </main>
    </div>
  );
};

export default AITutor;
