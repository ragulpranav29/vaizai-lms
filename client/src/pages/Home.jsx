import React from 'react';
import { Link } from 'react-router-dom';

const Home = () => {
  return (
    <div className="min-h-screen bg-[#0b0f19] text-[#f8fafc] overflow-x-hidden font-sans">
      
      {/* Premium Header */}
      <header className="fixed top-0 left-0 w-full z-50 glass-panel py-4 px-6 md:px-12 flex justify-between items-center">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#f59e0b] to-[#d97706] flex items-center justify-center font-bold text-xl text-[#0b0f19] shadow-[0_0_15px_rgba(245,158,11,0.4)]">
            Ω
          </div>
          <span className="font-bold text-xl tracking-wider text-gradient-gold">SMART LMS</span>
        </div>
        
        <nav className="hidden md:flex space-x-8 text-sm font-medium tracking-wide">
          <Link to="/" className="text-[#f59e0b] transition-colors">Home</Link>
          <Link to="/marketplace" className="text-gray-400 hover:text-white transition-colors">Marketplace</Link>
          <Link to="/dashboard" className="text-gray-400 hover:text-white transition-colors">Dashboard</Link>
        </nav>
        
        <div className="flex space-x-4">
          <Link to="/login" className="px-5 py-2 rounded-xl text-sm font-medium border border-gray-700 hover:border-gray-500 transition-colors">
            Log In
          </Link>
          <Link to="/register" className="px-5 py-2 rounded-xl text-sm font-medium bg-gradient-to-r from-[#f59e0b] to-[#d97706] text-[#0b0f19] hover:opacity-90 shadow-[0_4px_20px_rgba(245,158,11,0.2)] transition-opacity">
            Sign Up
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-6 md:px-12 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <div className="space-y-8 animate-slide-up">
          <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-xs font-semibold tracking-wider text-[#f59e0b]">
            <span>✨ REVOLUTIONIZING DIGITAL ACADEMICS</span>
          </div>
          <h1 className="text-4xl md:text-6xl font-extrabold leading-tight tracking-tight">
            Learn Smarter. <br />
            Teach Faster. <br />
            With <span className="text-gradient-gold">AI Assistance</span>.
          </h1>
          <p className="text-gray-400 text-lg leading-relaxed max-w-lg">
            Experience a state-of-the-art virtual classroom. Built-in WebRTC streaming, TF-IDF automated plagiarism engines, and dynamic PDF certificates verify your skills instantly.
          </p>
          <div className="flex space-x-4">
            <Link to="/marketplace" className="px-8 py-4 rounded-2xl text-base font-semibold bg-gradient-to-r from-[#f59e0b] to-[#d97706] text-[#0b0f19] hover:scale-[1.02] transition-transform shadow-[0_8px_30px_rgba(245,158,11,0.3)]">
              Explore Courses
            </Link>
            <Link to="/register" className="px-8 py-4 rounded-2xl text-base font-semibold border border-gray-700 hover:border-gray-500 transition-colors">
              Get Started Free
            </Link>
          </div>
        </div>

        {/* Feature Graphic Banner */}
        <div className="relative flex justify-center lg:justify-end animate-fade-in">
          <div className="w-[320px] md:w-[480px] h-[320px] md:h-[480px] rounded-full bg-gradient-to-tr from-amber-500 to-purple-600 opacity-20 blur-[80px] absolute -z-10"></div>
          <div className="glass-panel p-6 rounded-3xl w-full max-w-[500px] border border-gray-800 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full blur-2xl"></div>
            <div className="flex justify-between items-center mb-6">
              <div className="flex space-x-2">
                <span className="w-3 h-3 rounded-full bg-red-500/80"></span>
                <span className="w-3 h-3 rounded-full bg-yellow-500/80"></span>
                <span className="w-3 h-3 rounded-full bg-green-500/80"></span>
              </div>
              <span className="text-xs text-gray-500">live-streaming-console</span>
            </div>
            {/* Mock live classroom display */}
            <div className="bg-[#080b13] rounded-2xl p-4 space-y-4 border border-gray-800">
              <div className="aspect-video w-full rounded-xl bg-slate-900 border border-slate-800 flex flex-col justify-between p-3 relative overflow-hidden">
                <div className="px-2 py-1 rounded bg-[#0b0f19]/80 border border-gray-800 text-[10px] text-red-500 font-bold self-start flex items-center space-x-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-ping"></span>
                  <span>LIVE CLASSROOM</span>
                </div>
                <div className="flex justify-between items-center text-xs text-gray-400">
                  <span>Dr. Alex Rivera (Instructor)</span>
                  <span>142 Participated</span>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <div className="flex space-x-2">
                  <button className="w-8 h-8 rounded-lg bg-gray-800 border border-gray-700 flex items-center justify-center text-xs">🎙️</button>
                  <button className="w-8 h-8 rounded-lg bg-gray-800 border border-gray-700 flex items-center justify-center text-xs">📹</button>
                  <button className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-xs text-amber-500 font-bold">✋ Raised</button>
                </div>
                <span className="text-[10px] text-emerald-400 font-bold">● Active connection</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Modern Features Grid */}
      <section className="py-24 bg-[#090d16] border-y border-gray-900">
        <div className="max-w-7xl mx-auto px-6 md:px-12">
          <div className="text-center max-w-2xl mx-auto space-y-4 mb-20">
            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight">
              Enterprise-Ready Educational Infrastructure
            </h2>
            <p className="text-gray-400">
              A comprehensive suite of powerful backend services coupled with elegant, fully reactive UI elements.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="glass-panel p-8 rounded-2xl border border-gray-800 space-y-6">
              <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-2xl text-[#f59e0b]">
                🤖
              </div>
              <h3 className="text-xl font-bold">AI Doubt Tutor</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Connect directly with GPT models trained contextually on course PDFs. Get instant doubt solving during study modules.
              </p>
            </div>

            <div className="glass-panel p-8 rounded-2xl border border-gray-800 space-y-6">
              <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-2xl text-purple-400">
                ⚡
              </div>
              <h3 className="text-xl font-bold">Mesh Live Classes</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Integrated Socket.io WebRTC signaling supports zero-lag streaming, raise hands mechanisms, and active speaker spotlight overlays.
              </p>
            </div>

            <div className="glass-panel p-8 rounded-2xl border border-gray-800 space-y-6">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-2xl text-emerald-400">
                📜
              </div>
              <h3 className="text-xl font-bold">Secure Certifications</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Automatic PDFKit certificate generation on course completion, complete with verification QR codes and SHA hashes.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Premium Footer */}
      <footer className="py-12 border-t border-gray-900 bg-[#080b13] text-gray-500 text-sm">
        <div className="max-w-7xl mx-auto px-6 md:px-12 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center space-x-2">
            <span className="font-bold text-gradient-gold text-base tracking-wider">SMART LMS ACADEMY</span>
          </div>
          <span>&copy; 2026 Smart LMS. Crafted for professional engineering education.</span>
        </div>
      </footer>
    </div>
  );
};

export default Home;
