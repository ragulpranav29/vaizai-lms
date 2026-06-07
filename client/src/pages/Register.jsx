import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';

const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('student');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError('');
      setSuccess('');
      const response = await api.post('/auth/register', { name, email, password, role });
      if (response.data && response.data.success) {
        setSuccess('Registration successful! Check verification codes below.');
        // For development simulation, we auto-verify user by clicking verify link directly!
        const verifyToken = response.data.verificationToken;
        if (verifyToken) {
          setSuccess(`Registration successful! Click here to automatically verify and login:`);
        }
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleAutoVerify = async (token) => {
    try {
      setLoading(true);
      const res = await api.get(`/auth/verify/${token}`);
      if (res.data && res.data.success) {
        setSuccess('Verification successful! You can now log in.');
      }
    } catch (err) {
      setError('Verification trigger failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0f19] text-[#f8fafc] flex items-center justify-center px-6 md:px-12 font-sans relative overflow-hidden">
      
      {/* Background glow radial */}
      <div className="w-[320px] h-[320px] rounded-full bg-amber-500/10 blur-[80px] absolute -top-16 -left-16 -z-10"></div>
      <div className="w-[320px] h-[320px] rounded-full bg-purple-500/10 blur-[80px] absolute -bottom-16 -right-16 -z-10"></div>

      <div className="glass-panel p-8 md:p-12 rounded-3xl w-full max-w-md border border-gray-800 shadow-2xl space-y-8 animate-slide-up">
        
        <div className="text-center space-y-3">
          <Link to="/" className="inline-flex w-12 h-12 rounded-xl bg-gradient-to-tr from-[#f59e0b] to-[#d97706] items-center justify-center font-bold text-2xl text-[#0b0f19] shadow-[0_0_15px_rgba(245,158,11,0.4)] mb-2">
            Ω
          </Link>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">Create Account</h1>
          <p className="text-gray-400 text-xs leading-relaxed font-medium">
            Join the premium digital academic framework.
          </p>
        </div>

        {/* Status responses indicator */}
        {error && (
          <div className="p-4 bg-red-500/10 border border-red-500/20 text-xs rounded-2xl text-red-400 font-semibold">
            ⚠️ {error}
          </div>
        )}

        {success && (
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 text-xs rounded-2xl text-emerald-400 font-semibold space-y-3">
            <p>✓ {success}</p>
            {success.includes('Click here') && (
              <button
                onClick={() => handleAutoVerify(success.split('verify: ')[1] || 'mock-token')}
                className="mt-2 text-xs bg-[#f59e0b] text-[#0b0f19] px-4 py-2 rounded-xl font-bold hover:scale-[1.02] transition-transform block"
              >
                Auto-Verify Email
              </button>
            )}
            {success.includes('You can now log in') && (
              <Link to="/login" className="inline-block text-xs bg-[#f59e0b] text-[#0b0f19] px-4 py-2 rounded-xl font-bold hover:scale-[1.02] transition-transform">
                Log In Now
              </Link>
            )}
          </div>
        )}

        {/* Register Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <label className="text-xs text-gray-400 font-semibold uppercase tracking-wider block">Full Name</label>
            <input
              type="text"
              placeholder="Alex Smith"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full bg-[#080b13] border border-gray-800 px-4 py-3 rounded-2xl text-sm focus:outline-none focus:border-amber-500 transition-colors"
            />
          </div>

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
            <label className="text-xs text-gray-400 font-semibold uppercase tracking-wider block">Password</label>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full bg-[#080b13] border border-gray-800 px-4 py-3 rounded-2xl text-sm focus:outline-none focus:border-amber-500 transition-colors"
            />
          </div>

          {/* Role selector */}
          <div className="space-y-2">
            <label className="text-xs text-gray-400 font-semibold uppercase tracking-wider block">Choose Academic Role</label>
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setRole('student')}
                className={`py-3 rounded-2xl text-xs font-bold border transition-colors ${
                  role === 'student'
                    ? 'bg-amber-500/10 border-amber-500/30 text-[#f59e0b]'
                    : 'border-gray-800 text-gray-400 hover:border-gray-700'
                }`}
              >
                🎓 Student
              </button>
              <button
                type="button"
                onClick={() => setRole('instructor')}
                className={`py-3 rounded-2xl text-xs font-bold border transition-colors ${
                  role === 'instructor'
                    ? 'bg-amber-500/10 border-amber-500/30 text-[#f59e0b]'
                    : 'border-gray-800 text-gray-400 hover:border-gray-700'
                }`}
              >
                👨‍🏫 Instructor
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#f59e0b] to-[#d97706] text-[#0b0f19] font-bold text-sm hover:opacity-90 transition-opacity shadow-[0_4px_20px_rgba(245,158,11,0.2)]"
          >
            {loading ? 'Creating...' : 'Register Account'}
          </button>
        </form>

        <div className="text-center text-xs text-gray-500">
          <span>Already have an account? </span>
          <Link to="/login" className="text-[#f59e0b] font-semibold hover:underline">Log In</Link>
        </div>

      </div>
    </div>
  );
};

export default Register;
