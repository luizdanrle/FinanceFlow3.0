
import React from 'react';
import { UserProfile } from '../types';
import { Users, Check, ChevronUp, ChevronDown } from 'lucide-react';

interface UserSelectorProps {
  users: UserProfile[];
  currentUserId: string;
  onSwitchUser: (userId: string) => void;
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  loggedInUserId: string;
}

const UserSelector: React.FC<UserSelectorProps> = ({ 
  users, 
  currentUserId, 
  onSwitchUser, 
  isOpen, 
  setIsOpen,
  loggedInUserId
}) => {
  const loggedUser = users.find(u => u.id === loggedInUserId);
  
  // Permite trocar apenas se for Admin/Master. 
  const canSwitch = (loggedUser?.isAdmin || loggedInUserId === 'admin_master');
  
  // Permite abrir o menu para VER os membros (mesmo sem poder trocar) se houver mais de 1 usuário
  const canOpenMenu = users.length > 0;

  const activeUser = users.find(u => u.id === currentUserId);
  const isViewingAll = currentUserId === 'all';

  // Verifica se o usuário logado é um membro comum (sem cargos de chefia/admin)
  const isRestrictedMember = loggedUser?.isMember && 
                             !loggedUser.isGroupAssistant && 
                             !loggedUser.isSupervisor && 
                             !loggedUser.isDirector && 
                             !loggedUser.isAdmin && 
                             loggedUser.id !== 'admin_master';

  // Renderiza a bolinha de status (Verde/Vermelho)
  const renderStatusDot = (u: UserProfile) => {
      // Oculta status do Admin Master para todos
      if (u.id === 'admin_master') return null;
      
      return (
          <div className={`w-3 h-3 rounded-full border-2 border-slate-900 ${u.isOnline ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]' : 'bg-rose-500 opacity-50'}`}></div>
      );
  };

  return (
    <div className="relative">
      <button 
        onClick={() => canOpenMenu && setIsOpen(!isOpen)}
        className={`w-full flex items-center gap-3 p-3 rounded-2xl transition-all ${canOpenMenu ? 'hover:bg-slate-800 dark:hover:bg-slate-900 active:scale-95 cursor-pointer' : 'cursor-default'}`}
      >
        <div className={`w-11 h-11 rounded-2xl flex items-center justify-center font-bold text-white shadow-lg transition-transform relative ${isViewingAll ? 'bg-indigo-600 rotate-3' : ''}`}
             style={!isViewingAll ? { backgroundColor: activeUser?.color } : {}}
        >
           {isViewingAll ? <Users size={22} /> : activeUser?.initials}
           
           {/* Status do usuário ATIVO no botão principal */}
           {!isViewingAll && activeUser && (
               <div className="absolute -bottom-1 -right-1">
                   {renderStatusDot(activeUser)}
               </div>
           )}
        </div>
        <div className="flex-1 text-left overflow-hidden">
           <p className="text-sm font-black text-white uppercase tracking-tighter truncate">
             {isViewingAll ? 'Todos (Unificado)' : activeUser?.name}
           </p>
           <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest truncate">
             {isViewingAll ? 'Visão Global' : 'Perfil Individual'}
           </p>
        </div>
        {canOpenMenu && (
          <div className="text-slate-500">
             {isOpen ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
          </div>
        )}
      </button>

      {isOpen && canOpenMenu && (
        <>
        <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)}></div>
        <div className="absolute bottom-full left-0 mb-4 w-full bg-slate-900 dark:bg-slate-950 rounded-[2rem] shadow-2xl border-2 border-slate-800 overflow-hidden z-20 animate-fade-in-up p-2">
            <div className="space-y-1 max-h-[300px] overflow-y-auto custom-scrollbar">
                
                {/* Opção de Visão Geral (Apenas para quem pode trocar) */}
                {canSwitch && (
                    <>
                        <button
                            onClick={() => { onSwitchUser('all'); setIsOpen(false); }}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${currentUserId === 'all' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:bg-slate-800'}`}
                        >
                            <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-white/20">
                                <Users size={16} />
                            </div>
                            <div className="flex-1 text-left">
                                <span className="text-xs font-black uppercase block">Visão Global</span>
                                <span className="text-[8px] font-bold uppercase opacity-60">Todos os Dados</span>
                            </div>
                            {currentUserId === 'all' && <Check size={14} className="text-white" strokeWidth={4} />}
                        </button>
                        <div className="h-px bg-slate-800 my-1 mx-2"></div>
                    </>
                )}

                {!canSwitch && (
                    <div className="px-4 py-2 text-[9px] font-black text-slate-500 uppercase tracking-widest text-center border-b border-slate-800 mb-1">
                        Membros do Grupo
                    </div>
                )}

                {/* Lista de Usuários Individuais */}
                {users.map(user => {
                    if (user.id === 'all') return null;
                    
                    // LÓGICA DE FILTRAGEM: Se for membro restrito, oculta cargos superiores
                    if (isRestrictedMember) {
                        if (user.isAdmin || user.id === 'admin_master' || user.isDirector || user.isSupervisor || user.isGroupAssistant) {
                            return null;
                        }
                    }

                    const isSelected = currentUserId === user.id;
                    const isMe = user.id === loggedInUserId;
                    
                    // Se pode trocar, é botão clicável. Se não, é apenas visualização (div).
                    const Component = canSwitch ? 'button' : 'div';
                    const props = canSwitch ? { onClick: () => { onSwitchUser(user.id); setIsOpen(false); } } : {};

                    return (
                        <Component
                            key={user.id}
                            {...props}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${isSelected && canSwitch ? 'bg-slate-800 text-white border border-slate-700' : 'text-slate-400 hover:bg-slate-800'} ${!canSwitch ? 'cursor-default' : ''}`}
                        >
                            <div className="relative">
                                <div className="w-8 h-8 rounded-lg flex items-center justify-center shadow-sm" style={{ backgroundColor: user.color }}>
                                    <span className="text-[10px] font-black text-white">{user.initials}</span>
                                </div>
                                {/* Status no Avatar da Lista */}
                                <div className="absolute -bottom-1 -right-1">
                                    {renderStatusDot(user)}
                                </div>
                            </div>
                            <div className="flex-1 text-left">
                                <span className="text-xs font-black uppercase block flex items-center gap-2">
                                    {user.name}
                                    {isMe && <span className="text-[8px] bg-slate-700 text-white px-1.5 rounded">EU</span>}
                                </span>
                                <span className="text-[8px] font-bold uppercase opacity-60">{user.isAdmin ? 'Administrador' : 'Membro'}</span>
                            </div>
                            {isSelected && canSwitch && <Check size={14} className="text-emerald-400" strokeWidth={4} />}
                        </Component>
                    );
                })}
            </div>
        </div>
        </>
      )}
    </div>
  );
};

export default UserSelector;
