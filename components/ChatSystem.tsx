
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { UserProfile, ChatMessage, ChatAttachment } from '../types';
import { 
  MessageSquare, X, Minus, Send, ChevronDown, Search, 
  Paperclip, Image as ImageIcon, FileText, Trash2, Edit2, 
  Clock, Eye, EyeOff, ShieldAlert, MoreVertical, Play, Pause, Lock,
  User, XCircle, CheckCircle2, Check, Bomb, Eraser, Calendar, Maximize2, Minimize2, Download, ChevronLeft, MoreHorizontal, Sparkles, Image, Users, Upload
} from 'lucide-react';

interface ChatSystemProps {
  users: UserProfile[];
  loggedInUser: UserProfile;
  messages: ChatMessage[];
  onSendMessage: (receiverId: string, text: string, attachment?: ChatAttachment) => void;
  onMarkRead: (senderId: string) => void;
  onEditMessage?: (messageId: string, newText: string) => void;
  onDeleteMessage?: (messageId: string) => void;
  onUpdateViewCount?: (messageId: string) => void;
  onClearConversation?: (partnerId: string) => void;
  onUpdateChatBackground?: (url: string) => void;
}

const EDIT_TIME_LIMIT_MINUTES = 15;
const GROUP_ID_MEMBERS = 'group_general_members';

// Hook de Long Press
const useLongPress = (
    onLongPress: (e: any) => void, 
    onClick: () => void, 
    { shouldPreventDefault = true, delay = 500 } = {}
    ) => {
    
    const [longPressTriggered, setLongPressTriggered] = useState(false);
    const timeout = useRef<any>(null);
    const target = useRef<EventTarget | null>(null);
    const isLongPressActive = useRef(false);

    const start = (event: any) => {
        if (event.persist) event.persist();

        // Não inicia se for clique com botão direito ou multitouch
        if (event.type === 'mousedown' && event.button !== 0) return;
        if (event.touches && event.touches.length > 1) return;

        if (shouldPreventDefault && event.target) {
            target.current = event.target;
        }
        
        isLongPressActive.current = false;
        setLongPressTriggered(false);

        timeout.current = setTimeout(() => {
            onLongPress(event);
            isLongPressActive.current = true;
            setLongPressTriggered(true);
            if (window.navigator.vibrate) window.navigator.vibrate(50);
        }, delay);
    };

    const clear = (event: any, shouldTriggerClick = true) => {
        if (timeout.current) {
            clearTimeout(timeout.current);
        }
        
        // Só dispara o click se o long press NÃO foi ativado
        if (shouldTriggerClick && !isLongPressActive.current && onClick) {
            onClick();
        }
        
        isLongPressActive.current = false;
        setLongPressTriggered(false);
        target.current = null;
    };

    return {
        onMouseDown: (e: any) => start(e),
        onTouchStart: (e: any) => start(e),
        onMouseUp: (e: any) => clear(e),
        onMouseLeave: (e: any) => clear(e, false),
        onTouchEnd: (e: any) => {
            if (isLongPressActive.current && shouldPreventDefault && event.cancelable) {
                e.preventDefault();
            }
            clear(e);
        }
    };
};

// Componente de Preview Full Screen
const FullScreenMedia = ({ attachment, onClose }: { attachment: ChatAttachment, onClose: () => void }) => {
    if (!attachment) return null;
    const canDownload = !attachment.isViewOnce;

    return (
        <div className="fixed inset-0 z-[10000] bg-black/95 flex flex-col justify-center items-center p-4 animate-scale-in">
            <div className="absolute top-4 right-4 flex gap-4">
                {canDownload && (
                    <a href={attachment.url} download={`media_${Date.now()}`} className="p-3 bg-white/10 rounded-full text-white hover:bg-white/20 transition-all">
                        <Download size={24} />
                    </a>
                )}
                <button onClick={onClose} className="p-3 bg-white/10 rounded-full text-white hover:bg-rose-500/50 transition-all">
                    <X size={24} />
                </button>
            </div>
            
            {attachment.type === 'video' ? (
                <video src={attachment.url} controls autoPlay className="max-w-full max-h-[80vh] rounded-lg shadow-2xl" />
            ) : (
                <img src={attachment.url} alt="Full Preview" className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl" />
            )}
            
            {attachment.name && <p className="text-white mt-4 font-bold text-sm text-center px-4">{attachment.name}</p>}
        </div>
    );
};

// Componente Item da Lista de Contatos
const ChatBuddyItem = ({ u, unread, handleOpenChat, setContextMenu }: any) => {
    const handleLongPress = (e: any) => {
        const el = document.getElementById(`buddy-${u.id}`);
        if (!el) return;

        const rect = el.getBoundingClientRect();
        const x = rect.left + (rect.width / 2) - 75; 
        const y = rect.top + (rect.height / 2);

        setContextMenu({
            visible: true,
            x,
            y,
            type: 'buddy',
            data: { userId: u.id, userName: u.name }
        });
    };

    const longPressProps = useLongPress(handleLongPress, () => handleOpenChat(u.id));
    const isGroup = u.id === GROUP_ID_MEMBERS;

    return (
        <div 
            id={`buddy-${u.id}`}
            {...longPressProps}
            className="flex items-center gap-3 p-3 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-all border-b border-slate-50 dark:border-slate-800 last:border-0 select-none active:bg-slate-200 dark:active:bg-slate-700 relative group"
        >
            <div className="relative group-hover:scale-110 transition-transform duration-300">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white text-[10px] font-black shadow-md border-2 border-white dark:border-slate-800 ${isGroup ? 'bg-indigo-600' : ''}`} style={!isGroup ? { backgroundColor: u.color } : {}}>
                    {isGroup ? <Users size={16} /> : u.initials}
                </div>
                {!isGroup && (
                    <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white dark:border-slate-900 ${u.isOnline ? 'bg-emerald-400' : 'bg-rose-400'}`}></div>
                )}
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-xs font-black text-slate-700 dark:text-slate-200 truncate uppercase tracking-tight">{u.name}</p>
                <p className="text-[9px] text-slate-400 uppercase font-bold tracking-widest">
                    {isGroup ? 'Chat Coletivo do Grupo' : (u.isOnline ? 'Online agora' : 'Ausente')}
                </p>
            </div>
            {unread > 0 && <span className="bg-gradient-to-r from-rose-500 to-pink-500 text-white text-[9px] font-black px-2 py-0.5 rounded-full shadow-lg shadow-rose-500/30 animate-pulse">{unread}</span>}
        </div>
    );
};

