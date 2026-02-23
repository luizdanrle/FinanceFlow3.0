
import React, { useState } from 'react';
import { AppModule } from '../types';
import { Share2, Copy, Check, MessageCircle, Briefcase, Heart, Users, Calendar } from 'lucide-react';

interface ShareManagerProps {
  currentGroupId: string;
  currentUserId: string;
}

const ShareManager: React.FC<ShareManagerProps> = ({ currentGroupId, currentUserId }) => {
  const [selectedModule, setSelectedModule] = useState<AppModule>('shared');
  const [copied, setCopied] = useState(false);

  const generateLink = () => {
    // URL base do app atual
    const baseUrl = window.location.origin;
    // O parâmetro 'invite' acionará o modal de cadastro no App.tsx
    return `${baseUrl}?invite=${selectedModule}&groupId=${currentGroupId}&ref=${currentUserId}`;
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(generateLink());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleWhatsApp = () => {
    const link = generateLink();
    const text = `Olá! Estou te convidando para o meu Finance Flow no modo *${selectedModule.toUpperCase()}*. Acesse aqui: ${link}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  return (
    <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border-2 dark:border-slate-800 shadow-xl animate-scale-in">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-3 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 rounded-2xl">
          <Share2 size={24} />
        </div>
        <div>
          <h3 className="text-xl font-black uppercase text-slate-900 dark:text-white tracking-tighter">Convidar Membros</h3>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Compartilhe acesso ao seu grupo</p>
        </div>
      </div>

      <div className="space-y-6">
        <div>
          <label className="text-[10px] font-black text-slate-400 uppercase ml-2 mb-2 block">Escolha o Contexto de Acesso</label>
          <div className="grid grid-cols-2 gap-2">
            <button 
              onClick={() => setSelectedModule('shared')}
              className={`p-3 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${selectedModule === 'shared' ? 'border-pink-500 bg-pink-50 dark:bg-pink-900/20 text-pink-600' : 'border-slate-200 dark:border-slate-800 text-slate-400 hover:bg-slate-50'}`}
            >
              <Heart size={20} />
              <span className="text-[9px] font-black uppercase">Casal/Família</span>
            </button>
            <button 
              onClick={() => setSelectedModule('enterprise')}
              className={`p-3 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${selectedModule === 'enterprise' ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-600' : 'border-slate-200 dark:border-slate-800 text-slate-400 hover:bg-slate-50'}`}
            >
              <Briefcase size={20} />
              <span className="text-[9px] font-black uppercase">Empresarial</span>
            </button>
            <button 
              onClick={() => setSelectedModule('work')}
              className={`p-3 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${selectedModule === 'work' ? 'border-amber-500 bg-amber-50 dark:bg-amber-900/20 text-amber-600' : 'border-slate-200 dark:border-slate-800 text-slate-400 hover:bg-slate-50'}`}
            >
              <Calendar size={20} />
              <span className="text-[9px] font-black uppercase">Escalas/Trabalho</span>
            </button>
            <button 
              onClick={() => setSelectedModule('personal')}
              className={`p-3 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${selectedModule === 'personal' ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600' : 'border-slate-200 dark:border-slate-800 text-slate-400 hover:bg-slate-50'}`}
            >
              <Users size={20} />
              <span className="text-[9px] font-black uppercase">Pessoal (Cópia)</span>
            </button>
          </div>
        </div>

        <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 break-all">
          <p className="text-[10px] font-mono text-slate-500 text-center">{generateLink()}</p>
        </div>

        <div className="flex gap-3">
          <button onClick={handleCopy} className="flex-1 py-4 bg-slate-900 dark:bg-white dark:text-slate-900 text-white rounded-2xl font-black uppercase text-xs hover:scale-[1.02] active:scale-95 transition-all shadow-xl flex items-center justify-center gap-2">
            {copied ? <Check size={16}/> : <Copy size={16}/>} {copied ? 'Copiado!' : 'Copiar Link'}
          </button>
          <button onClick={handleWhatsApp} className="flex-1 py-4 bg-emerald-500 text-white rounded-2xl font-black uppercase text-xs hover:scale-[1.02] active:scale-95 transition-all shadow-xl flex items-center justify-center gap-2">
            <MessageCircle size={16}/> WhatsApp
          </button>
        </div>
        
        <p className="text-[9px] text-slate-400 text-center font-bold uppercase leading-relaxed">
          Novos usuários entrarão automaticamente no seu grupo ID: <span className="text-indigo-500">{currentGroupId}</span>.<br/>
          Seu plano atual deve suportar membros extras.
        </p>
      </div>
    </div>
  );
};

export default ShareManager;
