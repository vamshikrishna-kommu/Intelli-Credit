import React, { useState } from 'react';
import { UploadCloud, CheckCircle, File, Loader2, Play, Landmark, ShieldCheck, Shield, ShieldAlert, Zap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function UploadDocuments() {
  const [files, setFiles] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const navigate = useNavigate();
  const { token } = useAuth();
  
  const handleFileChange = (e) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files).map(file => ({
        file,
        id: Math.random().toString(36).substring(7),
        status: 'pending'
      }));
      setFiles([...files, ...newFiles]);
    }
  };

  const processUploads = async () => {
    if (files.length === 0) return;
    setIsUploading(true);
    
    const formData = new FormData();
    formData.append('document', files[0].file);
    localStorage.removeItem('currentAppId');

    try {
      const response = await fetch('http://localhost:5001/api/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData,
      });

      if (response.ok) {
        const data = await response.json();
        if (data.applicationId) {
          localStorage.setItem('currentAppId', data.applicationId);
        }
        setFiles(files.map(f => ({ ...f, status: 'success' })));
        setTimeout(() => navigate('/credit-score'), 800);
      } else {
        console.error('Upload failed');
        setFiles(files.map(f => ({ ...f, status: 'pending' })));
      }
    } catch (error) {
      console.error('Error uploading:', error);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDemoMode = async (type) => {
    setIsUploading(true);
    localStorage.removeItem('currentAppId');
    try {
      const response = await fetch(`http://localhost:5001/api/demo/${type}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.applicationId) {
        localStorage.setItem('currentAppId', data.applicationId);
        navigate('/credit-score');
      }
    } catch (error) {
      console.error('Demo load failed:', error);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-10 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">Financial Data Ingestion</h1>
          <p className="text-slate-500 text-lg font-medium mt-1 italic">Upload company documents to start the AI credit evaluation.</p>
        </div>
        <div className="px-4 py-2 bg-emerald-50 text-emerald-600 rounded-full text-xs font-black border border-emerald-100 flex items-center gap-2 uppercase tracking-widest">
           <Zap size={14} className="animate-pulse" /> Neural Engine Active
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-16 rounded-[2.5rem] text-center border-4 border-dashed relative group border-slate-100 hover:border-brand-500 hover:bg-slate-50 transition-all duration-500">
            <input 
              type="file" 
              multiple 
              accept=".pdf,.png,.jpg,.jpeg,.csv,.xlsx"
              onChange={handleFileChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <div className="flex justify-center mb-6">
              <div className="w-24 h-24 rounded-3xl bg-brand-50 flex items-center justify-center text-brand-600 group-hover:scale-110 transition-transform shadow-xl shadow-brand-500/10">
                <UploadCloud size={48} />
              </div>
            </div>
            <h3 className="text-2xl font-black text-slate-800">Drag & Drop Documents</h3>
            <p className="text-slate-500 font-medium mt-2">Support for PDF, Images, CSV, and Excel</p>
          </div>

          {files.length > 0 && (
            <div className="card space-y-4 animate-in slide-in-from-top-4 border-none shadow-xl">
              <h4 className="font-black text-slate-800 mb-2 flex items-center gap-2 px-2">
                <File size={20} className="text-brand-500" />
                Upload Queue
              </h4>
              <div className="space-y-3">
                {files.map((fileObj) => (
                  <div key={fileObj.id} className="flex items-center justify-between p-5 rounded-[1.5rem] border border-slate-100 bg-slate-50">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center shadow-lg shadow-slate-200/50">
                        <Landmark className="text-slate-400" size={24} />
                      </div>
                      <div>
                        <p className="font-bold text-slate-800">{fileObj.file.name}</p>
                        <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest italic mt-0.5">{(fileObj.file.size / 1024 / 1024).toFixed(2)} MB</p>
                      </div>
                    </div>
                    {fileObj.status === 'success' ? <CheckCircle className="text-emerald-500" size={24} /> : 
                     isUploading ? <Loader2 className="text-brand-500 animate-spin" size={24} /> : null}
                  </div>
                ))}
              </div>
              
              <div className="pt-4">
                <button 
                  onClick={processUploads}
                  disabled={isUploading}
                  className="w-full py-5 bg-slate-900 text-white rounded-[1.5rem] flex items-center justify-center gap-3 text-xl font-black shadow-2xl hover:bg-slate-800 transition-all active:scale-[0.98]"
                >
                  {isUploading ? (
                    <><Loader2 className="animate-spin" size={24} /> EXTRACING DATA...</>
                  ) : (
                    <><Play size={20} /> ANALYZE NOW</>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-1">
          <div className="bg-white p-1 border border-slate-100 rounded-[2.5rem] h-full shadow-lg">
            <div className="bg-slate-900 p-10 rounded-[2.3rem] h-full flex flex-col items-center">
              <Zap className="text-brand-400 mb-8" size={64} />
              <h3 className="text-white text-3xl font-black text-center mb-2">Demo Modes</h3>
              <p className="text-slate-500 text-sm text-center mb-10 font-medium">Quick-load sample financial datasets for presentation evaluation.</p>
              
              <div className="w-full space-y-6">
                <button 
                  onClick={() => handleDemoMode('strong')}
                  className="w-full p-5 rounded-[1.5rem] bg-white bg-opacity-5 hover:bg-opacity-10 border border-white border-opacity-10 transition-all flex items-center gap-4 text-left group"
                >
                  <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
                    <ShieldCheck size={32} />
                  </div>
                  <div>
                    <p className="text-white font-black text-lg">Low Risk</p>
                    <p className="text-slate-500 text-[10px] uppercase font-black tracking-[0.2em] italic">Platinum Grade</p>
                  </div>
                </button>

                <button 
                  onClick={() => handleDemoMode('medium')}
                  className="w-full p-5 rounded-[1.5rem] bg-white bg-opacity-5 hover:bg-opacity-10 border border-white border-opacity-10 transition-all flex items-center gap-4 text-left group"
                >
                  <div className="w-14 h-14 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
                    <Shield size={32} />
                  </div>
                  <div>
                    <p className="text-white font-black text-lg">Medium Risk</p>
                    <p className="text-slate-500 text-[10px] uppercase font-black tracking-[0.2em] italic">Standard MSME</p>
                  </div>
                </button>

                <button 
                  onClick={() => handleDemoMode('risky')}
                  className="w-full p-5 rounded-[1.5rem] bg-white bg-opacity-5 hover:bg-opacity-10 border border-white border-opacity-10 transition-all flex items-center gap-4 text-left group"
                >
                  <div className="w-14 h-14 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center border border-rose-500/30">
                    <ShieldAlert size={32} />
                  </div>
                  <div>
                    <p className="text-white font-black text-lg">High Risk</p>
                    <p className="text-slate-500 text-[10px] uppercase font-black tracking-[0.2em] italic">Distressed Entity</p>
                  </div>
                </button>
              </div>

              <div className="mt-auto pt-12 text-center">
                <div className="inline-block px-4 py-1.5 rounded-full bg-white/5 border border-white/10">
                   <p className="text-[10px] text-slate-500 font-black uppercase tracking-[0.3em] italic">Secured Sandbox</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
