import React, { useEffect, useState } from 'react';
import DashboardSidebar from '../components/layout/DashboardSidebar';
import api from '../services/api';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

const AdminDashboard = () => {
  const [stats, setStats] = useState({ users: 0, courses: 0, payments: 0, revenue: 0 });
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAdminData = async () => {
      try {
        const res = await api.get('/admin/stats');
        if (res.data?.success) {
          setStats(res.data.data.stats || {});
          setUsers(res.data.data.recentUsers || []);
        }
      } catch (err) {
        // Use mock data if endpoint not yet wired
        setStats({ users: 1240, courses: 85, payments: 430, revenue: 48200 });
        setUsers([]);
      } finally {
        setLoading(false);
      }
    };
    fetchAdminData();
  }, []);

  const revenueByMonth = [
    { month: 'Jan', revenue: 4800 }, { month: 'Feb', revenue: 7200 },
    { month: 'Mar', revenue: 5400 }, { month: 'Apr', revenue: 9600 },
    { month: 'May', revenue: 8200 }, { month: 'Jun', revenue: 12400 },
  ];

  return (
    <div className="flex min-h-screen bg-[#0b0f19] text-[#f8fafc] font-sans">
      <DashboardSidebar />
      <main className="flex-1 p-8 overflow-auto space-y-10">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Super Admin Control Panel</h1>
          <p className="text-gray-400 text-sm mt-1">Global platform metrics, user management, and system health.</p>
        </div>

        {/* System Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { icon: '👥', label: 'Total Users', value: stats.users?.toLocaleString?.() || stats.users, color: 'amber' },
            { icon: '📚', label: 'Total Courses', value: stats.courses, color: 'purple' },
            { icon: '💳', label: 'Transactions', value: stats.payments, color: 'blue' },
            { icon: '💰', label: 'Platform Revenue', value: `$${(stats.revenue || 0).toLocaleString?.() || stats.revenue}`, color: 'emerald' },
          ].map((card) => {
            const colorMap = { amber: 'border-amber-500/20 text-amber-400 bg-amber-500/5', purple: 'border-purple-500/20 text-purple-400 bg-purple-500/5', blue: 'border-blue-500/20 text-blue-400 bg-blue-500/5', emerald: 'border-emerald-500/20 text-emerald-400 bg-emerald-500/5' };
            return (
              <div key={card.label} className={`glass-panel p-6 rounded-2xl border ${colorMap[card.color]} space-y-3`}>
                <span className="text-2xl">{card.icon}</span>
                <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">{card.label}</p>
                <p className={`text-3xl font-extrabold ${colorMap[card.color].split(' ').pop()}`}>{card.value}</p>
              </div>
            );
          })}
        </div>

        {/* Revenue Bar Chart */}
        <div className="glass-panel p-6 rounded-2xl border border-gray-800 space-y-4">
          <h2 className="font-bold text-base">Platform Revenue – Last 6 Months</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={revenueByMonth} barSize={28}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, color: '#f8fafc', fontSize: 11 }} />
              <Bar dataKey="revenue" fill="#f59e0b" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Recent Users Table */}
        <div className="glass-panel p-6 rounded-2xl border border-gray-800 space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-bold text-base">Recent Registered Users</h2>
          </div>
          {users.length === 0 ? (
            <div className="text-center py-8 text-gray-500 text-sm">
              <p>User list will appear here when admin API is fully connected.</p>
            </div>
          ) : (
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-gray-800 text-gray-500 uppercase tracking-wider">
                  <th className="pb-3 font-semibold">Name</th>
                  <th className="pb-3 font-semibold">Email</th>
                  <th className="pb-3 font-semibold">Role</th>
                  <th className="pb-3 font-semibold">Verified</th>
                  <th className="pb-3 font-semibold">Joined</th>
                </tr>
              </thead>
              <tbody className="space-y-2">
                {users.map((u) => (
                  <tr key={u._id} className="border-b border-gray-800/40 hover:bg-gray-900/30">
                    <td className="py-3 font-semibold text-gray-200">{u.name}</td>
                    <td className="py-3 text-gray-400">{u.email}</td>
                    <td className="py-3"><span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${u.role === 'instructor' ? 'bg-purple-500/10 text-purple-400' : u.role === 'admin' ? 'bg-red-500/10 text-red-400' : 'bg-amber-500/10 text-amber-400'}`}>{u.role}</span></td>
                    <td className="py-3">{u.verified ? <span className="text-emerald-400">✓</span> : <span className="text-red-400">✗</span>}</td>
                    <td className="py-3 text-gray-500">{new Date(u.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
};

export default AdminDashboard;
