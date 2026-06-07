import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logoutUser } from '../../redux/authSlice';
import api from '../../services/api';

/**
 * DashboardSidebar - Responsive sidebar navigation for all dashboard roles.
 * Adapts navigation items based on the user's role (student/instructor/admin/superadmin).
 */
const DashboardSidebar = () => {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (_) {}
    dispatch(logoutUser());
    navigate('/login');
  };

  // Navigation items keyed by role
  const navItems = {
    student: [
      { icon: '🏠', label: 'Overview', path: '/dashboard' },
      { icon: '📚', label: 'My Courses', path: '/dashboard/my-courses' },
      { icon: '📈', label: 'Analytics', path: '/dashboard/analytics' },
      { icon: '📝', label: 'Assignments', path: '/dashboard/assignments' },
      { icon: '🎯', label: 'Quizzes', path: '/dashboard/quizzes' },
      { icon: '🤖', label: 'AI Tutor', path: '/dashboard/ai-tutor' },
      { icon: '📜', label: 'Certificates', path: '/dashboard/certificates' },
      { icon: '🔔', label: 'Notifications', path: '/dashboard/notifications' },
    ],
    instructor: [
      { icon: '🏠', label: 'Overview', path: '/dashboard' },
      { icon: '📚', label: 'My Courses', path: '/dashboard/instructor/courses' },
      { icon: '📡', label: 'Live Classes', path: '/dashboard/instructor/live' },
      { icon: '📊', label: 'Analytics', path: '/dashboard/instructor/analytics' },
      { icon: '📝', label: 'Assignments', path: '/dashboard/assignments' },
      { icon: '💰', label: 'Revenue', path: '/dashboard/instructor/revenue' },
    ],
    admin: [
      { icon: '🏠', label: 'Overview', path: '/dashboard' },
      { icon: '👥', label: 'Users', path: '/dashboard/admin/users' },
      { icon: '📚', label: 'Courses', path: '/dashboard/admin/courses' },
      { icon: '💳', label: 'Payments', path: '/dashboard/admin/payments' },
      { icon: '📊', label: 'Analytics', path: '/dashboard/admin/analytics' },
    ],
    superadmin: [
      { icon: '🏠', label: 'Overview', path: '/dashboard' },
      { icon: '👥', label: 'Users', path: '/dashboard/admin/users' },
      { icon: '📚', label: 'Courses', path: '/dashboard/admin/courses' },
      { icon: '💳', label: 'Payments', path: '/dashboard/admin/payments' },
      { icon: '📊', label: 'Analytics', path: '/dashboard/admin/analytics' },
    ],
  };

  const items = navItems[user?.role] || navItems.student;

  return (
    <aside
      className={`${collapsed ? 'w-16' : 'w-64'} transition-all duration-300 bg-[#090d16] border-r border-gray-900 min-h-screen flex flex-col`}
    >
      {/* Logo */}
      <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between'} px-4 py-5 border-b border-gray-900`}>
        {!collapsed && (
          <Link to="/" className="flex items-center space-x-2">
            <span className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#f59e0b] to-[#d97706] flex items-center justify-center font-bold text-sm text-[#0b0f19]">Ω</span>
            <span className="font-bold text-sm text-gradient-gold tracking-wider">SMART LMS</span>
          </Link>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="w-8 h-8 rounded-lg bg-gray-900 border border-gray-800 flex items-center justify-center text-gray-400 hover:text-white transition-colors text-xs"
        >
          {collapsed ? '▶' : '◀'}
        </button>
      </div>

      {/* User info */}
      {!collapsed && (
        <div className="px-4 py-4 border-b border-gray-900">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500/20 to-purple-500/20 border border-gray-800 flex items-center justify-center text-lg font-bold text-amber-400">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div>
              <p className="font-semibold text-sm text-gray-100 line-clamp-1">{user?.name}</p>
              <span className="text-[10px] uppercase font-bold tracking-wider text-amber-500">{user?.role}</span>
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {items.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              title={collapsed ? item.label : ''}
              className={`flex items-center ${collapsed ? 'justify-center' : 'space-x-3'} px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                isActive
                  ? 'bg-amber-500/10 border border-amber-500/20 text-amber-400'
                  : 'text-gray-400 hover:text-white hover:bg-gray-900/60'
              }`}
            >
              <span className="text-base">{item.icon}</span>
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Footer actions */}
      <div className={`px-3 py-4 border-t border-gray-900 space-y-2`}>
        <Link
          to="/marketplace"
          className={`flex items-center ${collapsed ? 'justify-center' : 'space-x-3'} px-3 py-2.5 rounded-xl text-xs font-semibold text-gray-400 hover:text-white hover:bg-gray-900/60 transition-all`}
        >
          <span className="text-base">🛒</span>
          {!collapsed && <span>Marketplace</span>}
        </Link>
        <button
          onClick={handleLogout}
          className={`w-full flex items-center ${collapsed ? 'justify-center' : 'space-x-3'} px-3 py-2.5 rounded-xl text-xs font-semibold text-red-400 hover:bg-red-500/10 transition-all`}
        >
          <span className="text-base">🚪</span>
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );
};

export default DashboardSidebar;
