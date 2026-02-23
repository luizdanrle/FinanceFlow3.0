
import React, { useState } from 'react';
import { LayoutDashboard, Receipt, PieChart, Sparkles, PiggyBank, Settings, Calendar, BarChart3, ShieldCheck, Activity, Gem, Share2, Briefcase, Heart, Clock, Coins, User, Menu, LogOut } from 'lucide-react';
import { UserProfile, BrandingConfig, AppModule } from '../types';
import UserSelector from './UserSelector';

// Função auxiliar para converter links do Google Drive em links diretos
const getDriveDirectLink = (url: string) => {
  if (!url) return "";
  if (url.includes('drive.google.com')) {
    const match = url.match(/\/d\/([a-zA-Z0-9_-]+)/) || url.match(/id=([a-zA-Z0-9_-]+)/);
    if (match && match[1]) {
      return `https://drive.google.com/thumbnail?id=${match[1]}&sz=w2000`;
    }
  }
  return url;
};

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  users: UserProfile[];
  currentUserId: string;
  setCurrentUserId: (id: string) => void;
  loggedInUserId: string;
  branding: BrandingConfig;
  currentModule: AppModule;
  onSwitchModule: (module: AppModule) => void;
  subscriptionStatus?: string;
  onLogout: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  activeTab, 
  setActiveTab, 
  isOpen, 
  setIsOpen, 
  users,
  currentUserId,
  setCurrentUserId,
  loggedInUserId,
  branding,
  currentModule,
  onSwitchModule,
  subscriptionStatus,
  onLogout
}) => {
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [imgError, setImgError] = useState(false);

  const loggedUser = users.find(u => u.id === loggedInUserId);
  const isAdmin = loggedUser?.isAdmin || loggedInUserId === 'admin_master';
  const isDirector = loggedUser?.isDirector || loggedUser?.isSupervisor;

  // Menu completo restaurado
  const menuItems = [
    { id: 'dashboard', label: 'Visão Geral', icon: LayoutDashboard },
    { id: 'flow', label: 'Fluxo Financeiro', icon: BarChart3 },
    { id: 'currency', label: 'Controle de Espécie', icon: Coins }, 
    { id: 'agenda', label: currentModule === 'work' ? 'Turnos & Escalas' : 'Agenda', icon: Calendar },
    { id: 'transactions', label: 'Transações', icon: Receipt },
    { id: 'analytics', label: 'Análise', icon: PieChart },
    { id: 'budget', label: 'Metas & Cofres', icon: PiggyBank },
    { id: 'advisor', label: 'Consultor IA', icon: Sparkles },
    { id: 'diamond', label: 'Concierge VIP', icon: Gem },
    { id: 'share', label: 'Convidar', icon: Share2 },
    { id: 'settings', label: 'Dados & Config', icon: Settings },
  ];

  if (isAdmin || isDirector) {
    menuItems.push({ id: 'subcontrol', label: 'SubControl', icon: Activity });
  }

  const getModuleIcon = (m: AppModule) => {
      if (m === 'shared') return <Heart size={14} />;
      if (m === 'enterprise') return <Briefcase size={14} />;
      if (m === 'work') return <Clock size={14} />;
      return <User size={14} />;
  };

  const getModuleLabel = (m: AppModule) => {
      if (m === 'shared') return 'Família';
      if (m === 'enterprise') return 'Empresa';
      if (m === 'work') return 'Trabalho';
      return 'Pessoal';
  };

  return (
    <>
      {/* Mobile Overlay Backdrop */}
      <div 
        className={`fixed inset-0 bg-black/60 z-[190] transition-opacity duration-300 lg:hidden ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} 
        onClick={() => setIsOpen(false)} 
      />
      
      {/* Sidebar Container */}
      <div className={`fixed top-0 left-0 h-full bg-slate-900 dark:bg-slate-950 text-white w-72 transform transition-transform duration-300 ease-out z-[200] lg:translate-x-0 lg:static lg:block flex flex-col border-r border-slate-800 shadow-2xl lg:shadow-none ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        
        {/* LOGO AREA */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-start gap-4">
            <div className="w-12 h-12 bg-white dark:bg-slate-800 rounded-full flex items-center justify-center shadow-lg border-2 border-slate-700 overflow-hidden shrink-0">
               {imgError ? (
                  <ShieldCheck size={24} className="text-slate-900 dark:text-white" />
               ) : (
                  <img 
                      src={getDriveDirectLink(branding.sidebarEmblemUrl)} 
                      className="w-full h-full object-cover" 
                      style={{ transform: `scale(${branding.sidebarEmblemZoom || 1.8})` }}
                      alt="Emblema" 
                      referrerPolicy="no-referrer"
                      onError={() => setImgError(true)}
                  />
               )}
            </div>
            <div className="min-w-0">
                <h2 className="text-sm font-black tracking-tighter uppercase text-white truncate">
                    {branding.sidebarName || 'IVAD'}
                </h2>
                <span className="text-[9px] text-slate-400 font-bold uppercase block truncate">{subscriptionStatus || 'Plano Básico'}</span>
            </div>
            <button className="lg:hidden ml-auto text-slate-400" onClick={() => setIsOpen(false)}>
              <Menu size={20}/>
            </button>
        </div>

        {/* MÓDULO SELECTOR */}
        <div className="px-4 pt-6 pb-2">
            <div className="flex bg-slate-800 rounded-xl p-1 gap-1">
                {(['personal', 'shared', 'enterprise', 'work'] as AppModule[]).map(mod => (
                    <button
                        key={mod}
                        onClick={() => onSwitchModule(mod)}
                        className={`flex-1 flex justify-center py-2.5 rounded-lg transition-all ${currentModule === mod ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500 hover:text-white'}`}
                        title={getModuleLabel(mod)}
                    >
                        {getModuleIcon(mod)}
                    </button>
                ))}
            </div>
            <p className="text-[9px] text-center mt-2 text-slate-500 uppercase font-black tracking-widest">{getModuleLabel(currentModule)} Mode</p>
        </div>

        {/* NAVIGATION */}
        <nav className="p-4 space-y-1.5 flex-1 overflow-y-auto custom-scrollbar">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const isSubControl = item.id === 'subcontrol';
            const isDiamond = item.id === 'diamond';
            const isCurrency = item.id === 'currency';
            
            return (
              <button 
                key={item.id} 
                onClick={() => { setActiveTab(item.id); setIsOpen(false); }} 
                className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-200 group ${isActive ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' : isDiamond ? 'text-amber-400 hover:bg-amber-900/20' : isSubControl ? 'text-indigo-400 hover:bg-indigo-900/30' : isCurrency ? 'text-emerald-400 hover:bg-emerald-900/30' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
              >
                <Icon size={20} className={isActive ? 'text-white' : ''} />
                <span className="font-medium text-sm tracking-wide">{item.label}</span>
                {isSubControl && <span className="ml-auto text-[8px] bg-indigo-500 text-white px-1.5 py-0.5 rounded font-black">PRO</span>}
                {isDiamond && <span className="ml-auto text-[8px] bg-amber-500 text-slate-900 px-1.5 py-0.5 rounded font-black">VIP</span>}
              </button>
            );
          })}

          <div className="pt-4 mt-2 border-t border-slate-800">
            <button 
              onClick={onLogout} 
              className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-200 group text-rose-500 hover:bg-rose-900/20"
            >
              <LogOut size={20} />
              <span className="font-medium text-sm tracking-wide">Sair</span>
            </button>
          </div>
        </nav>

        {/* FOOTER USER SELECTOR */}
        <div className="p-4 border-t border-slate-800 mt-auto bg-slate-900 z-10">
          <UserSelector 
            users={users} 
            currentUserId={currentUserId} 
            onSwitchUser={setCurrentUserId} 
            isOpen={isUserMenuOpen} 
            setIsOpen={setIsUserMenuOpen}
            loggedInUserId={loggedInUserId}
          />
        </div>
      </div>
    </>
  );
};

export default Sidebar;
