import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import DashboardSidebar from '../components/layout/DashboardSidebar';
import api from '../services/api';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, LineChart, Line
} from 'recharts';

const InstructorDashboard = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Live Classes State
  const [selectedCourse, setSelectedCourse] = useState('');
  const [liveClasses, setLiveClasses] = useState([]);
  const [loadingLive, setLoadingLive] = useState(false);
  const [classForm, setClassForm] = useState({ title: '', description: '', scheduledAt: '', duration: '60' });
  const [message, setMessage] = useState('');
  const [submittingClass, setSubmittingClass] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await api.get('/analytics/faculty');
        if (res.data?.success) {
          setData(res.data.data);
          // Auto-select first course for live classes if available
          if (res.data.data.coursesPerformance?.length > 0) {
            setSelectedCourse(res.data.data.coursesPerformance[0].courseId);
          }
        }
      } catch (err) {
        console.error('Instructor dashboard fetch error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Fetch live classes when selected course changes
  useEffect(() => {
    if (!selectedCourse) return;
    const fetchLiveClasses = async () => {
      setLoadingLive(true);
      try {
        const res = await api.get(`/liveclasses/active/${selectedCourse}`);
        if (res.data?.success) setLiveClasses(res.data.data);
      } catch (_) {}
      setLoadingLive(false);
    };
    fetchLiveClasses();
  }, [selectedCourse]);

  const handleCreateLiveClass = async (e) => {
    e.preventDefault();
    if (!selectedCourse || !classForm.title) return;
    setSubmittingClass(true);
    setMessage('');
    try {
      const res = await api.post('/liveclasses', {
        ...classForm,
        course: selectedCourse,
        duration: parseInt(classForm.duration, 10)
      });
      if (res.data?.success) {
        setLiveClasses(prev => [res.data.data, ...prev]);
        setClassForm({ title: '', description: '', scheduledAt: '', duration: '60' });
        setMessage('✓ Live class session scheduled successfully!');
      }
    } catch (err) {
      setMessage(err.response?.data?.error || 'Failed to schedule live class.');
    } finally {
      setSubmittingClass(false);
    }
  };

  const handleStartClass = async (classId, roomId) => {
    try {
      await api.put(`/liveclasses/${classId}/start`);
      navigate(`/live/${roomId}`);
    } catch (_) {}
  };

  const handleEndClass = async (classId) => {
    try {
      const res = await api.put(`/liveclasses/${classId}/end`);
      if (res.data?.success) {
        setLiveClasses(prev => prev.filter(c => c._id !== classId));
        setMessage('✓ Live class session ended.');
      }
    } catch (_) {}
  };

  const revenueData = [
    { month: 'Jan', revenue: 1200 }, { month: 'Feb', revenue: 2400 },
    { month: 'Mar', revenue: 1800 }, { month: 'Apr', revenue: 3600 },
    { month: 'May', revenue: 2800 }, { month: 'Jun', revenue: 4200 },
  ];

  const currentPath = location.pathname;

  const renderContent = () => {
    if (loading) {
      return <div className="text-gray-500 py-10">Loading metrics...</div>;
    }

    // ─── SUBVIEW: ANALYTICS ──────────────────────────────────────────────────
    if (currentPath === '/dashboard/instructor/analytics') {
      return (
        <div className="space-y-8">
          <div>
            <h2 className="font-extrabold text-2xl tracking-tight">Advanced Faculty Analytics</h2>
            <p className="text-gray-400 text-xs mt-1">Review student distribution, completion rates, and average course reviews.</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="glass-panel p-6 rounded-2xl border border-gray-800 space-y-4 lg:col-span-2">
              <h3 className="font-bold text-base text-gray-200">Student Enrollment by Course</h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={data?.coursesPerformance || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="title" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, color: '#f8fafc', fontSize: 11 }} />
                  <Bar dataKey="studentsEnrolled" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="glass-panel p-6 rounded-2xl border border-gray-800 space-y-4">
              <h3 className="font-bold text-base text-gray-200">Syllabus Completion Rates</h3>
              <div className="space-y-4">
                {data?.coursesPerformance?.map(course => (
                  <div key={course.courseId} className="space-y-1">
                    <div className="flex justify-between text-xs text-gray-400">
                      <span className="font-semibold line-clamp-1">{course.title}</span>
                      <span>{course.completionRate}%</span>
                    </div>
                    <div className="h-2 bg-gray-900 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-blue-500 to-purple-600" style={{ width: `${course.completionRate}%` }} />
                    </div>
                  </div>
                ))}
                {(!data?.coursesPerformance || data.coursesPerformance.length === 0) && (
                  <p className="text-gray-500 text-xs">No active courses published yet.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      );
    }

    // ─── SUBVIEW: LIVE CLASSES ───────────────────────────────────────────────
    if (currentPath === '/dashboard/instructor/live') {
      return (
        <div className="space-y-8">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="font-extrabold text-2xl tracking-tight">WebRTC Live Classes</h2>
              <p className="text-gray-400 text-xs mt-1">Schedule and launch real-time video streaming classes.</p>
            </div>
          </div>

          {message && (
            <div className={`p-4 rounded-2xl text-xs font-semibold border ${message.startsWith('✓') ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-red-500/10 border-red-500/20 text-red-400'}`}>
              {message}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Live Class list */}
            <div className="lg:col-span-2 space-y-6">
              <div className="glass-panel p-6 rounded-2xl border border-gray-800 space-y-4">
                <div className="flex justify-between items-center border-b border-gray-850 pb-3">
                  <h3 className="font-bold text-base text-gray-200">Active & Scheduled Sessions</h3>
                  <select
                    value={selectedCourse}
                    onChange={e => setSelectedCourse(e.target.value)}
                    className="bg-[#080b13] border border-gray-800 px-3 py-1.5 rounded-xl text-xs focus:outline-none focus:border-amber-500 transition-colors"
                  >
                    <option value="">— Select Course —</option>
                    {data?.coursesPerformance?.map(c => (
                      <option key={c.courseId} value={c.courseId}>{c.title}</option>
                    ))}
                  </select>
                </div>

                {loadingLive ? (
                  <p className="text-gray-500 text-xs">Loading sessions...</p>
                ) : !selectedCourse ? (
                  <p className="text-gray-500 text-xs text-center py-6">Select a course to view scheduled sessions.</p>
                ) : liveClasses.length === 0 ? (
                  <p className="text-gray-500 text-xs text-center py-6">No scheduled live classes found for this course.</p>
                ) : (
                  <div className="divide-y divide-gray-850">
                    {liveClasses.map(lc => (
                      <div key={lc._id} className="py-4 flex justify-between items-center first:pt-0 last:pb-0">
                        <div className="space-y-1">
                          <p className="font-bold text-sm text-gray-100">{lc.title}</p>
                          <p className="text-xs text-gray-550">{lc.description}</p>
                          <p className="text-[10px] text-gray-500">
                            📅 {new Date(lc.scheduledAt).toLocaleString()} • ⏱️ {lc.duration} mins
                          </p>
                        </div>
                        <div className="flex items-center space-x-2 shrink-0">
                          {lc.status === 'live' ? (
                            <>
                              <button
                                onClick={() => navigate(`/live/${lc.roomId}`)}
                                className="px-3.5 py-1.5 bg-emerald-500 text-black text-[10px] font-bold rounded-lg hover:opacity-90 transition-opacity"
                              >
                                Join Streaming
                              </button>
                              <button
                                onClick={() => handleEndClass(lc._id)}
                                className="px-3.5 py-1.5 bg-red-500/10 border border-red-500/20 text-red-400 text-[10px] font-bold rounded-lg hover:bg-red-500/20 transition-colors"
                              >
                                End Class
                              </button>
                            </>
                          ) : (
                            <button
                              onClick={() => handleStartClass(lc._id, lc.roomId)}
                              className="px-3.5 py-1.5 bg-amber-500 text-black text-[10px] font-bold rounded-lg hover:opacity-90 transition-opacity"
                            >
                              Start Class
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Schedule form */}
            <div className="glass-panel p-6 rounded-2xl border border-gray-800 space-y-4">
              <h3 className="font-bold text-base text-gray-200">Schedule New Session</h3>
              <form onSubmit={handleCreateLiveClass} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Session Title *</label>
                  <input
                    type="text" required value={classForm.title}
                    onChange={e => setClassForm(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="e.g. Q&A and Project Review"
                    className="w-full bg-[#080b13] border border-gray-850 px-3.5 py-2.5 rounded-xl text-xs focus:outline-none focus:border-amber-500 transition-colors text-gray-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Description</label>
                  <textarea
                    rows={2} value={classForm.description}
                    onChange={e => setClassForm(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Provide overview details..."
                    className="w-full bg-[#080b13] border border-gray-855 px-3.5 py-2.5 rounded-xl text-xs focus:outline-none focus:border-amber-500 transition-colors text-gray-200 resize-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Scheduled Date & Time *</label>
                  <input
                    type="datetime-local" required value={classForm.scheduledAt}
                    onChange={e => setClassForm(prev => ({ ...prev, scheduledAt: e.target.value }))}
                    className="w-full bg-[#080b13] border border-gray-855 px-3.5 py-2.5 rounded-xl text-xs focus:outline-none focus:border-amber-500 transition-colors text-gray-305"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Duration (Minutes)</label>
                  <input
                    type="number" min="5" value={classForm.duration}
                    onChange={e => setClassForm(prev => ({ ...prev, duration: e.target.value }))}
                    className="w-full bg-[#080b13] border border-gray-855 px-3.5 py-2.5 rounded-xl text-xs focus:outline-none focus:border-amber-500 transition-colors text-gray-205"
                  />
                </div>
                <button
                  type="submit" disabled={submittingClass || !selectedCourse}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-black text-xs font-bold hover:opacity-90 disabled:opacity-40 transition-opacity"
                >
                  {submittingClass ? 'Scheduling...' : 'Schedule Session'}
                </button>
              </form>
            </div>
          </div>
        </div>
      );
    }

    // ─── SUBVIEW: REVENUE ────────────────────────────────────────────────────
    if (currentPath === '/dashboard/instructor/revenue') {
      // Generate some mock invoicing logs based on enrolled student performance
      const salesLog = [];
      data?.coursesPerformance?.forEach((course, idx) => {
        if (course.studentsEnrolled > 0) {
          salesLog.push({
            id: `TXN-5590-${idx}`,
            student: `student_${idx + 1}@lms.edu`,
            courseTitle: course.title,
            amount: `$${(course.studentsEnrolled * 49.99).toFixed(2)}`,
            date: new Date(Date.now() - idx * 24 * 3600 * 1000).toLocaleDateString(),
            status: 'Completed'
          });
        }
      });

      return (
        <div className="space-y-8">
          <div>
            <h2 className="font-extrabold text-2xl tracking-tight">Earnings & Revenue Ledger</h2>
            <p className="text-gray-400 text-xs mt-1">Review payouts, billing transcripts, and incoming balances.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="glass-panel p-6 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 space-y-2 col-span-1">
              <span className="text-2xl">💰</span>
              <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Total Faculty Earnings</p>
              <p className="text-3xl font-extrabold text-emerald-400">${data?.totalRevenue || 0}</p>
            </div>

            <div className="glass-panel p-6 rounded-2xl border border-gray-800 space-y-4 md:col-span-2">
              <h3 className="font-bold text-base text-gray-200">Earnings Trend</h3>
              <ResponsiveContainer width="100%" height={150}>
                <LineChart data={revenueData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, color: '#f8fafc', fontSize: 10 }} />
                  <Line type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2} dot={{ fill: '#10b981', r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="glass-panel p-6 rounded-2xl border border-gray-800 space-y-4">
            <h3 className="font-bold text-base text-gray-200">Recent Invoices</h3>
            {salesLog.length === 0 ? (
              <p className="text-gray-500 text-xs py-4 text-center">No transactions registered yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-gray-850 text-gray-500">
                      <th className="py-3 px-4">Transaction ID</th>
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-4">Purchased Course</th>
                      <th className="py-3 px-4">Amount</th>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {salesLog.map(txn => (
                      <tr key={txn.id} className="border-b border-gray-900 text-gray-300 hover:bg-gray-900/20">
                        <td className="py-3.5 px-4 font-mono font-bold text-amber-500">{txn.id}</td>
                        <td className="py-3.5 px-4">{txn.student}</td>
                        <td className="py-3.5 px-4 font-semibold text-gray-200">{txn.courseTitle}</td>
                        <td className="py-3.5 px-4 text-emerald-400 font-bold">{txn.amount}</td>
                        <td className="py-3.5 px-4">{txn.date}</td>
                        <td className="py-3.5 px-4">
                          <span className="px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-bold uppercase">{txn.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      );
    }

    // ─── SUBVIEW: OVERVIEW (DEFAULT) ──────────────────────────────────────────
    return (
      <>
        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { icon: '👥', label: 'Total Students', value: data?.totalStudents || 0, color: 'from-amber-500/10 border-amber-500/20 text-amber-400' },
            { icon: '💰', label: 'Total Revenue', value: `$${data?.totalRevenue || 0}`, color: 'from-emerald-500/10 border-emerald-500/20 text-emerald-400' },
            { icon: '📚', label: 'Active Courses', value: data?.totalCourses || 0, color: 'from-purple-500/10 border-purple-500/20 text-purple-400' },
            { icon: '✅', label: 'Avg Completion', value: `${data?.completionRateAverage || 0}%`, color: 'from-blue-500/10 border-blue-500/20 text-blue-400' },
          ].map((card) => (
            <div key={card.label} className={`glass-panel p-6 rounded-2xl border bg-gradient-to-br ${card.color} space-y-3`}>
              <span className="text-2xl">{card.icon}</span>
              <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">{card.label}</p>
              <p className={`text-3xl font-extrabold ${card.color.split(' ').pop()}`}>{card.value}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Revenue Chart */}
          <div className="glass-panel p-6 rounded-2xl border border-gray-800 space-y-4">
            <h2 className="font-bold text-base">Monthly Revenue Trend</h2>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={revenueData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, color: '#f8fafc', fontSize: 11 }} />
                <Line type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2.5} dot={{ fill: '#10b981', r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Course Performance Table */}
          <div className="glass-panel p-6 rounded-2xl border border-gray-800 space-y-4">
            <h2 className="font-bold text-base">Course Performance</h2>
            <div className="space-y-3">
              {data?.coursesPerformance?.map((course) => (
                <div key={course.courseId} className="flex justify-between items-center py-2.5 border-b border-gray-800/50 text-xs">
                  <div>
                    <p className="font-semibold text-gray-200 line-clamp-1">{course.title}</p>
                    <p className="text-gray-500">{course.studentsEnrolled} students enrolled</p>
                  </div>
                  <div className="text-right space-y-1">
                    <span className="block font-bold text-emerald-400">{course.completionRate}% complete</span>
                    <span className="text-gray-500">⭐ {course.rating || '—'}</span>
                  </div>
                </div>
              ))}
              {(!data?.coursesPerformance || data.coursesPerformance.length === 0) && (
                <p className="text-gray-500 text-xs">No published courses yet.</p>
              )}
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="space-y-4">
          <h2 className="font-bold text-xl tracking-tight">Quick Actions</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { icon: '➕', label: 'Create Course', path: '/dashboard/instructor/courses' },
              { icon: '📡', label: 'Schedule Live Class', path: '/dashboard/instructor/live' },
              { icon: '📝', label: 'New Assignment', path: '/dashboard/assignments' },
              { icon: '🎯', label: 'Create Quiz', path: '/dashboard/quizzes' },
            ].map((action) => (
              <a key={action.label} href={action.path}
                className="glass-panel p-5 rounded-2xl border border-gray-800 hover:border-amber-500/30 hover:bg-amber-500/5 transition-all text-center space-y-2 cursor-pointer block">
                <span className="text-2xl block">{action.icon}</span>
                <span className="text-xs font-semibold text-gray-300">{action.label}</span>
              </a>
            ))}
          </div>
        </div>
      </>
    );
  };

  return (
    <div className="flex min-h-screen bg-[#0b0f19] text-[#f8fafc] font-sans">
      <DashboardSidebar />
      <main className="flex-1 p-8 overflow-auto space-y-10">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Instructor Dashboard</h1>
          <p className="text-gray-400 text-sm mt-1">Monitor your course performance, earnings, and student engagement.</p>
        </div>
        {renderContent()}
      </main>
    </div>
  );
};

export default InstructorDashboard;
