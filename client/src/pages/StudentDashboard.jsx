import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, useLocation } from 'react-router-dom';
import DashboardSidebar from '../components/layout/DashboardSidebar';
import api from '../services/api';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid
} from 'recharts';

const StatCard = ({ icon, label, value, sub, color = 'amber' }) => {
  const colorMap = {
    amber: 'from-amber-500/10 to-amber-500/5 border-amber-500/20 text-amber-400',
    emerald: 'from-emerald-500/10 to-emerald-500/5 border-emerald-500/20 text-emerald-400',
    purple: 'from-purple-500/10 to-purple-500/5 border-purple-500/20 text-purple-400',
    blue: 'from-blue-500/10 to-blue-500/5 border-blue-500/20 text-blue-400',
  };
  return (
    <div className={`glass-panel p-6 rounded-2xl border bg-gradient-to-br ${colorMap[color]} space-y-3`}>
      <div className="text-2xl">{icon}</div>
      <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">{label}</p>
      <p className={`text-3xl font-extrabold ${colorMap[color].split(' ').pop()}`}>{value}</p>
      {sub && <p className="text-xs text-gray-500">{sub}</p>}
    </div>
  );
};

const StudentDashboard = () => {
  const { user } = useSelector(state => state.auth);
  const location = useLocation();
  const [enrollments, setEnrollments] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [enrollRes, analyticsRes] = await Promise.all([
          api.get('/enrollments/my-courses'),
          api.get('/analytics/student')
        ]);
        if (enrollRes.data?.success) setEnrollments(enrollRes.data.data);
        if (analyticsRes.data?.success) setAnalytics(analyticsRes.data.data);
      } catch (err) {
        console.error('Dashboard data fetch error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const activityData = [
    { day: 'Mon', hours: 1.5 }, { day: 'Tue', hours: 2.8 }, { day: 'Wed', hours: 0.5 },
    { day: 'Thu', hours: 3.2 }, { day: 'Fri', hours: 2.0 }, { day: 'Sat', hours: 4.1 }, { day: 'Sun', hours: 1.8 },
  ];

  const currentPath = location.pathname;

  const renderContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center py-20">
          <p className="text-gray-500 text-sm">Loading your dashboard data...</p>
        </div>
      );
    }

    // ─── SUBVIEW: MY COURSES ────────────────────────────────────────────────
    if (currentPath === '/dashboard/my-courses') {
      return (
        <div className="space-y-6">
          <div>
            <h2 className="font-extrabold text-2xl tracking-tight">My Enrolled Courses</h2>
            <p className="text-gray-400 text-xs mt-1">Keep pushing forward. Resume your active modules below.</p>
          </div>

          {enrollments.length === 0 ? (
            <div className="glass-panel p-16 text-center rounded-2xl border border-dashed border-gray-800 space-y-4">
              <span className="text-5xl block">📚</span>
              <p className="text-gray-400 text-sm">You are not enrolled in any courses yet.</p>
              <Link to="/marketplace" className="inline-block px-6 py-3 bg-[#f59e0b] hover:bg-amber-500 text-black font-bold text-xs rounded-xl transition-all">
                Browse Marketplace
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {enrollments.map((enroll) => (
                <div key={enroll._id} className="glass-panel p-6 rounded-2xl border border-gray-800 flex flex-col justify-between space-y-6 glass-panel-hover">
                  <div className="flex items-start space-x-4">
                    <span className="text-3xl p-3 bg-slate-900 border border-gray-800 rounded-xl">📘</span>
                    <div className="space-y-1">
                      <h3 className="font-bold text-base text-gray-100 line-clamp-1">{enroll.course?.title}</h3>
                      <p className="text-xs text-gray-500">Instructor: {enroll.course?.instructor?.name}</p>
                      <p className="text-xs text-gray-400 capitalize">{enroll.course?.level} • {enroll.course?.category}</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[10px] font-bold text-gray-400">
                        <span>Course Completion Progress</span>
                        <span className="text-amber-400">{enroll.progress}%</span>
                      </div>
                      <div className="h-2 bg-gray-900 rounded-full overflow-hidden border border-gray-850">
                        <div className="h-full bg-gradient-to-r from-amber-500 to-amber-600 rounded-full" style={{ width: `${enroll.progress}%` }} />
                      </div>
                    </div>

                    <Link
                      to={`/courses/${enroll.course?._id}`}
                      className="block w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-black text-xs font-bold text-center hover:opacity-95 transition-opacity"
                    >
                      Resume Learning →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    // ─── SUBVIEW: ANALYTICS ──────────────────────────────────────────────────
    if (currentPath === '/dashboard/analytics') {
      return (
        <div className="space-y-8">
          <div>
            <h2 className="font-extrabold text-2xl tracking-tight">Performance Analytics</h2>
            <p className="text-gray-400 text-xs mt-1">Detailed review of study metrics, quizzes, and strengths.</p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard icon="⏱️" label="Study Hours" value={`${analytics?.totalStudyHours || 0}h`} sub="Total learning hours" color="purple" />
            <StatCard icon="🎯" label="Quiz Pass Rate" value={`${analytics?.quizStats?.quizPassRate || 0}%`} sub="Overall pass accuracy" color="blue" />
            <StatCard icon="📚" label="Avg Quiz Score" value={`${analytics?.quizStats?.averageQuizScore || 0}%`} sub="Across all attempts" color="amber" />
            <StatCard icon="📜" label="Certificates" value={analytics?.totalCertificates || 0} sub="Earned completions" color="emerald" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="glass-panel p-6 rounded-2xl border border-gray-800 space-y-4 lg:col-span-2">
              <h3 className="font-bold text-base text-gray-200">Study Frequency (weekly)</h3>
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={activityData}>
                  <defs>
                    <linearGradient id="studyGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="day" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, color: '#f8fafc', fontSize: 11 }} />
                  <Area type="monotone" dataKey="hours" stroke="#f59e0b" strokeWidth={2} fill="url(#studyGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="glass-panel p-6 rounded-2xl border border-gray-800 space-y-6 flex flex-col justify-between">
              <div className="space-y-4">
                <h3 className="font-bold text-base text-gray-200">🎯 Topic Strength Profile</h3>
                
                <div className="space-y-3">
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Mastered Topics ({analytics?.strongTopics?.length || 0})</p>
                  <div className="flex flex-wrap gap-2">
                    {analytics?.strongTopics?.map((topic, i) => (
                      <span key={i} className="px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold text-[10px] rounded-lg">{topic}</span>
                    ))}
                    {(!analytics?.strongTopics || analytics.strongTopics.length === 0) && (
                      <span className="text-gray-500 text-xs">No topics mastered yet.</span>
                    )}
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Weak Areas ({analytics?.weakTopics?.length || 0})</p>
                  <div className="flex flex-wrap gap-2">
                    {analytics?.weakTopics?.map((topic, i) => (
                      <span key={i} className="px-2.5 py-1 bg-red-500/10 border border-red-500/20 text-red-400 font-bold text-[10px] rounded-lg">{topic}</span>
                    ))}
                    {(!analytics?.weakTopics || analytics.weakTopics.length === 0) && (
                      <span className="text-gray-500 text-xs">No weak topics flagged! Keep it up.</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // ─── SUBVIEW: NOTIFICATIONS ──────────────────────────────────────────────
    if (currentPath === '/dashboard/notifications') {
      const mockNotifications = [
        { id: 1, type: 'info', title: 'Welcome to Smart LMS!', msg: 'Dive into the marketplace to choose your first path.', date: '10 mins ago', icon: '🎉' },
        { id: 2, type: 'success', title: 'Enrollment Activated', msg: 'Your payment was successfully received. Start learning today!', date: '2 hours ago', icon: '💳' },
        { id: 3, type: 'warn', title: 'Assignment Due Date', msg: 'Ensure you submit assignment deliverables on time.', date: '1 day ago', icon: '📝' }
      ];

      return (
        <div className="space-y-6">
          <div>
            <h2 className="font-extrabold text-2xl tracking-tight">Recent Notifications</h2>
            <p className="text-gray-400 text-xs mt-1">Real-time alerts and activity updates.</p>
          </div>

          <div className="space-y-4">
            {mockNotifications.map(n => (
              <div key={n.id} className="glass-panel p-5 rounded-2xl border border-gray-800 flex items-start space-x-4">
                <span className="text-2xl p-2.5 bg-slate-900 border border-gray-800 rounded-xl shrink-0">{n.icon}</span>
                <div className="flex-1 space-y-1">
                  <div className="flex justify-between items-center">
                    <h4 className="font-bold text-sm text-gray-200">{n.title}</h4>
                    <span className="text-[10px] text-gray-500">{n.date}</span>
                  </div>
                  <p className="text-xs text-gray-400 leading-relaxed">{n.msg}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // ─── SUBVIEW: OVERVIEW (DEFAULT) ──────────────────────────────────────────
    return (
      <>
        {/* Welcome Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">
              Welcome back, <span className="text-gradient-gold">{user?.name?.split(' ')[0]}</span> 👋
            </h1>
            <p className="text-gray-400 text-sm mt-1">Here's a snapshot of your learning journey today.</p>
          </div>
          <div className="text-sm text-gray-500">{new Date().toLocaleDateString('en-US', { weekday:'long', year:'numeric', month:'long', day:'numeric' })}</div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard icon="📚" label="Enrolled Courses" value={enrollments.length} sub="Active enrollments" color="amber" />
          <StatCard icon="⏱️" label="Study Hours" value={`${analytics?.totalStudyHours || 0}h`} sub="Total recorded time" color="purple" />
          <StatCard icon="🎯" label="Avg Quiz Score" value={`${analytics?.quizStats?.averageQuizScore || 0}%`} sub="Across all attempts" color="blue" />
          <StatCard icon="📜" label="Certificates" value={analytics?.totalCertificates || 0} sub="Earned completions" color="emerald" />
        </div>

        {/* Activity Chart */}
        <div className="glass-panel p-6 rounded-2xl border border-gray-800 space-y-4">
          <h2 className="font-bold text-base">Weekly Study Activity</h2>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={activityData}>
              <defs>
                <linearGradient id="studyGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="day" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, color: '#f8fafc', fontSize: 11 }} />
              <Area type="monotone" dataKey="hours" stroke="#f59e0b" strokeWidth={2} fill="url(#studyGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Enrolled Courses List */}
        <div className="space-y-4">
          <h2 className="font-bold text-xl tracking-tight">Your Enrolled Courses</h2>
          {enrollments.length === 0 ? (
            <div className="glass-panel p-10 text-center rounded-2xl border border-dashed border-gray-800 space-y-3">
              <span className="text-4xl block">📭</span>
              <p className="text-gray-400 text-sm">No courses yet. <Link to="/marketplace" className="text-amber-400 font-semibold hover:underline">Browse the Marketplace</Link></p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {enrollments.map((enroll) => (
                <Link key={enroll._id} to={`/courses/${enroll.course?._id}`} className="glass-panel p-5 rounded-2xl border border-gray-800 glass-panel-hover flex items-center space-x-5 block">
                  <div className="w-14 h-14 rounded-xl bg-slate-900 border border-gray-800 flex items-center justify-center text-2xl shrink-0">📘</div>
                  <div className="flex-1 min-w-0 space-y-2">
                    <p className="font-bold text-sm line-clamp-1 text-gray-100">{enroll.course?.title}</p>
                    <p className="text-xs text-gray-500">{enroll.course?.instructor?.name}</p>
                    <div className="flex items-center space-x-2">
                      <div className="flex-1 h-1.5 bg-gray-800 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-amber-500 to-amber-600 rounded-full" style={{ width: `${enroll.progress}%` }} />
                      </div>
                      <span className="text-[10px] font-bold text-amber-400 shrink-0">{enroll.progress}%</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* AI Recommendations */}
        {analytics?.recommendations && analytics.recommendations.length > 0 && (
          <div className="space-y-4">
            <h2 className="font-bold text-xl tracking-tight">🤖 AI Learning Recommendations</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {analytics.recommendations.map((rec, i) => (
                <div key={i} className="glass-panel p-5 rounded-2xl border border-purple-500/20 bg-purple-500/5 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-purple-400">{rec.type}</span>
                  <p className="text-sm text-gray-300 leading-relaxed">{rec.advice}</p>
                  <Link to={rec.actionLink || '/dashboard'} className="inline-block text-xs font-semibold text-purple-400 hover:underline">Take Action →</Link>
                </div>
              ))}
            </div>
          </div>
        )}
      </>
    );
  };

  return (
    <div className="flex min-h-screen bg-[#0b0f19] text-[#f8fafc] font-sans">
      <DashboardSidebar />
      <main className="flex-1 p-8 overflow-auto space-y-10">
        {renderContent()}
      </main>
    </div>
  );
};

export default StudentDashboard;
