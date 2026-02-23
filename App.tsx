
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import Transactions from './components/Transactions';
import Analytics from './components/Analytics';
import AIAdvisor from './components/AIAdvisor';
import Budget from './components/Budget';
import Settings from './components/Settings';
import Agenda from './components/Agenda';
import FinancialFlow from './components/FinancialFlow';
import SubControl from './components/SubControl';
import Login from './components/Login';
import CurrencyCounter from './components/CurrencyCounter';
import ChatSystem from './components/ChatSystem';
import DiamondConcierge from './components/DiamondConcierge';
import ShareManager from './components/ShareManager';
import { THEMES } from './components/ThemeCustomizer';
import { Transaction, BudgetLimit, CloudConfig, UserProfile, FinancialGoal, UserThemePreferences, HistoryItem, RecurringTransaction, DeletedGroup, BrandingConfig, ChatMessage, ChatAttachment, AppModule, DiamondTicket, SystemNotification, SubPlan, TicketMessage } from './types';
import { Menu, Sun, Moon, CloudOff, RefreshCw, LogOut, CloudCheck, Loader2, Lock, Bell, X, Check, MessageSquare, ArrowRight, Trash2, Send } from 'lucide-react';
import { saveToSupabase, loadFromSupabase } from './services/supabaseService';
import { saveToDrive, loadFromDrive, initGoogleDrive } from './services/driveService';
import { mockService } from './services/mockService';
import { persistenceService } from './services/persistenceService';

const DEFAULT_USERS: UserProfile[] = [
    { id: 'admin_master', name: 'Administrador', color: '#0f172a', initials: 'AD', isActive: true, username: 'admin', password: 'admin', isAdmin: true, isVisibleToInferiors: true },
    { id: 'user_demo', name: 'Usuário Demo', color: '#3b82f6', initials: 'UD', isActive: true, username: 'demo', password: '123', groupId: 'grupo_demo', isGroupAssistant: true }
];

const DEFAULT_BRANDING: BrandingConfig = {
  appName: 'FinanceFlow',
  sidebarName: 'IVAD',
  loginLogoUrl: 'https://drive.google.com/thumbnail?id=1rBTZ_rqL1c3CYO4KcBoc63AtaY_EeXsq&sz=w2000',
  loginLogoZoom: 1.4,
  loginTitle: 'FinanceFlow',
  loginSubtitle: 'Gestão Financeira Inteligente',
  sidebarEmblemUrl: 'https://drive.google.com/thumbnail?id=1rBTZ_rqL1c3CYO4KcBoc63AtaY_EeXsq&sz=w2000',
  sidebarEmblemZoom: 1.8,
  reportLogoUrl: 'https://drive.google.com/thumbnail?id=1rBTZ_rqL1c3CYO4KcBoc63AtaY_EeXsq&sz=w2000'
};

