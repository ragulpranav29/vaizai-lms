import React, { useEffect, useState } from 'react';
import DashboardSidebar from '../components/layout/DashboardSidebar';
import api from '../services/api';

const Certificates = () => {
  const [certificates, setCertificates] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [generating, setGenerating] = useState({});
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [certRes, enrollRes] = await Promise.all([
          api.get('/certificates/my').catch(() => ({ data: { success: false } })),
          api.get('/enrollments/my-courses'),
        ]);
        if (certRes.data?.success) setCertificates(certRes.data.data || []);
        if (enrollRes.data?.success) setEnrollments(enrollRes.data.data || []);
      } catch (err) {
        console.error('Failed to load certificates:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleGenerate = async (courseId) => {
    try {
      setGenerating(prev => ({ ...prev, [courseId]: true }));
      setMessage('');
      const res = await api.post('/certificates/generate', { courseId });
      if (res.data?.success) {
        setMessage('✓ Certificate generated successfully!');
        setCertificates(prev => [...prev, res.data.data]);
      }
    } catch (err) {
      setMessage(err.response?.data?.error || 'Certificate generation failed.');
    } finally {
      setGenerating(prev => ({ ...prev, [courseId]: false }));
    }
  };

  // Courses with 100% completion that don't yet have a certificate
  const certifiedCourseIds = certificates.map(c => c.course?.toString?.() || c.course);
  const eligibleForCert = enrollments.filter(e => e.progress === 100 && !certifiedCourseIds.includes(e.course?._id?.toString()));

  return (
    <div className="flex min-h-screen bg-[#0b0f19] text-[#f8fafc] font-sans">
      <DashboardSidebar />
      <main className="flex-1 p-8 overflow-auto space-y-10">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">My Certificates</h1>
          <p className="text-gray-400 text-sm mt-1">Download and verify your completion credentials.</p>
        </div>

        {message && (
          <div className={`p-4 rounded-2xl text-xs font-semibold border ${message.startsWith('✓') ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-red-500/10 border-red-500/20 text-red-400'}`}>
            {message}
          </div>
        )}

        {/* Earned Certificates */}
        {loading ? (
          <p className="text-gray-500">Loading certificates...</p>
        ) : certificates.length === 0 ? (
          <div className="glass-panel p-10 text-center rounded-2xl border border-dashed border-gray-800 space-y-3">
            <span className="text-4xl block">📜</span>
            <p className="text-gray-400 text-sm">No certificates earned yet. Complete 100% of a course to qualify.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {certificates.map((cert) => (
              <div key={cert._id} className="glass-panel p-6 rounded-2xl border border-amber-500/20 bg-amber-500/5 space-y-4 relative overflow-hidden">
                <div className="absolute top-3 right-4 text-amber-500/20 text-7xl font-extrabold pointer-events-none select-none">✦</div>
                <div className="flex items-center space-x-3">
                  <span className="text-3xl">🏆</span>
                  <div>
                    <p className="font-bold text-sm text-gray-100 line-clamp-1">{cert.course?.title || 'Course Certificate'}</p>
                    <p className="text-xs text-gray-400">ID: <code className="text-amber-400 text-[10px]">{cert.certificateId}</code></p>
                  </div>
                </div>
                <p className="text-xs text-gray-500">
                  Issued: <strong className="text-gray-300">{new Date(cert.completionDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</strong>
                </p>
                <div className="flex space-x-3">
                  <a
                    href={`/api/certificates/download/${cert.certificateId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-black text-xs font-bold text-center hover:opacity-90 transition-opacity"
                  >
                    ⬇ Download PDF
                  </a>
                  <a
                    href={`/api/certificates/verify/${cert.certificateId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 py-2.5 rounded-xl border border-gray-700 text-gray-300 text-xs font-semibold text-center hover:border-gray-500 transition-colors"
                  >
                    🔗 Verify
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Eligible for Certificate */}
        {eligibleForCert.length > 0 && (
          <div className="space-y-4">
            <h2 className="font-bold text-xl tracking-tight text-emerald-400">🎓 Ready to Certify</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {eligibleForCert.map((enroll) => (
                <div key={enroll._id} className="glass-panel p-6 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 space-y-4">
                  <div className="flex items-center space-x-3">
                    <span className="text-2xl">✅</span>
                    <div>
                      <p className="font-bold text-sm text-gray-100 line-clamp-1">{enroll.course?.title}</p>
                      <p className="text-xs text-emerald-400 font-semibold">100% Complete – Certificate Available!</p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleGenerate(enroll.course?._id)}
                    disabled={generating[enroll.course?._id]}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-white text-xs font-bold hover:opacity-90 disabled:opacity-50 transition-opacity"
                  >
                    {generating[enroll.course?._id] ? 'Generating PDF...' : 'Generate Certificate'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default Certificates;
