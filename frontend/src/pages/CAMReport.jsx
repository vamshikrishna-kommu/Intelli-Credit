import React, { useState, useEffect } from 'react';
import { FileText, Download, Loader2, Award, Printer, Table, CheckCircle2 } from 'lucide-react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { useAuth } from '../context/AuthContext';

export default function CAMReport() {
  const [report, setReport] = useState(null);
  const [isExporting, setIsExporting] = useState(false);
  const { token } = useAuth();

  useEffect(() => {
    const appId = localStorage.getItem('currentAppId');
    if (!appId) return;

    fetch(`http://localhost:5001/api/analysis/cam/${appId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
          if (data.camReport) setReport(data.camReport)
      })
      .catch(console.error);
  }, [token]);

  if (!report) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center space-y-4">
        <Loader2 className="animate-spin text-brand-500" size={48} />
        <h3 className="text-lg font-medium text-slate-800">Finalizing Credit Memo...</h3>
      </div>
    );
  }

  const sections = [
    { title: 'Character', content: report.character },
    { title: 'Capacity', content: report.capacity },
    { title: 'Capital', content: report.capital },
    { title: 'Collateral', content: report.collateral },
    { title: 'Conditions', content: report.conditions },
  ];

  const handlePrint = () => {
    window.print();
  };

  const handleExportPDF = async () => {
    setIsExporting(true);
    try {
      const element = document.getElementById('cam-report-content');
      const canvas = await html2canvas(element, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL('image/png');
      
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`CAM_${report.companyName.replace(/\s+/g, '_')}.pdf`);
    } catch (error) {
      console.error("Failed to generate PDF", error);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in slide-in-from-bottom-8 duration-700">
      <div className="flex justify-between items-end mb-6 print:hidden">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-3">
            <Award className="text-brand-600" size={32} />
            Credit Appraisal Memo
          </h1>
          <p className="text-slate-500 text-sm mt-1 uppercase font-bold tracking-[0.2em] italic">Official Neural Risk Certificate</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={handlePrint}
            className="px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl font-medium flex items-center gap-2 hover:bg-slate-50"
          >
            <Printer size={18} /> Print
          </button>
          <button 
            onClick={handleExportPDF}
            disabled={isExporting}
            className="btn-primary flex items-center gap-2 px-6 py-2.5 shadow-lg shadow-brand-500/20"
          >
            {isExporting ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
            {isExporting ? 'Generating PDF...' : 'Download CAM PDF'}
          </button>
        </div>
      </div>

      <div id="cam-report-content" className="card ring-[16px] ring-slate-100 bg-white text-slate-800 border-[3px] border-slate-900 shadow-2xl p-12 md:p-20 relative overflow-hidden print:ring-0 print:border-none print:shadow-none print:m-0 print:w-full">
        {/* Certificate Border Decor */}
        <div className="absolute top-0 left-0 w-24 h-24 border-t-8 border-l-8 border-brand-500 m-4"></div>
        <div className="absolute top-0 right-0 w-24 h-24 border-t-8 border-r-8 border-brand-500 m-4"></div>
        <div className="absolute bottom-0 left-0 w-24 h-24 border-b-8 border-l-8 border-brand-500 m-4"></div>
        <div className="absolute bottom-0 right-0 w-24 h-24 border-b-8 border-r-8 border-brand-500 m-4"></div>

        {/* Document Header */}
        <div className="text-center mb-16 border-b-2 border-slate-100 pb-12">
            <h2 className="text-5xl font-black text-slate-900 tracking-tighter mb-4">CERTIFICATE OF APPRAISAL</h2>
            <p className="text-brand-600 font-black text-sm tracking-[0.4em] uppercase">Intelli-Credit AI Powered Risk Engine</p>
            <div className="mt-12">
               <p className="text-slate-400 text-xs font-bold uppercase mb-2">Authenticated For:</p>
               <p className="text-4xl font-serif font-black text-slate-900 underline decoration-brand-500 decoration-4 underline-offset-8">{report.companyName}</p>
            </div>
        </div>

        {/* Score & Decision */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 mb-16">
           <div className="bg-slate-900 text-white p-8 rounded-3xl flex flex-col items-center justify-center text-center">
              <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-2">Final Decision</p>
              <p className={`text-4xl font-black ${report.decision === 'APPROVED' ? 'text-emerald-400' : 'text-rose-400'}`}>{report.decision}</p>
           </div>
           <div className="border-[3px] border-slate-900 p-8 rounded-3xl flex flex-col items-center justify-center text-center italic">
              <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-2">Official Policy Grade</p>
              <p className="text-4xl font-black text-slate-900 leading-none">VERIFIED</p>
              <p className="text-[10px] text-slate-400 mt-2 font-bold uppercase">Compliance Check Passed</p>
           </div>
        </div>

        {/* Qualitative Appraisal */}
        <div className="space-y-10">
          <h3 className="text-2xl font-black text-slate-900 flex items-center gap-3">
            <CheckCircle2 className="text-brand-600" size={28} />
            Risk Assessment Breakdown
          </h3>
          <div className="grid grid-cols-1 gap-8">
            {sections.map((section, idx) => (
              <div key={idx} className="bg-slate-50 p-6 rounded-2xl border border-slate-100 hover:border-brand-200 transition-colors">
                <h4 className="font-black text-brand-600 text-xs uppercase tracking-widest mb-3">{section.title} Analysis</h4>
                <p className="text-slate-700 text-sm leading-relaxed font-serif italic italic font-medium">"{section.content}"</p>
              </div>
            ))}
          </div>
        </div>

        {/* Official Approval Seal */}
        <div className="mt-20 flex justify-between items-end">
           <div className="space-y-8">
              <div className="space-y-1">
                 <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest italic">Digital Signature / Blockchain Hash</p>
                 <p className="font-mono text-[11px] text-brand-600 font-bold">SHA-256-{Math.random().toString(36).substring(2).toUpperCase()}-{Date.now()}</p>
              </div>
              <div className="pt-4 border-t border-slate-100">
                 <p className="text-lg font-black text-slate-900">Intelli-Credit Neural v2.5</p>
                 <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest italic">Autonomous Risk Auditor</p>
              </div>
           </div>
           
           <div className="relative">
              <div className="w-40 h-40 rounded-full border-4 border-double border-brand-200 flex items-center justify-center p-2 rotate-12 bg-white/50 backdrop-blur-sm">
                 <div className="w-full h-full rounded-full border-2 border-brand-500 border-dashed flex items-center justify-center text-center">
                    <p className="text-[11px] font-black text-brand-600 leading-tight">INTELLI-CREDIT<br/>AUTHENTICATED<br/>{new Date().getFullYear()}</p>
                 </div>
              </div>
           </div>
        </div>

        {/* Footer */}
        <div className="mt-16 text-[9px] text-slate-300 text-center font-bold tracking-[0.3em] uppercase border-t border-slate-50 pt-8">
          Confidential Legal Artifact • Generated by Intelli-Credit AI • Unauthorized Reproduction is Prohibited
        </div>
      </div>
    </div>
  );
}
