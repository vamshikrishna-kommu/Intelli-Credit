import React, { useState, useEffect } from 'react';
import { ShieldAlert, Globe, Activity, FileText, CheckCircle2, ChevronRight, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { useAuth } from '../context/AuthContext';

export default function RiskIntelligence() {
  const [insights, setInsights] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { token } = useAuth();

  useEffect(() => {
    const appId = localStorage.getItem('currentAppId');
    if (!appId) {
      setLoading(false);
      return;
    }

    fetch(`http://localhost:5001/api/analysis/research/${appId}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        setTimeout(() => {
          if (data.insights) setInsights(data.insights);
          setLoading(false);
        }, 2000); // simulate scan time
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, [token]);

  if (loading) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center space-y-4">
        <div className="relative">
          <Globe className="text-slate-200 absolute inset-0 opacity-40" size={64} />
          <Loader2 className="animate-spin text-brand-500 relative z-10" size={64} />
        </div>
        <h3 className="text-lg font-medium text-slate-800">Scanning External Sources...</h3>
        <p className="text-sm text-slate-500 max-w-sm text-center">AI Research Agent is actively querying Litigation Databases, MCA Filings, and Global News.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-3">
            <Globe className="text-brand-600" />
            AI Risk Intelligence Panel
          </h1>
          <p className="text-slate-500 text-sm mt-1">Real-time data aggregation from external public & proprietary sources.</p>
        </div>
        <button className="btn-primary flex items-center gap-2 pr-2" onClick={() => navigate('/credit-score')}>
          Generate Credit Score <ChevronRight size={18} />
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {insights.map((insight, idx) => (
          <div key={idx} className="card hover:bg-slate-50 transition-colors flex items-start gap-4">
            <div className={clsx(
              "p-3 rounded-xl mt-1",
              insight.risk === 'high' ? "bg-rose-50 text-rose-600" :
              insight.risk === 'medium' ? "bg-amber-50 text-amber-600" :
              "bg-emerald-50 text-emerald-600"
            )}>
              {insight.risk === 'high' ? <ShieldAlert size={28} /> :
               insight.risk === 'medium' ? <Activity size={28} /> :
               <CheckCircle2 size={28} />}
            </div>
            
            <div className="flex-1">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold tracking-wider text-slate-500 uppercase flex items-center gap-2">
                  <FileText size={14} /> {insight.source}
                </span>
                <span className={clsx(
                  "px-3 py-1 rounded-full text-xs font-medium uppercase tracking-wider",
                  insight.risk === 'high' ? "bg-rose-100 text-rose-700" :
                  insight.risk === 'medium' ? "bg-amber-100 text-amber-700" :
                  "bg-emerald-100 text-emerald-700"
                )}>
                  {insight.risk} Risk
                </span>
              </div>
              <p className="text-slate-800 text-lg">{insight.message}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
