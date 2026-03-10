import React, { useState, useEffect } from 'react';
import { 
  PieChart, Pie, Cell, ResponsiveContainer 
} from 'recharts';
import { 
  Gauge, CheckCircle, ChevronRight, Loader2, Landmark, ShieldCheck, 
  Shield, ShieldAlert, Download
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function CreditScore() {
  const [data, setData] = useState(null);
  const navigate = useNavigate();
  const { token } = useAuth();

  useEffect(() => {
    const appId = localStorage.getItem('currentAppId');
    if (!appId) return;

    fetch(`http://localhost:5001/api/analysis/run/${appId}`, { 
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(resData => {
        if (!resData.success) return;
        const { decision, breakdown, financials } = resData;
        
        setData({
           creditScore: decision.score,
           riskCategory: decision.riskLevel,
           factors: breakdown || [],
           recommendation: decision.recommendation,
           financials
        });
      })
      .catch(console.error);
  }, [token]);

  if (!data) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center space-y-4">
        <Loader2 className="animate-spin text-brand-500" size={48} />
        <h3 className="text-lg font-medium text-slate-800">Calculating Risk Intelligence...</h3>
      </div>
    );
  }

  const isLowRisk = data.riskCategory === 'LOW RISK';
  const isMediumRisk = data.riskCategory === 'MEDIUM RISK';
  const isHighRisk = data.riskCategory === 'HIGH RISK';
  const activeColor = isLowRisk ? '#10b981' : isMediumRisk ? '#f59e0b' : '#ef4444';

  const formatCurrency = (val) => {
    if (!val || val === 0) return '₹0';
    if (val >= 10000000) return `₹${(val / 10000000).toFixed(2)} Cr`;
    if (val >= 100000) return `₹${(val / 100000).toFixed(2)} Lakhs`;
    return `₹${new Intl.NumberFormat('en-IN').format(val)}`;
  };

  return (
    <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
      {/* Header Section */}
      <div className="flex justify-between items-center mb-6 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-3">
            <Landmark className="text-brand-600" size={28} />
            Risk Analysis Hub
          </h1>
          <p className="text-slate-500 text-sm mt-1">AI-driven financial evaluation and credit decisioning.</p>
        </div>
        <div className="flex gap-3">
          <button className="px-6 py-2.5 bg-brand-600 text-white font-bold rounded-xl shadow-lg shadow-brand-500/20 hover:bg-brand-700 transition-all flex items-center gap-2" onClick={() => navigate('/cam-report')}>
             <Download size={20} /> Export CAM Report
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Score Gauge */}
        <div className="card lg:col-span-1 flex flex-col items-center justify-center py-12">
          <h3 className="text-lg font-bold text-slate-800 w-full text-left mb-6 px-4">Intelli-Score™</h3>
          <div className={`px-4 py-2 rounded-full border mb-8 flex items-center gap-2 text-xs font-bold tracking-widest ${
            isLowRisk ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 
            isMediumRisk ? 'bg-amber-50 text-amber-700 border-amber-200' : 
            'bg-rose-50 text-rose-700 border-rose-200'
          }`}>
            {isLowRisk && <ShieldCheck size={18} />}
            {isMediumRisk && <Shield size={18} />}
            {isHighRisk && <ShieldAlert size={18} />}
            {data.riskCategory}
          </div>
          <div className="w-56 h-56 relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={[{ v: data.creditScore }, { v: 100 - data.creditScore }]}
                  cx="50%" cy="50%" innerRadius={75} outerRadius={95}
                  startAngle={180} endAngle={0} dataKey="v" stroke="none"
                >
                  <Cell fill={activeColor} />
                  <Cell fill="#f1f5f9" />
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center -mt-8">
              <span className="text-6xl font-black tracking-tighter" style={{ color: activeColor }}>{data.creditScore}</span>
              <span className="text-[10px] text-slate-400 uppercase font-bold tracking-[0.2em]">Risk Grade</span>
            </div>
          </div>
        </div>

        {/* Factors */}
        <div className="card lg:col-span-2">
          <h3 className="text-lg font-bold text-slate-800 mb-6 px-2">Decision Factors</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data.factors.map((f, i) => (
              <div key={i} className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-100 italic transition-colors">
                <span className="text-slate-600 font-medium text-sm">{f.name}</span>
                <span className={`font-mono text-lg font-bold ${f.impact === 'positive' ? 'text-emerald-500' : f.impact === 'negative' ? 'text-rose-500' : 'text-slate-400'}`}>
                  {f.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recommendation Cards */}
        <div className="card lg:col-span-3 bg-white border border-slate-200 grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-100 shadow-xl ring-4 ring-slate-50">
          <div className="p-10 flex-1">
            <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-2">Loan Principal Limit</p>
            <p className="text-4xl font-black text-slate-900">{formatCurrency(data.recommendation.maxLoanLimit)}</p>
          </div>
          <div className="p-10 flex-1">
            <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-2">Interest Floor Rate</p>
            <p className="text-4xl font-black text-slate-900" style={{ color: activeColor }}>{data.recommendation.interestRate}% <span className="text-sm font-normal text-slate-400">p.a.</span></p>
          </div>
          <div className="p-10 flex-1">
            <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-2">Maximum Tenure</p>
            <p className="text-4xl font-black text-slate-900">{data.recommendation.tenureMonths} <span className="text-sm font-normal text-slate-400">Mo.</span></p>
          </div>
        </div>
      </div>
    </div>
  );
}
