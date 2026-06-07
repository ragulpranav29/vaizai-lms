import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { addToCart } from '../redux/cartSlice';
import api from '../services/api';

const CourseDetails = () => {
  const { id } = useParams();
  const [course, setCourse] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  // Enrollment & Player State
  const [enrollment, setEnrollment] = useState(null);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [playingLesson, setPlayingLesson] = useState(null);
  const [markingProgress, setMarkingProgress] = useState(false);

  const dispatch = useDispatch();
  const cartItems = useSelector(state => state.cart.items);

  const fetchCourseDetails = async () => {
    try {
      const response = await api.get(`/courses/${id}`);
      if (response.data && response.data.success) {
        setCourse(response.data.data);
        setReviews(response.data.reviews || []);
      }
    } catch (err) {
      console.error('Failed to load course detail specs:', err);
    }
  };

  const checkEnrollmentStatus = async () => {
    try {
      const res = await api.get('/enrollments/my-courses');
      if (res.data?.success) {
        const found = res.data.data.find(e => e.course?._id === id);
        if (found) {
          setIsEnrolled(true);
          setEnrollment(found);
        }
      }
    } catch (_) {}
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await Promise.all([fetchCourseDetails(), checkEnrollmentStatus()]);
      setLoading(false);
    };
    init();
  }, [id]);

  const handleAddToCart = () => {
    if (course) {
      dispatch(addToCart(course));
    }
  };

  const handlePlayLesson = (lesson) => {
    if (!isEnrolled && !lesson.freePreview) return;
    setPlayingLesson(lesson);
  };

  const handleMarkAsCompleted = async (lessonId) => {
    if (!course || !enrollment) return;
    setMarkingProgress(true);
    try {
      const res = await api.post(`/enrollments/progress/${course._id}/${lessonId}`, {
        watchTime: 120, // simulate 2 mins watch time
        isCompleted: true
      });
      if (res.data?.success) {
        // Update local enrollment progress
        setEnrollment(prev => ({
          ...prev,
          progress: res.data.progress,
          completedLessons: res.data.completedLessons,
          completedAt: res.data.completedAt
        }));
        // Update completed status in the playing lesson popup
        setPlayingLesson(null);
      }
    } catch (err) {
      console.error('Failed to update learning progress:', err);
    } finally {
      setMarkingProgress(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0b0f19] text-[#f8fafc] flex items-center justify-center font-sans">
        <span className="text-xl">⏳ Loading course outline syllabus...</span>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-[#0b0f19] text-[#f8fafc] flex items-center justify-center font-sans">
        <span className="text-xl">⚠️ Course not found. <Link to="/marketplace" className="text-[#f59e0b]">Return to Marketplace</Link></span>
      </div>
    );
  }

  const inCart = cartItems.some(item => item._id === course._id);

  return (
    <div className="min-h-screen bg-[#0b0f19] text-[#f8fafc] pt-24 pb-20 font-sans">
      
      {/* Header */}
      <header className="fixed top-0 left-0 w-full z-50 glass-panel py-4 px-6 md:px-12 flex justify-between items-center">
        <div className="flex items-center space-x-3">
          <Link to="/" className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#f59e0b] to-[#d97706] flex items-center justify-center font-bold text-xl text-[#0b0f19] shadow-[0_0_15px_rgba(245,158,11,0.4)]">
            Ω
          </Link>
          <span className="font-bold text-xl tracking-wider text-gradient-gold">SMART LMS</span>
        </div>
        <div className="flex space-x-6 text-sm font-medium">
          <Link to="/marketplace" className="text-gray-400 hover:text-white transition-colors">Marketplace</Link>
          <Link to="/dashboard" className="text-gray-400 hover:text-white transition-colors">Dashboard</Link>
        </div>
      </header>

      {/* Hero Header block */}
      <div className="bg-[#090d16] border-b border-gray-900 py-16 px-6 md:px-12">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-12 items-center">
          <div className="lg:col-span-2 space-y-6">
            <div className="flex items-center space-x-3">
              <span className="px-3 py-1 bg-amber-500/10 border border-amber-500/20 text-xs font-semibold text-[#f59e0b] rounded-full uppercase">
                {course.category}
              </span>
              <span className="px-3 py-1 bg-purple-500/10 border border-purple-500/20 text-xs font-semibold text-purple-400 rounded-full uppercase">
                {course.level}
              </span>
            </div>
            <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight leading-tight">{course.title}</h1>
            <p className="text-gray-400 text-base leading-relaxed max-w-2xl">{course.description}</p>
            
            <div className="flex flex-wrap items-center gap-6 text-sm text-gray-400">
              <span>Instructor: <strong className="text-gray-200">{course.instructor?.name}</strong></span>
              <span>⭐ {course.rating || 'No ratings'} ({course.ratingsCount || 0} reviews)</span>
              <span>👥 {course.studentsCount} Students enrolled</span>
              <span>⏱️ {Math.round(course.duration / 60)} minutes learning content</span>
            </div>
          </div>

          {/* Pricing panel side widget */}
          <div className="glass-panel p-8 rounded-3xl border border-gray-800 text-center space-y-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full blur-2xl"></div>
            {isEnrolled ? (
              <div className="space-y-4 text-center">
                <span className="text-xs text-gray-500 uppercase tracking-widest block">your membership</span>
                <div className="text-xl font-extrabold text-gradient-gold">Enrolled Course</div>
                <div className="space-y-1 pt-2">
                  <div className="flex justify-between text-[10px] font-bold text-gray-400 px-1">
                    <span>Syllabus Completion</span>
                    <span className="text-amber-400">{enrollment?.progress || 0}%</span>
                  </div>
                  <div className="h-2 bg-gray-900 rounded-full overflow-hidden border border-gray-850">
                    <div className="h-full bg-gradient-to-r from-amber-500 to-amber-600 rounded-full animate-pulse" style={{ width: `${enrollment?.progress || 0}%` }} />
                  </div>
                </div>
                {enrollment?.progress === 100 ? (
                  <Link to="/dashboard/certificates" className="block w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-bold text-xs hover:opacity-90 transition-opacity">
                    🎓 Claim Certificate
                  </Link>
                ) : (
                  <p className="text-[10px] text-gray-500">Click any lesson below to start learning.</p>
                )}
              </div>
            ) : (
              <>
                <span className="text-xs text-gray-500 uppercase tracking-widest block">enrollment tier</span>
                <div className="text-4xl font-extrabold text-gradient-gold">${course.price}</div>
                
                <button
                  onClick={handleAddToCart}
                  disabled={inCart}
                  className={`w-full py-4 rounded-2xl font-bold transition-all ${
                    inCart
                      ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 cursor-default'
                      : 'bg-gradient-to-r from-[#f59e0b] to-[#d97706] text-[#0b0f19] hover:opacity-90 shadow-[0_4px_20px_rgba(245,158,11,0.25)]'
                  }`}
                >
                  {inCart ? '✓ Already in Cart' : 'Buy Now'}
                </button>
                <span className="text-[10px] text-gray-500 block">30-day money-back guarantee. Lifetime context AI access.</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Main syllabus layout */}
      <main className="max-w-7xl mx-auto px-6 md:px-12 py-16 grid grid-cols-1 lg:grid-cols-3 gap-12">
        
        {/* Chapters Syllabus Details */}
        <div className="lg:col-span-2 space-y-8">
          <h2 className="text-2xl font-extrabold tracking-tight border-b border-gray-800 pb-4">Course Curricular Syllabus</h2>
          
          {course.chapters && course.chapters.length === 0 ? (
            <div className="p-8 text-center text-gray-500 border border-dashed border-gray-800 rounded-2xl">
              <span>Syllabus chapters will be published soon by the instructor.</span>
            </div>
          ) : (
            <div className="space-y-6">
              {course.chapters?.map((chapter, cIdx) => (
                <div key={chapter._id} className="glass-panel p-6 rounded-2xl border border-gray-800 space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-[#f59e0b] uppercase tracking-wider">Chapter {cIdx + 1}</span>
                    <span className="text-xs text-gray-500">{chapter.lessons?.length || 0} Lessons</span>
                  </div>
                  <h3 className="font-bold text-lg text-gray-200">{chapter.title}</h3>
                  
                  {/* Lessons list */}
                  <div className="divide-y divide-gray-800/40 pt-2">
                    {chapter.lessons?.map((lesson, lIdx) => {
                      const completed = enrollment?.completedLessons?.includes(lesson._id);
                      const active = isEnrolled || lesson.freePreview;
                      return (
                        <div
                          key={lesson._id}
                          onClick={() => handlePlayLesson(lesson)}
                          className={`py-3.5 px-3 flex justify-between items-center text-sm transition-colors ${
                            active
                              ? 'cursor-pointer hover:bg-gray-900/40 hover:text-white rounded-xl'
                              : 'opacity-50'
                          }`}
                        >
                          <div className="flex items-center space-x-3 text-gray-300">
                            <span className="text-gray-600 font-mono text-xs">{cIdx + 1}.{lIdx + 1}</span>
                            <span className={completed ? 'line-through text-gray-505' : ''}>{lesson.title}</span>
                            {lesson.freePreview && (
                              <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded uppercase shrink-0">Free</span>
                            )}
                            {completed && (
                              <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded uppercase shrink-0">✓ Done</span>
                            )}
                          </div>
                          <span className="text-gray-550 text-xs font-mono shrink-0">{Math.round(lesson.duration / 60)}m</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Reviews list widget */}
        <div className="space-y-8">
          <h2 className="text-2xl font-extrabold tracking-tight border-b border-gray-800 pb-4">Student Reviews</h2>
          
          {reviews.length === 0 ? (
            <div className="p-8 text-center text-gray-500 border border-dashed border-gray-800 rounded-2xl">
              <span>No review comments posted yet. Enroll to write review!</span>
            </div>
          ) : (
            <div className="space-y-4">
              {reviews.map((rev) => (
                <div key={rev._id} className="glass-panel p-5 rounded-xl border border-gray-800 space-y-3">
                  <div className="flex justify-between items-center text-xs">
                    <strong className="text-gray-300">{rev.student?.name}</strong>
                    <span className="text-[#f59e0b] font-bold">⭐ {rev.rating}/5</span>
                  </div>
                  <p className="text-gray-400 text-xs leading-relaxed">
                    "{rev.comment}"
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

      </main>

      {/* Lesson Player Modal */}
      {playingLesson && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
          <div className="glass-panel p-8 rounded-3xl border border-gray-800 max-w-3xl w-full space-y-6 relative animate-scale-up">
            <button
              onClick={() => setPlayingLesson(null)}
              className="absolute top-4 right-5 text-gray-400 hover:text-white text-xl font-bold"
            >
              ✕
            </button>
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-amber-500 uppercase tracking-widest">now playing</span>
              <h2 className="text-xl font-extrabold text-gray-100">{playingLesson.title}</h2>
              <p className="text-xs text-gray-405 leading-relaxed">{playingLesson.description}</p>
            </div>

            {/* Video Container Frame */}
            <div className="aspect-video w-full rounded-2xl bg-black border border-gray-850 flex flex-col items-center justify-center overflow-hidden relative">
              {playingLesson.videoUrl ? (
                playingLesson.videoUrl.includes('youtube.com') || playingLesson.videoUrl.includes('youtu.be') ? (
                  <iframe
                    src={playingLesson.videoUrl.replace('watch?v=', 'embed/')}
                    title={playingLesson.title}
                    className="w-full h-full border-0"
                    allowFullScreen
                  />
                ) : (
                  <video
                    src={playingLesson.videoUrl}
                    controls
                    className="w-full h-full object-cover"
                  />
                )
              ) : (
                <div className="space-y-3 text-center">
                  <span className="text-4xl block">📹</span>
                  <p className="text-xs text-gray-500">Video streaming placeholder. No direct link supplied.</p>
                </div>
              )}
            </div>

            {/* Actions */}
            {isEnrolled && (
              <div className="flex justify-end pt-2">
                {enrollment?.completedLessons?.includes(playingLesson._id) ? (
                  <span className="px-5 py-2.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold text-xs rounded-xl">
                    ✓ Lesson Completed
                  </span>
                ) : (
                  <button
                    onClick={() => handleMarkAsCompleted(playingLesson._id)}
                    disabled={markingProgress}
                    className="px-6 py-3 bg-gradient-to-r from-amber-500 to-amber-600 text-black text-xs font-bold rounded-xl hover:opacity-90 disabled:opacity-40 transition-opacity"
                  >
                    {markingProgress ? 'Saving Progress...' : 'Mark as Completed'}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
};

export default CourseDetails;
