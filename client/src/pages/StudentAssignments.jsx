import React, { useEffect, useState, useRef } from 'react';
import { useSelector } from 'react-redux';
import DashboardSidebar from '../components/layout/DashboardSidebar';
import api from '../services/api';

const StudentAssignments = () => {
  const { user } = useSelector(state => state.auth);
  const isInstructor = user?.role === 'instructor' || user?.role === 'admin' || user?.role === 'superadmin';

  // Shared state
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  // Student specific state
  const [submissions, setSubmissions] = useState({});
  const [uploading, setUploading] = useState({});
  const fileRefs = useRef({});

  // Instructor specific state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newAssignment, setNewAssignment] = useState({ title: '', description: '', dueDate: '', maxPoints: '100' });
  const [creating, setCreating] = useState(false);
  const [selectedAssignmentSubmissions, setSelectedAssignmentSubmissions] = useState(null);
  const [submissionsList, setSubmissionsList] = useState([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);
  const [gradingForm, setGradingForm] = useState({ points: '', feedback: '' });
  const [gradingSubmissionId, setGradingSubmissionId] = useState(null);
  const [plagiarismChecking, setPlagiarismChecking] = useState({});

  // 1. Fetch courses depending on role
  useEffect(() => {
    const fetchCourses = async () => {
      try {
        if (isInstructor) {
          const res = await api.get('/analytics/faculty');
          if (res.data?.success) {
            const list = res.data.data.coursesPerformance?.map(c => ({
              _id: c.courseId,
              title: c.title
            })) || [];
            setCourses(list);
            if (list.length > 0) setSelectedCourse(list[0]._id);
          }
        } else {
          const res = await api.get('/enrollments/my-courses');
          if (res.data?.success) {
            const list = res.data.data.map(e => e.course).filter(Boolean);
            setCourses(list);
            if (list.length > 0) setSelectedCourse(list[0]._id);
          }
        }
      } catch (_) {}
    };
    fetchCourses();
  }, [isInstructor]);

  // 2. Fetch assignments (and submissions if student) when selected course changes
  useEffect(() => {
    if (!selectedCourse) return;
    const fetchData = async () => {
      setLoading(true);
      try {
        const assignRes = await api.get(`/assignments/course/${selectedCourse}`);
        if (assignRes.data?.success) setAssignments(assignRes.data.data);

        if (!isInstructor) {
          const subRes = await api.get(`/assignments/my-submissions/${selectedCourse}`);
          if (subRes.data?.success) {
            const subMap = {};
            subRes.data.data.forEach(sub => {
              subMap[sub.assignment._id || sub.assignment] = sub;
            });
            setSubmissions(subMap);
          }
        }
      } catch (_) {}
      setLoading(false);
    };
    fetchData();
  }, [selectedCourse, isInstructor]);

  // Student: File submission handler
  const handleFileUpload = async (assignmentId) => {
    const file = fileRefs.current[assignmentId]?.files?.[0];
    if (!file) { setMessage('Please select a file before submitting.'); return; }
    const formData = new FormData();
    formData.append('submissionFile', file);
    try {
      setUploading(p => ({ ...p, [assignmentId]: true }));
      setMessage('');
      const res = await api.post(`/assignments/${assignmentId}/submit`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data?.success) {
        setMessage('✓ Assignment submitted successfully!');
        setSubmissions(p => ({ ...p, [assignmentId]: res.data.data }));
      }
    } catch (err) {
      setMessage(err.response?.data?.error || 'Upload failed.');
    } finally {
      setUploading(p => ({ ...p, [assignmentId]: false }));
    }
  };

  // Instructor: Create assignment handler
  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    if (!selectedCourse || !newAssignment.title) return;
    setCreating(true);
    setMessage('');
    try {
      const res = await api.post('/assignments', {
        ...newAssignment,
        course: selectedCourse,
        maxPoints: parseInt(newAssignment.maxPoints, 10) || 100
      });
      if (res.data?.success) {
        setAssignments(prev => [res.data.data, ...prev]);
        setNewAssignment({ title: '', description: '', dueDate: '', maxPoints: '100' });
        setShowCreateForm(false);
        setMessage('✓ Assignment posted successfully!');
      }
    } catch (err) {
      setMessage(err.response?.data?.error || 'Failed to post assignment.');
    } finally {
      setCreating(false);
    }
  };

  // Instructor: View submissions list
  const handleViewSubmissions = async (assignment) => {
    setSelectedAssignmentSubmissions(assignment);
    setLoadingSubmissions(true);
    setSubmissionsList([]);
    try {
      const res = await api.get(`/assignments/${assignment._id}/submissions`);
      if (res.data?.success) setSubmissionsList(res.data.data);
    } catch (_) {}
    setLoadingSubmissions(false);
  };

  // Instructor: Submit Grade
  const handleGradeSubmission = async (e, submissionId) => {
    e.preventDefault();
    if (!gradingForm.points) return;
    try {
      const res = await api.post(`/assignments/submissions/${submissionId}/grade`, {
        points: parseInt(gradingForm.points, 10),
        feedback: gradingForm.feedback
      });
      if (res.data?.success) {
        setSubmissionsList(prev => prev.map(s => s._id === submissionId ? {
          ...s,
          status: 'graded',
          grade: { points: parseInt(gradingForm.points, 10), feedback: gradingForm.feedback }
        } : s));
        setGradingSubmissionId(null);
        setGradingForm({ points: '', feedback: '' });
        setMessage('✓ Submission graded successfully.');
      }
    } catch (err) {
      setMessage('Failed to grade submission.');
    }
  };

  // Instructor: Plagiarism Check
  const handleCheckPlagiarism = async (submissionId) => {
    setPlagiarismChecking(p => ({ ...p, [submissionId]: true }));
    try {
      const res = await api.post(`/assignments/submissions/${submissionId}/check-plagiarism`);
      if (res.data?.success) {
        setSubmissionsList(prev => prev.map(s => s._id === submissionId ? {
          ...s,
          plagiarismReport: res.data.data
        } : s));
        setMessage('✓ Plagiarism analysis completed.');
      }
    } catch (_) {
      setMessage('Plagiarism analysis failed.');
    } finally {
      setPlagiarismChecking(p => ({ ...p, [submissionId]: false }));
    }
  };

  const isPastDue = (date) => new Date(date) < new Date();

  return (
    <div className="flex min-h-screen bg-[#0b0f19] text-[#f8fafc] font-sans">
      <DashboardSidebar />
      <main className="flex-1 p-8 overflow-auto space-y-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">Course Assignments</h1>
            <p className="text-gray-400 text-sm mt-1">
              {isInstructor ? 'Post new deliverables and grade student submissions.' : 'Submit your work and track grading status.'}
            </p>
          </div>
          {isInstructor && (
            <button onClick={() => setShowCreateForm(!showCreateForm)}
              className="px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 text-black font-bold text-sm hover:opacity-90 transition-opacity">
              {showCreateForm ? '✕ Cancel' : '+ New Assignment'}
            </button>
          )}
        </div>

        {message && (
          <div className={`p-4 rounded-2xl text-xs font-semibold border ${message.startsWith('✓') ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-red-500/10 border-red-500/20 text-red-400'}`}>
            {message}
          </div>
        )}

        {/* Course Selector */}
        <div>
          <select
            value={selectedCourse}
            onChange={e => { setSelectedCourse(e.target.value); setAssignments([]); setSelectedAssignmentSubmissions(null); }}
            className="bg-[#080b13] border border-gray-800 px-4 py-3 rounded-2xl text-sm focus:outline-none focus:border-amber-500 transition-colors w-full max-w-sm"
          >
            <option value="">— Select Course —</option>
            {courses.map(c => (
              <option key={c._id} value={c._id}>{c.title}</option>
            ))}
          </select>
        </div>

        {/* Instructor: Create Assignment Form */}
        {isInstructor && showCreateForm && (
          <form onSubmit={handleCreateAssignment} className="glass-panel p-6 rounded-2xl border border-gray-800 space-y-4 max-w-xl animate-slide-up">
            <h3 className="font-bold text-base text-gray-205">New Assignment Details</h3>
            <div className="space-y-3">
              <input
                type="text" placeholder="Assignment Title *" required value={newAssignment.title}
                onChange={e => setNewAssignment(prev => ({ ...prev, title: e.target.value }))}
                className="w-full bg-[#080b13] border border-gray-850 px-3.5 py-2.5 rounded-xl text-xs focus:outline-none focus:border-amber-500 text-gray-200"
              />
              <textarea
                rows={3} placeholder="Describe instructions..." required value={newAssignment.description}
                onChange={e => setNewAssignment(prev => ({ ...prev, description: e.target.value }))}
                className="w-full bg-[#080b13] border border-gray-855 px-3.5 py-2.5 rounded-xl text-xs focus:outline-none focus:border-amber-500 text-gray-205 resize-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="datetime-local" required value={newAssignment.dueDate}
                  onChange={e => setNewAssignment(prev => ({ ...prev, dueDate: e.target.value }))}
                  className="w-full bg-[#080b13] border border-gray-855 px-3.5 py-2.5 rounded-xl text-xs focus:outline-none focus:border-amber-500 text-gray-205"
                />
                <input
                  type="number" placeholder="Max Points (default 100)" value={newAssignment.maxPoints}
                  onChange={e => setNewAssignment(prev => ({ ...prev, maxPoints: e.target.value }))}
                  className="w-full bg-[#080b13] border border-gray-855 px-3.5 py-2.5 rounded-xl text-xs focus:outline-none focus:border-amber-500 text-gray-205"
                />
              </div>
              <button type="submit" disabled={creating} className="w-full py-2.5 bg-amber-500 text-black font-bold text-xs rounded-xl hover:opacity-90 transition-opacity">
                {creating ? 'Posting...' : 'Post Assignment'}
              </button>
            </div>
          </form>
        )}

        {/* Main List */}
        {loading ? (
          <p className="text-gray-500 text-sm">Loading assignments...</p>
        ) : !selectedCourse ? (
          <div className="glass-panel p-10 text-center rounded-2xl border border-dashed border-gray-800 text-gray-500">
            <span className="text-3xl block mb-3">📋</span>
            <p className="text-sm">Select a course above to manage assignments.</p>
          </div>
        ) : assignments.length === 0 ? (
          <div className="glass-panel p-10 text-center rounded-2xl border border-dashed border-gray-800 text-gray-500">
            <span className="text-3xl block mb-3">📭</span>
            <p className="text-sm">No assignments posted for this course yet.</p>
          </div>
        ) : (
          <div className="space-y-5">
            {assignments.map(a => {
              const submission = submissions[a._id];
              const overdue = isPastDue(a.dueDate);
              return (
                <div key={a._id} className="glass-panel p-6 rounded-2xl border border-gray-800 space-y-5">
                  <div className="flex justify-between items-start gap-4">
                    <div className="space-y-1">
                      <h2 className="font-bold text-base text-gray-100">{a.title}</h2>
                      <p className="text-gray-400 text-xs leading-relaxed">{a.description}</p>
                    </div>
                    <div className="text-right space-y-1 shrink-0">
                      <span className={`block text-[10px] font-bold uppercase px-2 py-0.5 rounded ${overdue ? 'bg-red-500/10 border border-red-500/20 text-red-400' : 'bg-amber-500/10 border border-amber-500/20 text-amber-400'}`}>
                        {overdue ? 'Past Due' : 'Open'}
                      </span>
                      <span className="block text-[10px] text-gray-500 font-mono">
                        Due: {new Date(a.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                      <span className="block text-[10px] text-gray-500">{a.maxPoints} pts</span>
                    </div>
                  </div>

                  {/* Dual Role Views */}
                  {isInstructor ? (
                    <div className="pt-2 border-t border-gray-900">
                      <button
                        onClick={() => handleViewSubmissions(a)}
                        className="px-4 py-2 bg-gray-900 border border-gray-800 rounded-xl text-xs font-semibold text-gray-300 hover:text-white"
                      >
                        View Student Submissions
                      </button>
                    </div>
                  ) : (
                    /* Student Submission Section */
                    <div>
                      {submission ? (
                        <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-xs text-emerald-400 font-semibold space-y-1">
                          <p>✓ Submitted on {new Date(submission.submittedAt).toLocaleString()}</p>
                          <p className="text-gray-400 font-normal">
                            Status: <span className={`font-bold ${submission.status === 'graded' ? 'text-amber-400' : 'text-emerald-400'}`}>{submission.status}</span>
                          </p>
                          {submission.status === 'graded' && submission.grade && (
                            <div className="mt-2 pt-2 border-t border-emerald-500/20 text-gray-200">
                              <p>Score: <span className="font-bold text-amber-400">{submission.grade.points}</span> / {a.maxPoints}</p>
                              {submission.grade.feedback && <p className="text-gray-400 italic">Feedback: "{submission.grade.feedback}"</p>}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="flex items-center space-x-4 pt-2">
                          <input
                            type="file"
                            accept=".pdf,.doc,.docx,.zip,.txt"
                            ref={el => (fileRefs.current[a._id] = el)}
                            className="flex-1 text-xs text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border file:border-gray-700 file:bg-gray-900 file:text-gray-300 file:text-xs file:font-semibold hover:file:bg-gray-800 file:transition-colors cursor-pointer"
                          />
                          <button
                            onClick={() => handleFileUpload(a._id)}
                            disabled={uploading[a._id] || overdue}
                            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-black text-xs font-bold hover:opacity-90 disabled:opacity-40 transition-all whitespace-nowrap"
                          >
                            {uploading[a._id] ? 'Uploading...' : 'Submit File'}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Instructor Submissions Drawer/Modal */}
        {isInstructor && selectedAssignmentSubmissions && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
            <div className="glass-panel p-6 rounded-3xl border border-gray-800 max-w-4xl w-full space-y-5 relative max-h-[85vh] flex flex-col overflow-hidden animate-scale-up">
              <button
                onClick={() => setSelectedAssignmentSubmissions(null)}
                className="absolute top-4 right-5 text-gray-400 hover:text-white text-lg font-bold"
              >
                ✕
              </button>
              <div>
                <span className="text-[10px] font-bold text-amber-500 uppercase tracking-widest">grading dashboard</span>
                <h2 className="text-lg font-extrabold text-gray-100">{selectedAssignmentSubmissions.title} Submissions</h2>
              </div>

              <div className="flex-1 overflow-y-auto space-y-4">
                {loadingSubmissions ? (
                  <p className="text-gray-505 text-xs">Loading student uploads...</p>
                ) : submissionsList.length === 0 ? (
                  <p className="text-gray-500 text-xs py-10 text-center">No submissions received for this assignment yet.</p>
                ) : (
                  <div className="space-y-4">
                    {submissionsList.map(sub => (
                      <div key={sub._id} className="p-5 bg-gray-900/30 border border-gray-850 rounded-2xl space-y-4">
                        <div className="flex justify-between items-start text-xs">
                          <div>
                            <p className="font-bold text-gray-200">{sub.student?.name}</p>
                            <p className="text-gray-500">{sub.student?.email}</p>
                          </div>
                          <div className="text-right">
                            <span className="text-gray-500">Submitted: {new Date(sub.submittedAt).toLocaleString()}</span>
                            <a href={`http://localhost:5000${sub.fileUrl}`} target="_blank" rel="noreferrer" className="block text-amber-500 hover:underline mt-1 font-semibold">📁 View Submitted File</a>
                          </div>
                        </div>

                        <div className="p-3 bg-black/40 rounded-xl text-xs font-mono text-gray-400 max-h-24 overflow-y-auto">
                          {sub.content}
                        </div>

                        {/* Plagiarism report badge */}
                        {sub.plagiarismReport ? (
                          <div className="flex items-center space-x-3 text-xs">
                            <span className="text-gray-550">Plagiarism Check:</span>
                            <span className={`px-2 py-0.5 rounded font-bold uppercase ${
                              sub.plagiarismReport.similarityScore > 30 ? 'bg-red-500/10 border border-red-500/20 text-red-400' : 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                            }`}>
                              Similarity Score: {sub.plagiarismReport.similarityScore}%
                            </span>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleCheckPlagiarism(sub._id)}
                            disabled={plagiarismChecking[sub._id]}
                            className="px-3 py-1 bg-purple-500/10 border border-purple-500/20 text-purple-400 hover:bg-purple-500/20 text-[10px] rounded-lg font-bold"
                          >
                            {plagiarismChecking[sub._id] ? 'Analyzing...' : 'Run Plagiarism Check'}
                          </button>
                        )}

                        {/* Grading block */}
                        {sub.status === 'graded' && sub.grade ? (
                          <div className="p-3.5 bg-emerald-500/5 border border-emerald-500/20 rounded-xl text-xs">
                            <p className="font-semibold text-emerald-400">✓ Graded: {sub.grade.points} / {selectedAssignmentSubmissions.maxPoints} pts</p>
                            {sub.grade.feedback && <p className="text-gray-400 mt-1 italic">Feedback: "{sub.grade.feedback}"</p>}
                          </div>
                        ) : gradingSubmissionId === sub._id ? (
                          <form onSubmit={(e) => handleGradeSubmission(e, sub._id)} className="p-4 bg-slate-900 border border-gray-850 rounded-xl space-y-3 animate-slide-up">
                            <div className="grid grid-cols-3 gap-3">
                              <input
                                type="number" required placeholder={`Score (max ${selectedAssignmentSubmissions.maxPoints})`}
                                value={gradingForm.points} onChange={e => setGradingForm(p => ({ ...p, points: e.target.value }))}
                                className="w-full bg-[#080b13] border border-gray-850 px-3 py-2 rounded-xl text-xs focus:outline-none focus:border-amber-500 text-gray-200"
                              />
                              <input
                                type="text" placeholder="Written Feedback..." value={gradingForm.feedback}
                                onChange={e => setGradingForm(p => ({ ...p, feedback: e.target.value }))}
                                className="w-full bg-[#080b13] border border-gray-850 px-3 py-2 rounded-xl text-xs focus:outline-none focus:border-amber-500 text-gray-200 col-span-2"
                              />
                            </div>
                            <div className="flex justify-end space-x-2">
                              <button type="button" onClick={() => setGradingSubmissionId(null)} className="px-3 py-1 bg-gray-800 rounded text-[10px] text-gray-400">Cancel</button>
                              <button type="submit" className="px-4 py-1 bg-amber-500 text-black font-bold text-[10px] rounded">Submit Grade</button>
                            </div>
                          </form>
                        ) : (
                          <button
                            onClick={() => { setGradingSubmissionId(sub._id); setGradingForm({ points: '', feedback: '' }); }}
                            className="px-4 py-1.5 bg-amber-500 text-black text-[10px] font-bold rounded-lg hover:opacity-90"
                          >
                            Grade Submission
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default StudentAssignments;
