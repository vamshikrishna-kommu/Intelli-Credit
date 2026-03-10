import React, { useState, useEffect } from 'react';
import { BadgeDollarSign, TrendingUp, TrendingDown, ArrowRightLeft, Building2, AlertOctagon, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ValueCard = ({ label, value, icon: Icon, colorClass }) => (
  <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 transition-colors">
    <div className="flex items-center gap-4">
      <div className={`p-3 rounded-lg ${colorClass} bg-opacity-10`}>
        <Icon className={colorClass.replace('bg-', 'text-').replace('10', '')} size={24} />
      </div>
      <div>
        <p className="text-slate-500 text-sm font-medium">{label}</p>
        <p className="text-xl font-bold text-slate-900">{value}</p>
      </div>
    </div>
  </div>
);

export default function DataExtraction() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { token } = useAuth();

  useEffect(() => {
    const appId = localStorage.getItem('currentAppId');
    if (!appId) {
      setLoading(false);
      return;
    }

    // Fetch data from new backend
    fetch(`http://localhost:5001/api/application/${appId}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(resData => {
        setTimeout(() => {
          // Map backend response back to expected frontend state format safely
          if (resData.application && resData.financials) {
              const riskFlags = [];
              if (resData.decision && resData.decision.riskFlags) {
                  resData.decision.riskFlags.forEach(f => {
                       riskFlags.push({ type: f.toLowerCase().replace(/ /g, '_'), message: `System detected ${f}.` });
                  });
              }
              
              setData({
                  companyName: resData.application.companyName,
                  isMSME: resData.financials.scale === 'MSME',
                  financials: resData.financials,
                  anomalies: riskFlags
              });
          }
          setLoading(false);
        }, 1500); // simulate extraction time
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, [token]);

  if (loading) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center space-y-4">
        <Loader2 className="animate-spin text-brand-500" size={48} />
        <h3 className="text-lg font-medium text-slate-800">Intelli-Extracting Financials...</h3>
        <p className="text-sm text-slate-500 max-w-sm text-center">Parsing PDFs, performing OCR, and organizing entity data into structured formats.</p>
      </div>
    );
  }

  if (!data) return <div>Failed to load data.</div>;

  const formatCurrency = (val) => {
    if (!val || val === 0) return '₹0';
    if (val >= 10000000) return `₹${(val / 10000000).toFixed(2)} Cr`;
    if (val >= 100000) return `₹${(val / 100000).toFixed(2)} Lakhs`;
    return `₹${new Intl.NumberFormat('en-IN').format(val)}`;
  };

  return (
    <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">AI Financial Data Extraction</h1>
          <p className="text-slate-500 text-sm mt-1">Extracted intelligently from uploaded documents for <strong className="text-brand-700">{data.companyName}</strong></p>
        </div>
        <button className="btn-primary" onClick={() => navigate('/risk-intelligence')}>
          Run Risk Intelligence scan
        </button>
      </div>

      <div className="card">
        <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <Building2 size={20} className="text-brand-600" />
          Core Financial Indicators
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ValueCard label="Annual Revenue" value={formatCurrency(data.financials.revenue)} icon={TrendingUp} colorClass="bg-blue-500" />
          <ValueCard label="Reported Net Profit" value={formatCurrency(data.financials.netProfit)} icon={BadgeDollarSign} colorClass="bg-emerald-500" />
          <ValueCard label="Current Debt Obligations" value={formatCurrency(data.financials.totalDebt)} icon={TrendingDown} colorClass="bg-rose-500" />
          <ValueCard label="Operating Cash Flow" value={formatCurrency(data.financials.operatingCashFlow)} icon={ArrowRightLeft} colorClass="bg-indigo-500" />
          <ValueCard label="Total Bank Credits (Bank Stmt)" value={formatCurrency(data.financials.bankCredits)} icon={Building2} colorClass="bg-amber-500" />
        </div>
      </div>

      {data.anomalies && data.anomalies.length > 0 && (
        <div className="card border-rose-200 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-rose-500"></div>
          <h3 className="text-lg font-semibold text-rose-600 mb-4 flex items-center gap-2">
            <AlertOctagon size={20} />
            AI Anomaly Detection engine alerts
          </h3>
          <div className="space-y-3">
            {data.anomalies.map((anomaly, idx) => (
              <div key={idx} className="bg-rose-50 border border-rose-200 text-rose-900 p-4 rounded-lg flex items-start gap-3">
                <AlertOctagon className="text-rose-600 mt-0.5" size={18} shrink={0} />
                <div>
                  <p className="font-semibold">{anomaly.type.replace(/_/g, ' ').toUpperCase()}</p>
                  <p className="text-sm text-rose-700 mt-1">{anomaly.message}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
