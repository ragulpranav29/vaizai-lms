import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { authStart, authSuccess, authFailure, clearAuthError } from '../redux/authSlice';
import api from '../services/api';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error } = useSelector((state) => state.auth);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      dispatch(authStart());
      const response = await api.post('/auth/login', { email, password });
      if (response.data && response.data.success) {
        dispatch(authSuccess({
          user: response.data.user,
          token: response.data.accessToken
        }));
        navigate('/dashboard');
      }
    } catch (err) {
      const errorMsg = err.response?.data?.error || 'Authentication login failed.';
      dispatch(authFailure(errorMsg));
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0f19] text-[#f8fafc] flex items-center justify-center px-6 md:px-12 font-sans relative overflow-hidden">
      
      {/* Background soft radial glow */}
      <div className="w-[320px] h-[320px] rounded-full bg-amber-500/10 blur-[80px] absolute -top-16 -left-16 -z-10"></div>
      <div className="w-[320px] h-[320px] rounded-full bg-purple-500/10 blur-[80px] absolute -bottom-16 -right-16 -z-10"></div>

      {/* Login Card */}
      <div className="glass-panel p-8 md:p-12 rounded-3xl w-full max-w-md border border-gray-800 shadow-2xl space-y-8 animate-slide-up">
        
        <div className="text-center space-y-3">
          <Link to="/" className="inline-flex w-12 h-12 rounded-xl bg-gradient-to-tr from-[#f59e0b] to-[#d97706] items-center justify-center font-bold text-2xl text-[#0b0f19] shadow-[0_0_15px_rgba(245,158,11,0.4)] mb-2">
            Ω
          </Link>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">Welcome Back</h1>
          <p className="text-gray-400 text-xs leading-relaxed">
            Enter credentials below to resume your learning sessions.
          </p>
        </div>

        {/* Errors indicator */}
        {error && (
          <div className="p-4 bg-red-500/10 border border-red-500/20 text-xs rounded-2xl text-red-400 font-semibold flex justify-between items-center">
            <span>⚠️ {error}</span>
            <button onClick={() => dispatch(clearAuthError())} className="font-bold hover:text-white">✕</button>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="text-xs text-gray-400 font-semibold uppercase tracking-wider block">Email Address</label>
            <input
              type="email"
              placeholder="name@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full bg-[#080b13] border border-gray-800 px-4 py-3 rounded-2xl text-sm focus:outline-none focus:border-amber-500 transition-colors"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-xs text-gray-400 font-semibold uppercase tracking-wider block">Password</label>
              <Link to="/forgot-password" className="text-xs text-[#f59e0b] hover:underline">Forgot?</Link>
            </div>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full bg-[#080b13] border border-gray-800 px-4 py-3 rounded-2xl text-sm focus:outline-none focus:border-amber-500 transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#f59e0b] to-[#d97706] text-[#0b0f19] font-bold text-sm hover:opacity-90 transition-opacity shadow-[0_4px_20px_rgba(245,158,11,0.2)]"
          >
            {loading ? 'Logging In...' : 'Access Dashboard'}
          </button>
        </form>

        <div className="text-center text-xs text-gray-500">
          <span>Don't have an account? </span>
          <Link to="/register" className="text-[#f59e0b] font-semibold hover:underline">Sign Up</Link>
        </div>

      </div>
    </div>
  );
};

export default Login;
