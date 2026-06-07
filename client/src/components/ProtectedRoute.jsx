import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';

/**
 * ProtectedRoute - Guards routes by authentication status and role.
 * @param {React.ReactNode} children - The component to render if authorized.
 * @param {string[]} roles - Array of allowed roles. Empty means any authenticated user is allowed.
 */
const ProtectedRoute = ({ children, roles = [] }) => {
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const location = useLocation();

  // If user is not authenticated, redirect to login, preserving intended destination
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If roles are specified and user's role is not in the list, redirect to unauthorized page
  if (roles.length > 0 && user && !roles.includes(user.role)) {
    return (
      <div className="min-h-screen bg-[#0b0f19] text-[#f8fafc] flex items-center justify-center font-sans">
        <div className="text-center space-y-4">
          <span className="text-6xl block">🚫</span>
          <h1 className="text-2xl font-extrabold">Access Denied</h1>
          <p className="text-gray-400 text-sm">
            Your role (<strong className="text-amber-400">{user.role}</strong>) is not authorized for this page.
          </p>
        </div>
      </div>
    );
  }

  return children;
};

export default ProtectedRoute;
