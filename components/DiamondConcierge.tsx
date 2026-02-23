
import React, { useState, useMemo } from 'react';
import { DiamondTicket, UserProfile } from '../types';
import { Gem, Send, MessageSquare, CheckCircle2, Crown, User, Shield, Reply, AlertTriangle } from 'lucide-react';

interface DiamondConciergeProps {
  user: UserProfile;
  tickets: DiamondTicket[];
  onSendTicket: (ticket: DiamondTicket) => void;
  users?: UserProfile[]; // Para o admin ver detalhes
}

const DiamondConcierge: React.FC<DiamondConciergeProps> = ({ user, tickets, onSendTicket, users = [] }) => {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [isLifetime, setIsLifetime] = useState(false);
  const [adminReplyText, setAdminReplyText] = useState('');
  const [replyingToId, setReplyingToId] = useState<string | null>(null);

  const isAdmin = user.id === 'admin_master' || user.isAdmin;
  const isGroupLeader = user.isGroupLeader || user.isGroupAssistant || user.isDirector || user.isSupervisor;
  const isInviteUser = user.registrationMethod === 'invite';

  // Restrição apenas para usuários convidados que não são líderes/admins
  if (isInviteUser && !isAdmin && !isGroupLeader) {
      return (
          <div className="flex flex-col items-center justify-center h-[60vh] text-center p-8 animate-fade-in">
              <div className="w-24 h-24 bg-slate-900 rounded-full flex items-center justify-center mb-6 shadow-2xl border border-slate-800">
                  <Gem size={40} className="text-slate-700" />
              </div>
              <h2 className="text-2xl font-black uppercase text-slate-900 dark:text-white mb-2">Acesso Restrito</h2>
              <p className="text-slate-500 font-bold uppercase text-xs max-w-md">
                  O Concierge Diamante é exclusivo para contas diretas ou Líderes. Usuários convidados não possuem acesso.
              </p>
          </div>
      );
  }

  const visibleTickets = useMemo(() => {
      if (isAdmin) return tickets; // Admin vê tudo
      return tickets.filter(t => t.userId === user.id); // Líder vê apenas os seus
  }, [tickets, user, isAdmin]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;

    const newTicket: DiamondTicket = {
      id: `ticket_${Date.now()}`,
      userId: user.id,
      subject: isLifetime ? 'NEGOCIAÇÃO VITALÍCIA (DIAMANTE)' : (subject || 'Suporte VIP'),
      message: message,
      status: 'open',
      createdAt: new Date().toISOString(),
      isLifetimeNegotiation: isLifetime
    };

    onSendTicket(newTicket);
    setMessage('');
    setSubject('');
    setIsLifetime(false);
  };

  const handleAdminReply = (ticketId: string) => {
      if (!adminReplyText.trim()) return;
      // Aqui idealmente chamaria uma prop onReplyTicket, mas vamos simular atualizando o ticket localmente ou via onSendTicket se a lógica permitir update
      // Como a interface onSendTicket é genérica, vamos assumir que o pai (App.tsx) sabe lidar com updates ou criamos um novo ticket de resposta
      // Para simplificar neste escopo, vamos alertar que a funcionalidade de resposta real precisa de backend, 
      // mas vamos tentar passar um objeto atualizado se a prop permitir.
      // O ideal é ter onUpdateTicket. Vamos improvisar com onSendTicket enviando o ticket modificado.
      
      const ticket = tickets.find(t => t.id === ticketId);
      if (ticket) {
          const updatedTicket = { ...ticket, status: 'admin_replied' as const, adminResponse: adminReplyText };
          onSendTicket(updatedTicket); // Reutilizando para update
          setReplyingToId(null);
          setAdminReplyText('');
      }
  };

  return (
    <div className="min-h-[80vh] bg-slate-950 text-amber-50 p-6 rounded-[3rem] border border-amber-900/30 shadow-2xl relative overflow-hidden animate-fade-in mt-12">
      {/* Background Effect */}
      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-5 pointer-events-none"></div>
      <div className="absolute -top-20 -right-20 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl"></div>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-10">
        
        {/* Left: Form (Apenas para Líderes, Admin vê painel de controle) */}
        {!isAdmin ? (
            <div className="space-y-8">
            <div>
                <h2 className="text-4xl font-black uppercase tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-600 flex items-center gap-3">
                <Gem size={32} className="text-amber-400" /> Concierge Diamante
                </h2>
                <p className="text-amber-200/60 text-xs font-bold uppercase tracking-widest mt-2">
                Canal Exclusivo para Líderes & Negociações
                </p>
            </div>

            <div className="bg-slate-900/50 p-6 rounded-3xl border border-amber-500/20 backdrop-blur-sm">
                <h3 className="text-sm font-black uppercase text-amber-500 mb-4 flex items-center gap-2">
                <Crown size={16} /> Abrir Solicitação
                </h3>
                
                <form onSubmit={handleSubmit} className="space-y-4">
                <div className="flex items-center gap-2 mb-2">
                    <input 
                    type="checkbox" 
                    id="lifetime" 
                    checked={isLifetime} 
                    onChange={e => setIsLifetime(e.target.checked)}
                    className="w-4 h-4 rounded border-amber-600 text-amber-600 focus:ring-amber-500 bg-slate-800"
                    />
                    <label htmlFor="lifetime" className="text-[10px] font-bold uppercase text-amber-200 cursor-pointer">
                    Tenho interesse no Plano Vitalício
                    </label>
                </div>

                {!isLifetime && (
                    <input 
                    type="text" 
                    placeholder="Assunto (Ex: Reembolso, Dúvida Técnica)" 
                    value={subject}
                    onChange={e => setSubject(e.target.value)}
                    className="w-full bg-slate-950 border border-amber-900/50 rounded-xl p-4 text-xs font-bold text-amber-100 placeholder:text-amber-900/50 outline-none focus:border-amber-500 transition-all"
                    />
                )}

                <textarea 
                    placeholder={isLifetime ? "Olá Admin, gostaria de negociar o acesso vitalício para minha empresa..." : "Descreva sua solicitação detalhadamente..."}
                    value={message}
                    onChange={e => setMessage(e.target.value)}
                    className="w-full bg-slate-950 border border-amber-900/50 rounded-xl p-4 text-xs font-medium text-amber-100 placeholder:text-amber-900/50 outline-none focus:border-amber-500 transition-all h-32 resize-none custom-scrollbar"
                />

                <button type="submit" className="w-full py-4 bg-gradient-to-r from-amber-600 to-yellow-600 text-slate-950 font-black uppercase text-xs rounded-xl hover:scale-[1.02] active:scale-95 transition-all shadow-lg shadow-amber-900/20 flex items-center justify-center gap-2">
                    <Send size={14} /> Enviar Ticket Prioritário
                </button>
                </form>
            </div>
            </div>
        ) : (
            <div className="space-y-6">
                <div>
                    <h2 className="text-3xl font-black uppercase tracking-tighter text-amber-400 flex items-center gap-3">
                    <Shield size={32} /> Painel do Admin
                    </h2>
                    <p className="text-amber-200/60 text-xs font-bold uppercase tracking-widest mt-2">
                    Gerenciamento de Solicitações VIP
                    </p>
                </div>
                <div className="p-6 bg-amber-900/10 rounded-3xl border border-amber-500/20">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-amber-500 text-slate-900 rounded-full"><AlertTriangle size={24}/></div>
                        <div>
                            <h4 className="font-black text-amber-400 uppercase text-sm">Tickets Pendentes</h4>
                            <p className="text-xs text-amber-200/70">Você tem {tickets.filter(t => t.status === 'open').length} solicitações aguardando resposta.</p>
                        </div>
                    </div>
                </div>
            </div>
        )}

        {/* Right: History / List */}
        <div className="bg-slate-900/30 rounded-[2.5rem] border border-amber-500/10 p-6 flex flex-col h-[600px]">
          <h3 className="text-sm font-black uppercase text-amber-500/70 mb-4 flex items-center gap-2">
            <MessageSquare size={16} /> {isAdmin ? 'Todos os Tickets' : 'Meus Tickets'}
          </h3>
          
          <div className="flex-1 overflow-y-auto custom-scrollbar space-y-4 pr-2">
            {visibleTickets.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-amber-900/30 gap-4">
                <Gem size={48} className="opacity-20" />
                <p className="text-[10px] font-black uppercase tracking-widest">Nenhum ticket encontrado</p>
              </div>
            ) : (
              visibleTickets.map(ticket => {
                  const ticketUser = users.find(u => u.id === ticket.userId);
                  return (
                    <div key={ticket.id} className={`bg-slate-950 border p-5 rounded-2xl group transition-all ${ticket.status === 'open' ? 'border-amber-500/50 shadow-lg shadow-amber-900/10' : 'border-amber-900/30 opacity-80'}`}>
                    <div className="flex justify-between items-start mb-3">
                        <div className="flex items-center gap-3">
                            {isAdmin && ticketUser && (
                                <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-[10px] font-black text-white border border-slate-700" title={ticketUser.name}>
                                    {ticketUser.initials}
                                </div>
                            )}
                            <div>
                                <span className="block text-[10px] font-black text-amber-100 uppercase tracking-wide">{ticket.subject}</span>
                                {isAdmin && ticketUser && <span className="text-[9px] text-amber-500/60 uppercase font-bold">{ticketUser.name} • {ticketUser.email}</span>}
                            </div>
                        </div>
                        <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-full ${ticket.status === 'open' ? 'bg-amber-900/50 text-amber-500 animate-pulse' : 'bg-emerald-900/50 text-emerald-500'}`}>
                        {ticket.status === 'open' ? 'Aguardando' : 'Respondido'}
                        </span>
                    </div>
                    
                    <p className="text-[10px] text-amber-100/70 leading-relaxed mb-3 bg-slate-900/50 p-3 rounded-xl border border-slate-800/50">
                        {ticket.message}
                    </p>
                    
                    {ticket.adminResponse && (
                        <div className="mt-3 pl-3 border-l-2 border-emerald-500/50">
                        <p className="text-[9px] font-bold text-emerald-500 uppercase mb-1 flex items-center gap-1"><CheckCircle2 size={10}/> Resposta do Admin:</p>
                        <p className="text-[10px] text-white">{ticket.adminResponse}</p>
                        </div>
                    )}

                    {isAdmin && ticket.status === 'open' && (
                        <div className="mt-4 pt-4 border-t border-slate-800">
                            {replyingToId === ticket.id ? (
                                <div className="space-y-2 animate-fade-in">
                                    <textarea 
                                        value={adminReplyText} 
                                        onChange={e => setAdminReplyText(e.target.value)}
                                        className="w-full bg-slate-900 p-3 rounded-xl text-xs text-white border border-slate-700 outline-none focus:border-amber-500"
                                        placeholder="Escreva sua resposta..."
                                        autoFocus
                                    />
                                    <div className="flex gap-2 justify-end">
                                        <button onClick={() => setReplyingToId(null)} className="px-3 py-1.5 text-[9px] font-bold uppercase text-slate-400 hover:text-white">Cancelar</button>
                                        <button onClick={() => handleAdminReply(ticket.id)} className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-[9px] font-black uppercase hover:bg-emerald-700 flex items-center gap-1"><Send size={10}/> Enviar</button>
                                    </div>
                                </div>
                            ) : (
                                <button onClick={() => { setReplyingToId(ticket.id); setAdminReplyText(''); }} className="text-[9px] font-bold uppercase text-amber-500 hover:text-amber-400 flex items-center gap-1 ml-auto">
                                    <Reply size={10}/> Responder
                                </button>
                            )}
                        </div>
                    )}
                    
                    <div className="mt-2 text-right">
                        <span className="text-[8px] text-amber-900/60 font-mono">{new Date(ticket.createdAt).toLocaleDateString()} {new Date(ticket.createdAt).toLocaleTimeString().slice(0,5)}</span>
                    </div>
                    </div>
                  );
              })
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default DiamondConcierge;
