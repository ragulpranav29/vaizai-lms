import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';

// Public Pages
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Marketplace from './pages/Marketplace';
import CourseDetails from './pages/CourseDetails';
import Cart from './pages/Cart';

// Dashboard Pages
import StudentDashboard from './pages/StudentDashboard';
import InstructorDashboard from './pages/InstructorDashboard';
import AdminDashboard from './pages/AdminDashboard';
import InstructorCourses from './pages/InstructorCourses';
import StudentAssignments from './pages/StudentAssignments';
import Certificates from './pages/Certificates';
import AITutor from './pages/AITutor';
import QuizPage from './pages/QuizPage';
import LiveClassRoom from './pages/LiveClassRoom';

// Guards
import ProtectedRoute from './components/ProtectedRoute';

/* ─────────────────────────────────────────────────────────────
   Smart Dashboard Redirector:
   Sends each role to the correct dashboard variant on /dashboard
──────────────────────────────────────────────────────────────── */
const DashboardRedirect = () => {
  const { user } = useSelector(state => state.auth);
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'instructor') return <InstructorDashboard />;
  if (user.role === 'admin' || user.role === 'superadmin') return <AdminDashboard />;
  return <StudentDashboard />;
};

const App = () => {
  return (
    <BrowserRouter>
      <Routes>
        {/* ── Public Routes ─────────────────────────────────── */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/marketplace" element={<Marketplace />} />
        <Route path="/courses/:id" element={<CourseDetails />} />
        <Route path="/cart" element={<Cart />} />

        {/* Certificate Verification (public QR scan target) */}
        <Route path="/verify-certificate/:certificateId" element={
          <div className="min-h-screen bg-[#0b0f19] text-[#f8fafc] flex items-center justify-center p-8 font-sans">
            <div className="glass-panel p-10 rounded-3xl border border-gray-800 text-center space-y-4 max-w-md">
              <span className="text-5xl block">🔗</span>
              <h1 className="text-xl font-extrabold">Certificate Verification</h1>
              <p className="text-gray-400 text-sm">Redirecting to the backend verification portal…</p>
            </div>
          </div>
        } />

        {/* ── Student Routes ────────────────────────────────── */}
        <Route path="/dashboard" element={<ProtectedRoute><DashboardRedirect /></ProtectedRoute>} />
        <Route path="/dashboard/my-courses" element={<ProtectedRoute roles={['student']}><StudentDashboard /></ProtectedRoute>} />
        <Route path="/dashboard/analytics" element={<ProtectedRoute roles={['student']}><StudentDashboard /></ProtectedRoute>} />
        <Route path="/dashboard/assignments" element={<ProtectedRoute><StudentAssignments /></ProtectedRoute>} />
        <Route path="/dashboard/quizzes" element={<ProtectedRoute roles={['student', 'instructor']}><QuizPage /></ProtectedRoute>} />
        <Route path="/dashboard/quizzes/:quizId" element={<ProtectedRoute roles={['student', 'instructor']}><QuizPage /></ProtectedRoute>} />
        <Route path="/dashboard/certificates" element={<ProtectedRoute roles={['student']}><Certificates /></ProtectedRoute>} />
        <Route path="/dashboard/ai-tutor" element={<ProtectedRoute roles={['student']}><AITutor /></ProtectedRoute>} />
        <Route path="/dashboard/notifications" element={<ProtectedRoute><StudentDashboard /></ProtectedRoute>} />

        {/* ── Instructor Routes ─────────────────────────────── */}
        <Route path="/dashboard/instructor/courses" element={<ProtectedRoute roles={['instructor', 'admin', 'superadmin']}><InstructorCourses /></ProtectedRoute>} />
        <Route path="/dashboard/instructor/analytics" element={<ProtectedRoute roles={['instructor', 'admin', 'superadmin']}><InstructorDashboard /></ProtectedRoute>} />
        <Route path="/dashboard/instructor/live" element={<ProtectedRoute roles={['instructor', 'admin', 'superadmin']}><InstructorDashboard /></ProtectedRoute>} />
        <Route path="/dashboard/instructor/revenue" element={<ProtectedRoute roles={['instructor', 'admin', 'superadmin']}><InstructorDashboard /></ProtectedRoute>} />

        {/* ── Admin Routes ──────────────────────────────────── */}
        <Route path="/dashboard/admin/users" element={<ProtectedRoute roles={['admin', 'superadmin']}><AdminDashboard /></ProtectedRoute>} />
        <Route path="/dashboard/admin/courses" element={<ProtectedRoute roles={['admin', 'superadmin']}><AdminDashboard /></ProtectedRoute>} />
        <Route path="/dashboard/admin/payments" element={<ProtectedRoute roles={['admin', 'superadmin']}><AdminDashboard /></ProtectedRoute>} />
        <Route path="/dashboard/admin/analytics" element={<ProtectedRoute roles={['admin', 'superadmin']}><AdminDashboard /></ProtectedRoute>} />

        {/* ── Live Classroom (WebRTC) ───────────────────────── */}
        <Route path="/live/:roomId" element={<ProtectedRoute><LiveClassRoom /></ProtectedRoute>} />

        {/* ── 404 Fallback ──────────────────────────────────── */}
        <Route path="*" element={
          <div className="min-h-screen bg-[#0b0f19] text-[#f8fafc] flex flex-col items-center justify-center space-y-6 font-sans">
            <span className="text-8xl">404</span>
            <h1 className="text-2xl font-extrabold">Page Not Found</h1>
            <p className="text-gray-400 text-sm">The page you're looking for doesn't exist.</p>
            <a href="/" className="px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 text-black font-bold text-sm hover:opacity-90 transition-opacity">
              Return Home
            </a>
          </div>
        } />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
