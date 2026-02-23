import React, { useState, useEffect, useMemo, useRef } from 'react';
import { SubCustomer, SubPlan, Subscription, SubPayment, UserProfile, SystemNotification } from '../types';
import { mockService } from '../services/mockService';
import { generateSubControlInsight, generateNotificationMessage } from '../services/geminiService';
import { 
  LayoutDashboard, Users, CreditCard, Calendar, Activity, 
  Plus, Edit2, Trash2, CheckCircle2, XCircle, AlertTriangle, 
  Search, RefreshCw, DollarSign, Wallet, ArrowUpRight, Bell, X,
  RotateCcw, TrendingUp, BarChart3, PieChart, Download, FileText,
  CalendarDays, Layers, Receipt, Globe, QrCode, Sparkles, Loader2,
  Check, Circle, Send, MessageSquare, Zap, Copy, Info, Minus, Edit3
} from 'lucide-react';

interface SubControlProps {
    users?: UserProfile[];
    initialTab?: 'dashboard' | 'notifications'; 
    currencyCode: string;
    plans: SubPlan[];
    onUpdatePlans: (plans: SubPlan[]) => void;
}

const SubControl: React.FC<SubControlProps> = ({ users = [], initialTab = 'dashboard', currencyCode, plans, onUpdatePlans }) => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'customers' | 'plans' | 'subs' | 'payments' | 'notifications'>(initialTab);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{msg: string, type: 'success'|'error'} | null>(null);

  // Data State
  const [customers, setCustomers] = useState<SubCustomer[]>([]);
  // Plans are now managed by parent
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [payments, setPayments] = useState<SubPayment[]>([]);
  // Replace setPlans with onUpdatePlans wrapper for local updates if needed, or just use onUpdatePlans directly.
  // Since we removed setPlans from useState, we need to make sure all setPlans calls use onUpdatePlans.
  const setPlans = (newPlans: SubPlan[] | ((prev: SubPlan[]) => SubPlan[])) => {
      if (typeof newPlans === 'function') {
          onUpdatePlans(newPlans(plans));
      } else {
          onUpdatePlans(newPlans);
      }
  };
  const [trashItems, setTrashItems] = useState<any[]>([]);
  const [systemNotifications, setSystemNotifications] = useState<SystemNotification[]>([]);

  // Notification Creation State
  const [notifForm, setNotifForm] = useState<{
      title: string;
      message: string;
      type: 'info' | 'warning' | 'success';
      targetType: 'all' | 'all_groups' | 'group' | 'user';
      targetId: string;
  }>({
      title: '',
      message: '',
      type: 'info',
      targetType: 'all',
      targetId: ''
  });

  const [aiTopic, setAiTopic] = useState('');
  const [isGeneratingMessage, setIsGeneratingMessage] = useState(false);

  // IA Insight State
  const [aiInsight, setAiInsight] = useState<string | null>(null);
  const [isGeneratingInsight, setIsGeneratingInsight] = useState(false);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [modalType, setModalType] = useState<'customer' | 'plan' | 'sub' | 'payment' | null>(null);
  
  // Search State for New Customer
  const [customerSearchTerm, setCustomerSearchTerm] = useState('');

  // Report Modal State (Dashboard Generico)
  const [reportData, setReportData] = useState<{ title: string, items: any[] } | null>(null);

  // Financial Report Modal State
  const [financialReport, setFinancialReport] = useState<{
      period: string;
      total: number;
      transactions: SubPayment[];
      colorClass: string;
  } | null>(null);
  
  // Receipt Modal State
  const [receiptData, setReceiptData] = useState<{
      payment: SubPayment;
      customer: SubCustomer;
      plan: SubPlan;
      sub: Subscription;
  } | null>(null);
  
  const financialReportRef = useRef<HTMLDivElement>(null);
  const receiptRef = useRef<HTMLDivElement>(null);

  // Deletion State
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [showTrash, setShowTrash] = useState(false);

  // Customer Form State (Controlled for Search/Auto-fill)
  const [customerForm, setCustomerForm] = useState({ name: '', email: '', linkedGroupId: '', status: 'active' });
  const [userSearchTerm, setUserSearchTerm] = useState('');
  const [showUserResults, setShowUserResults] = useState(false);

  useEffect(() => {
      if (isModalOpen && modalType === 'customer') {
          if (editingItem) {
              setCustomerForm({
                  name: editingItem.name,
                  email: editingItem.email,
                  linkedGroupId: editingItem.linkedGroupId || '',
                  status: editingItem.status
              });
          } else {
              setCustomerForm({ name: '', email: '', linkedGroupId: '', status: 'active' });
              setUserSearchTerm('');
              setShowUserResults(false);
          }
      }
  }, [isModalOpen, modalType, editingItem]);

  const filteredUsers = useMemo(() => {
      if (!userSearchTerm) return [];
      const term = userSearchTerm.toLowerCase();
      return users.filter(u => 
          u.name.toLowerCase().includes(term) || 
          (u.email && u.email.toLowerCase().includes(term)) || 
          u.id.toLowerCase().includes(term)
      );
  }, [userSearchTerm, users]);

  const handleSelectUser = (user: UserProfile) => {
      setCustomerForm({
          name: user.name,
          email: user.email || '',
          linkedGroupId: user.groupId || '',
          status: 'active'
      });
      setShowUserResults(false);
      setUserSearchTerm('');
  };

  useEffect(() => {
      if (initialTab) {
          setActiveTab(initialTab);
      }
  }, [initialTab]);

  useEffect(() => {
    fetchData();
  }, [showTrash, activeTab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (showTrash && activeTab !== 'dashboard') {
          let type: 'customer' | 'plan' | 'sub' | 'payment' = 'customer';
          if (activeTab === 'plans') type = 'plan';
          if (activeTab === 'subs') type = 'sub';
          if (activeTab === 'payments') type = 'payment';
          const trash = await mockService.getTrash(type);
          setTrashItems(trash);
      } else {
          const [c, p, s, pay, notifs] = await Promise.all([
            mockService.getCustomers(),
            mockService.getPlans(),
            mockService.getSubscriptions(),
            mockService.getPayments(),
            mockService.getSystemNotifications()
          ]);
          setCustomers(c);
          setPlans(p);
          setSubs(s);
          setPayments(pay);
          setSystemNotifications(notifs);
      }
    } catch (error) {
      console.error("Error fetching SubControl data", error);
    } finally {
      setLoading(false);
    }
  };

  const showToast = (msg: string, type: 'success'|'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleTemplateUse = (type: '7days' | 'maintenance' | 'success') => {
      if (type === '7days') {
          setNotifForm(prev => ({
              ...prev,
              title: "Renovação em 7 Dias",
              message: "Sua assinatura está próxima do vencimento. Renove agora para evitar interrupções.",
              type: "warning"
          }));
      } else if (type === 'maintenance') {
          setNotifForm(prev => ({
              ...prev,
              title: "Manutenção Programada",
              message: "O sistema passará por melhorias neste fim de semana. Agradecemos a compreensão.",
              type: "info"
          }));
      } else if (type === 'success') {
          setNotifForm(prev => ({
              ...prev,
              title: "Pagamento Confirmado",
              message: "Recebemos seu pagamento com sucesso. Obrigado por confiar em nossos serviços!",
              type: "success"
          }));
      }
  };

  const handleGenerateMessageAI = async () => {
      if (!aiTopic.trim()) {
          showToast('Digite um tópico para a IA', 'error');
          return;
      }
      setIsGeneratingMessage(true);
      const result = await generateNotificationMessage(aiTopic, notifForm.type);
      setNotifForm(prev => ({
          ...prev,
          title: result.title,
          message: result.message
      }));
      setIsGeneratingMessage(false);
  };

  const handleSendNotification = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!notifForm.title || !notifForm.message) {
          showToast('Preencha título e mensagem', 'error');
          return;
      }
      if ((notifForm.targetType === 'group' || notifForm.targetType === 'user') && !notifForm.targetId) {
          showToast('Selecione o destinatário', 'error');
          return;
      }

      const newNotif: SystemNotification = {
          id: `sys_notif_${Date.now()}`,
          title: notifForm.title,
          message: notifForm.message,
          type: 'admin_alert', // Changed to admin_alert
          targetType: notifForm.targetType,
          targetId: notifForm.targetId,
          createdAt: new Date().toISOString(),
          sender: 'Equipe Técnica',
          read: false
      };

      try {
          await mockService.saveSystemNotification(newNotif);
          setNotifForm({ title: '', message: '', type: 'info', targetType: 'all', targetId: '' });
          showToast('Notificação enviada com sucesso!', 'success');
          await fetchData();
      } catch (err) {
          showToast('Erro ao enviar notificação', 'error');
      }
  };

  const handleDeleteNotification = async (id: string) => {
      try {
          await mockService.deleteSystemNotification(id);
          showToast('Notificação removida', 'success');
          await fetchData();
      } catch (err) {
          showToast('Erro ao remover', 'error');
      }
  };

  const handleDownloadElementAsImage = async (element: HTMLElement | null, fileName: string) => {
    if (!element) return;
    const html2canvasLib = (window as any).html2canvas;
    if (!html2canvasLib) return;
    
    try {
      const isDark = document.documentElement.classList.contains('dark');
      const bgOverride = fileName.includes('recibo') ? '#ffffff' : (isDark ? '#0f172a' : '#ffffff');
      
      const canvas = await html2canvasLib(element, {
        backgroundColor: bgOverride,
        scale: 2,
        useCORS: true,
        windowWidth: 1600,
        onclone: (clonedDoc: Document) => {
            const scrollables = clonedDoc.querySelectorAll('.overflow-y-auto, .overflow-hidden, .max-h-\\[85vh\\], .overflow-x-auto');
            scrollables.forEach((el: any) => {
                el.style.overflow = 'visible';
                el.style.height = 'auto';
                el.style.maxHeight = 'none';
                el.style.width = 'auto';
            });
            
            if (fileName.includes('recibo')) {
                const modalContent = clonedDoc.querySelector('[data-receipt-container="true"]') as HTMLElement;
                if (modalContent) {
                    modalContent.style.color = '#0f172a';
                    modalContent.style.backgroundColor = '#ffffff';
                    modalContent.querySelectorAll('*').forEach((el: any) => {
                        el.style.color = 'inherit';
                        if(el.classList.contains('bg-slate-900')) el.style.backgroundColor = '#0f172a'; 
                        if(el.classList.contains('text-white')) el.style.color = '#ffffff';
                    });
                }
            }

            clonedDoc.querySelectorAll('[data-html2canvas-ignore="true"]').forEach((el: any) => {
                el.style.display = 'none';
            });
        }
      });
      const link = document.createElement('a');
      link.download = `${fileName}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (error) { console.error("Erro ao gerar imagem:", error); }
  };

  const kpis = useMemo(() => {
    const activeSubs = subs.filter(s => s.status === 'active');
    const overdueSubs = subs.filter(s => s.status === 'overdue');
    const mrr = activeSubs.reduce((acc, sub) => {
      const plan = plans.find(p => p.id === sub.planId);
      return acc + (plan?.price || 0);
    }, 0);

    return {
      totalCustomers: customers.length,
      activeSubscriptions: activeSubs.length,
      overdueSubscriptions: overdueSubs.length,
      activeSubsData: activeSubs,
      overdueSubsData: overdueSubs,
      mrr
    };
  }, [customers, subs, plans]);

  const financialStats = useMemo(() => {
      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth();

      const filterByRange = (monthsBack: number) => {
          const cutoff = new Date();
          cutoff.setMonth(cutoff.getMonth() - monthsBack);
          cutoff.setHours(0,0,0,0);
          return payments.filter(p => new Date(p.date) >= cutoff);
      };

      const thisMonth = payments.filter(p => {
          const d = new Date(p.date);
          return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
      });

      const thisYear = payments.filter(p => new Date(p.date).getFullYear() === currentYear);
      const last3Months = filterByRange(3);
      const last6Months = filterByRange(6);
      const sum = (arr: SubPayment[]) => arr.reduce((acc, p) => acc + p.amount, 0);
      const sortFn = (a: SubPayment, b: SubPayment) => new Date(b.date).getTime() - new Date(a.date).getTime();

      return {
          month: { total: sum(thisMonth), items: thisMonth.sort(sortFn) },
          quarter: { total: sum(last3Months), items: last3Months.sort(sortFn) },
          semester: { total: sum(last6Months), items: last6Months.sort(sortFn) },
          year: { total: sum(thisYear), items: thisYear.sort(sortFn) }
      };
  }, [payments]);

  const uniqueGroups = useMemo(() => {
      return [...new Set(users.map(u => u.groupId).filter(g => g))];
  }, [users]);

  const confirmDelete = async (id: string, type: 'customer' | 'plan' | 'sub' | 'payment') => {
    setLoading(true);
    try {
      if (type === 'customer') await mockService.deleteCustomer(id);
      if (type === 'plan') await mockService.deletePlan(id);
      if (type === 'sub') await mockService.deleteSubscription(id);
      if (type === 'payment') await mockService.deletePayment(id);
      showToast('Item movido para lixeira', 'success');
      await fetchData();
    } catch (e) {
      showToast('Erro ao remover', 'error');
    } finally {
      setDeleteConfirmId(null);
      setLoading(false);
    }
  };

  const handleRestore = async (id: string, type: 'customer' | 'plan' | 'sub' | 'payment') => {
      setLoading(true);
      try {
          await mockService.restoreItem(id, type);
          showToast('Item restaurado com sucesso', 'success');
          await fetchData();
      } catch (e) {
          showToast('Erro ao restaurar', 'error');
      } finally {
          setLoading(false);
      }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const formData = new FormData(e.target as HTMLFormElement);
      const data: any = Object.fromEntries(formData.entries());

      if (modalType === 'customer') {
        const payload: SubCustomer = {
          id: editingItem?.id || `c_${Date.now()}`,
          name: data.name,
          email: data.email,
          linkedGroupId: data.linkedGroupId,
          status: data.status
        };
        await mockService.saveCustomer(payload);
      } else if (modalType === 'plan') {
        const payload: SubPlan = {
          id: editingItem?.id || `p_${Date.now()}`,
          name: data.name,
          price: parseFloat(data.price),
          billingCycle: data.billingCycle,
          maxUsers: parseInt(data.maxUsers) || 1
        };
        await mockService.savePlan(payload);
      } else if (modalType === 'sub') {
        const payload: Subscription = {
          id: editingItem?.id || `s_${Date.now()}`,
          customerId: data.customerId,
          planId: data.planId,
          startDate: data.startDate,
          nextRenewal: data.nextRenewal,
          status: data.status
        };
        await mockService.saveSubscription(payload);
      } else if (modalType === 'payment') {
        const payload: SubPayment = {
          id: editingItem?.id || `pay_${Date.now()}`,
          subscriptionId: data.subscriptionId,
          amount: parseFloat(data.amount),
          method: data.method,
          date: editingItem?.date || new Date().toISOString(),
          status: 'paid'
        };
        await mockService.savePayment(payload);
      }

      showToast('Salvo com sucesso!', 'success');
      setIsModalOpen(false);
      await fetchData();
    } catch (e) {
      showToast('Erro ao salvar', 'error');
    } finally {
      setLoading(false);
    }
  };

  const openModal = (type: typeof modalType, item: any = null) => {
    setModalType(type);
    setEditingItem(item);
    setCustomerSearchTerm('');
    setIsModalOpen(true);
  };

  const openReceipt = (payment: SubPayment) => {
      const sub = subs.find(s => s.id === payment.subscriptionId);
      const customer = customers.find(c => c.id === sub?.customerId);
      const plan = plans.find(p => p.id === sub?.planId);

      if (sub && customer && plan) {
          setReceiptData({
              payment,
              customer,
              plan,
              sub
          });
      } else {
          showToast('Erro ao gerar recibo: dados incompletos.', 'error');
      }
  };

  const handleCardClick = (type: 'customers' | 'active_subs' | 'overdue' | 'mrr') => {
      let title = '';
      let items: any[] = [];

      if (type === 'customers') {
          title = 'Lista de Clientes';
          items = customers.map(c => ({ label: c.name, sub: c.email, status: c.status }));
      } else if (type === 'active_subs') {
          title = 'Assinaturas Ativas';
          items = kpis.activeSubsData.map(s => {
              const c = customers.find(cust => cust.id === s.customerId);
              return { label: c?.name || 'Desconhecido', sub: `Renova: ${new Date(s.nextRenewal).toLocaleDateString()}`, status: s.status };
          });
      } else if (type === 'overdue') {
          title = 'Assinaturas Vencidas';
          items = kpis.overdueSubsData.map(s => {
              const c = customers.find(cust => cust.id === s.customerId);
              return { label: c?.name || 'Desconhecido', sub: `Venceu: ${new Date(s.nextRenewal).toLocaleDateString()}`, status: s.status };
          });
      } else if (type === 'mrr') {
          title = 'Composição MRR';
          items = kpis.activeSubsData.map(s => {
              const c = customers.find(cust => cust.id === s.customerId);
              const p = plans.find(pl => pl.id === s.planId);
              return { label: c?.name, sub: p?.name, value: `€${p?.price.toFixed(2)}` };
          });
      }

      setReportData({ title, items });
  };

  return (
    <div className="space-y-6 animate-fade-in pb-20 pt-12">
      {toast && (
        <div className={`fixed top-4 right-4 z-[300] px-6 py-3 rounded-xl shadow-2xl text-white font-black text-xs uppercase tracking-widest ${toast.type === 'success' ? 'bg-emerald-500' : 'bg-rose-500'}`}>
          {toast.msg}
        </div>
      )}

      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-900 dark:text-white uppercase tracking-tighter flex items-center gap-2">
            <Activity className="text-indigo-600" /> SubControl
          </h2>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Gestão de Assinaturas e Acessos</p>
        </div>
        
        <div className="w-full md:w-auto">
            <div className="bg-white dark:bg-slate-900 p-1.5 rounded-2xl border dark:border-slate-800 shadow-sm grid grid-cols-3 md:flex gap-1">
            {[
                { id: 'dashboard', icon: LayoutDashboard, label: 'Dash' },
                { id: 'customers', icon: Users, label: 'Clientes' },
                { id: 'plans', icon: CreditCard, label: 'Planos' },
                { id: 'subs', icon: Calendar, label: 'Assinaturas' },
                { id: 'payments', icon: Wallet, label: 'Pagamentos' },
                { id: 'notifications', icon: MessageSquare, label: 'Notificações' },
            ].map(tab => (
                <button
                key={tab.id}
                onClick={() => { setActiveTab(tab.id as any); setShowTrash(false); }}
                className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase flex items-center justify-center md:justify-start gap-2 transition-all ${activeTab === tab.id ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-indigo-600'}`}
                >
                <tab.icon size={14} /> 
                <span>{tab.label}</span>
                </button>
            ))}
            </div>
        </div>
      </div>

      {/* DASHBOARD TAB */}
      {activeTab === 'dashboard' && (
        <div className="space-y-8 animate-scale-in">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div onClick={() => handleCardClick('customers')} className="bg-white dark:bg-slate-900 p-6 rounded-[2.5rem] border-2 border-slate-100 dark:border-slate-800 shadow-sm hover:border-blue-500 transition-all cursor-pointer group">
                    <div className="flex justify-between items-center mb-4">
                        <div className="p-3 bg-blue-100 dark:bg-blue-900/30 text-blue-600 rounded-2xl"><Users size={24}/></div>
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest group-hover:text-blue-500 transition-colors">Total Clientes</span>
                    </div>
                    <p className="text-4xl font-black text-slate-900 dark:text-white tracking-tighter">{kpis.totalCustomers}</p>
                </div>
                <div onClick={() => handleCardClick('active_subs')} className="bg-white dark:bg-slate-900 p-6 rounded-[2.5rem] border-2 border-slate-100 dark:border-slate-800 shadow-sm hover:border-emerald-500 transition-all cursor-pointer group">
                    <div className="flex justify-between items-center mb-4">
                        <div className="p-3 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 rounded-2xl"><CheckCircle2 size={24}/></div>
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest group-hover:text-emerald-500 transition-colors">Assinaturas Ativas</span>
                    </div>
                    <p className="text-4xl font-black text-emerald-600 tracking-tighter">{kpis.activeSubscriptions}</p>
                </div>
                <div onClick={() => handleCardClick('overdue')} className="bg-white dark:bg-slate-900 p-6 rounded-[2.5rem] border-2 border-slate-100 dark:border-slate-800 shadow-sm hover:border-rose-500 transition-all cursor-pointer group">
                    <div className="flex justify-between items-center mb-4">
                        <div className="p-3 bg-rose-100 dark:bg-rose-900/30 text-rose-600 rounded-2xl"><AlertTriangle size={24}/></div>
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest group-hover:text-rose-500 transition-colors">Inadimplentes</span>
                    </div>
                    <p className="text-4xl font-black text-rose-600 tracking-tighter">{kpis.overdueSubscriptions}</p>
                </div>
                <div onClick={() => handleCardClick('mrr')} className="bg-white dark:bg-slate-900 p-6 rounded-[2.5rem] border-2 border-slate-100 dark:border-slate-800 shadow-sm hover:border-indigo-500 transition-all cursor-pointer group">
                    <div className="flex justify-between items-center mb-4">
                        <div className="p-3 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 rounded-2xl"><TrendingUp size={24}/></div>
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest group-hover:text-indigo-500 transition-colors">MRR Mensal</span>
                    </div>
                    <p className="text-4xl font-black text-indigo-600 tracking-tighter">{kpis.mrr.toLocaleString('pt-BR', {style: 'currency', currency: currencyCode})}</p>
                </div>
            </div>
        </div>
      )}

      {/* NOTIFICATIONS TAB */}
      {activeTab === 'notifications' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Form de Criação */}
              <div className="bg-white dark:bg-slate-900 p-8 rounded-[2rem] border-2 dark:border-slate-800 shadow-xl h-fit">
                  <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-widest flex items-center gap-2 mb-6">
                      <Send size={18} className="text-indigo-600"/> Enviar Notificação
                  </h3>
                  
                  <div className="mb-6 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700">
                      <p className="text-[9px] font-black uppercase text-slate-400 mb-3 flex items-center gap-2"><Sparkles size={12}/> Assistente de Redação</p>
                      
                      <div className="flex gap-2 mb-4 overflow-x-auto pb-2 scrollbar-none">
                          <button onClick={() => handleTemplateUse('7days')} className="px-3 py-1.5 bg-white dark:bg-slate-800 border dark:border-slate-700 rounded-lg text-[9px] font-bold text-slate-500 hover:text-amber-600 hover:border-amber-200 transition-all shadow-sm whitespace-nowrap flex items-center gap-1">
                              <Zap size={10} className="text-amber-500"/> Aviso 7 Dias
                          </button>
                          <button onClick={() => handleTemplateUse('maintenance')} className="px-3 py-1.5 bg-white dark:bg-slate-800 border dark:border-slate-700 rounded-lg text-[9px] font-bold text-slate-500 hover:text-blue-600 hover:border-blue-200 transition-all shadow-sm whitespace-nowrap flex items-center gap-1">
                              <Info size={10} className="text-blue-500"/> Manutenção
                          </button>
                          <button onClick={() => handleTemplateUse('success')} className="px-3 py-1.5 bg-white dark:bg-slate-800 border dark:border-slate-700 rounded-lg text-[9px] font-bold text-slate-500 hover:text-emerald-600 hover:border-emerald-200 transition-all shadow-sm whitespace-nowrap flex items-center gap-1">
                              <CheckCircle2 size={10} className="text-emerald-500"/> Sucesso
                          </button>
                      </div>

                      <div className="flex gap-2">
                          <input 
                              type="text" 
                              placeholder="Digite um tópico (ex: Cobrar atraso gentilmente)" 
                              value={aiTopic} 
                              onChange={e => setAiTopic(e.target.value)}
                              className="flex-1 px-3 py-2 bg-white dark:bg-slate-900 rounded-xl text-[10px] border-none outline-none focus:ring-1 focus:ring-indigo-500"
                          />
                          <button onClick={handleGenerateMessageAI} disabled={isGeneratingMessage} className="px-3 py-2 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 rounded-xl text-[9px] font-black uppercase hover:bg-indigo-200 transition-all disabled:opacity-50">
                              {isGeneratingMessage ? <Loader2 size={12} className="animate-spin"/> : <Sparkles size={12}/>}
                          </button>
                      </div>
                  </div>

                  <form onSubmit={handleSendNotification} className="space-y-4">
                      <div className="space-y-1">
                          <label className="text-[9px] font-black text-slate-400 uppercase ml-2">Título</label>
                          <input type="text" value={notifForm.title} onChange={e => setNotifForm({...notifForm, title: e.target.value})} className="w-full p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border-none outline-none font-bold text-sm" placeholder="Ex: Aviso de Manutenção" />
                      </div>
                      <div className="space-y-1">
                          <label className="text-[9px] font-black text-slate-400 uppercase ml-2">Mensagem</label>
                          <textarea value={notifForm.message} onChange={e => setNotifForm({...notifForm, message: e.target.value})} className="w-full p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border-none outline-none font-medium text-xs resize-none h-24" placeholder="Digite sua mensagem aqui..." />
                      </div>
                      <div className="space-y-1">
                          <label className="text-[9px] font-black text-slate-400 uppercase ml-2">Tipo de Alerta</label>
                          <div className="flex bg-slate-50 dark:bg-slate-800 p-1 rounded-2xl">
                              <button type="button" onClick={() => setNotifForm({...notifForm, type: 'info'})} className={`flex-1 py-2 rounded-xl text-[9px] font-black uppercase transition-all ${notifForm.type === 'info' ? 'bg-blue-500 text-white shadow-md' : 'text-slate-400'}`}>Info</button>
                              <button type="button" onClick={() => setNotifForm({...notifForm, type: 'warning'})} className={`flex-1 py-2 rounded-xl text-[9px] font-black uppercase transition-all ${notifForm.type === 'warning' ? 'bg-amber-500 text-white shadow-md' : 'text-slate-400'}`}>Aviso</button>
                              <button type="button" onClick={() => setNotifForm({...notifForm, type: 'success'})} className={`flex-1 py-2 rounded-xl text-[9px] font-black uppercase transition-all ${notifForm.type === 'success' ? 'bg-emerald-500 text-white shadow-md' : 'text-slate-400'}`}>Sucesso</button>
                          </div>
                      </div>
                      
                      <button type="submit" className="w-full py-4 bg-slate-900 dark:bg-white dark:text-slate-900 text-white rounded-2xl font-black uppercase text-xs hover:scale-[1.02] active:scale-95 transition-all shadow-xl flex items-center justify-center gap-2">
                          <Send size={16}/> Enviar Agora
                      </button>
                  </form>
              </div>

              {/* Lista de Histórico */}
              <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-8 rounded-[2rem] border-2 dark:border-slate-800 shadow-xl flex flex-col h-[600px]">
                  <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-widest flex items-center gap-2 mb-6">
                      <MessageSquare size={18} className="text-slate-400"/> Histórico de Envios
                  </h3>
                  <div className="flex-1 overflow-y-auto custom-scrollbar space-y-4 pr-2">
                      {systemNotifications.length === 0 ? (
                          <div className="h-full flex flex-col items-center justify-center text-slate-300 gap-4 border-2 border-dashed border-slate-100 dark:border-slate-800 rounded-3xl">
                              <Bell size={40} className="opacity-20"/>
                              <p className="text-[10px] font-black uppercase tracking-widest">Nenhuma notificação enviada</p>
                          </div>
                      ) : (
                          systemNotifications.map(notif => (
                              <div key={notif.id} className="p-5 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-800 hover:border-slate-300 transition-all group">
                                  <div className="flex justify-between items-start mb-2">
                                      <div className="flex items-center gap-3">
                                          <div className={`w-2 h-2 rounded-full ${notif.type === 'warning' ? 'bg-amber-500' : notif.type === 'success' ? 'bg-emerald-500' : 'bg-blue-500'}`}></div>
                                          <span className="font-black text-sm uppercase dark:text-white">{notif.title}</span>
                                      </div>
                                      <button onClick={() => handleDeleteNotification(notif.id)} className="text-slate-300 hover:text-rose-500 transition-colors opacity-0 group-hover:opacity-100"><Trash2 size={16}/></button>
                                  </div>
                                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-3">{notif.message}</p>
                                  <div className="flex justify-between items-center text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                                      <span>Alvo: {notif.targetType === 'all' ? 'Todos' : notif.targetType === 'all_groups' ? 'Todos Grupos' : notif.targetType === 'group' ? `Grupo #${notif.targetId}` : `Usuário (ID)`}</span>
                                      <span>{new Date(notif.createdAt).toLocaleDateString()} {new Date(notif.createdAt).toLocaleTimeString().slice(0,5)}</span>
                                  </div>
                              </div>
                          ))
                      )}
                  </div>
              </div>
          </div>
      )}

      {/* CUSTOMERS TAB */}
      {activeTab === 'customers' && (
          <div className="space-y-4">
              <div className="flex justify-end">
                  <button onClick={() => openModal('customer')} className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-black uppercase text-xs flex items-center gap-2 hover:bg-indigo-700 transition-all"><Plus size={16}/> Novo Cliente</button>
              </div>
              <div className="bg-white dark:bg-slate-900 rounded-[2rem] border-2 border-slate-100 dark:border-slate-800 overflow-hidden">
                  <table className="w-full text-left">
                      <thead className="bg-slate-50 dark:bg-slate-950 text-[10px] font-black uppercase text-slate-500">
                          <tr>
                              <th className="px-6 py-4">Nome</th>
                              <th className="px-6 py-4">Email</th>
                              <th className="px-6 py-4">Grupo ID</th>
                              <th className="px-6 py-4 text-center">Status</th>
                              <th className="px-6 py-4 text-center">Ações</th>
                          </tr>
                      </thead>
                      <tbody className="divide-y dark:divide-slate-800 text-xs">
                          {customers.map(c => (
                              <tr key={c.id}>
                                  <td className="px-6 py-4 font-bold dark:text-white uppercase">{c.name}</td>
                                  <td className="px-6 py-4 text-slate-500">{c.email}</td>
                                  <td className="px-6 py-4 text-indigo-500 font-mono">{c.linkedGroupId || '-'}</td>
                                  <td className="px-6 py-4 text-center">
                                      <span className={`px-2 py-1 rounded text-[9px] font-black uppercase ${c.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-500'}`}>{c.status}</span>
                                  </td>
                                  <td className="px-6 py-4 flex justify-center gap-2">
                                      <button onClick={() => openModal('customer', c)} className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg"><Edit2 size={14}/></button>
                                      <button onClick={() => confirmDelete(c.id, 'customer')} className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg"><Trash2 size={14}/></button>
                                  </td>
                              </tr>
                          ))}
                      </tbody>
                  </table>
              </div>
          </div>
      )}

      {/* PLANS TAB */}
      {activeTab === 'plans' && (
          <div className="space-y-4">
              <div className="flex justify-end">
                  <button onClick={() => openModal('plan')} className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-black uppercase text-xs flex items-center gap-2 hover:bg-indigo-700 transition-all"><Plus size={16}/> Novo Plano</button>
              </div>
              <div className="bg-white dark:bg-slate-900 rounded-[2rem] border-2 border-slate-100 dark:border-slate-800 overflow-hidden">
                  <table className="w-full text-left">
                      <thead className="bg-slate-50 dark:bg-slate-950 text-[10px] font-black uppercase text-slate-500">
                          <tr>
                              <th className="px-6 py-4">Nome</th>
                              <th className="px-6 py-4 text-right">Preço</th>
                              <th className="px-6 py-4 text-center">Ciclo</th>
                              <th className="px-6 py-4 text-center">Máx Usuários</th>
                              <th className="px-6 py-4 text-center">Ações</th>
                          </tr>
                      </thead>
                      <tbody className="divide-y dark:divide-slate-800 text-xs">
                          {plans.map(p => (
                              <tr key={p.id}>
                                  <td className="px-6 py-4 font-bold dark:text-white uppercase">{p.name}</td>
                                  <td className="px-6 py-4 text-right font-mono text-emerald-600">{p.price.toLocaleString('pt-BR', {style: 'currency', currency: currencyCode})}</td>
                                  <td className="px-6 py-4 text-center uppercase text-[10px] font-bold text-slate-500">{p.billingCycle}</td>
                                  <td className="px-6 py-4 text-center font-bold">{p.maxUsers}</td>
                                  <td className="px-6 py-4 flex justify-center gap-2">
                                      <button onClick={() => openModal('plan', p)} className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg"><Edit2 size={14}/></button>
                                      <button onClick={() => confirmDelete(p.id, 'plan')} className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg"><Trash2 size={14}/></button>
                                  </td>
                              </tr>
                          ))}
                      </tbody>
                  </table>
              </div>
          </div>
      )}

      {/* SUBS TAB */}
      {activeTab === 'subs' && (
          <div className="space-y-4">
              <div className="flex justify-end">
                  <button onClick={() => openModal('sub')} className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-black uppercase text-xs flex items-center gap-2 hover:bg-indigo-700 transition-all"><Plus size={16}/> Nova Assinatura</button>
              </div>
              <div className="bg-white dark:bg-slate-900 rounded-[2rem] border-2 border-slate-100 dark:border-slate-800 overflow-hidden">
                  <table className="w-full text-left">
                      <thead className="bg-slate-50 dark:bg-slate-950 text-[10px] font-black uppercase text-slate-500">
                          <tr>
                              <th className="px-6 py-4">Cliente</th>
                              <th className="px-6 py-4">Plano</th>
                              <th className="px-6 py-4">Renovação</th>
                              <th className="px-6 py-4 text-center">Status</th>
                              <th className="px-6 py-4 text-center">Ações</th>
                          </tr>
                      </thead>
                      <tbody className="divide-y dark:divide-slate-800 text-xs">
                          {subs.map(s => {
                              const c = customers.find(x => x.id === s.customerId);
                              const p = plans.find(x => x.id === s.planId);
                              return (
                                  <tr key={s.id}>
                                      <td className="px-6 py-4 font-bold dark:text-white uppercase">{c?.name || '---'}</td>
                                      <td className="px-6 py-4 text-slate-500">{p?.name || '---'}</td>
                                      <td className="px-6 py-4 font-mono text-[10px]">{new Date(s.nextRenewal).toLocaleDateString()}</td>
                                      <td className="px-6 py-4 text-center">
                                          <span className={`px-2 py-1 rounded text-[9px] font-black uppercase ${s.status === 'active' ? 'bg-emerald-100 text-emerald-700' : s.status === 'overdue' ? 'bg-rose-100 text-rose-700' : 'bg-slate-200 text-slate-500'}`}>{s.status}</span>
                                      </td>
                                      <td className="px-6 py-4 flex justify-center gap-2">
                                          <button onClick={() => openModal('sub', s)} className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg"><Edit2 size={14}/></button>
                                          <button onClick={() => confirmDelete(s.id, 'sub')} className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg"><Trash2 size={14}/></button>
                                      </td>
                                  </tr>
                              );
                          })}
                      </tbody>
                  </table>
              </div>
          </div>
      )}

      {/* PAYMENTS TAB */}
      {activeTab === 'payments' && (
          <div className="space-y-4">
              <div className="flex justify-end">
                  <button onClick={() => openModal('payment')} className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-black uppercase text-xs flex items-center gap-2 hover:bg-indigo-700 transition-all"><Plus size={16}/> Novo Pagamento</button>
              </div>
              <div className="bg-white dark:bg-slate-900 rounded-[2rem] border-2 border-slate-100 dark:border-slate-800 overflow-hidden">
                  <table className="w-full text-left">
                      <thead className="bg-slate-50 dark:bg-slate-950 text-[10px] font-black uppercase text-slate-500">
                          <tr>
                              <th className="px-6 py-4">Data</th>
                              <th className="px-6 py-4">Assinatura (Cliente)</th>
                              <th className="px-6 py-4 text-right">Valor</th>
                              <th className="px-6 py-4 text-center">Método</th>
                              <th className="px-6 py-4 text-center">Ações</th>
                          </tr>
                      </thead>
                      <tbody className="divide-y dark:divide-slate-800 text-xs">
                          {payments.map(pay => {
                              const sub = subs.find(s => s.id === pay.subscriptionId);
                              const c = customers.find(x => x.id === sub?.customerId);
                              return (
                                  <tr key={pay.id}>
                                      <td className="px-6 py-4 font-mono text-[10px]">{new Date(pay.date).toLocaleDateString()}</td>
                                      <td className="px-6 py-4 font-bold dark:text-white uppercase">{c?.name || '---'}</td>
                                      <td className="px-6 py-4 text-right font-mono text-emerald-600">{pay.amount.toLocaleString('pt-BR', {style: 'currency', currency: currencyCode})}</td>
                                      <td className="px-6 py-4 text-center uppercase text-[10px] font-bold text-slate-500">{pay.method}</td>
                                      <td className="px-6 py-4 flex justify-center gap-2">
                                          <button onClick={() => openReceipt(pay)} className="p-2 text-indigo-500 hover:bg-indigo-50 rounded-lg"><Receipt size={14}/></button>
                                          <button onClick={() => confirmDelete(pay.id, 'payment')} className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg"><Trash2 size={14}/></button>
                                      </td>
                                  </tr>
                              );
                          })}
                      </tbody>
                  </table>
              </div>
          </div>
      )}

      {/* --- MODAL DE CADASTRO GERAL --- */}
      {isModalOpen && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
              <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}></div>
              <div className="bg-white dark:bg-slate-900 rounded-[3rem] w-full max-w-lg p-10 relative z-10 shadow-2xl border-4 dark:border-slate-800 animate-scale-in">
                  <h3 className="text-2xl font-black uppercase text-slate-900 dark:text-white mb-6">
                      {editingItem ? 'Editar' : 'Novo'} {modalType === 'customer' ? 'Cliente' : modalType === 'plan' ? 'Plano' : modalType === 'sub' ? 'Assinatura' : 'Pagamento'}
                  </h3>
                  
                  <form onSubmit={handleSave} className="space-y-4">
                      {/* Form Fields baseados no tipo */}
                      {modalType === 'customer' && (
                          <div className="space-y-4">
                              {!editingItem && (
                                  <div className="relative">
                                      <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800 p-3 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700">
                                          <Search size={16} className="text-slate-400"/>
                                          <input 
                                              type="text" 
                                              placeholder="Buscar usuário existente (Nome, Email, ID)..." 
                                              value={userSearchTerm}
                                              onChange={e => { setUserSearchTerm(e.target.value); setShowUserResults(true); }}
                                              className="flex-1 bg-transparent border-none outline-none text-xs font-bold"
                                          />
                                          {userSearchTerm && <button type="button" onClick={() => setUserSearchTerm('')}><X size={14} className="text-slate-400"/></button>}
                                      </div>
                                      
                                      {showUserResults && userSearchTerm && (
                                          <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border dark:border-slate-800 max-h-48 overflow-y-auto z-50">
                                              {filteredUsers.length === 0 ? (
                                                  <div className="p-4 text-center text-[10px] text-slate-400 uppercase font-bold">Nenhum usuário encontrado</div>
                                              ) : (
                                                  filteredUsers.map(u => (
                                                      <button 
                                                          key={u.id} 
                                                          type="button"
                                                          onClick={() => handleSelectUser(u)}
                                                          className="w-full text-left p-3 hover:bg-slate-50 dark:hover:bg-slate-800 border-b dark:border-slate-800 last:border-0 transition-colors flex items-center gap-3"
                                                      >
                                                          <div className="w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-black text-white" style={{backgroundColor: u.color}}>
                                                              {u.initials}
                                                          </div>
                                                          <div>
                                                              <p className="text-xs font-bold dark:text-white">{u.name}</p>
                                                              <p className="text-[9px] text-slate-400">{u.email} • ID: {u.id}</p>
                                                          </div>
                                                      </button>
                                                  ))
                                              )}
                                          </div>
                                      )}
                                  </div>
                              )}

                              <input 
                                  name="name" 
                                  value={customerForm.name} 
                                  onChange={e => setCustomerForm({...customerForm, name: e.target.value})}
                                  placeholder="Nome do Cliente" 
                                  className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none border-2 border-transparent focus:border-indigo-500 transition-all font-bold text-sm" 
                                  required 
                              />
                              <input 
                                  name="email" 
                                  value={customerForm.email} 
                                  onChange={e => setCustomerForm({...customerForm, email: e.target.value})}
                                  placeholder="Email" 
                                  className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none border-2 border-transparent focus:border-indigo-500 transition-all font-medium text-sm" 
                                  required 
                              />
                              <input 
                                  name="linkedGroupId" 
                                  value={customerForm.linkedGroupId} 
                                  onChange={e => setCustomerForm({...customerForm, linkedGroupId: e.target.value})}
                                  placeholder="ID do Grupo Vinculado (Opcional)" 
                                  className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none border-2 border-transparent focus:border-indigo-500 transition-all font-mono text-xs" 
                              />
                              <select 
                                  name="status" 
                                  value={customerForm.status} 
                                  onChange={e => setCustomerForm({...customerForm, status: e.target.value})}
                                  className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none font-bold text-xs uppercase"
                              >
                                  <option value="active">Ativo</option>
                                  <option value="inactive">Inativo</option>
                              </select>
                          </div>
                      )}
                      
                      {modalType === 'plan' && (
                          <>
                              <input name="name" defaultValue={editingItem?.name} placeholder="Nome do Plano" className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none" required />
                              <input name="price" type="number" step="0.01" defaultValue={editingItem?.price} placeholder="Preço" className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none" required />
                              <select name="billingCycle" defaultValue={editingItem?.billingCycle || 'monthly'} className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none">
                                  <option value="monthly">Mensal</option>
                                  <option value="quarterly">Trimestral</option>
                                  <option value="semiannual">Semestral</option>
                                  <option value="yearly">Anual</option>
                              </select>
                              <input name="maxUsers" type="number" defaultValue={editingItem?.maxUsers || 1} placeholder="Máx Usuários" className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none" />
                          </>
                      )}

                      {modalType === 'sub' && (
                          <>
                              <select name="customerId" defaultValue={editingItem?.customerId} className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none" required>
                                  <option value="">Selecione o Cliente</option>
                                  {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                              </select>
                              <select name="planId" defaultValue={editingItem?.planId} className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none" required>
                                  <option value="">Selecione o Plano</option>
                                  {plans.map(p => <option key={p.id} value={p.id}>{p.name} - {p.price}</option>)}
                              </select>
                              <input name="startDate" type="date" defaultValue={editingItem?.startDate ? new Date(editingItem.startDate).toISOString().split('T')[0] : ''} className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none" required />
                              <input name="nextRenewal" type="date" defaultValue={editingItem?.nextRenewal ? new Date(editingItem.nextRenewal).toISOString().split('T')[0] : ''} className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none" required />
                              <select name="status" defaultValue={editingItem?.status || 'active'} className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none">
                                  <option value="active">Ativo</option>
                                  <option value="overdue">Vencido</option>
                                  <option value="cancelled">Cancelado</option>
                                  <option value="trial">Trial</option>
                              </select>
                          </>
                      )}

                      {modalType === 'payment' && (
                          <>
                              <select name="subscriptionId" defaultValue={editingItem?.subscriptionId} className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none" required>
                                  <option value="">Selecione a Assinatura</option>
                                  {subs.map(s => {
                                      const c = customers.find(x => x.id === s.customerId);
                                      return <option key={s.id} value={s.id}>{c?.name || '???'} - {new Date(s.nextRenewal).toLocaleDateString()}</option>
                                  })}
                              </select>
                              <input name="amount" type="number" step="0.01" defaultValue={editingItem?.amount} placeholder="Valor Pago" className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none" required />
                              <select name="method" defaultValue={editingItem?.method || 'credit_card'} className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none">
                                  <option value="credit_card">Cartão de Crédito</option>
                                  <option value="transfer">Transferência / Pix</option>
                                  <option value="cash">Dinheiro</option>
                              </select>
                          </>
                      )}

                      <button type="submit" className="w-full py-4 bg-slate-900 dark:bg-white dark:text-slate-900 text-white rounded-2xl font-black uppercase text-xs hover:scale-[1.02] active:scale-95 transition-all shadow-xl">
                          Salvar
                      </button>
                  </form>
              </div>
          </div>
      )}

      {/* --- REPORT DATA MODAL --- */}
      {reportData && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
              <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-sm" onClick={() => setReportData(null)}></div>
              <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] w-full max-w-lg p-8 relative z-10 shadow-2xl border-4 dark:border-slate-800 animate-scale-in flex flex-col max-h-[80vh]">
                  <div className="flex justify-between items-center mb-6">
                      <h3 className="text-xl font-black uppercase text-slate-900 dark:text-white">{reportData.title}</h3>
                      <button onClick={() => setReportData(null)}><X size={24} className="text-slate-400 hover:text-rose-500"/></button>
                  </div>
                  <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2">
                      {reportData.items.map((item, idx) => (
                          <div key={idx} className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl flex justify-between items-center">
                              <div>
                                  <p className="font-bold text-sm dark:text-white uppercase">{item.label}</p>
                                  {item.sub && <p className="text-xs text-slate-500 uppercase">{item.sub}</p>}
                              </div>
                              <div className="text-right">
                                  {item.status && <span className={`px-2 py-1 rounded text-[9px] font-black uppercase ${item.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>{item.status}</span>}
                                  {item.value && <p className="font-black text-indigo-600">{item.value}</p>}
                              </div>
                          </div>
                      ))}
                  </div>
              </div>
          </div>
      )}

      {/* --- RECEIPT MODAL --- */}
      {receiptData && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
              <div className="fixed inset-0 bg-slate-950/95 backdrop-blur-md" onClick={() => setReceiptData(null)}></div>
              <div className="bg-white rounded-[2rem] w-full max-w-md p-0 relative z-10 shadow-2xl overflow-hidden animate-scale-in">
                  <div className="p-6 bg-slate-900 text-white flex justify-between items-center">
                      <h3 className="font-black uppercase tracking-widest text-lg flex items-center gap-2"><Receipt size={20}/> Recibo</h3>
                      <button onClick={() => setReceiptData(null)} className="p-2 bg-slate-800 rounded-xl hover:bg-rose-600 transition-colors"><X size={16}/></button>
                  </div>
                  <div className="p-8 bg-white text-slate-900" ref={receiptRef} data-receipt-container="true">
                      <div className="text-center border-b border-slate-100 pb-6 mb-6">
                          <h2 className="text-2xl font-black uppercase tracking-tighter">Finance Flow Pro</h2>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Comprovante de Pagamento</p>
                      </div>
                      <div className="space-y-4">
                          <div>
                              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Cliente</p>
                              <p className="font-bold text-lg uppercase">{receiptData.customer.name}</p>
                          </div>
                          <div>
                              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Plano</p>
                              <p className="font-bold text-sm uppercase">{receiptData.plan.name}</p>
                          </div>
                          <div className="flex justify-between items-center py-4 border-t border-b border-slate-100">
                              <div>
                                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Data</p>
                                  <p className="font-mono text-xs">{new Date(receiptData.payment.date).toLocaleDateString()}</p>
                              </div>
                              <div className="text-right">
                                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Total Pago</p>
                                  <p className="text-2xl font-black text-emerald-600">{receiptData.payment.amount.toLocaleString('pt-BR', {style: 'currency', currency: currencyCode})}</p>
                              </div>
                          </div>
                          <p className="text-center text-[10px] text-slate-400 uppercase font-medium mt-4">Obrigado pela preferência!</p>
                      </div>
                  </div>
                  <div className="p-4 bg-slate-50 flex justify-center">
                      <button onClick={() => handleDownloadElementAsImage(receiptRef.current, `recibo_${receiptData.payment.id}`)} className="flex items-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-xl font-black uppercase text-xs hover:bg-black transition-all">
                          <Download size={16}/> Baixar Comprovante
                      </button>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};

export default SubControl;