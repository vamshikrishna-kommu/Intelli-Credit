import React, { useState, useEffect } from 'react';
import { FileText, ChevronRight, Loader2, Landmark, CheckCircle2, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const { token, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetch('http://localhost:5001/api/applications', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        setApplications(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, [token]);

  const handleView = (id) => {
    localStorage.setItem('currentAppId', id);
    navigate('/credit-score');
  };

  if (loading) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center space-y-4">
        <Loader2 className="animate-spin text-brand-500" size={48} />
        <p className="text-slate-500 font-medium">Loading your dashboard...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="bg-white p-10 rounded-3xl border border-slate-100 shadow-sm relative overflow-hidden">
        <div className="relative z-10">
          <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-2">
            Welcome back, {user?.name || 'Officer'}
          </h1>
          <p className="text-slate-500 text-lg max-w-2xl font-medium">
            Intelli-Credit is ready. Start a new analysis or review your recent loan applications below.
          </p>
          <div className="mt-8">
            <button 
              onClick={() => navigate('/upload')}
              className="px-8 py-3 bg-brand-600 text-white font-bold rounded-xl shadow-lg shadow-brand-500/30 hover:bg-brand-700 transition-all flex items-center gap-2 w-fit"
            >
              Analyze New Document <ChevronRight size={20} />
            </button>
          </div>
        </div>
        <div className="absolute right-[-50px] top-[-50px] w-64 h-64 bg-brand-50 rounded-full blur-3xl opacity-50"></div>
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between mb-8 px-2">
          <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <FileText className="text-brand-500" size={24} /> 
            Recent Applications
          </h3>
        </div>

        {applications.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 text-xs font-black uppercase tracking-widest italic">
                  <th className="pb-4 px-2">Company Information</th>
                  <th className="pb-4">Applied Date</th>
                  <th className="pb-4">Processing Status</th>
                  <th className="pb-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {applications.map((app) => (
                  <tr key={app._id} className="group hover:bg-slate-50 transition-colors">
                    <td className="py-5 px-2">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400">
                          <Landmark size={20} />
                        </div>
                        <span className="font-bold text-slate-800">{app.companyName}</span>
                      </div>
                    </td>
                    <td className="py-5 text-slate-500 text-sm font-medium">
                      {new Date(app.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="py-5">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                        app.status === 'decision_ready' ? 'bg-emerald-50 text-emerald-600' :
                        app.status === 'analyzing' ? 'bg-blue-50 text-blue-600' : 'bg-slate-100 text-slate-500'
                      }`}>
                        {app.status === 'decision_ready' ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                        {app.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-5 text-right">
                       <button 
                        onClick={() => handleView(app._id)}
                        className="text-brand-600 font-bold text-sm hover:bg-brand-50 px-4 py-2 rounded-lg transition-all"
                       >
                        View Analysis
                       </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-20 text-center flex flex-col items-center justify-center opacity-30">
            <FileText size={64} className="mb-4" />
            <p className="text-xl font-bold text-slate-600 italic">No applications found yet.</p>
            <p className="text-slate-400 text-sm mt-1 uppercase tracking-widest font-black">Upload a document to get started</p>
          </div>
        )}
      </div>
    </div>
  );
}
