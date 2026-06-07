import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { addToCart } from '../redux/cartSlice';
import api from '../services/api';

const Marketplace = () => {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [level, setLevel] = useState('');

  const dispatch = useDispatch();
  const cartItems = useSelector(state => state.cart.items);

  const fetchCourses = async () => {
    try {
      setLoading(true);
      let queryParams = [];
      if (search) queryParams.push(`search=${search}`);
      if (category) queryParams.push(`category=${category}`);
      if (level) queryParams.push(`level=${level}`);
      
      const queryString = queryParams.length > 0 ? `?${queryParams.join('&')}` : '';
      const response = await api.get(`/courses${queryString}`);
      if (response.data && response.data.success) {
        setCourses(response.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch courses:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCourses();
  }, [category, level]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchCourses();
  };

  const handleAddToCart = (course) => {
    dispatch(addToCart(course));
  };

  const categories = ['All', 'Web Development', 'AI & Machine Learning', 'Cloud Computing', 'Cybersecurity', 'Database Design'];

  return (
    <div className="min-h-screen bg-[#0b0f19] text-[#f8fafc] pt-24 font-sans">
      
      {/* Global Header */}
      <header className="fixed top-0 left-0 w-full z-50 glass-panel py-4 px-6 md:px-12 flex justify-between items-center">
        <div className="flex items-center space-x-3">
          <Link to="/" className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#f59e0b] to-[#d97706] flex items-center justify-center font-bold text-xl text-[#0b0f19] shadow-[0_0_15px_rgba(245,158,11,0.4)]">
            Ω
          </Link>
          <span className="font-bold text-xl tracking-wider text-gradient-gold">SMART LMS</span>
        </div>
        
        <div className="flex items-center space-x-6">
          <Link to="/marketplace" className="text-[#f59e0b] transition-colors text-sm font-medium">Marketplace</Link>
          <Link to="/dashboard" className="text-gray-400 hover:text-white transition-colors text-sm font-medium">Dashboard</Link>
          
          {/* Cart Icon */}
          <Link to="/cart" className="relative flex items-center">
            <span className="text-xl">🛒</span>
            {cartItems.length > 0 && (
              <span className="absolute -top-2 -right-2 bg-[#f59e0b] text-[#0b0f19] text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                {cartItems.length}
              </span>
            )}
          </Link>
        </div>
      </header>

      {/* Main Marketplace Grid */}
      <main className="max-w-7xl mx-auto px-6 md:px-12 py-8 space-y-12">
        
        {/* Banner */}
        <div className="glass-panel p-8 md:p-12 rounded-3xl border border-gray-800 text-center md:text-left grid grid-cols-1 md:grid-cols-2 gap-8 items-center overflow-hidden relative">
          <div className="absolute top-0 right-0 w-48 h-48 bg-[#f59e0b]/5 rounded-full blur-3xl"></div>
          <div className="space-y-4">
            <span className="text-xs text-[#f59e0b] font-bold tracking-widest uppercase">knowledge hub</span>
            <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight">Expand Your <br />Skill Horizons</h1>
            <p className="text-gray-400 text-sm max-w-sm leading-relaxed">
              Unlock access to world-class structured curriculums, certified expert lectures, and contextual AI support.
            </p>
          </div>
          
          {/* Search form */}
          <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row gap-4 justify-end">
            <input
              type="text"
              placeholder="Search course title or topics..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-[#080b13] border border-gray-800 px-5 py-4 rounded-2xl text-sm focus:outline-none focus:border-amber-500 w-full md:max-w-xs transition-colors"
            />
            <button type="submit" className="px-6 py-4 rounded-2xl bg-gradient-to-r from-[#f59e0b] to-[#d97706] text-[#0b0f19] font-semibold hover:opacity-95 transition-opacity">
              Find Course
            </button>
          </form>
        </div>

        {/* Filter controls */}
        <div className="flex flex-wrap items-center justify-between gap-6 border-b border-gray-800 pb-6">
          {/* Category Pills */}
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat === 'All' ? '' : cat)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold tracking-wide border transition-all ${
                  (cat === 'All' && !category) || category === cat
                    ? 'bg-amber-500/10 border-amber-500/30 text-[#f59e0b]'
                    : 'border-gray-800 bg-transparent text-gray-400 hover:text-white hover:border-gray-700'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Level Filter */}
          <div className="flex items-center space-x-3 text-xs">
            <span className="text-gray-500">Skill Level:</span>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="bg-[#080b13] border border-gray-800 px-3 py-2 rounded-lg text-gray-300 focus:outline-none focus:border-amber-500"
            >
              <option value="">All Levels</option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
        </div>

        {/* Courses Cards Grid */}
        {loading ? (
          <div className="py-24 text-center text-gray-500">
            <span className="text-xl">⏳ Loading marketplace catalog...</span>
          </div>
        ) : courses.length === 0 ? (
          <div className="py-24 text-center text-gray-500">
            <span className="text-xl">⚠️ No courses matched your filters. Try search adjustments!</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {courses.map((course) => {
              const inCart = cartItems.some(item => item._id === course._id);
              return (
                <div key={course._id} className="glass-panel rounded-2xl overflow-hidden border border-gray-800 glass-panel-hover flex flex-col justify-between h-[450px]">
                  
                  {/* Thumbnail Fallback */}
                  <div className="aspect-video bg-gradient-to-tr from-slate-900 to-slate-800 flex items-center justify-center relative">
                    <span className="text-4xl">📚</span>
                    <span className="absolute bottom-3 left-3 bg-[#0b0f19]/80 border border-gray-800 text-[10px] uppercase font-bold tracking-widest text-[#f59e0b] px-2.5 py-1 rounded-md">
                      {course.category}
                    </span>
                    <span className="absolute bottom-3 right-3 bg-amber-500/10 border border-amber-500/20 text-[10px] font-bold text-amber-500 px-2 py-0.5 rounded uppercase">
                      {course.level}
                    </span>
                  </div>

                  {/* Body Content */}
                  <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <Link to={`/courses/${course._id}`} className="font-bold text-lg hover:text-[#f59e0b] line-clamp-1 transition-colors">
                        {course.title}
                      </Link>
                      <p className="text-gray-400 text-xs leading-relaxed line-clamp-2">
                        {course.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <span>Instructor: <strong className="text-gray-300">{course.instructor?.name}</strong></span>
                      <span>👥 {course.studentsCount} Students</span>
                    </div>
                  </div>

                  {/* Footer Action items */}
                  <div className="px-6 py-4 bg-[#080b13] border-t border-gray-800/60 flex items-center justify-between">
                    <span className="text-lg font-bold text-gradient-gold">${course.price}</span>
                    <div className="flex space-x-2">
                      <Link to={`/courses/${course._id}`} className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-gray-800 hover:border-gray-600 transition-colors">
                        Syllabus
                      </Link>
                      <button
                        onClick={() => handleAddToCart(course)}
                        disabled={inCart}
                        className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                          inCart
                            ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 cursor-default'
                            : 'bg-gradient-to-r from-[#f59e0b] to-[#d97706] text-[#0b0f19] hover:opacity-90'
                        }`}
                      >
                        {inCart ? '✓ Added' : 'Add Cart'}
                      </button>
                    </div>
                  </div>

                </div>
              );
            })}
          </div>
        )}

      </main>
    </div>
  );
};

export default Marketplace;