// Função auxiliar para links do Drive no App background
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

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [currentModule, setCurrentModule] = useState<AppModule>('personal');
  
  // Detecção de Moeda, País e Tema Global
  const [currencyCode, setCurrencyCode] = useState('EUR');
  const [countryCode, setCountryCode] = useState('PT'); // PT, BR, US, BE
  const [isDarkMode, setIsDarkMode] = useState(false);

  // DADOS PRINCIPAIS
  const [users, setUsers] = useState<UserProfile[]>(() => persistenceService.loadUsers() || DEFAULT_USERS);
  const [loggedInUser, setLoggedInUser] = useState<UserProfile | null>(() => {
      const saved = localStorage.getItem('finance_flow_session');
      return saved ? JSON.parse(saved) : null;
  });
  const [branding, setBranding] = useState<BrandingConfig>(() => persistenceService.loadBranding() || DEFAULT_BRANDING);
  const [transactions, setTransactions] = useState<Transaction[]>(() => persistenceService.loadTransactions());
  const [budgets, setBudgets] = useState<BudgetLimit[]>(() => persistenceService.loadBudgets());
  const [goals, setGoals] = useState<FinancialGoal[]>(() => persistenceService.loadGoals());
  const [recurringRules, setRecurringRules] = useState<RecurringTransaction[]>(() => persistenceService.loadRecurring());
  const [subPlans, setSubPlans] = useState<SubPlan[]>([]); // Renamed to subPlans for clarity

  // CHAT STATE RESTAURADO
  const [messages, setMessages] = useState<ChatMessage[]>(() => persistenceService.loadMessages());
  const [diamondTickets, setDiamondTickets] = useState<DiamondTicket[]>(() => persistenceService.loadTickets());
  const [systemNotifications, setSystemNotifications] = useState<SystemNotification[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>(() => persistenceService.loadHistory());
  const [userThemes, setUserThemes] = useState<UserThemePreferences>(() => persistenceService.loadUserThemes());
  
  // PERSISTENCE EFFECTS
  useEffect(() => { persistenceService.saveUsers(users); }, [users]);
  useEffect(() => { persistenceService.saveBranding(branding); }, [branding]);
  useEffect(() => { persistenceService.saveTransactions(transactions); }, [transactions]);
  useEffect(() => { persistenceService.saveBudgets(budgets); }, [budgets]);
  useEffect(() => { persistenceService.saveGoals(goals); }, [goals]);
  useEffect(() => { persistenceService.saveRecurring(recurringRules); }, [recurringRules]);
  useEffect(() => { persistenceService.saveMessages(messages); }, [messages]);
  useEffect(() => { persistenceService.saveTickets(diamondTickets); }, [diamondTickets]);
  useEffect(() => { persistenceService.saveHistory(history); }, [history]);
  useEffect(() => { persistenceService.saveUserThemes(userThemes); }, [userThemes]);
  useEffect(() => {
      if (loggedInUser) localStorage.setItem('finance_flow_session', JSON.stringify(loggedInUser));
      else localStorage.removeItem('finance_flow_session');
  }, [loggedInUser]);

  const handleUpdateUserTheme = (userId: string, themeId: string) => {
      setUserThemes(prev => ({ ...prev, [userId]: themeId }));
  };
  
  // CLOUD CONFIG STATE
  const [cloudConfig, setCloudConfig] = useState<CloudConfig>(() => {
      const saved = localStorage.getItem('finance_flow_cloud_config');
      if (saved) return JSON.parse(saved);
      
      // Default provided by user
      return {
          autoSync: false,
          drive: { enabled: false, clientId: '', apiKey: '', folderId: '' },
          supabase: { 
              enabled: true, 
              url: 'https://jrtkzjqsajlvznkebusm.supabase.co', 
              anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpydGt6anFzYWpsdnpua2VidXNtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQ2MjIwMDksImV4cCI6MjA4MDE5ODAwOX0.vMe-gTT0YT0grKgd_Y9NngX-CWa0NkCppNSyG5EBPuI', 
              syncId: 'eu-central-2' 
          }
      };
  });
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);

  useEffect(() => {
      localStorage.setItem('finance_flow_cloud_config', JSON.stringify(cloudConfig));
  }, [cloudConfig]);

  const handleUpdateCloudConfig = (newConfig: CloudConfig) => {
      setCloudConfig(newConfig);
  };

  const handleTriggerSync = async () => {
      if (!cloudConfig.supabase.enabled && !cloudConfig.drive.enabled) {
          alert("Configure pelo menos um serviço de nuvem (Supabase ou Drive) na aba Backup.");
          return;
      }

      setIsSyncing(true);
      try {
          // Coletar dados do SubControl
          const [customers, subPlans, subs, payments] = await Promise.all([
              mockService.getCustomers(),
              mockService.getPlans(),
              mockService.getSubscriptions(),
              mockService.getPayments()
          ]);
          const subControlData = { customers, plans: subPlans, subs, payments };

          if (cloudConfig.supabase.enabled) {
              await saveToSupabase(
                  transactions, budgets, goals, recurringRules, users, branding,
                  cloudConfig.supabase, subControlData
              );
          }
          
          // Drive logic would go here if enabled

          setLastSyncTime(new Date());
          alert("Backup realizado com sucesso!");
      } catch (error: any) {
          console.error("Sync Error:", error);
          alert(`Erro no backup: ${error.message}`);
      } finally {
          setIsSyncing(false);
      }
  };

  const handleRestoreBackup = async () => {
      if (!cloudConfig.supabase.enabled) {
          alert("Configure o Supabase na aba Backup para restaurar dados.");
          return;
      }

      const confirmRestore = window.confirm("ATENÇÃO: Isso substituirá todos os dados atuais pelos dados do backup. Deseja continuar?");
      if (!confirmRestore) return;

      setIsSyncing(true);
      try {
          const data = await loadFromSupabase(cloudConfig.supabase);
          
          if (data) {
              setTransactions(data.transactions || []);
              setBudgets(data.budgets || []);
              setGoals(data.goals || []);
              setRecurringRules(data.recurringRules || []);
              setUsers(data.users || []);
              if (data.branding) setBranding(data.branding);
              
              // Restore SubControl Data
              if (data.subControlData) {
                  if (data.subControlData.customers) await mockService.saveCustomers(data.subControlData.customers);
                  if (data.subControlData.plans) await mockService.savePlans(data.subControlData.plans);
                  if (data.subControlData.subs) await mockService.saveSubscriptions(data.subControlData.subs);
                  if (data.subControlData.payments) await mockService.savePayments(data.subControlData.payments);
              }

              setLastSyncTime(data.timestamp ? new Date(data.timestamp) : new Date());
              alert("Dados restaurados com sucesso!");
          } else {
              alert("Nenhum backup encontrado para este ID de Sincronização.");
          }
      } catch (error: any) {
          console.error("Restore Error:", error);
          alert(`Erro ao restaurar: ${error.message}`);
      } finally {
          setIsSyncing(false);
      }
  };
  
  // Lógica de Trial / Bloqueio
  const [subscriptionStatus, setSubscriptionStatus] = useState<'trial' | 'active' | 'expired' | 'lifetime'>('trial');
  const [daysRemaining, setDaysRemaining] = useState(30);

  useEffect(() => {
      if (loggedInUser && loggedInUser.createdAt) {
          const created = new Date(loggedInUser.createdAt);
          const now = new Date();
          const diffTime = Math.abs(now.getTime() - created.getTime());
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
          const remaining = 30 - diffDays;
          
          setDaysRemaining(remaining > 0 ? remaining : 0);
          
          if (remaining <= 0) {
              setSubscriptionStatus('expired');
              // Notify user weekly if expired
              const lastNotif = localStorage.getItem(`trial_expired_notif_${loggedInUser.id}`);
              const lastNotifDate = lastNotif ? new Date(lastNotif) : null;
              
              if (!lastNotifDate || (now.getTime() - lastNotifDate.getTime()) > (7 * 24 * 60 * 60 * 1000)) {
                  const notif: SystemNotification = {
                      id: `trial_expired_${Date.now()}`,
                      title: 'Período de Teste Expirado',
                      message: `Usuário ${loggedInUser.name} só tem acesso durante 30 dias, depois o acesso será restrito e inativo, favor entrar em contato com o atendente através do ticket ou diretamente no WhatsApp com o link Olá, me adicione no WhatsApp: https://wa.me/qr/MABMZ24ZWYSMK`,
                      type: 'warning',
                      targetType: 'user',
                      targetId: loggedInUser.id,
                      createdAt: new Date().toISOString(),
                      sender: 'Sistema'
                  };
                  mockService.saveSystemNotification(notif).then(refreshNotifications);
                  localStorage.setItem(`trial_expired_notif_${loggedInUser.id}`, now.toISOString());
              }
          } else {
              setSubscriptionStatus('trial');
          }
      }
  }, [loggedInUser]);

  // NOTIFICAÇÕES GLOBAIS
  const [isNotificationPanelOpen, setIsNotificationPanelOpen] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState<SystemNotification | null>(null); // For detail view
  const [ticketReplyText, setTicketReplyText] = useState('');
  const [isTicketModalOpen, setIsTicketModalOpen] = useState(false);
  const [newTicketData, setNewTicketData] = useState({ subject: '', message: '', planId: '' });

  // ... (useEffect for locale) ...

  // ... (useEffect for trial) ...

  const refreshNotifications = () => {
      mockService.getSystemNotifications().then(notifs => {
          setSystemNotifications(notifs);
      });
  };

  // Notification Handlers
  const unreadCount = systemNotifications.filter(n => !n.read && (n.targetType === 'all' || (n.targetType === 'user' && n.targetId === loggedInUser?.id))).length;

  const handleMarkAsRead = (id: string) => {
      setSystemNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const handleMarkAllAsRead = () => {
      setSystemNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const handleClearNotification = (id: string) => {
      setSystemNotifications(prev => prev.filter(n => n.id !== id));
  };

  const handleClearAllNotifications = () => {
      setSystemNotifications([]);
  };

  const handleOpenTicketModal = () => {
      setIsTicketModalOpen(true);
      setIsNotificationPanelOpen(false);
  };

  const handleCreateTicket = () => {
      if (!newTicketData.subject || !newTicketData.message) return;
      
      const selectedPlan = subPlans.find(p => p.id === newTicketData.planId);
      const category = selectedPlan ? `${selectedPlan.name} (${selectedPlan.billingCycle})` : 'Geral';

      const newTicket: DiamondTicket = {
          id: `ticket_${Date.now()}`,
          userId: loggedInUser?.id || '',
          subject: newTicketData.subject,
          message: newTicketData.message,
          status: 'open',
          createdAt: new Date().toISOString(),
          category: category,
          messages: [{
              id: `msg_${Date.now()}`,
              senderId: loggedInUser?.id || '',
              senderName: loggedInUser?.name || 'Usuário',
              text: newTicketData.message,
              timestamp: new Date().toISOString(),
              isAdmin: false
          }]
      };

      setDiamondTickets(prev => [...prev, newTicket]);
      
      // Notify Admin
      const adminNotif: SystemNotification = {
          id: `notif_${Date.now()}`,
          title: `Novo Ticket: ${newTicket.subject}`,
          message: `Usuário ${loggedInUser?.name} abriu um novo ticket.`,
          type: 'info',
          targetType: 'user',
          targetId: 'admin_master',
          createdAt: new Date().toISOString(),
          ticketId: newTicket.id,
          sender: 'Atendente',
          read: false
      };
      setSystemNotifications(prev => [...prev, adminNotif]);

      setIsTicketModalOpen(false);
      setNewTicketData({ subject: '', message: '', planId: '' });
      alert('Ticket criado com sucesso!');
  };

  const handleReplyToTicket = (ticketId: string) => {
      if (!ticketReplyText.trim()) return;

      const ticketIndex = diamondTickets.findIndex(t => t.id === ticketId);
      if (ticketIndex === -1) return;

      const updatedTicket = { ...diamondTickets[ticketIndex] };
      const newMessage: TicketMessage = {
          id: `msg_${Date.now()}`,
          senderId: loggedInUser?.id || '',
          senderName: loggedInUser?.name || 'Usuário',
          text: ticketReplyText,
          timestamp: new Date().toISOString(),
          isAdmin: loggedInUser?.isAdmin || false
      };

      updatedTicket.messages = [...(updatedTicket.messages || []), newMessage];
      
      const newTickets = [...diamondTickets];
      newTickets[ticketIndex] = updatedTicket;
      setDiamondTickets(newTickets);

      // Notify Recipient
      // If Admin is replying -> Notify the Ticket Owner (User)
      // If User is replying -> Notify the Admin (admin_master)
      
      let targetId = '';
      let senderName = '';

      if (loggedInUser?.isAdmin) {
          targetId = updatedTicket.userId; // Send to User
          senderName = 'Equipe Técnica';
      } else {
          targetId = 'admin_master'; // Send to Admin
          senderName = 'Atendente'; // Or user name, but request said "Atendente" for user messages in admin view? 
          // Actually request said: "As mensagens do usuário aparecem como "Atendente" (para o usuário) ou com o nome dele (para o administrador)"
          // But for the NOTIFICATION sender label:
          senderName = loggedInUser?.name || 'Usuário';
      }
      
      const replyNotif: SystemNotification = {
          id: `notif_reply_${Date.now()}`,
          title: `Nova resposta no ticket: ${updatedTicket.subject}`,
          message: ticketReplyText.substring(0, 50) + '...',
          type: 'ticket_reply',
          targetType: 'user',
          targetId: targetId,
          createdAt: new Date().toISOString(),
          ticketId: ticketId,
          sender: senderName as any,
          read: false
      };
      setSystemNotifications(prev => [...prev, replyNotif]);

      setTicketReplyText('');
      // If viewing notification, mark as read
      if (selectedNotification && selectedNotification.ticketId === ticketId) {
          handleMarkAsRead(selectedNotification.id);
      }
  };

  useEffect(() => {
      if (isDarkMode) {
          document.documentElement.classList.add('dark');
      } else {
          document.documentElement.classList.remove('dark');
      }
  }, [isDarkMode]);

  const isFeatureLocked = (feature: string) => {
      if (subscriptionStatus === 'active' || subscriptionStatus === 'lifetime') return false;
      if (subscriptionStatus === 'trial') return false; 
      const lockedFeatures = ['agenda_shared', 'enterprise_analytics', 'diamond'];
      return lockedFeatures.includes(feature);
  };

  const handleLogout = () => {
      setLoggedInUser(null);
      localStorage.removeItem('finance_flow_session');
      localStorage.removeItem('finance_flow_last_user');
      window.location.reload(); 
  };

  // --- DATA ISOLATION LOGIC ---
  const filteredUsers = useMemo(() => {
      if (!loggedInUser) return [];
      if (loggedInUser.isAdmin || loggedInUser.id === 'admin_master' || loggedInUser.isDirector) return users;
      return users.filter(u => u.groupId === loggedInUser.groupId);
  }, [users, loggedInUser]);

  const filteredData = useMemo(() => {
      if (!loggedInUser) return { transactions: [], budgets: [], goals: [], recurringRules: [] };

      let allowedUserIds: string[] = [];

      // DEFINIÇÃO DE QUEM PODE VER QUEM
      if (loggedInUser.isAdmin || loggedInUser.id === 'admin_master') {
          allowedUserIds = users.map(u => u.id);
      } else if (loggedInUser.groupId) {
          // Usuário de grupo vê apenas membros do MESMO grupo
          allowedUserIds = users.filter(u => u.groupId === loggedInUser.groupId).map(u => u.id);
      } else {
          // Usuário sem grupo vê apenas a si mesmo
          allowedUserIds = [loggedInUser.id];
      }

      // FILTRAGEM RIGOROSA
      return {
          transactions: transactions.filter(t => allowedUserIds.includes(t.userId)),
          // Budgets agora filtrados por usuário ou grupo
          budgets: budgets.filter(b => allowedUserIds.includes(b.userId || '') || (loggedInUser.groupId && b.groupId === loggedInUser.groupId)), 
          // Metas agora filtradas
          goals: goals.filter(g => allowedUserIds.includes(g.userId || '') || (loggedInUser.groupId && g.groupId === loggedInUser.groupId)),
          recurringRules: recurringRules.filter(r => allowedUserIds.includes(r.userId))
      };
  }, [loggedInUser, users, transactions, budgets, goals, recurringRules]);

  // --- SESSION TIMEOUT & BACK BUTTON PROTECTION ---
  useEffect(() => {
      let timeout: NodeJS.Timeout;

      const resetTimer = () => {
          if (timeout) clearTimeout(timeout);
          if (loggedInUser) {
              timeout = setTimeout(() => {
                  handleLogout();
                  alert("Sessão expirada por inatividade (5 min).");
              }, 5 * 60 * 1000); // 5 minutos
          }
      };

      // Eventos que resetam o timer
      window.addEventListener('mousemove', resetTimer);
      window.addEventListener('keypress', resetTimer);
      window.addEventListener('click', resetTimer);
      window.addEventListener('scroll', resetTimer);
      window.addEventListener('touchstart', resetTimer);

      resetTimer(); // Inicia

      return () => {
          if (timeout) clearTimeout(timeout);
          window.removeEventListener('mousemove', resetTimer);
          window.removeEventListener('keypress', resetTimer);
          window.removeEventListener('click', resetTimer);
          window.removeEventListener('scroll', resetTimer);
          window.removeEventListener('touchstart', resetTimer);
      };
  }, [loggedInUser]);

  // Prevent Back Button Logout (Basic State Persistence is handled by localStorage, but we can warn)
  useEffect(() => {
      const handlePopState = (event: PopStateEvent) => {
          // Se o usuário apertar voltar, tentamos manter no app empurrando o estado de volta
          window.history.pushState(null, "", window.location.pathname);
      };
      window.history.pushState(null, "", window.location.pathname);
      window.addEventListener('popstate', handlePopState);
      return () => window.removeEventListener('popstate', handlePopState);
  }, []);


  // --- CRUD TRANSACTIONS ---
  const handleAddTransaction = (t: Omit<Transaction, 'id'>) => {
    const newTransaction: Transaction = {
        ...t,
        id: `t_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    };
    setTransactions(prev => [...prev, newTransaction]);
  };

  const handleUpdateTransaction = (t: Transaction) => {
    setTransactions(prev => prev.map(tr => tr.id === t.id ? t : tr));
  };

  const handleDeleteTransaction = (id: string) => {
    setTransactions(prev => prev.filter(tr => tr.id !== id));
  };

  // --- CRUD GOALS ---
  const handleAddGoal = (g: FinancialGoal) => setGoals(prev => [...prev, g]);
  const handleUpdateGoal = (g: FinancialGoal) => setGoals(prev => prev.map(goal => goal.id === g.id ? g : goal));
  const handleDeleteGoal = (id: string) => setGoals(prev => prev.filter(g => g.id !== id));

  // --- HANDLERS DO CHAT RESTAURADOS ---
  const handleSendMessage = (receiverId: string, text: string, attachment?: ChatAttachment) => {
      if (!loggedInUser) return;
      const newMessage: ChatMessage = {
          id: `msg_${Date.now()}`,
          senderId: loggedInUser.id,
          receiverId,
          text,
          attachment,
          timestamp: new Date().toISOString(),
          read: false
      };
      setMessages(prev => [...prev, newMessage]);
  };

  const handleMarkRead = (senderId: string) => {
      if (!loggedInUser) return;
      setMessages(prev => prev.map(m => 
          (m.senderId === senderId && m.receiverId === loggedInUser.id && !m.read) 
          ? { ...m, read: true } 
          : m
      ));
  };

  const handleSendTicket = (ticket: DiamondTicket) => {
      if (ticket.status === 'admin_replied') {
          // É uma resposta do admin (Update)
          setDiamondTickets(prev => prev.map(t => t.id === ticket.id ? ticket : t));
          
          // Notificar o usuário original
          const originalUser = users.find(u => u.id === ticket.userId);
          if (originalUser) {
              const notif: SystemNotification = {
                  id: `ticket_reply_${Date.now()}`,
                  title: 'Resposta do Concierge',
                  message: `Admin respondeu: ${ticket.adminResponse?.substring(0, 30)}...`,
                  type: 'success',
                  targetType: 'user',
                  targetId: originalUser.id,
                  createdAt: new Date().toISOString()
              };
              mockService.saveSystemNotification(notif).then(refreshNotifications);
          }
          alert('Resposta enviada!');
      } else {
          // É um novo ticket do usuário (Create)
          setDiamondTickets(prev => [...prev, ticket]);
          
          // Notificar Admin
          const adminUser = users.find(u => u.id === 'admin_master' || u.isAdmin);
          if (adminUser) {
             const notif: SystemNotification = {
                  id: `ticket_new_${Date.now()}`,
                  title: 'Novo Ticket Prioritário',
                  message: `Usuário ${loggedInUser?.name} abriu um chamado: ${ticket.subject}`,
                  type: 'warning',
                  targetType: 'user',
                  targetId: adminUser.id,
                  createdAt: new Date().toISOString()
              };
              mockService.saveSystemNotification(notif).then(refreshNotifications);
          }
          alert('Ticket enviado ao Concierge!');
      }
  };

  const handleRegisterUser = (newUser: Partial<UserProfile>) => {
      const user: UserProfile = {
          id: `user_${Date.now()}`,
          name: newUser.name || 'Novo Usuário',
          username: newUser.username,
          password: newUser.password,
          email: newUser.email, 
          groupId: newUser.groupId,
          isActive: newUser.isActive !== undefined ? newUser.isActive : false, // Respect passed flag
          isAdmin: false,
          isMember: true,
          color: '#64748b',
          initials: newUser.name?.substring(0, 2).toUpperCase() || '??',
          numericalId: users.length + 1,
          createdAt: newUser.createdAt || new Date().toISOString()
      };
      setUsers(prev => [...prev, user]);
  };

  const handleCloseTicket = (ticketId: string) => {
      setDiamondTickets(prev => prev.map(t => t.id === ticketId ? { ...t, status: 'closed' } : t));
      
      // Notify User
      const ticket = diamondTickets.find(t => t.id === ticketId);
      if (ticket) {
          const notif: SystemNotification = {
              id: `ticket_closed_${Date.now()}`,
              title: 'Ticket Encerrado',
              message: `Seu ticket "${ticket.subject}" foi encerrado pelo administrador.`,
              type: 'info',
              targetType: 'user',
              targetId: ticket.userId,
              createdAt: new Date().toISOString(),
              sender: 'Atendente',
              ticketId: ticket.id
          };
          mockService.saveSystemNotification(notif).then(refreshNotifications);
      }
      alert('Ticket encerrado com sucesso.');
  };

  const renderContent = () => {
      if (isFeatureLocked(activeTab)) {
          return (
              <div className="flex flex-col items-center justify-center h-full text-center animate-fade-in pt-12">
                  <Lock size={64} className="text-slate-300 mb-4"/>
                  <h2 className="text-2xl font-black uppercase text-slate-900 dark:text-white">Funcionalidade Premium</h2>
                  <p className="text-slate-500 uppercase font-bold text-xs mt-2">Seu período de teste acabou. Assine para liberar.</p>
              </div>
          );
      }

      switch(activeTab) {
          case 'dashboard': return <Dashboard transactions={filteredData.transactions} budgets={filteredData.budgets} users={filteredUsers} currentUserId={loggedInUser?.id || 'all'} loggedInUser={loggedInUser} currencyCode={currencyCode} />;
          case 'flow': return <FinancialFlow transactions={filteredData.transactions} users={filteredUsers} />;
          case 'agenda': return <Agenda transactions={filteredData.transactions} onAddTransaction={handleAddTransaction} onUpdateTransaction={handleUpdateTransaction} onDeleteTransaction={handleDeleteTransaction} users={filteredUsers} currentUserId={loggedInUser?.id || 'all'} currencyCode={currencyCode} countryCode={countryCode} context={currentModule} isDarkMode={isDarkMode} setIsDarkMode={setIsDarkMode} />;
          case 'transactions': return <Transactions transactions={filteredData.transactions} onAddTransaction={handleAddTransaction} onUpdateTransaction={handleUpdateTransaction} onDeleteTransaction={handleDeleteTransaction} users={filteredUsers} currentUserId={loggedInUser?.id || 'all'} currencyCode={currencyCode} goals={filteredData.goals} onUpdateGoal={handleUpdateGoal} recurringRules={filteredData.recurringRules} onUpdateRecurringRules={setRecurringRules} />;
          case 'analytics': return <Analytics transactions={filteredData.transactions} users={filteredUsers} currencyCode={currencyCode} />;
          case 'budget': return <Budget transactions={filteredData.transactions} budgets={filteredData.budgets} onSaveBudget={setBudgets} onAddTransaction={handleAddTransaction} goals={filteredData.goals} onAddGoal={handleAddGoal} onUpdateGoal={handleUpdateGoal} onDeleteGoal={handleDeleteGoal} users={filteredUsers} currentUserId={loggedInUser?.id || 'all'} currencyCode={currencyCode} />;
          case 'advisor': return <AIAdvisor transactions={filteredData.transactions} />;
          case 'currency': 
              return (
                  <CurrencyCounter 
                      onAddTransaction={handleAddTransaction} 
                      onUpdateTransaction={handleUpdateTransaction} 
                      transactions={filteredData.transactions} 
                      currentUserId={loggedInUser?.id || 'all'}
                      users={filteredUsers}
                      branding={branding}
                  />
              );
          case 'diamond': return <DiamondConcierge user={loggedInUser!} tickets={diamondTickets} onSendTicket={handleSendTicket} users={filteredUsers} />;
          case 'share': return <ShareManager currentGroupId={loggedInUser?.groupId || ''} currentUserId={loggedInUser?.id || ''} />;
          case 'settings': return <Settings 
              isDarkMode={isDarkMode} 
              setIsDarkMode={setIsDarkMode} 
              users={users} 
              onUpdateUsers={setUsers}
              allUserLabel="Todos"
              onUpdateAllUserLabel={() => {}}
              loggedInUserId={loggedInUser?.id || ''}
              currencyCode={currencyCode}
              setCurrencyCode={setCurrencyCode}
              countryCode={countryCode}
              setCountryCode={setCountryCode}
              branding={branding}
              onUpdateBranding={setBranding}
              cloudConfig={cloudConfig}
              onUpdateCloudConfig={handleUpdateCloudConfig}
              onTriggerSync={handleTriggerSync}
              isSyncing={isSyncing}
              lastSyncTime={lastSyncTime}
              onRestoreBackup={handleRestoreBackup}
              history={history}
              userThemes={userThemes}
              onUpdateUserTheme={handleUpdateUserTheme}
          />;
          case 'subcontrol': return <SubControl users={filteredUsers} initialTab='dashboard' currencyCode={currencyCode} plans={subPlans} onUpdatePlans={setSubPlans} />;
          default: return <Dashboard transactions={filteredData.transactions} budgets={filteredData.budgets} users={filteredUsers} currentUserId={loggedInUser?.id || 'all'} loggedInUser={loggedInUser} currencyCode={currencyCode} />;
      }
  };

  if (!loggedInUser) return <Login users={users} onLogin={setLoggedInUser} onRegister={handleRegisterUser} isDarkMode={isDarkMode} setIsDarkMode={setIsDarkMode} branding={branding} />;

  const hasChatPermission = loggedInUser.id === 'admin_master' || 
                            loggedInUser.isAdmin || 
                            loggedInUser.uiPermissions?.includes('chat');

  const activeBranding = loggedInUser.customBranding || branding;

  const appBackgroundStyle = activeBranding.appBgUrl ? {
      backgroundImage: `url(${getDriveDirectLink(activeBranding.appBgUrl)})`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundAttachment: 'fixed'
  } : {};

  const myNotifications = systemNotifications.filter(n => {
      // Admin sees everything targeted to them or all
      if (loggedInUser.isAdmin) {
          if (n.targetType === 'all') return true;
          if (n.targetType === 'user' && n.targetId === loggedInUser.id) return true;
          // Admin also sees notifications for tickets they are handling (if we had assignment logic, but for now they see all tickets via DiamondConcierge)
          // But for the BELL, they should only see alerts directed to them.
          return false;
      }

      // Regular users only see their own stuff
      if (n.targetType === 'all') return true;
      if (n.targetType === 'all_groups' && loggedInUser.groupId) return true;
      if (n.targetType === 'group' && n.targetId === loggedInUser.groupId) return true;
      if (n.targetType === 'user' && n.targetId === loggedInUser.id) return true;
      
      return false;
  });

  return (
    <div 
        className="flex min-h-screen bg-slate-50 dark:bg-slate-950 font-sans text-slate-900 dark:text-slate-100 overflow-hidden relative transition-all duration-500"
        style={appBackgroundStyle}
    >
      {activeBranding.appBgUrl && <div className="absolute inset-0 bg-slate-50/90 dark:bg-slate-950/90 pointer-events-none z-0"></div>}

      {/* HEADER MOBILE & ACTIONS */}
      <div className="fixed top-4 right-4 z-[100] flex items-center gap-2 no-print">
          {/* NOTIFICATION BELL */}
          <div className="relative">
              <button 
                  onClick={() => setIsNotificationPanelOpen(!isNotificationPanelOpen)} 
                  className="p-3 bg-white dark:bg-slate-900 rounded-full shadow-lg border border-slate-100 dark:border-slate-800 text-slate-400 hover:text-blue-500 transition-all relative"
              >
                  <Bell size={18} />
                  {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-500 text-white text-[9px] font-black flex items-center justify-center rounded-full border-2 border-white dark:border-slate-900 animate-pulse">
                          {unreadCount}
                      </span>
                  )}
              </button>

              {/* NOTIFICATION PANEL (GMAIL STYLE) */}
              {isNotificationPanelOpen && (
                  <div className="absolute top-full right-0 mt-4 w-80 sm:w-96 bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-scale-in origin-top-right flex flex-col max-h-[80vh]">
                      {selectedNotification ? (
                          // DETAIL VIEW
                          <div className="flex flex-col h-full">
                              <div className="p-4 border-b dark:border-slate-800 flex items-center gap-2 bg-slate-50 dark:bg-slate-950">
                                  <button onClick={() => setSelectedNotification(null)} className="p-1 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg"><ArrowRight size={16} className="rotate-180"/></button>
                                  <span className="text-xs font-black uppercase truncate flex-1">{selectedNotification.sender || 'Sistema'}</span>
                                  <button onClick={() => handleClearNotification(selectedNotification.id)} className="text-rose-500 p-1"><Trash2 size={14}/></button>
                              </div>
                              <div className="p-6 overflow-y-auto flex-1">
                                  <h4 className="text-lg font-black uppercase leading-tight mb-2 dark:text-white">{selectedNotification.title}</h4>
                                  <p className="text-[10px] text-slate-400 font-mono mb-6">{new Date(selectedNotification.createdAt).toLocaleString()}</p>
                                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">{selectedNotification.message}</p>
                                  
                                  {/* TICKET CONVERSATION */}
                                  {selectedNotification.ticketId && (
                                      <div className="mt-8 pt-6 border-t dark:border-slate-800">
                                          <h5 className="text-xs font-black uppercase text-slate-400 mb-4">Histórico do Ticket</h5>
                                          <div className="space-y-4 mb-4 max-h-60 overflow-y-auto p-2 bg-slate-50 dark:bg-slate-950 rounded-xl">
                                              {diamondTickets.find(t => t.id === selectedNotification.ticketId)?.messages?.map(msg => (
                                                  <div key={msg.id} className={`flex flex-col ${msg.senderId === loggedInUser?.id ? 'items-end' : 'items-start'}`}>
                                                      <div className={`p-3 rounded-xl max-w-[85%] text-xs ${msg.senderId === loggedInUser?.id ? 'bg-blue-100 text-blue-800 rounded-tr-none' : 'bg-white border text-slate-700 rounded-tl-none'}`}>
                                                          <p className="font-bold text-[9px] uppercase mb-1 opacity-50">{msg.senderName}</p>
                                                          {msg.text}
                                                      </div>
                                                      <span className="text-[8px] text-slate-300 mt-1">{new Date(msg.timestamp).toLocaleTimeString().slice(0,5)}</span>
                                                  </div>
                                              ))}
                                          </div>
                                          
                                          {/* REPLY INPUT */}
                                          {diamondTickets.find(t => t.id === selectedNotification.ticketId)?.status !== 'closed' ? (
                                              <div className="space-y-2">
                                                  <div className="flex gap-2">
                                                      <input 
                                                          type="text" 
                                                          value={ticketReplyText} 
                                                          onChange={e => setTicketReplyText(e.target.value)}
                                                          className="flex-1 p-3 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs outline-none"
                                                          placeholder="Escreva uma resposta..."
                                                      />
                                                      <button onClick={() => handleReplyToTicket(selectedNotification.ticketId!)} className="p-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700"><Send size={16}/></button>
                                                  </div>
                                                  {loggedInUser?.isAdmin && (
                                                      <button onClick={() => handleCloseTicket(selectedNotification.ticketId!)} className="w-full py-2 bg-rose-100 text-rose-600 rounded-xl text-[10px] font-black uppercase hover:bg-rose-200 transition-colors">
                                                          Encerrar Ticket
                                                      </button>
                                                  )}
                                              </div>
                                          ) : (
                                              <div className="p-3 bg-slate-100 dark:bg-slate-800 rounded-xl text-center text-xs font-bold text-slate-400 uppercase">Este ticket foi encerrado pelo administrador.</div>
                                          )}
                                      </div>
                                  )}
                              </div>
                          </div>
                      ) : (
                          // LIST VIEW
                          <>
                              <div className="p-4 border-b dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-950">
                                  <h3 className="text-xs font-black uppercase tracking-widest text-slate-500">Notificações</h3>
                                  <div className="flex gap-2">
                                      <button onClick={handleMarkAllAsRead} className="text-[9px] font-bold text-blue-500 hover:underline">Ler todas</button>
                                      <button onClick={handleClearAllNotifications} className="text-[9px] font-bold text-rose-500 hover:underline">Limpar</button>
                                  </div>
                              </div>
                              
                              <div className="flex-1 overflow-y-auto custom-scrollbar">
                                  {myNotifications.length === 0 ? (
                                      <div className="p-8 text-center opacity-50">
                                          <Bell size={32} className="mx-auto mb-2 text-slate-300"/>
                                          <p className="text-[10px] font-bold uppercase tracking-widest">Sem novas mensagens</p>
                                          <button onClick={handleOpenTicketModal} className="mt-4 px-4 py-2 bg-blue-50 text-blue-600 rounded-full text-[9px] font-black uppercase hover:bg-blue-100">Abrir Solicitação</button>
                                      </div>
                                  ) : (
                                      <div className="divide-y dark:divide-slate-800">
                                          {myNotifications.map(notif => (
                                              <div 
                                                  key={notif.id} 
                                                  onClick={() => { setSelectedNotification(notif); if (!notif.read) handleMarkAsRead(notif.id); }}
                                                  className={`p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors ${!notif.read ? 'bg-blue-50/30 dark:bg-blue-900/10' : ''}`}
                                              >
                                                  <div className="flex justify-between items-start mb-1">
                                                      <span className={`text-[10px] font-black uppercase ${!notif.read ? 'text-blue-600' : 'text-slate-500'}`}>{notif.sender || 'Sistema'}</span>
                                                      <span className="text-[8px] text-slate-400">{new Date(notif.createdAt).toLocaleDateString()}</span>
                                                  </div>
                                                  <h4 className={`text-xs font-bold mb-1 ${!notif.read ? 'text-slate-900 dark:text-white' : 'text-slate-500'}`}>{notif.title}</h4>
                                                  <p className="text-[10px] text-slate-400 line-clamp-2">{notif.message}</p>
                                              </div>
                                          ))}
                                      </div>
                                  )}
                              </div>
                              <div className="p-3 border-t dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                                  <button onClick={handleOpenTicketModal} className="w-full py-2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl text-[10px] font-black uppercase hover:opacity-90 transition-opacity flex items-center justify-center gap-2">
                                      <MessageSquare size={12}/> Abrir Solicitação
                                  </button>
                              </div>
                          </>
                      )}
                  </div>
              )}
          </div>

          <button 
              onClick={() => setIsDarkMode(!isDarkMode)} 
              className="p-3 bg-white dark:bg-slate-900 rounded-full shadow-lg border border-slate-100 dark:border-slate-800 text-slate-400 hover:text-amber-500 transition-all"
              title="Alternar Tema"
          >
              {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
          </button>
      </div>

      <div className="relative z-10 flex w-full h-full">
          <Sidebar 
            activeTab={activeTab} 
            setActiveTab={setActiveTab} 
            isOpen={isSidebarOpen} 
            setIsOpen={setIsSidebarOpen} 
            users={users} 
            currentUserId={loggedInUser.id} 
            setCurrentUserId={() => {}} 
            loggedInUserId={loggedInUser.id} 
            branding={activeBranding}
            currentModule={currentModule}
            onSwitchModule={setCurrentModule}
            subscriptionStatus={subscriptionStatus === 'trial' ? `Trial: ${daysRemaining} dias` : subscriptionStatus.toUpperCase()}
            onLogout={handleLogout}
          />
          
          <div className="lg:hidden fixed top-4 left-4 z-[50]">
              <button onClick={() => setIsSidebarOpen(true)} className="p-3 bg-slate-900 text-white rounded-xl shadow-lg">
                  <Menu size={24}/>
              </button>
          </div>

          <main className="flex-1 overflow-y-auto p-4 lg:p-8 pt-6 lg:pt-10 h-screen relative">
              {renderContent()}
          </main>

          {loggedInUser && hasChatPermission && (
              <ChatSystem 
                  users={users}
                  loggedInUser={loggedInUser}
                  messages={messages}
                  onSendMessage={handleSendMessage}
                  onMarkRead={handleMarkRead}
              />
          )}
      </div>
    </div>
  );
};

export default App;