// Componente Item de Mensagem
const ChatMessageItem = ({ msg, isMe, buddy, loggedInUser, users, isAdmin, onDeleteMessage, onUpdateViewCount, setContextMenu, setEditingMsgId, setInputText, onPreviewMedia }: any) => {
    const canEdit = isMe && !msg.isDeleted && (new Date().getTime() - new Date(msg.timestamp).getTime()) < EDIT_TIME_LIMIT_MINUTES * 60 * 1000;
    const canDelete = !msg.isDeleted && (isMe || isAdmin);

    // Identificar remetente se for grupo
    const sender = users?.find((u: any) => u.id === msg.senderId);
    const isGroup = buddy.id === GROUP_ID_MEMBERS;

    // Permissão de Hierarquia para ver conteúdo apagado
    const canSeeDeletedContent = isAdmin || 
                                 loggedInUser.id === 'admin_master' ||
                                 loggedInUser.isDirector || 
                                 loggedInUser.isSupervisor || 
                                 loggedInUser.isGroupAssistant;

    const handleLongPress = (e: any) => {
        const el = document.getElementById(`msg-${msg.id}`);
        if (!el) return;

        const rect = el.getBoundingClientRect();
        
        let x = rect.left;
        let y = rect.top + rect.height; 

        // Ajustes para não sair da tela
        if (x + 160 > window.innerWidth) x = window.innerWidth - 170;
        if (y + 120 > window.innerHeight) y = rect.top - 120; 

        setContextMenu({
            visible: true,
            x,
            y,
            type: 'message',
            data: { msg, canEdit, canDelete, partnerId: buddy.id }
        });
    };

    const longPressProps = useLongPress(handleLongPress, () => {
        // Click normal
    });

    if (msg.isDeleted) {
        if (!canSeeDeletedContent && !isMe) {
            return (
                <div className={`flex ${isMe ? 'justify-end' : 'justify-start'} mb-2`}>
                    <div className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-[10px] text-slate-400 italic flex items-center gap-1 select-none shadow-sm backdrop-blur-sm">
                        <XCircle size={12}/> Mensagem apagada
                    </div>
                </div>
            );
        }
    }

    return (
        <div className={`flex ${isMe ? 'justify-end' : 'justify-start'} group relative mb-3 px-1 animate-pop-in`}>
            <div 
                id={`msg-${msg.id}`}
                {...longPressProps}
                className={`max-w-[85%] p-3 rounded-2xl text-[11px] font-medium leading-relaxed shadow-sm relative select-none transition-all active:scale-95 cursor-pointer ${
                isMe 
                ? 'bg-gradient-to-br from-indigo-500 to-purple-600 text-white rounded-br-none shadow-indigo-500/20' 
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-200 border border-slate-100 dark:border-slate-700 rounded-bl-none shadow-slate-200/50 dark:shadow-none'
            } ${msg.isDeleted ? 'opacity-70 border-rose-300 border-2' : ''}`}>
                
                {/* Nome do Remetente em Grupo */}
                {isGroup && !isMe && sender && (
                    <p className="text-[9px] font-black uppercase mb-1" style={{ color: sender.color }}>{sender.name.split(' ')[0]}</p>
                )}

                {msg.isDeleted && <p className="text-[9px] font-black uppercase text-rose-400 mb-1 flex items-center gap-1 border-b border-rose-200 pb-1"><Trash2 size={10}/> Apagada</p>}

                {msg.attachment && (
                    <AttachmentView 
                        attachment={msg.attachment} 
                        isMe={isMe} 
                        onUpdateViewCount={() => onUpdateViewCount && onUpdateViewCount(msg.id)} 
                        onPreview={() => onPreviewMedia(msg.attachment)}
                    />
                )}

                {msg.text && (
                    <p className="whitespace-pre-wrap break-words">
                        {msg.isDeleted ? (msg.originalText || msg.text) : msg.text}
                    </p>
                )}
                
                <div className={`flex items-center justify-end gap-1 mt-1 ${isMe ? 'text-indigo-200' : 'text-slate-400'}`}>
                    {msg.isEdited && <span className="text-[8px] italic flex items-center gap-0.5"><Edit2 size={8}/> Editada</span>}
                    {msg.attachment?.isViewOnce && (msg.attachment.timerSeconds || 0) > 0 && <span className="text-[8px] text-rose-400 font-bold flex items-center gap-0.5"><Bomb size={10}/> Auto-destruição</span>}
                    <span className="text-[8px] font-mono opacity-80">{new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                    {isMe && (
                        <span className={msg.read ? 'text-emerald-300' : 'text-indigo-300'}>
                            {msg.read ? <CheckCircle2 size={10}/> : <Check size={10}/>}
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
};

const DateSeparator = ({ date }: { date: string }) => {
    const today = new Date().toDateString();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    
    let label = date;
    const msgDate = new Date(date).toDateString();

    if (msgDate === today) label = "Hoje";
    else if (msgDate === yesterday.toDateString()) label = "Ontem";
    else label = new Date(date).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

    return (
        <div className="flex justify-center my-4 opacity-70">
            <div className="bg-slate-100 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 px-3 py-1 rounded-full text-[9px] font-black uppercase shadow-sm border border-slate-200 dark:border-slate-700 tracking-widest backdrop-blur-sm">
                {label}
            </div>
        </div>
    );
};

const ChatSystem: React.FC<ChatSystemProps> = ({ 
  users, 
  loggedInUser, 
  messages, 
  onSendMessage, 
  onMarkRead,
  onEditMessage,
  onDeleteMessage,
  onUpdateViewCount,
  onClearConversation,
  onUpdateChatBackground
}) => {
  const [openChats, setOpenChats] = useState<string[]>([]);
  const [minimizedChats, setMinimizedChats] = useState<string[]>([]);
  const [isBuddyListOpen, setIsBuddyListOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [previewMedia, setPreviewMedia] = useState<ChatAttachment | null>(null);
  
  // Context Menu State
  const [contextMenu, setContextMenu] = useState<{
      visible: boolean;
      x: number;
      y: number;
      type: 'message' | 'buddy';
      data: any;
  } | null>(null);

  const globalUnreadCount = useMemo(() => {
      // Contar mensagens não lidas privadas E do grupo
      return messages.filter(m => 
          (m.receiverId === loggedInUser.id || (m.receiverId === GROUP_ID_MEMBERS && m.senderId !== loggedInUser.id)) && 
          !m.read && 
          (!m.clearedFor || !m.clearedFor.includes(loggedInUser.id))
      ).length;
  }, [messages, loggedInUser.id]);

  const chatBuddies = useMemo(() => {
      if (!loggedInUser) return [];
      
      const isAdminMaster = loggedInUser.id === 'admin_master';

      // Filtra usuários normais:
      // 1. Não pode ser ele mesmo.
      // 2. Deve ter permissão de 'chat' (ou ser admin).
      // 3. Deve pertencer ao MESMO GRUPO (isolamento estrito), a menos que seja admin_master.
      const buddyList: any[] = users.filter(u => {
          if (u.id === loggedInUser.id) return false;
          if (u.id === 'all') return false;
          if (!u.isActive) return false;

          // Se eu sou Admin Master, vejo todos que têm chat ativado.
          if (isAdminMaster) {
              return u.isAdmin || u.uiPermissions?.includes('chat');
          }

          // Se não sou master, usuário deve estar no mesmo grupo.
          if (u.groupId !== loggedInUser.groupId) return false;

          // O usuário alvo deve ter permissão de chat para aparecer na lista.
          return u.isAdmin || u.uiPermissions?.includes('chat');
      });

      // LÓGICA DE GRUPO: Conta apenas membros COM PERMISSÃO DE CHAT no grupo atual
      const authorizedMembersCount = users.filter(u => 
          u.groupId === loggedInUser.groupId &&
          u.isActive &&
          (u.isAdmin || u.uiPermissions?.includes('chat'))
      ).length;

      // Adiciona grupo se houver mais de 2 membros autorizados
      if (authorizedMembersCount > 2) {
          buddyList.unshift({
              id: GROUP_ID_MEMBERS,
              name: 'GRUPO GERAL DE MEMBROS',
              initials: 'GP',
              color: '#4f46e5', // Indigo
              isOnline: true, // Sempre "online"
              isGroup: true
          });
      }

      return buddyList.sort((a, b) => {
          if (a.id === GROUP_ID_MEMBERS) return -1; // Grupo sempre no topo
          if (b.id === GROUP_ID_MEMBERS) return 1;
          if (a.isOnline && !b.isOnline) return -1;
          if (!a.isOnline && b.isOnline) return 1;
          return a.name.localeCompare(b.name);
      });
  }, [users, loggedInUser]);

  const handleOpenChat = (userId: string) => {
      if (!openChats.includes(userId)) setOpenChats(prev => [...prev, userId]);
      if (minimizedChats.includes(userId)) setMinimizedChats(prev => prev.filter(id => id !== userId));
      
      // No mobile, fecha a lista para mostrar o chat
      if (window.innerWidth < 640) {
          setIsBuddyListOpen(false);
      }
  };

  const handleCloseChat = (userId: string) => {
      setOpenChats(prev => prev.filter(id => id !== userId));
      setMinimizedChats(prev => prev.filter(id => id !== userId));
  };

  const handleMinimizeChat = (userId: string) => {
      if (minimizedChats.includes(userId)) setMinimizedChats(prev => prev.filter(id => id !== userId));
      else setMinimizedChats(prev => [...prev, userId]);
  };

  useEffect(() => {
      const handleClick = () => setContextMenu(null);
      window.addEventListener('click', handleClick);
      return () => window.removeEventListener('click', handleClick);
  }, []);

  return (
    <>
    {/* Full Screen Media Preview */}
    {previewMedia && (
        <FullScreenMedia attachment={previewMedia} onClose={() => setPreviewMedia(null)} />
    )}

    {/* CONTAINER GERAL - Bottom Right */}
    <div className="fixed bottom-0 right-0 z-[9999] flex flex-col sm:flex-row items-end gap-2 sm:gap-4 pointer-events-none w-full sm:w-auto sm:right-4 max-w-full select-none print:hidden px-2 sm:px-0">
      
      {/* CONTEXT MENU (Global) - Z-INDEX ELEVADO PARA 10050 */}
      {contextMenu && contextMenu.visible && (
          <div 
              className="fixed bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl p-2 z-[10050] min-w-[180px] animate-pop-in pointer-events-auto origin-top-left"
              style={{ top: contextMenu.y, left: contextMenu.x }}
              onClick={(e) => e.stopPropagation()} 
          >
              {contextMenu.type === 'message' && (
                  <div className="flex flex-col gap-1">
                      {contextMenu.data.canEdit && (
                          <button 
                              onClick={(e) => { 
                                  e.stopPropagation(); // Impede propagação para fechar
                                  const win = document.getElementById(`chat-window-${contextMenu.data.partnerId}`);
                                  if (win) win.dispatchEvent(new CustomEvent('edit-msg', { detail: contextMenu.data.msg }));
                                  setContextMenu(null); 
                              }} 
                              className="flex items-center gap-3 px-4 py-3 text-xs font-black uppercase text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-2xl transition-colors text-left w-full"
                          >
                              <Edit2 size={16} className="text-blue-500"/> Editar
                          </button>
                      )}
                      {contextMenu.data.canDelete && (
                          <button 
                              onClick={(e) => { 
                                  e.stopPropagation();
                                  if (onDeleteMessage) onDeleteMessage(contextMenu.data.msg.id); 
                                  setContextMenu(null); 
                              }} 
                              className="flex items-center gap-3 px-4 py-3 text-xs font-black uppercase text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-2xl transition-colors text-left w-full"
                          >
                              <Trash2 size={16}/> Apagar
                          </button>
                      )}
                      {!contextMenu.data.canEdit && !contextMenu.data.canDelete && <p className="text-[10px] p-2 text-slate-400 text-center uppercase font-bold">Sem ações</p>}
                  </div>
              )}

              {contextMenu.type === 'buddy' && (
                  <div className="flex flex-col gap-1">
                      <div className="px-3 py-2 border-b dark:border-slate-700 mb-1">
                          <span className="text-[9px] font-black uppercase text-slate-400 block tracking-widest">Ações para</span>
                          <span className="text-xs font-black dark:text-white truncate block">{contextMenu.data.userName}</span>
                      </div>
                      <button 
                          onClick={(e) => { 
                              e.stopPropagation();
                              if (onClearConversation) onClearConversation(contextMenu.data.userId); 
                              setContextMenu(null); 
                          }} 
                          className="flex items-center gap-3 px-4 py-3 text-xs font-black uppercase text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-2xl transition-colors text-left w-full"
                      >
                          <Eraser size={16}/> Limpar Chat
                      </button>
                      {/* ADDED: Fechar Conversa Action */}
                      <button 
                          onClick={(e) => { 
                              e.stopPropagation();
                              handleCloseChat(contextMenu.data.userId);
                              setContextMenu(null); 
                          }} 
                          className="flex items-center gap-3 px-4 py-3 text-xs font-black uppercase text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-2xl transition-colors text-left w-full"
                      >
                          <X size={16}/> Fechar Conversa
                      </button>
                  </div>
              )}
          </div>
      )}

      {/* JANELAS DE CHAT ABERTAS */}
      <div className="flex flex-row items-end gap-2 sm:gap-3 pointer-events-auto w-full sm:w-auto overflow-x-auto scrollbar-none pb-0 sm:pb-0">
          {openChats.map(userId => {
              // Procura na lista normal ou cria objeto se for grupo
              let buddy = users.find(u => u.id === userId);
              
              if (userId === GROUP_ID_MEMBERS) {
                  buddy = {
                      id: GROUP_ID_MEMBERS,
                      name: 'GRUPO GERAL DE MEMBROS',
                      initials: 'GP',
                      color: '#4f46e5',
                      isOnline: true,
                      // Mock fields for type compatibility
                      numericalId: 0, email: '', sex: 'M', isActive: true, username: 'grupo', password: '', 
                      isAdmin: false, isGroupAssistant: false, isSupervisor: false, isDirector: false, isMember: true
                  };
              }

              if (!buddy) return null;
              
              return (
                  <ChatWindow 
                      key={userId}
                      users={users}
                      buddy={buddy}
                      loggedInUser={loggedInUser}
                      messages={messages}
                      isMinimized={minimizedChats.includes(userId)}
                      onClose={() => handleCloseChat(userId)}
                      onMinimize={() => handleMinimizeChat(userId)}
                      onSendMessage={onSendMessage}
                      onMarkRead={onMarkRead}
                      onEditMessage={onEditMessage}
                      onDeleteMessage={onDeleteMessage}
                      onUpdateViewCount={onUpdateViewCount}
                      setContextMenu={setContextMenu}
                      setPreviewMedia={setPreviewMedia}
                      onUpdateChatBackground={onUpdateChatBackground}
                  />
              );
          })}
      </div>

      {/* LISTA DE CONTATOS */}
      <div className="pointer-events-auto flex flex-col items-end">
          {isBuddyListOpen && (
              <div className="w-72 bg-white dark:bg-slate-900 rounded-t-3xl shadow-2xl border border-b-0 dark:border-slate-800 overflow-hidden animate-slide-up-bouncy origin-bottom mb-0">
                  <div className="p-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white flex justify-between items-center cursor-pointer shadow-lg" onClick={() => setIsBuddyListOpen(false)}>
                      <h4 className="text-xs font-black uppercase flex items-center gap-2 tracking-widest"><MessageSquare size={18}/> Conexões</h4>
                      <ChevronDown size={18} />
                  </div>
                  <div className="p-3 border-b dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                      <div className="flex items-center gap-2 bg-white dark:bg-slate-800 px-4 py-2 rounded-2xl border dark:border-slate-700 shadow-sm transition-all focus-within:ring-2 focus-within:ring-indigo-500">
                          <Search size={14} className="text-slate-400"/>
                          <input 
                              type="text" 
                              placeholder="BUSCAR PESSOAS..." 
                              value={searchTerm}
                              onChange={e => setSearchTerm(e.target.value)}
                              className="bg-transparent text-[10px] font-black w-full outline-none dark:text-white uppercase tracking-wide"
                          />
                      </div>
                  </div>
                  <div className="max-h-[350px] overflow-y-auto custom-scrollbar bg-white dark:bg-slate-900">
                      {chatBuddies.filter(u => u.name.toLowerCase().includes(searchTerm.toLowerCase())).map(u => {
                          // Lógica de Unread ajustada para grupo
                          const unread = messages.filter(m => {
                              if (u.id === GROUP_ID_MEMBERS) {
                                  // Mensagens do grupo que não fui eu quem mandei
                                  return m.receiverId === GROUP_ID_MEMBERS && m.senderId !== loggedInUser.id && !m.read && (!m.clearedFor || !m.clearedFor.includes(loggedInUser.id));
                              }
                              return m.senderId === u.id && m.receiverId === loggedInUser.id && !m.read && (!m.clearedFor || !m.clearedFor.includes(loggedInUser.id));
                          }).length;

                          return (
                              <ChatBuddyItem 
                                key={u.id}
                                u={u}
                                unread={unread}
                                handleOpenChat={handleOpenChat}
                                setContextMenu={setContextMenu}
                              />
                          );
                      })}
                      {chatBuddies.length === 0 && (
                          <div className="p-8 text-center text-slate-400 flex flex-col items-center gap-3">
                              <User size={32} className="opacity-20"/>
                              <p className="text-[10px] uppercase font-black tracking-widest">Nenhuma conexão permitida</p>
                          </div>
                      )}
                  </div>
              </div>
          )}

          {/* BOTÃO PRINCIPAL (Toggle Lista) */}
          <button 
              onClick={() => setIsBuddyListOpen(!isBuddyListOpen)}
              className="h-12 w-14 sm:w-auto sm:px-6 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-t-[2rem] sm:rounded-t-3xl shadow-[0_0_20px_rgba(99,102,241,0.4)] flex items-center justify-center gap-2 font-black uppercase text-[10px] tracking-widest border-t border-l border-r border-white/20 transition-all relative active:scale-95 group mb-0"
          >
              <MessageSquare size={20} className="group-hover:rotate-12 transition-transform"/>
              <span className="hidden sm:inline">Mensagens</span>
              {globalUnreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[9px] font-black w-5 h-5 flex items-center justify-center rounded-full border-2 border-white dark:border-slate-900 shadow-sm animate-pulse">
                      {globalUnreadCount}
                  </span>
              )}
          </button>
      </div>
    </div>
    </>
  );
};

// --- JANELA DE CHAT INDIVIDUAL ---
const ChatWindow = ({ buddy, loggedInUser, users, messages, isMinimized, onClose, onMinimize, onSendMessage, onMarkRead, onEditMessage, onDeleteMessage, onUpdateViewCount, setContextMenu, setPreviewMedia, onUpdateChatBackground }: any) => {
    const [inputText, setInputText] = useState('');
    const [attachment, setAttachment] = useState<ChatAttachment | null>(null);
    const [viewModeConfig, setViewModeConfig] = useState<{isViewOnce: boolean, limit: number, timer: number}>({ isViewOnce: false, limit: 1, timer: 0 });
    const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
    const [showBgInput, setShowBgInput] = useState(false);
    const [bgInputUrl, setBgInputUrl] = useState('');
    
    // Estado local para Maximizar
    const [isMaximized, setIsMaximized] = useState(false);
    const bgFileInputRef = useRef<HTMLInputElement>(null);
    
    const scrollRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const windowId = `chat-window-${buddy.id}`;
    const isGroup = buddy.id === GROUP_ID_MEMBERS;

    useEffect(() => {
        const handleEditRequest = (e: any) => {
            const msg = e.detail;
            setEditingMsgId(msg.id);
            setInputText(msg.text);
        };
        const win = document.getElementById(windowId);
        if (win) win.addEventListener('edit-msg', handleEditRequest);
        return () => { if (win) win.removeEventListener('edit-msg', handleEditRequest); };
    }, [windowId]);

    const conversation = useMemo(() => {
        return messages.filter((m: ChatMessage) => {
            if (isGroup) {
                // Mensagens enviadas para o grupo ou por mim para o grupo (contexto local)
                return m.receiverId === GROUP_ID_MEMBERS && 
                       (!m.clearedFor || !m.clearedFor.includes(loggedInUser.id));
            } else {
                // Chat privado
                return ((m.senderId === loggedInUser.id && m.receiverId === buddy.id) ||
                       (m.senderId === buddy.id && m.receiverId === loggedInUser.id)) &&
                       (!m.clearedFor || !m.clearedFor.includes(loggedInUser.id));
            }
        }).sort((a: ChatMessage, b: ChatMessage) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    }, [messages, loggedInUser.id, buddy.id, isGroup]);

    const unreadCount = useMemo(() => {
        return messages.filter((m: ChatMessage) => {
            if (isGroup) {
                return m.receiverId === GROUP_ID_MEMBERS && m.senderId !== loggedInUser.id && !m.read && (!m.clearedFor || !m.clearedFor.includes(loggedInUser.id));
            }
            return m.senderId === buddy.id && m.receiverId === loggedInUser.id && !m.read && (!m.clearedFor || !m.clearedFor.includes(loggedInUser.id));
        }).length;
    }, [messages, buddy.id, loggedInUser.id, isGroup]);

    useEffect(() => {
        // Marca como lido se janela estiver aberta
        if (!isMinimized && unreadCount > 0) {
            if (isGroup) {
                // Em grupo, a lógica de "lido" é mais complexa (visto por quem?), 
                // mas aqui simplificamos marcando localmente ou assumindo lido se aberto.
                // Na implementação real, precisaria de um array readBy: [].
                // Aqui, para o mock, marcamos as mensagens do grupo como lidas "para mim".
                // Como ChatMessage.read é booleano simples no mock, isso marcaria para todos.
                // Para evitar isso no mock sem mudar types, vamos assumir que abrir o grupo limpa o count visual local.
            } else {
                onMarkRead(buddy.id);
            }
        }
    }, [messages, isMinimized, isGroup]);

    useEffect(() => {
        if (scrollRef.current && !isMinimized) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }, [conversation, isMinimized, attachment, isMaximized]);

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (evt) => {
            const base64 = evt.target?.result as string;
            let type: 'image' | 'video' | 'document' = 'document';
            if (file.type.startsWith('image/')) type = 'image';
            else if (file.type.startsWith('video/')) type = 'video';
            setAttachment({
                id: `att_${Date.now()}`,
                type,
                url: base64,
                name: file.name,
                isViewOnce: viewModeConfig.isViewOnce,
                viewLimit: viewModeConfig.limit,
                currentViews: 0,
                timerSeconds: viewModeConfig.timer
            });
        };
        reader.readAsDataURL(file);
    };

    const handleBgFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (evt) => {
            const base64 = evt.target?.result as string;
            if(onUpdateChatBackground) {
                onUpdateChatBackground(base64);
                setShowBgInput(false);
            }
        };
        reader.readAsDataURL(file);
    };

    const handleToggleViewMode = () => {
        if (!viewModeConfig.isViewOnce) {
            setViewModeConfig({ isViewOnce: true, limit: 1, timer: 0 });
        } else if (viewModeConfig.limit === 1) {
            setViewModeConfig({ isViewOnce: true, limit: 2, timer: 0 });
        } else if (viewModeConfig.limit === 2 && viewModeConfig.timer === 0) {
            setViewModeConfig({ isViewOnce: true, limit: 2, timer: 10 });
        } else {
            setViewModeConfig({ isViewOnce: false, limit: 1, timer: 0 });
        }
    };

    const handleSend = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingMsgId) {
            if (onEditMessage && inputText.trim()) {
                onEditMessage(editingMsgId, inputText);
                setEditingMsgId(null);
                setInputText('');
            }
            return;
        }
        if (!inputText.trim() && !attachment) return;
        const finalAttachment = attachment ? { ...attachment, isViewOnce: viewModeConfig.isViewOnce, viewLimit: viewModeConfig.limit, timerSeconds: viewModeConfig.timer } : undefined;
        
        // Se for grupo, o receiverId é o ID do grupo
        onSendMessage(buddy.id, inputText, finalAttachment);
        
        setInputText('');
        setAttachment(null);
        setViewModeConfig({ isViewOnce: false, limit: 1, timer: 0 });
    };

    const handleUpdateBg = () => {
        if(onUpdateChatBackground) {
            onUpdateChatBackground(bgInputUrl);
            setShowBgInput(false);
        }
    };

    const isAdmin = loggedInUser.isAdmin || loggedInUser.id === 'admin_master';

    // Minimized View (Tab)
    if (isMinimized) {
        return (
            <div onClick={onMinimize} className="w-full sm:w-56 bg-white dark:bg-slate-900 h-10 rounded-t-2xl shadow-lg border border-b-0 dark:border-slate-800 flex items-center justify-between px-4 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors relative group">
                <div className="flex items-center gap-2 overflow-hidden">
                    <div className={`w-2 h-2 rounded-full shrink-0 ${isGroup ? 'bg-indigo-500' : (buddy.isOnline ? 'bg-emerald-500' : 'bg-rose-500')}`}></div>
                    <span className="text-[10px] font-black text-slate-700 dark:text-slate-200 truncate uppercase tracking-wide">{isGroup ? 'GRUPO' : buddy.name.split(' ')[0]}</span>
                </div>
                <div className="flex items-center gap-1">
                    {unreadCount > 0 && <span className="bg-rose-500 text-white text-[8px] px-1.5 rounded-full font-black animate-pulse">{unreadCount}</span>}
                    <button onClick={(e) => { e.stopPropagation(); onClose(); }} className="text-slate-400 hover:text-rose-500 p-1 opacity-0 group-hover:opacity-100 transition-opacity"><X size={12}/></button>
                </div>
            </div>
        );
    }

    // Dynamic Classes for Window Size
    // Mobile FIX: Reduced height to 70% (h-[70dvh]) to respect top bar area
    const windowClasses = isMaximized 
        ? 'fixed bottom-0 left-0 right-0 h-[70dvh] z-[10005] w-full rounded-t-[2rem] shadow-[0_-10px_40px_rgba(0,0,0,0.3)]' 
        : 'fixed bottom-0 left-0 right-0 w-full h-[50vh] rounded-t-[2rem] shadow-[0_-10px_40px_rgba(0,0,0,0.2)] sm:static sm:w-80 sm:h-[32rem] sm:rounded-2xl sm:shadow-2xl';

    // Background Style
    const bgStyle = loggedInUser.chatBackgroundUrl 
        ? { backgroundImage: `url(${loggedInUser.chatBackgroundUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' } 
        : {};

    return (
        <div id={windowId} className={`${windowClasses} bg-white dark:bg-slate-900 border border-b-0 dark:border-slate-800 flex flex-col overflow-hidden ${!isMaximized ? 'animate-slide-up-bouncy' : ''} origin-bottom relative no-print z-[10002]`}>
            {/* Header com Gradient */}
            <div className="bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 p-3 flex justify-between items-center cursor-pointer select-none shadow-md shrink-0 safe-area-pt" onClick={() => !isMaximized && onMinimize()}>
                <div className="flex items-center gap-3 text-white pl-1 min-w-0">
                    {/* Back Button only when maximized on mobile */}
                    {isMaximized && (
                        <button onClick={(e) => { e.stopPropagation(); setIsMaximized(false); }} className="sm:hidden p-1 -ml-1 shrink-0"><ChevronLeft size={20}/></button>
                    )}
                    <div className="relative shrink-0">
                        <div className={`w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-xs font-black backdrop-blur-sm border border-white/30 ${isGroup ? 'bg-indigo-600' : ''}`}>
                            {isGroup ? <Users size={14}/> : buddy.initials}
                        </div>
                        {!isGroup && <div className={`w-2.5 h-2.5 rounded-full absolute -bottom-0 -right-0 border-2 border-indigo-500 ${buddy.isOnline ? 'bg-emerald-400' : 'bg-rose-400'}`}></div>}
                    </div>
                    <div className="min-w-0">
                        <span className="font-black text-xs uppercase tracking-wider block leading-tight truncate">{buddy.name}</span>
                        <span className="text-[8px] font-bold uppercase opacity-80 block tracking-widest">{isGroup ? 'Membros do Grupo' : (buddy.isOnline ? 'Online' : 'Visto por último...')}</span>
                    </div>
                </div>
                {/* Header Actions - Fixed Width to prevent shrink */}
                <div className="flex items-center gap-1 text-white/80 shrink-0">
                    <button onClick={(e) => { e.stopPropagation(); setShowBgInput(!showBgInput); }} className="p-1.5 hover:text-white hover:bg-white/20 rounded-lg transition-all" title="Imagem de Fundo"><Image size={14}/></button>
                    <button onClick={(e) => { e.stopPropagation(); onMinimize(); }} className="p-1.5 hover:text-white hover:bg-white/20 rounded-lg transition-all" title="Minimizar"><Minus size={14}/></button>
                    <button onClick={(e) => { e.stopPropagation(); setIsMaximized(!isMaximized); }} className="p-1.5 hover:text-white hover:bg-white/20 rounded-lg transition-all" title={isMaximized ? "Restaurar" : "Maximizar"}>
                        {isMaximized ? <Minimize2 size={14}/> : <Maximize2 size={14}/>}
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); onClose(); }} className="p-1.5 hover:text-white hover:bg-rose-500/80 rounded-lg transition-all" title="Fechar"><X size={14}/></button>
                </div>
            </div>

            {/* Input de Background */}
            {showBgInput && (
                <div className="bg-slate-100 dark:bg-slate-800 p-2 flex gap-2 border-b dark:border-slate-700 animate-scale-in">
                    <input type="file" ref={bgFileInputRef} className="hidden" accept="image/*" onChange={handleBgFileSelect} />
                    <button onClick={() => bgFileInputRef.current?.click()} className="px-3 py-1 bg-white dark:bg-slate-700 border dark:border-slate-600 rounded-lg text-slate-500 hover:text-indigo-500 flex items-center gap-1">
                        <Upload size={14}/>
                    </button>
                    <input 
                        type="text" 
                        placeholder="Cole URL ou use o upload..." 
                        value={bgInputUrl} 
                        onChange={(e) => setBgInputUrl(e.target.value)} 
                        className="flex-1 text-[10px] p-2 rounded-lg outline-none"
                    />
                    <button onClick={handleUpdateBg} className="px-3 py-1 bg-indigo-600 text-white text-[9px] font-bold uppercase rounded-lg">Salvar</button>
                    <button onClick={() => { onUpdateChatBackground && onUpdateChatBackground(''); setShowBgInput(false); }} className="px-3 py-1 bg-rose-500 text-white text-[9px] font-bold uppercase rounded-lg">Remover</button>
                </div>
            )}

            {/* Messages Body */}
            <div ref={scrollRef} className="flex-1 bg-slate-50 dark:bg-slate-950/50 overflow-y-auto p-4 space-y-2 custom-scrollbar relative" onClick={() => !isGroup && unreadCount > 0 && onMarkRead(buddy.id)} onContextMenu={(e) => e.preventDefault()} style={bgStyle}>
                
                {/* Overlay para legibilidade se houver imagem de fundo */}
                {loggedInUser.chatBackgroundUrl && (
                    <div className="absolute inset-0 bg-slate-100/90 dark:bg-slate-950/90 pointer-events-none z-0"></div>
                )}

                <div className="relative z-10">
                    {conversation.length === 0 && (
                        <div className="flex flex-col items-center justify-center h-full opacity-30 gap-4 mt-10">
                            <div className="w-16 h-16 bg-slate-200 dark:bg-slate-800 rounded-full flex items-center justify-center">
                                <Sparkles size={32} className="text-slate-400"/>
                            </div>
                            <p className="text-[10px] uppercase font-black text-slate-400 tracking-widest">Inicie a conversa agora</p>
                        </div>
                    )}
                    
                    {conversation.map((msg: ChatMessage, index: number) => {
                        const prevMsg = conversation[index - 1];
                        const showDate = !prevMsg || new Date(msg.timestamp).toDateString() !== new Date(prevMsg.timestamp).toDateString();

                        return (
                            <React.Fragment key={msg.id}>
                                {showDate && <DateSeparator date={msg.timestamp} />}
                                <ChatMessageItem 
                                    msg={msg}
                                    isMe={msg.senderId === loggedInUser.id}
                                    buddy={buddy}
                                    loggedInUser={loggedInUser}
                                    users={users}
                                    isAdmin={isAdmin}
                                    onDeleteMessage={onDeleteMessage}
                                    onUpdateViewCount={onUpdateViewCount}
                                    setContextMenu={setContextMenu}
                                    setEditingMsgId={setEditingMsgId}
                                    setInputText={setInputText}
                                    onPreviewMedia={setPreviewMedia}
                                />
                            </React.Fragment>
                        );
                    })}
                </div>
            </div>

            {/* Input Footer */}
            <div className="p-3 bg-white dark:bg-slate-900 border-t dark:border-slate-800 shrink-0 safe-area-pb">
                {attachment && (
                    <div className="flex items-center justify-between bg-slate-100 dark:bg-slate-800 p-2 rounded-xl mb-2 animate-pop-in">
                        <div className="flex items-center gap-2 overflow-hidden">
                            {attachment.type === 'image' ? <ImageIcon size={14} className="text-purple-500"/> : <FileText size={14} className="text-blue-500"/>}
                            <span className="text-[9px] font-bold truncate max-w-[150px] dark:text-white">{attachment.name}</span>
                        </div>
                        <button onClick={() => setAttachment(null)} className="text-rose-500 hover:bg-rose-100 rounded-full p-1"><X size={12}/></button>
                    </div>
                )}

                {editingMsgId && (
                    <div className="flex justify-between items-center bg-amber-50 dark:bg-amber-900/20 p-2 rounded-xl mb-2 border border-amber-200 dark:border-amber-800 animate-pop-in">
                        <span className="text-[9px] font-black text-amber-600 uppercase flex items-center gap-1"><Edit2 size={10}/> Editando mensagem</span>
                        <button onClick={() => { setEditingMsgId(null); setInputText(''); }} className="text-amber-600 hover:text-amber-800"><X size={12}/></button>
                    </div>
                )}

                <div className="flex items-end gap-2">
                    <div className="flex gap-1 pb-1">
                        <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileSelect} />
                        <button onClick={() => fileInputRef.current?.click()} className="p-2.5 text-slate-400 hover:text-indigo-600 transition-all bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-slate-700 rounded-xl" title="Anexar"><Paperclip size={18}/></button>
                        
                        <button 
                            onClick={handleToggleViewMode} 
                            className={`p-2.5 rounded-xl transition-all flex items-center gap-1 ${viewModeConfig.isViewOnce ? 'bg-indigo-100 text-indigo-600 ring-2 ring-indigo-500/20' : 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-indigo-600'}`}
                            title="Modo de Visualização"
                        >
                            {viewModeConfig.isViewOnce ? (
                                <>
                                    {viewModeConfig.timer > 0 ? <Clock size={18}/> : <EyeOff size={18}/>}
                                    <span className="text-[8px] font-black absolute -top-1 -right-1 bg-indigo-600 text-white rounded-full w-4 h-4 flex items-center justify-center shadow-sm">{viewModeConfig.timer > 0 ? 'T' : viewModeConfig.limit}</span>
                                </>
                            ) : <Eye size={18}/>}
                        </button>
                    </div>

                    <form onSubmit={handleSend} className="flex-1 flex gap-2 items-end">
                        <textarea 
                            value={inputText}
                            onChange={e => setInputText(e.target.value)}
                            onKeyDown={e => { if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(e); }}}
                            placeholder="Digite sua mensagem..."
                            className="flex-1 bg-slate-100 dark:bg-slate-800 text-xs font-bold px-4 py-3 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white transition-all resize-none max-h-24 custom-scrollbar placeholder:text-slate-400 placeholder:uppercase placeholder:text-[10px]"
                            rows={1}
                            autoFocus
                        />
                        <button type="submit" className="p-3 bg-indigo-600 text-white rounded-2xl hover:bg-indigo-700 active:scale-95 transition-all shadow-lg shadow-indigo-500/30 mb-0.5 group">
                            <Send size={18} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

// Componente para Exibir Anexos (Com lógica de View Once/Blur)
const AttachmentView = ({ attachment, isMe, onUpdateViewCount, onPreview }: { attachment: ChatAttachment, isMe: boolean, onUpdateViewCount: () => void, onPreview: () => void }) => {
    const [isRevealed, setIsRevealed] = useState(false);
    const [isExpired, setIsExpired] = useState(false);

    useEffect(() => {
        if (attachment.isViewOnce && !isMe) {
            if ((attachment.currentViews || 0) >= (attachment.viewLimit || 1)) {
                setIsExpired(true);
            }
        }
    }, [attachment, isMe]);

    const handleReveal = (e: any) => {
        e.stopPropagation();
        if (isExpired || isMe) return;
        
        setIsRevealed(true);
        onUpdateViewCount();

        if (attachment.timerSeconds && attachment.timerSeconds > 0) {
            setTimeout(() => {
                setIsRevealed(false);
                setIsExpired(true);
            }, attachment.timerSeconds * 1000);
        }
    };

    const handleClick = (e: any) => {
        e.stopPropagation(); // Impede long press de ativar preview se for click rápido
        if (attachment.isViewOnce) {
            handleReveal(e);
        } else {
            onPreview();
        }
    };

    // Caso 1: É View Once e não sou eu (Receptor)
    if (attachment.isViewOnce && !isMe) {
        if (isExpired) {
            return (
                <div className="flex items-center gap-2 p-2 bg-slate-100 dark:bg-slate-800 rounded-lg text-slate-400 italic mb-1 select-none border border-dashed border-slate-300 w-full justify-center">
                    <Bomb size={16} className="text-rose-500"/> 
                    <span className="text-[10px] font-bold uppercase">Mídia Expirada</span>
                </div>
            );
        }

        if (!isRevealed) {
            return (
                <div onClick={handleClick} className="cursor-pointer flex items-center gap-3 p-3 bg-white/90 dark:bg-slate-900/50 rounded-xl text-indigo-600 mb-1 border border-indigo-200 hover:bg-indigo-50 transition-all w-full shadow-sm hover:shadow-md">
                    <div className="p-2 bg-indigo-100 rounded-full animate-pulse"><Play size={16} className="text-indigo-600"/></div>
                    <div>
                        <span className="text-[10px] font-black uppercase block">Mídia Temporária</span>
                        <span className="text-[8px] uppercase font-bold text-indigo-400">Toque para ver ({attachment.viewLimit}x)</span>
                        {attachment.timerSeconds && attachment.timerSeconds > 0 && <span className="text-[8px] text-rose-500 font-bold block mt-0.5">💣 {attachment.timerSeconds}s</span>}
                    </div>
                </div>
            );
        }
    }

    // Caso 2: Visualização Normal (ou revelada do view once)
    return (
        <div className={`mb-2 rounded-2xl overflow-hidden border border-black/5 dark:border-white/10 relative group ${isRevealed ? 'animate-pop-in' : ''}`}>
            {attachment.type === 'image' ? (
                <div className="relative cursor-pointer" onClick={handleClick}>
                    <img src={attachment.url} alt="anexo" className="w-full h-auto max-h-[250px] object-cover rounded-xl select-none" />
                    {/* Overlay de View Once Ativo */}
                    {attachment.isViewOnce && attachment.timerSeconds && isRevealed && (
                        <div className="absolute top-2 right-2 bg-rose-500/90 text-white text-[9px] font-black px-2 py-1 rounded-lg animate-pulse flex items-center gap-1 shadow-lg backdrop-blur-sm">
                            <Bomb size={10}/> Destruindo...
                        </div>
                    )}
                    {/* Botão de Zoom na imagem normal */}
                    {!attachment.isViewOnce && (
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                            <Maximize2 className="text-white opacity-0 group-hover:opacity-100 drop-shadow-md transition-opacity" size={24} />
                        </div>
                    )}
                </div>
            ) : attachment.type === 'video' ? (
                <div className="relative">
                    <video src={attachment.url} controls={!attachment.isViewOnce} className="w-full h-auto max-h-[250px] rounded-xl bg-black" autoPlay={isRevealed} />
                    {!attachment.isViewOnce && <div className="absolute top-2 right-2 p-1.5 bg-black/50 rounded-full text-white pointer-events-none backdrop-blur-sm"><Maximize2 size={12}/></div>}
                </div>
            ) : (
                <div onClick={handleClick} className="cursor-pointer flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-700/50 rounded-xl hover:bg-slate-100 transition-colors border border-slate-100 dark:border-slate-700">
                    <div className="p-2.5 bg-blue-100 dark:bg-blue-900/30 rounded-xl text-blue-600"><FileText size={20}/></div>
                    <div className="overflow-hidden">
                        <p className="text-[10px] font-bold underline truncate dark:text-white">{attachment.name || 'Documento'}</p>
                        <p className="text-[8px] text-slate-400 uppercase font-bold">Toque para baixar</p>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ChatSystem;
