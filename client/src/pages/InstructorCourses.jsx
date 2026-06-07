import React, { useEffect, useState } from 'react';
import DashboardSidebar from '../components/layout/DashboardSidebar';
import api from '../services/api';
import { Link } from 'react-router-dom';

const InstructorCourses = () => {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ title: '', description: '', price: '', category: '', level: 'beginner' });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  // Syllabus Editor State
  const [selectedCourseSyllabus, setSelectedCourseSyllabus] = useState(null);
  const [chapters, setChapters] = useState([]);
  const [loadingSyllabus, setLoadingSyllabus] = useState(false);
  const [newChapterTitle, setNewChapterTitle] = useState('');
  const [addingLessonChapterId, setAddingLessonChapterId] = useState(null);
  const [lessonForm, setLessonForm] = useState({ title: '', description: '', videoUrl: '', duration: '', freePreview: false });

  useEffect(() => {
    const fetchMyCourses = async () => {
      try {
        const res = await api.get('/courses?myCourses=true&select=title,status,studentsCount,rating,price,level&sort=-createdAt');
        if (res.data?.success) setCourses(res.data.data);
      } catch (_) {}
      setLoading(false);
    };
    fetchMyCourses();
  }, []);

  const fetchSyllabus = async (courseId) => {
    setLoadingSyllabus(true);
    try {
      const res = await api.get(`/courses/${courseId}`);
      if (res.data?.success) {
        setChapters(res.data.data.chapters || []);
      }
    } catch (_) {}
    setLoadingSyllabus(false);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      const res = await api.post('/courses', formData);
      if (res.data?.success) {
        setCourses(p => [res.data.data, ...p]);
        setShowForm(false);
        setFormData({ title: '', description: '', price: '', category: '', level: 'beginner' });
        setMessage('✓ Course created successfully! It is in draft mode.');
      }
    } catch (err) {
      setMessage(err.response?.data?.error || 'Failed to create course.');
    }
    setSaving(false);
  };

  const handlePublish = async (courseId, currentStatus) => {
    try {
      const newStatus = currentStatus === 'published' ? 'draft' : 'published';
      await api.put(`/courses/${courseId}`, { status: newStatus });
      setCourses(p => p.map(c => c._id === courseId ? { ...c, status: newStatus } : c));
    } catch (_) {}
  };

  // Chapter Creation
  const handleAddChapter = async (e) => {
    e.preventDefault();
    if (!newChapterTitle.trim() || !selectedCourseSyllabus) return;
    try {
      const res = await api.post(`/courses/${selectedCourseSyllabus._id}/chapters`, {
        title: newChapterTitle,
        order: chapters.length
      });
      if (res.data?.success) {
        setNewChapterTitle('');
        await fetchSyllabus(selectedCourseSyllabus._id);
      }
    } catch (_) {}
  };

  // Lesson Creation
  const handleAddLesson = async (e, chapterId) => {
    e.preventDefault();
    if (!lessonForm.title.trim() || !selectedCourseSyllabus) return;
    try {
      const res = await api.post(`/courses/${selectedCourseSyllabus._id}/chapters/${chapterId}/lessons`, {
        ...lessonForm,
        duration: parseInt(lessonForm.duration, 10) || 0
      });
      if (res.data?.success) {
        setLessonForm({ title: '', description: '', videoUrl: '', duration: '', freePreview: false });
        setAddingLessonChapterId(null);
        await fetchSyllabus(selectedCourseSyllabus._id);
      }
    } catch (_) {}
  };

  if (selectedCourseSyllabus) {
    return (
      <div className="flex min-h-screen bg-[#0b0f19] text-[#f8fafc] font-sans">
        <DashboardSidebar />
        <main className="flex-1 p-8 overflow-auto space-y-8">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => setSelectedCourseSyllabus(null)}
              className="px-4 py-2 bg-gray-900 border border-gray-800 rounded-xl text-xs font-semibold text-gray-300 hover:text-white transition-colors"
            >
              ← Back to Courses
            </button>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight">Syllabus Builder</h1>
              <p className="text-gray-400 text-xs mt-0.5">Manage chapters and video lessons for: <strong className="text-gray-200">{selectedCourseSyllabus.title}</strong></p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Chapters list */}
            <div className="lg:col-span-2 space-y-6">
              {loadingSyllabus ? (
                <p className="text-gray-505 text-xs">Loading course syllabus chapters...</p>
              ) : chapters.length === 0 ? (
                <div className="glass-panel p-10 text-center rounded-2xl border border-dashed border-gray-800 text-gray-500">
                  <span className="text-3xl block mb-2">📁</span>
                  <p className="text-xs">No chapters defined. Add your first chapter using the sidebar panel.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {chapters.map((ch, cIdx) => (
                    <div key={ch._id} className="glass-panel p-6 rounded-2xl border border-gray-800 space-y-4">
                      <div className="flex justify-between items-center border-b border-gray-850 pb-2">
                        <span className="text-[10px] font-bold text-amber-500 uppercase tracking-wider">Chapter {cIdx + 1}</span>
                        <span className="text-[10px] text-gray-500">{ch.lessons?.length || 0} Lessons</span>
                      </div>
                      <h3 className="font-bold text-sm text-gray-200">{ch.title}</h3>

                      {/* Lessons list inside chapter */}
                      <div className="space-y-2.5">
                        {ch.lessons?.map((ls, lIdx) => (
                          <div key={ls._id} className="p-3 bg-gray-900/30 border border-gray-850 rounded-xl flex justify-between items-center text-xs">
                            <div className="space-y-1">
                              <p className="font-semibold text-gray-205">
                                {cIdx + 1}.{lIdx + 1} {ls.title}
                                {ls.freePreview && <span className="ml-2 text-[8px] font-bold uppercase px-1 py-0.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded">Free Preview</span>}
                              </p>
                              <p className="text-gray-500 text-[10px]">{ls.description}</p>
                              {ls.videoUrl && <p className="text-gray-600 font-mono text-[9px] truncate max-w-md">📹 {ls.videoUrl}</p>}
                            </div>
                            <span className="text-gray-500 font-mono shrink-0">{Math.round(ls.duration / 60)} mins</span>
                          </div>
                        ))}
                      </div>

                      {/* Add lesson button */}
                      {addingLessonChapterId === ch._id ? (
                        <form onSubmit={(e) => handleAddLesson(e, ch._id)} className="p-4 bg-slate-900/40 border border-gray-850 rounded-xl space-y-3 animate-slide-up">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-amber-400">Add New Lesson Details</p>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <input
                              type="text" required placeholder="Lesson Title *" value={lessonForm.title}
                              onChange={e => setLessonForm(prev => ({ ...prev, title: e.target.value }))}
                              className="w-full bg-[#080b13] border border-gray-850 px-3 py-2 rounded-xl text-xs focus:outline-none focus:border-amber-500 text-gray-200"
                            />
                            <input
                              type="number" placeholder="Duration (seconds) *" required value={lessonForm.duration}
                              onChange={e => setLessonForm(prev => ({ ...prev, duration: e.target.value }))}
                              className="w-full bg-[#080b13] border border-gray-855 px-3 py-2 rounded-xl text-xs focus:outline-none focus:border-amber-500 text-gray-205"
                            />
                            <input
                              type="text" placeholder="Video URL (e.g. YouTube link or direct mp4)" value={lessonForm.videoUrl}
                              onChange={e => setLessonForm(prev => ({ ...prev, videoUrl: e.target.value }))}
                              className="w-full bg-[#080b13] border border-gray-855 px-3 py-2 rounded-xl text-xs focus:outline-none focus:border-amber-500 text-gray-205 md:col-span-2"
                            />
                            <textarea
                              rows={2} placeholder="Lesson Description" value={lessonForm.description}
                              onChange={e => setLessonForm(prev => ({ ...prev, description: e.target.value }))}
                              className="w-full bg-[#080b13] border border-gray-855 px-3 py-2 rounded-xl text-xs focus:outline-none focus:border-amber-500 text-gray-205 md:col-span-2 resize-none"
                            />
                            <label className="flex items-center space-x-2 text-[10px] text-gray-400 font-semibold cursor-pointer">
                              <input
                                type="checkbox" checked={lessonForm.freePreview}
                                onChange={e => setLessonForm(prev => ({ ...prev, freePreview: e.target.checked }))}
                                className="rounded border-gray-800 bg-[#080b13] text-amber-500 focus:ring-amber-500"
                              />
                              <span>Allow Free Preview</span>
                            </label>
                          </div>
                          <div className="flex justify-end space-x-2 pt-2">
                            <button
                              type="button" onClick={() => setAddingLessonChapterId(null)}
                              className="px-3.5 py-1.5 bg-gray-800 rounded-lg text-[10px] font-semibold text-gray-400 hover:text-white"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              className="px-4 py-1.5 bg-amber-500 text-black text-[10px] font-bold rounded-lg hover:opacity-90"
                            >
                              Add Lesson
                            </button>
                          </div>
                        </form>
                      ) : (
                        <button
                          onClick={() => { setAddingLessonChapterId(ch._id); setLessonForm({ title: '', description: '', videoUrl: '', duration: '', freePreview: false }); }}
                          className="w-full py-2 bg-gray-900/20 border border-dashed border-gray-850 hover:border-amber-500/20 hover:text-amber-400 text-gray-500 text-[10px] font-semibold rounded-xl transition-all"
                        >
                          + Add Lesson
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Sidebar editor tools */}
            <div className="glass-panel p-6 rounded-2xl border border-gray-800 space-y-4 h-fit">
              <h3 className="font-bold text-base text-gray-200">Add Chapter</h3>
              <form onSubmit={handleAddChapter} className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Chapter Title</label>
                  <input
                    type="text" required value={newChapterTitle}
                    onChange={e => setNewChapterTitle(e.target.value)}
                    placeholder="e.g. Getting Started & Setup"
                    className="w-full bg-[#080b13] border border-gray-850 px-3.5 py-2.5 rounded-xl text-xs focus:outline-none focus:border-amber-500 text-gray-200"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-amber-500 text-black font-bold text-xs rounded-xl hover:opacity-90 transition-opacity"
                >
                  Create Chapter
                </button>
              </form>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#0b0f19] text-[#f8fafc] font-sans">
      <DashboardSidebar />
      <main className="flex-1 p-8 overflow-auto space-y-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">Manage Courses</h1>
            <p className="text-gray-400 text-sm mt-1">Create, edit, and publish your course catalog.</p>
          </div>
          <button onClick={() => setShowForm(!showForm)}
            className="px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 text-black font-bold text-sm hover:opacity-90 transition-opacity shadow-[0_4px_15px_rgba(245,158,11,0.2)]">
            {showForm ? '✕ Cancel' : '+ New Course'}
          </button>
        </div>

        {message && (
          <div className={`p-4 rounded-2xl text-xs font-semibold border ${message.startsWith('✓') ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-red-500/10 border-red-500/20 text-red-400'}`}>
            {message}
          </div>
        )}

        {/* Create Course Form */}
        {showForm && (
          <form onSubmit={handleCreate} className="glass-panel p-8 rounded-2xl border border-gray-800 space-y-5 animate-slide-up">
            <h2 className="font-bold text-lg border-b border-gray-800 pb-3">New Course Details</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="md:col-span-2 space-y-1">
                <label className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Course Title *</label>
                <input value={formData.title} onChange={e => setFormData(p => ({ ...p, title: e.target.value }))} required
                  placeholder="e.g. Advanced React & Node.js Mastery" className="w-full bg-[#080b13] border border-gray-800 px-4 py-3 rounded-xl text-sm focus:outline-none focus:border-amber-500 transition-colors" />
              </div>
              <div className="md:col-span-2 space-y-1">
                <label className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Description *</label>
                <textarea value={formData.description} onChange={e => setFormData(p => ({ ...p, description: e.target.value }))} required rows={3}
                  placeholder="Describe what students will learn..." className="w-full bg-[#080b13] border border-gray-800 px-4 py-3 rounded-xl text-sm focus:outline-none focus:border-amber-500 transition-colors resize-none" />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Category *</label>
                <input value={formData.category} onChange={e => setFormData(p => ({ ...p, category: e.target.value }))} required
                  placeholder="e.g. Web Development" className="w-full bg-[#080b13] border border-gray-800 px-4 py-3 rounded-xl text-sm focus:outline-none focus:border-amber-500 transition-colors" />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Price (USD) *</label>
                <input type="number" min="0" value={formData.price} onChange={e => setFormData(p => ({ ...p, price: e.target.value }))} required
                  placeholder="49.99" className="w-full bg-[#080b13] border border-gray-800 px-4 py-3 rounded-xl text-sm focus:outline-none focus:border-amber-500 transition-colors" />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Difficulty Level</label>
                <select value={formData.level} onChange={e => setFormData(p => ({ ...p, level: e.target.value }))}
                  className="w-full bg-[#080b13] border border-gray-800 px-4 py-3 rounded-xl text-sm focus:outline-none focus:border-amber-500 transition-colors">
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <button type="submit" disabled={saving}
                className="px-8 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-black font-bold text-sm hover:opacity-90 disabled:opacity-50 transition-opacity">
                {saving ? 'Creating...' : 'Create Course (Draft)'}
              </button>
            </div>
          </form>
        )}

        {/* Courses Table */}
        {loading ? (
          <p className="text-gray-500 text-sm">Loading your courses...</p>
        ) : courses.length === 0 ? (
          <div className="glass-panel p-10 text-center rounded-2xl border border-dashed border-gray-800 text-gray-500">
            <span className="text-3xl block mb-3">📚</span>
            <p className="text-sm">No courses yet. Click "New Course" to get started.</p>
          </div>
        ) : (
          <div className="glass-panel rounded-2xl border border-gray-800 overflow-hidden">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-gray-800 bg-gray-900/40">
                  {['Course Title', 'Level', 'Students', 'Rating', 'Price', 'Status', 'Actions'].map(h => (
                    <th key={h} className="px-5 py-4 font-semibold text-gray-500 uppercase tracking-wider text-[10px]">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {courses.map((c, idx) => (
                  <tr key={c._id} className={`border-b border-gray-800/40 hover:bg-gray-900/30 transition-colors ${idx % 2 === 0 ? '' : 'bg-gray-900/10'}`}>
                    <td className="px-5 py-4 font-semibold text-gray-200 max-w-xs">
                      <span className="line-clamp-1">{c.title}</span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="capitalize text-gray-400">{c.level}</span>
                    </td>
                    <td className="px-5 py-4 text-gray-300">👥 {c.studentsCount}</td>
                    <td className="px-5 py-4 text-amber-400">⭐ {c.rating || '—'}</td>
                    <td className="px-5 py-4 font-bold text-gray-100">${c.price}</td>
                    <td className="px-5 py-4">
                      <span className={`px-2.5 py-1 rounded-lg font-bold uppercase text-[10px] ${c.status === 'published' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'}`}>
                        {c.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 flex items-center space-x-2">
                      <button onClick={() => { setSelectedCourseSyllabus(c); fetchSyllabus(c._id); }}
                        className="px-3 py-1.5 rounded-lg border border-amber-500/20 text-amber-400 text-[10px] font-semibold hover:bg-amber-500/10 transition-all whitespace-nowrap">
                        Syllabus
                      </button>
                      <button onClick={() => handlePublish(c._id, c.status)}
                        className="px-3 py-1.5 rounded-lg border border-gray-700 text-gray-300 text-[10px] font-semibold hover:border-gray-555 transition-all whitespace-nowrap">
                        {c.status === 'published' ? 'Unpublish' : 'Publish'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
};

export default InstructorCourses;
