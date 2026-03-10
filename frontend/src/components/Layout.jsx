import React from 'react';
import { NavLink, useLocation, Outlet } from 'react-router-dom';
import { LayoutDashboard, FileUp, FileSearch, ShieldAlert, Activity, FileText } from 'lucide-react';
import clsx from 'clsx';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, roles: ['admin', 'officer'] },
  { name: 'Upload Documents', path: '/upload', icon: FileUp, roles: ['admin', 'officer', 'user'] },
  { name: 'Analysis Hub', path: '/credit-score', icon: Activity, roles: ['admin', 'officer', 'user'] },
  { name: 'CAM Report', path: '/cam-report', icon: FileText, roles: ['admin', 'officer', 'user'] },
];

export default function Layout() {
  const location = useLocation();
  const { user, logout } = useAuth();

  return (
    <div className="flex h-screen bg-light-bg text-slate-900 font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col print:hidden">
        <div className="p-6 border-b border-slate-200 flex items-center gap-3 bg-white/50">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-accent-500 to-accent-600 flex items-center justify-center font-bold text-white shadow-lg shadow-accent-500/30 border border-white/20">
            IC
          </div>
          <span className="text-xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-600">
            Intelli-Credit
          </span>
        </div>
        
        <nav className="flex-1 p-4 space-y-2">
          {navItems.filter(item => item.roles.includes(user?.role || 'user')).map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={clsx(
                  'flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200',
                  isActive 
                    ? 'bg-brand-50 text-brand-700 font-medium' 
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                )}
              >
                <Icon size={20} className={isActive ? 'text-brand-600' : 'text-slate-400'} />
                {item.name}
              </NavLink>
            );
          })}
        </nav>
        
        <div className="p-4 border-t border-slate-200">
          <div className="flex flex-col gap-2 text-sm text-slate-700">
            <div className="flex justify-between items-center">
              <span className="text-slate-500 text-xs">Logged in as</span>
              <span className="font-medium truncate max-w-[120px]" title={user?.email}>
                {user?.name || 'Credit Officer'}
              </span>
            </div>
            <button 
              onClick={logout}
              className="text-left text-red-600 hover:text-red-700 text-sm font-medium transition-colors mt-2"
            >
              Log out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden print:overflow-visible">
        {/* Header */}
        <header className="h-16 border-b border-slate-200 bg-white/80 backdrop-blur flex items-center px-8 justify-between print:hidden">
          <h2 className="text-lg font-medium text-slate-800">
            {navItems.find(i => i.path === location.pathname)?.name || 'Dashboard'}
          </h2>
          <div className="flex items-center gap-4">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-sm text-slate-500">System Online</span>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-auto p-8 print:p-0 print:overflow-visible">
          <div className="max-w-6xl mx-auto print:max-w-none print:w-full">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}
