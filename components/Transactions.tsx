
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Transaction, TransactionType, Category, UserProfile, FinancialGoal, RecurringTransaction } from '../types';
import { 
  Plus, Trash2, Search, X, Edit2, Wallet, Calendar,
  ArrowRight, Users, EyeOff, Eye, Minus, ArrowRightLeft, Download, Calculator, ArrowUpRight, ArrowDownRight, PiggyBank, Check, RefreshCw, MapPin, ChevronUp, ChevronDown, Repeat, Clock, Power, ShieldCheck, CalendarClock, AlertCircle, Save, HelpCircle, ChevronRight, Upload, FileSpreadsheet, Info, Filter
} from 'lucide-react';

const HighlightedText = ({ text, highlight }: { text: string, highlight: string }) => {
  if (!highlight.trim()) return <span>{text}</span>;
  const regex = new RegExp(`(${highlight})`, 'gi');
  const parts = text.split(regex);
  return (
    <span>
      {parts.map((part, i) => 
        regex.test(part) ? (
          <mark key={i} className="bg-blue-100 text-blue-800 dark:bg-blue-500 dark:text-white rounded-sm px-0.5">
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </span>
  );
};

interface TransactionsProps {
  transactions: Transaction[];
  onAddTransaction: (t: Omit<Transaction, 'id'>) => void;
  onUpdateTransaction: (t: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
  users: UserProfile[];
  currentUserId: string;
  goals: FinancialGoal[];
  onUpdateGoal: (goal: FinancialGoal) => void;
  recurringRules: RecurringTransaction[];
  onUpdateRecurringRules: (rules: RecurringTransaction[]) => void;
  currencyCode: string;
}

const Transactions: React.FC<TransactionsProps> = ({ 
    transactions, 
    onAddTransaction, 
    onUpdateTransaction, 
    onDeleteTransaction, 
    users,
    currentUserId,
    goals,
    onUpdateGoal,
    recurringRules,
    onUpdateRecurringRules,
    currencyCode
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isVaultOpen, setIsVaultOpen] = useState(false);
  const [isRecurringModalOpen, setIsRecurringModalOpen] = useState(false);
  const [showGuide, setShowGuide] = useState(false); 
  const [showMainGuide, setShowMainGuide] = useState(false); 

  const [importPreview, setImportPreview] = useState<Omit<Transaction, 'id'>[] | null>(null);
  const [showExportConfirm, setShowExportConfirm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [vaultAmount, setVaultAmount] = useState('');
  const [selectedGoalId, setSelectedGoalId] = useState(goals[0]?.id || 'emergency_vault');
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchIndex, setSearchIndex] = useState(0);
  const [showValues, setShowValues] = useState(true);
  
  const [editingRule, setEditingRule] = useState<RecurringTransaction | null>(null);
  const [ruleForm, setRuleForm] = useState<Partial<RecurringTransaction>>({
      description: '', amount: 0, type: TransactionType.EXPENSE, category: Category.UTILITIES,
      userId: 'all', frequency: 'monthly', day: 5, active: true
  });

  const [startDate, setStartDate] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString().split('T')[0]);
  const [userFilter, setUserFilter] = useState<string>('all');

  const footerRef = useRef<HTMLDivElement>(null);
  const listContainerRef = useRef<HTMLDivElement>(null);

  const [dadosForm, setDadosForm] = useState<{
    description: string;
    amount: string;
    type: TransactionType;
    category: Category | string;
    date: string;
    userId: string;
    isCollective: boolean;
  }>({
      description: '',
      amount: '',
      type: TransactionType.INCOME,
      category: Category.OTHER,
      date: new Date().toISOString().split('T')[0],
      userId: currentUserId === 'all' ? 'all' : currentUserId,
      isCollective: currentUserId === 'all'
  });

  const getCurrencySymbol = () => {
      if (currencyCode === 'BRL') return 'R$';
      if (currencyCode === 'USD') return '$';
      return '€';
  };

  const formatCurrency = (val: number) => 
    showValues ? val.toLocaleString('pt-BR', { style: 'currency', currency: currencyCode }) : `${getCurrencySymbol()} •••••`;

  const meses = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

  // Recupera sessão do localStorage, mas valida permissões na lista 'users' mais recente
  const loggedInUserSession = useMemo(() => {
      const session = localStorage.getItem('finance_flow_session');
      return session ? JSON.parse(session) : null;
  }, []);

  const loggedInUser = useMemo(() => {
      if (!loggedInUserSession) return null;
      // Procura o usuário na lista atualizada de 'users' passada via props para garantir permissões frescas
      return users.find(u => u.id === loggedInUserSession.id) || loggedInUserSession;
  }, [users, loggedInUserSession]);

  const uiPerms = loggedInUser?.uiPermissions || ['cards', 'buttons', 'markers'];
  const hasButtonPerm = uiPerms.includes('buttons');
  const hasCardPerm = uiPerms.includes('cards');
  const hasMarkerPerm = uiPerms.includes('markers');

  // Permissão para ver dados do grupo (filtro)
  const canViewGroup = useMemo(() => {
      if (!loggedInUser) return false;
      return loggedInUser.isAdmin || 
             loggedInUser.id === 'admin_master' || 
             loggedInUser.canViewGroupData || 
             loggedInUser.isDirector || 
             loggedInUser.isSupervisor || 
             loggedInUser.isGroupAssistant;
  }, [loggedInUser]);

  // Atualiza filtro padrão se não tiver permissão
  useEffect(() => {
      if (!canViewGroup && loggedInUser && userFilter === 'all') {
          // Se não pode ver o grupo, força filtro para o próprio usuário
          setUserFilter(loggedInUser.id);
      }
  }, [canViewGroup, loggedInUser, userFilter]);

  const shouldHideAdminInLists = useMemo(() => {
      if (!loggedInUser) return false;
      const isStrictMember = loggedInUser.isMember && 
                             !loggedInUser.isGroupAssistant && 
                             !loggedInUser.isSupervisor && 
                             !loggedInUser.isDirector && 
                             !loggedInUser.isAdmin && 
                             loggedInUser.id !== 'admin_master';
      return isStrictMember;
  }, [loggedInUser]);

  useEffect(() => {
      processRecurringRules();
  }, [recurringRules]);

  const processRecurringRules = () => {
      const today = new Date();
      const currentDay = today.getDate();
      const currentMonth = today.getMonth();
      const currentYear = today.getFullYear();
      const currentWeekDay = today.getDay();

      let hasUpdates = false;
      const updatedRules = recurringRules.map(rule => {
          if (!rule.active) return rule;

          let shouldGenerate = false;
          const lastGenDate = rule.lastGenerated ? new Date(rule.lastGenerated) : null;

          if (rule.frequency === 'monthly') {
              const alreadyGeneratedThisMonth = lastGenDate && lastGenDate.getMonth() === currentMonth && lastGenDate.getFullYear() === currentYear;
              if (currentDay >= rule.day && !alreadyGeneratedThisMonth) {
                  shouldGenerate = true;
              }
          } else if (rule.frequency === 'weekly') {
              const daysSinceLast = lastGenDate ? Math.floor((today.getTime() - lastGenDate.getTime()) / (1000 * 60 * 60 * 24)) : 999;
              if (currentWeekDay === rule.day && daysSinceLast >= 6) {
                  shouldGenerate = true;
              }
          } else if (rule.frequency === 'yearly') {
              const ruleMonth = rule.month || 0;
              const alreadyGeneratedThisYear = lastGenDate && lastGenDate.getFullYear() === currentYear;
              if (currentMonth === ruleMonth && currentDay >= rule.day && !alreadyGeneratedThisYear) {
                  shouldGenerate = true;
              }
          }

          if (shouldGenerate) {
              onAddTransaction({
                  description: `${rule.description} (Fixo)`,
                  amount: rule.amount,
                  type: rule.type,
                  category: rule.category,
                  date: new Date().toISOString().split('T')[0],
                  userId: rule.userId,
                  isCollective: rule.isCollective,
                  source: 'recurring'
              });
              hasUpdates = true;
              return { ...rule, lastGenerated: new Date().toISOString() };
          }
          return rule;
      });

      if (hasUpdates) {
          onUpdateRecurringRules(updatedRules);
      }
  };

  const handleSaveRule = () => {
      if (!ruleForm.description || !ruleForm.amount) return;
      
      const finalAmount = Number(ruleForm.amount);

      const newRule: RecurringTransaction = {
          id: editingRule ? editingRule.id : `rule_${Date.now()}`,
          description: ruleForm.description!,
          amount: finalAmount,
          type: ruleForm.type!,
          category: ruleForm.category!,
          userId: ruleForm.userId!,
          isCollective: ruleForm.userId === 'all',
          frequency: ruleForm.frequency as any,
          day: Number(ruleForm.day),
          month: ruleForm.month,
          active: true,
          lastGenerated: editingRule?.lastGenerated
      };

      if (editingRule) {
          onUpdateRecurringRules(recurringRules.map(r => r.id === editingRule.id ? newRule : r));
      } else {
          onUpdateRecurringRules([...recurringRules, newRule]);
      }
      
      setEditingRule(null);
      setRuleForm({
          description: '', amount: 0, type: TransactionType.EXPENSE, category: Category.UTILITIES,
          userId: currentUserId === 'all' ? 'all' : currentUserId, frequency: 'monthly', day: 5, active: true
      });
  };

  const handleDeleteRule = (id: string) => {
      onUpdateRecurringRules(recurringRules.filter(r => r.id !== id));
  };

  const toggleRuleActive = (id: string) => {
      onUpdateRecurringRules(recurringRules.map(r => r.id === id ? { ...r, active: !r.active } : r));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      if (!text) return;

      const lines = text.split(/\r\n|\n/);
      const headers = lines[0].toLowerCase().split(/[;,]/).map(h => h.trim().replace(/"/g, ''));
      
      const colMap: any = {
        date: headers.findIndex(h => h.includes('data') || h.includes('date') || h.includes('dia')),
        desc: headers.findIndex(h => h.includes('desc') || h.includes('nome') || h.includes('item')),
        amount: headers.findIndex(h => h.includes('valor') || h.includes('amount') || h.includes('preço') || h.includes('total')),
        category: headers.findIndex(h => h.includes('cat') || h.includes('tipo')),
        type: headers.findIndex(h => h.includes('tipo') || h.includes('entr') || h.includes('sai'))
      };

      const newTransactions: Omit<Transaction, 'id'>[] = [];

      for (let i = 1; i < lines.length; i++) {
        if (!lines[i].trim()) continue;
        const cols = lines[i].split(/[;,]/).map(c => c.trim().replace(/"/g, ''));
        
        if (cols.length < 2) continue;

        let amount = 0;
        if (colMap.amount > -1) {
           const valStr = cols[colMap.amount].replace(/[^0-9,.-]/g, '').replace(',', '.');
           amount = parseFloat(valStr);
        }

        let date = new Date().toISOString().split('T')[0];
        if (colMap.date > -1 && cols[colMap.date]) {
           const dRaw = cols[colMap.date];
           if (dRaw.includes('/')) {
             const [d, m, y] = dRaw.split('/');
             date = `${y}-${m.padStart(2,'0')}-${d.padStart(2,'0')}`;
           } else {
             date = dRaw.split('T')[0];
           }
        }

        let type = TransactionType.EXPENSE;
        if (colMap.type > -1) {
           const tStr = cols[colMap.type].toLowerCase();
           if (tStr.includes('rec') || tStr.includes('in') || tStr.includes('cred')) type = TransactionType.INCOME;
        } else {
           if (amount > 0) type = TransactionType.INCOME; 
           if (amount < 0) {
             type = TransactionType.EXPENSE;
             amount = Math.abs(amount);
           }
        }

        if (!isNaN(amount)) {
            newTransactions.push({
                description: colMap.desc > -1 ? cols[colMap.desc] : 'Importado',
                amount: amount,
                type: type,
                category: colMap.category > -1 ? cols[colMap.category] : Category.OTHER,
                date: date,
                userId: currentUserId === 'all' ? 'all' : currentUserId,
                isCollective: currentUserId === 'all',
                source: 'manual'
            });
        }
      }

      setImportPreview(newTransactions);
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  const confirmImport = () => {
    if (importPreview) {
      importPreview.forEach(t => onAddTransaction(t));
      setImportPreview(null);
      alert(`${importPreview.length} registros importados com sucesso!`);
    }
  };

  const handleExport = () => {
    setShowExportConfirm(true);
  };

  const confirmExport = () => {
    const headers = ['Data', 'Descricao', 'Categoria', 'Valor', 'Tipo', 'Responsavel'];
    const rows = filteredTransactions.map(t => [
        t.date,
        `"${t.description}"`, 
        t.category,
        t.amount.toFixed(2).replace('.', ','),
        t.type === TransactionType.INCOME ? 'Receita' : 'Despesa',
        users.find(u => u.id === t.userId)?.name || 'Todos'
    ]);

    const csvContent = [
        headers.join(';'),
        ...rows.map(r => r.join(';'))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `finance_flow_export_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    setShowExportConfirm(false);
  };

  const filteredTransactions = useMemo(() => {
    // 1. Filtra por data
    let lista = transactions.filter(t => t.date >= startDate && t.date <= endDate);
    
    // 2. Filtra Ocultas do Global (Se não for especificamente "Auditoria" que quer ver tudo, mas aqui vamos respeitar a flag para consistência)
    lista = lista.filter(t => !t.excludeFromGlobal);

    // 3. Filtra por Usuário Selecionado (ou permissão)
    if (!canViewGroup && loggedInUser) {
        // Se não tem permissão de grupo, vê apenas seus e coletivos
        lista = lista.filter(t => t.userId === loggedInUser.id || t.userId === 'all' || t.isCollective);
    } else if (userFilter !== 'all') {
        // Se tem permissão e selecionou um filtro específico
        if (userFilter === 'collective') {
            lista = lista.filter(t => t.userId === 'all' || t.isCollective);
        } else {
            lista = lista.filter(t => t.userId === userFilter);
        }
    }

    // 4. Busca Textual
    if (searchTerm) {
        const s = searchTerm.toLowerCase();
        lista = lista.filter(t => {
            const user = users.find(u => u.id === t.userId);
            const dateObj = new Date(t.date + 'T12:00:00');
            const dia = dateObj.getDate().toString();
            const mesNome = meses[dateObj.getMonth()].toLowerCase();
            const ano = dateObj.getFullYear().toString();
            const dataFull = dateObj.toLocaleDateString('pt-BR');
            const valorStr = t.amount.toString();
            const categoriaStr = t.category.toString().toLowerCase();
            
            return (
              t.description.toLowerCase().includes(s) ||
              categoriaStr.includes(s) ||
              (user?.name || '').toLowerCase().includes(s) ||
              dia === s ||
              mesNome.includes(s) ||
              ano === s ||
              dataFull.includes(s) ||
              valorStr.includes(s)
            );
        });
    }

    return lista.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transactions, searchTerm, startDate, endDate, users, userFilter, canViewGroup, loggedInUser]);

  const totals = useMemo(() => {
    const income = filteredTransactions
      .filter(t => t.type === TransactionType.INCOME)
      .reduce((acc, t) => acc + t.amount, 0);
    const expense = filteredTransactions
      .filter(t => t.type === TransactionType.EXPENSE)
      .reduce((acc, t) => acc + t.amount, 0);
    return { income, expense, net: income - expense };
  }, [filteredTransactions]);

  const navigateSearch = (dir: 'next' | 'prev') => {
      if (filteredTransactions.length === 0) return;
      let newIdx = searchIndex;
      if (dir === 'next') newIdx = (searchIndex + 1) % filteredTransactions.length;
      else newIdx = (searchIndex - 1 + filteredTransactions.length) % filteredTransactions.length;
      setSearchIndex(newIdx);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let valor = parseFloat(dadosForm.amount);
    if (isNaN(valor)) return;

    const data = { 
        ...dadosForm, 
        amount: valor,
        isCollective: dadosForm.userId === 'all',
        userId: dadosForm.userId === 'all' ? (users.find(u => u.id !== 'all')?.id || 'all') : dadosForm.userId
    };

    if (editingId) {
      onUpdateTransaction({ ...data, id: editingId } as Transaction);
    } else {
      onAddTransaction(data as any);
    }
    setIsModalOpen(false);
    setEditingId(null);
  };

  const handleQuickVault = () => {
    if (!vaultAmount) return;
    const amount = parseFloat(vaultAmount);
    const goal = goals.find(g => g.id === selectedGoalId);
    if (goal) {
      onUpdateGoal({ ...goal, currentAmount: goal.currentAmount + amount });
      onAddTransaction({
        description: `Cofre: ${goal.name}`,
        amount: amount,
        type: TransactionType.EXPENSE,
        category: Category.SAVINGS,
        date: new Date().toISOString().split('T')[0],
        userId: currentUserId === 'all' ? (users.find(u => u.id !== 'all')?.id || 'all') : currentUserId
      });
      setVaultAmount('');
      setIsVaultOpen(false);
    }
  };

  const abrirModalNovo = (type: TransactionType) => {
      setEditingId(null);
      setDadosForm({
          description: '', amount: '', type: type, category: Category.OTHER,
          date: new Date().toISOString().split('T')[0],
          userId: currentUserId === 'all' ? 'all' : currentUserId,
          isCollective: currentUserId === 'all'
      });
      setIsModalOpen(true);
  };

  const handleDownloadElementAsImage = async (element: HTMLElement | null, fileName: string) => {
    if (!element) return;
    const html2canvasLib = (window as any).html2canvas;
    if (!html2canvasLib) return;
    
    try {
      const isDark = document.documentElement.classList.contains('dark');
      const canvas = await html2canvasLib(element, {
        backgroundColor: isDark ? '#0f172a' : '#ffffff',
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
            clonedDoc.querySelectorAll('[data-html2canvas-ignore="true"]').forEach((el: any) => {
                el.style.display = 'none';
            });
        }
      });
      const link = document.createElement('a');
      link.download = `${fileName}_${startDate}_a_${endDate}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (error) { console.error("Erro ao gerar imagem:", error); }
  };

  const clearFilters = () => {
      setSearchTerm('');
      setSearchIndex(0);
      setStartDate(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]);
      setEndDate(new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString().split('T')[0]);
      if (canViewGroup) setUserFilter('all');
  };

  return (
    <div className="space-y-8 animate-fade-in pb-24 relative pt-12">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6">
        <div className="flex items-center gap-4">
            <div>
                <div className="flex items-center gap-3 mb-2">
                    <div className="p-3 bg-slate-900 text-white rounded-2xl shadow-lg"><Wallet size={24} /></div>
                    <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tighter uppercase leading-none">Auditoria</h2>
                </div>
                <p className="text-slate-400 font-bold text-[10px] uppercase tracking-widest">Controle total do fluxo financeiro</p>
            </div>
            <button onClick={() => setShowMainGuide(true)} className="p-2 bg-blue-50 dark:bg-slate-800 text-blue-600 rounded-full hover:bg-blue-100 transition-colors self-start mt-2"><HelpCircle size={18}/></button>
        </div>
        
        <div className="flex flex-wrap gap-2 w-full lg:w-auto">
            <div className="flex bg-white dark:bg-slate-900 border-2 dark:border-slate-800 rounded-2xl p-1 shadow-sm transition-all">
                <button onClick={() => setShowValues(!showValues)} className="p-3 text-slate-300 hover:text-blue-500 transition-colors">
                    {showValues ? <EyeOff size={22}/> : <Eye size={22}/>}
                </button>
                <div className="w-px h-6 bg-slate-100 dark:bg-slate-800 self-center mx-1"></div>
                <button onClick={() => setIsVaultOpen(true)} title="Guardar no Cofre" className="p-3 text-slate-300 hover:text-emerald-500 transition-colors">
                    <PiggyBank size={22} />
                </button>
                <div className="w-px h-6 bg-slate-100 dark:bg-slate-800 self-center mx-1"></div>
                
                {hasButtonPerm && (
                    <button onClick={() => setIsRecurringModalOpen(true)} className="flex items-center gap-2 px-4 py-2 bg-indigo-50 dark:bg-slate-800 text-indigo-600 rounded-2xl font-black text-[10px] uppercase hover:bg-indigo-100 dark:hover:bg-slate-700 transition-all">
                        <Repeat size={16} /> Lançamentos Fixos
                    </button>
                )}
            </div>
            
            {hasButtonPerm && (
                <>
                    <button onClick={() => abrirModalNovo(TransactionType.INCOME)} className="flex-1 lg:flex-none bg-emerald-600 text-white px-8 py-4 rounded-2xl font-black flex items-center justify-center gap-3 shadow-xl uppercase text-xs">
                        <Plus size={20} /> Receita (+)
                    </button>
                    <button onClick={() => abrirModalNovo(TransactionType.EXPENSE)} className="flex-1 lg:flex-none bg-rose-600 text-white px-8 py-4 rounded-2xl font-black flex items-center justify-center gap-3 shadow-xl uppercase text-xs">
                        <Minus size={20} /> Despesa (-)
                    </button>
                </>
            )}
        </div>
      </div>

      <div className="flex flex-col xl:flex-row gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
            <div className="bg-white dark:bg-slate-900 p-2 px-3 rounded-xl border-2 dark:border-slate-800 flex items-center gap-2 shadow-sm w-40 sm:w-56 transition-all focus-within:border-blue-500 focus-within:w-64">
                <Search size={12} className="text-slate-300" />
                <input 
                    type="text" 
                    placeholder="LOCALIZAR..." 
                    value={searchTerm} 
                    onChange={e => { setSearchTerm(e.target.value); setSearchIndex(0); }} 
                    className="w-full bg-transparent font-black text-[9px] uppercase outline-none dark:text-white" 
                />
                {searchTerm && <button onClick={() => { setSearchTerm(''); setSearchIndex(0); }}><X size={12} className="text-slate-300 hover:text-rose-500"/></button>}
            </div>

            {/* FILTRO DE USUÁRIO (APENAS PARA QUEM TEM PERMISSÃO DE MARCADORES) */}
            {canViewGroup && hasMarkerPerm && (
                <div className="bg-white dark:bg-slate-900 p-2 px-3 rounded-xl border-2 dark:border-slate-800 flex items-center gap-2 shadow-sm w-40 sm:w-48 transition-all hover:border-indigo-500">
                    <Filter size={12} className="text-indigo-500" />
                    <select 
                        value={userFilter} 
                        onChange={e => setUserFilter(e.target.value)} 
                        className="w-full bg-transparent font-black text-[9px] uppercase outline-none dark:text-white cursor-pointer"
                    >
                        <option value="all">Todos Membros</option>
                        <option value="collective">Coletivos</option>
                        {users.filter(u => u.isDirector || u.isSupervisor || u.isGroupAssistant || u.isMember).map(u => (
                            <option key={u.id} value={u.id}>{u.name}</option>
                        ))}
                    </select>
                </div>
            )}

            <button onClick={clearFilters} title="Limpar Filtros" className="p-2 px-3 bg-slate-50 dark:bg-slate-800 border-2 dark:border-slate-700 rounded-xl text-slate-400 shadow-sm active:rotate-180 transition-all flex items-center gap-2 hover:bg-white dark:hover:bg-slate-700">
                <RefreshCw size={11} /><span className="text-[8px] font-black uppercase">Limpar</span>
            </button>

            <div className="flex items-center gap-2 ml-2 border-l pl-2 border-slate-200 dark:border-slate-700">
                <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept=".csv,.txt" className="hidden" />
                <button onClick={() => fileInputRef.current?.click()} className="p-2 bg-slate-50 dark:bg-slate-800 border-2 dark:border-slate-700 rounded-xl text-blue-600 shadow-sm hover:bg-blue-100 transition-all" title="Importar CSV/Excel"><Upload size={14}/></button>
                <button onClick={handleExport} className="p-2 bg-slate-50 dark:bg-slate-800 border-2 dark:border-slate-700 rounded-xl text-emerald-600 shadow-sm hover:bg-emerald-100 transition-all" title="Exportar CSV"><Download size={14}/></button>
            </div>

            {searchTerm && filteredTransactions.length > 0 && (
                <div className="px-3 py-2 bg-blue-50 dark:bg-blue-900/20 text-blue-600 rounded-xl flex items-center gap-3 animate-scale-in">
                    <span className="text-[8px] font-black uppercase">{searchIndex + 1} de {filteredTransactions.length} localizados</span>
                    <div className="flex gap-1">
                        <button onClick={() => navigateSearch('prev')} className="p-1 hover:bg-blue-100 rounded transition-colors"><ChevronUp size={12}/></button>
                        <button onClick={() => navigateSearch('next')} className="p-1 hover:bg-blue-100 rounded transition-colors"><ChevronDown size={12}/></button>
                    </div>
                </div>
            )}
        </div>
        
        <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center bg-white dark:bg-slate-900 px-1 py-1 rounded-2xl border-2 dark:border-slate-800 shadow-sm w-fit group hover:border-blue-500 transition-colors">
                <Calendar size={11} className="text-slate-300 mr-1 shrink-0" />
                <input 
                type="date" 
                value={startDate} 
                onChange={e => setStartDate(e.target.value)} 
                className="bg-transparent text-[7px] sm:text-[6px] font-black uppercase outline-none dark:text-white w-[118px]" 
                />
                <ArrowRight size={8} className="mx-0.5 text-slate-200 shrink-0" />
                <input 
                type="date" 
                value={endDate} 
                onChange={e => setEndDate(e.target.value)} 
                className="bg-transparent text-[7px] sm:text-[6px] font-black uppercase outline-none dark:text-white w-[118px]" 
                />
            </div>
        </div>
      </div>

      <div ref={listContainerRef} className="bg-white dark:bg-slate-900 rounded-[3rem] border-2 dark:border-slate-800 overflow-hidden shadow-2xl flex flex-col">
          <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-50 dark:bg-slate-800 text-[10px] font-black uppercase text-slate-400 border-b dark:border-slate-700">
                      <tr>
                          <th className="px-8 py-6">Data</th>
                          {hasMarkerPerm && <th className="px-8 py-6">Responsável</th>}
                          <th className="px-8 py-6">Descrição</th>
                          <th className="px-8 py-6 text-right">Valor</th>
                          <th className="px-8 py-6 text-center">Ações</th>
                      </tr>
                  </thead>
                  <tbody className="divide-y dark:divide-slate-800">
                      {filteredTransactions.map((t, idx) => {
                          const user = users.find(u => u.id === t.userId);
                          const isItemCollective = t.userId === 'all' || t.isCollective;
                          const isFocused = searchTerm && searchIndex === idx;
                          // Restaura lógica padrão: Botões sempre renderizados, se o usuário não tiver permissão, 
                          // a lógica interna de `canUserEdit` poderia desabilitar, mas o pedido foi para "retornar com os botões".
                          // Vamos simplificar para garantir visualização.

                          return (
                            <tr key={t.id} className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 group relative transition-all ${isFocused ? 'bg-blue-50/30 dark:bg-blue-900/20' : ''}`}>
                                <td className="px-8 py-4 text-xs font-bold text-slate-400 font-mono relative">
                                    {isFocused && <div className="absolute left-0 top-1 bottom-1 w-1 bg-blue-500 rounded-r-full shadow-[0_0_12px_rgba(59,130,246,0.8)] flex items-center"><MapPin size={8} className="text-white ml-0.5"/></div>}
                                    <HighlightedText text={new Date(t.date).toLocaleDateString('pt-BR')} highlight={searchTerm} />
                                    {t.source === 'recurring' && <span className="ml-2 text-[8px] bg-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded font-black uppercase">Fixo</span>}
                                </td>
                                {hasMarkerPerm && (
                                    <td className="px-8 py-4">
                                        {isItemCollective ? (
                                            <div className="flex items-center gap-2 text-blue-600"><Users size={14}/><span className="text-[9px] font-black uppercase">Todos Meio a Meio</span></div>
                                        ) : (
                                            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full" style={{backgroundColor: user?.color}}></div><span className="text-[9px] font-black uppercase"><HighlightedText text={user?.name || ''} highlight={searchTerm} /></span></div>
                                        )}
                                    </td>
                                )}
                                <td className="px-8 py-4 font-black text-xs uppercase dark:text-white">
                                    <HighlightedText text={t.description} highlight={searchTerm} />
                                    <br/>
                                    <span className="text-[7px] text-slate-300"><HighlightedText text={t.category} highlight={searchTerm} /></span>
                                </td>
                                <td className={`px-8 py-4 text-right font-black text-lg ${t.type === TransactionType.INCOME ? 'text-emerald-500' : 'text-rose-500'}`}>
                                    {t.type === TransactionType.INCOME ? '+' : '-'}{showValues ? <HighlightedText text={t.amount.toFixed(2)} highlight={searchTerm} /> : `${getCurrencySymbol()} •••••`}
                                </td>
                                <td className="px-8 py-4">
                                    <div className="flex justify-center gap-2">
                                        {deleteConfirmId === t.id ? (
                                            <div className="flex items-center gap-1">
                                                <button onClick={() => { onDeleteTransaction(t.id); setDeleteConfirmId(null); }} className="px-3 py-1.5 bg-rose-600 text-white rounded-lg text-[10px] font-black uppercase hover:bg-rose-700">Sim</button>
                                                <button onClick={() => setDeleteConfirmId(null)} className="px-3 py-1.5 bg-slate-200 text-slate-600 rounded-lg text-[10px] font-black uppercase hover:bg-slate-300">Não</button>
                                            </div>
                                        ) : (
                                            <div className="flex justify-center gap-2 transition-all">
                                                <button onClick={() => { setEditingId(t.id); setDadosForm({...t, amount: t.amount.toString()} as any); setIsModalOpen(true); }} className="p-2.5 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100"><Edit2 size={16}/></button>
                                                <button onClick={() => setDeleteConfirmId(t.id)} className="p-2.5 bg-rose-50 text-rose-500 rounded-xl hover:bg-rose-100"><Trash2 size={16}/></button>
                                            </div>
                                        )}
                                    </div>
                                </td>
                            </tr>
                          );
                      })}
                      {filteredTransactions.length === 0 && (
                        <tr>
                          <td colSpan={hasMarkerPerm ? 5 : 4} className="px-8 py-20 text-center text-slate-300 uppercase font-black tracking-widest text-xs">
                            Nenhum registro encontrado no período
                          </td>
                        </tr>
                      )}
                  </tbody>
              </table>
          </div>

          {hasCardPerm && (
              <div ref={footerRef} className="bg-slate-900 text-white p-8 flex flex-col md:flex-row justify-between items-center cursor-pointer hover:bg-black transition-all group overflow-hidden relative gap-4" onClick={() => handleDownloadElementAsImage(listContainerRef.current, 'relatorio_transacoes')}>
                  <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10"><Calculator size={100} /></div>
                  
                  <div className="flex flex-wrap justify-center md:justify-start gap-6 md:gap-10 relative z-10 w-full md:w-auto">
                      <div>
                          <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1 text-center md:text-left">Total Receitas</p>
                          <div className="flex items-center justify-center md:justify-start gap-2">
                            <ArrowUpRight size={20} className="text-emerald-500" />
                            <p className="text-2xl font-black text-emerald-400">{formatCurrency(totals.income)}</p>
                          </div>
                      </div>
                      <div className="w-px h-12 bg-slate-800 hidden md:block"></div>
                      <div>
                          <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1 text-center md:text-left">Total Despesas</p>
                          <div className="flex items-center justify-center md:justify-start gap-2">
                            <ArrowDownRight size={20} className="text-rose-500" />
                            <p className="text-2xl font-black text-rose-400">-{formatCurrency(totals.expense)}</p>
                          </div>
                      </div>
                      <div className="w-px h-12 bg-slate-800 hidden md:block"></div>
                      <div>
                          <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1 text-center md:text-left">Registros</p>
                          <p className="text-2xl font-black text-blue-400 text-center md:text-left">{filteredTransactions.length}</p>
                      </div>
                  </div>

                  <div className="flex items-center justify-between md:justify-end gap-6 mt-4 md:mt-0 relative z-10 w-full md:w-auto">
                      <div className="text-right flex-1 md:flex-none">
                          <p className="text-[10px] font-black uppercase text-blue-500 tracking-[0.2em] mb-1">Saldo Líquido Período</p>
                          <p className={`text-3xl font-black tracking-tighter ${totals.net >= 0 ? 'text-white' : 'text-rose-500'}`}>
                            {formatCurrency(totals.net)}
                          </p>
                      </div>
                      <button onClick={(e) => { e.stopPropagation(); handleDownloadElementAsImage(listContainerRef.current, 'relatorio_transacoes'); }} className="p-4 bg-white/10 rounded-2xl hover:bg-white/20 transition-all group-active:scale-95 shadow-lg border border-white/5" data-html2canvas-ignore="true">
                          <Download size={24} className="text-blue-400" />
                      </button>
                  </div>
              </div>
          )}
      </div>

      {isVaultOpen && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
              <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setIsVaultOpen(false)}></div>
              <div className="bg-white dark:bg-slate-900 rounded-[3rem] w-full max-w-sm p-8 relative z-10 shadow-2xl border-4 dark:border-slate-800 animate-scale-in">
                  <div className="flex justify-between items-center mb-6">
                      <div className="flex items-center gap-3">
                          <div className="p-2.5 bg-emerald-600 text-white rounded-2xl shadow-lg"><PiggyBank size={24} /></div>
                          <h3 className="text-xl font-black uppercase tracking-tighter">Guardar Valor</h3>
                      </div>
                      <button onClick={() => setIsVaultOpen(false)} className="p-2 text-slate-300 hover:text-rose-500"><X size={24} /></button>
                  </div>
                  <div className="space-y-6">
                      <div className="space-y-2">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">Escolha o Cofre</label>
                          <select value={selectedGoalId} onChange={e => setSelectedGoalId(e.target.value)} className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-black uppercase text-xs outline-none border-none focus:ring-2 focus:ring-emerald-500 appearance-none">
                              {goals.map(g => (
                                  <option key={g.id} value={g.id}>{g.icon || '🎯'} {g.name}</option>
                              ))}
                          </select>
                      </div>
                      <div className="space-y-2 text-center">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Quanto deseja guardar?</label>
                          <div className="relative">
                            <span className="absolute left-6 top-1/2 -translate-y-1/2 font-black text-slate-300 text-2xl">{getCurrencySymbol()}</span>
                            <input type="number" autoFocus value={vaultAmount} onChange={e => setVaultAmount(e.target.value)} placeholder="0.00" className="w-full pl-12 pr-6 py-6 bg-slate-50 dark:bg-slate-800 rounded-[2rem] font-black text-4xl text-emerald-600 border-none outline-none text-center shadow-inner" />
                          </div>
                      </div>
                      <button onClick={handleQuickVault} className="w-full py-5 bg-emerald-600 text-white rounded-3xl font-black uppercase text-xs tracking-widest shadow-xl hover:bg-emerald-700 active:scale-95 transition-all flex items-center justify-center gap-3">
                          Confirmar Depósito <Check size={18} />
                      </button>
                  </div>
              </div>
          </div>
      )}

      {/* MODAL GESTÃO DE RECORRÊNCIA e MODAL IMPORT/EXPORT/GUIDE - MANTIDOS IGUAIS AO ORIGINAL */}
      {/* ... (mantido igual por brevidade, já que não houve alteração lógica solicitada nestes modais) ... */}
      {isRecurringModalOpen && (
          <div className="fixed inset-0 z-[160] flex items-center justify-center p-2 sm:p-4">
              <div className="fixed inset-0 bg-slate-950/95 backdrop-blur-xl" onClick={() => setIsRecurringModalOpen(false)}></div>
              <div className="bg-white dark:bg-slate-900 rounded-[3rem] w-full max-w-7xl p-6 sm:p-10 relative z-10 shadow-2xl border-4 dark:border-slate-800 flex flex-col max-h-[95vh] animate-scale-in">
                  <div className="flex justify-between items-center mb-4 border-b dark:border-slate-800 pb-4">
                      <div className="flex items-center gap-4">
                          <div className="p-4 bg-indigo-600 text-white rounded-3xl shadow-xl"><Repeat size={32} /></div>
                          <div>
                              <h3 className="text-xl sm:text-3xl font-black uppercase tracking-tighter text-slate-900 dark:text-white">Lançamentos Fixos</h3>
                              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Configure suas receitas e despesas automáticas</p>
                          </div>
                      </div>
                      <button onClick={() => setIsRecurringModalOpen(false)} className="p-3 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-2xl transition-all"><X size={28} /></button>
                  </div>

                  <div className="mb-6 flex justify-end">
                      <button 
                        onClick={() => setShowGuide(!showGuide)}
                        className={`p-2 rounded-xl transition-all ${showGuide ? 'bg-blue-100 text-blue-600' : 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-blue-500'}`}
                        title="Como usar?"
                      >
                          <HelpCircle size={20} />
                      </button>

                      {showGuide && (
                          <div className="absolute top-24 right-10 z-20 w-64 p-4 bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-blue-100 dark:border-slate-700 animate-fade-in-up text-[10px] text-slate-600 dark:text-slate-300 font-medium">
                              <div className="flex justify-between items-center mb-2 pb-2 border-b border-slate-100 dark:border-slate-700">
                                  <span className="font-black uppercase text-indigo-600 dark:text-indigo-400">Ajuda Rápida</span>
                                  <button onClick={() => setShowGuide(false)} className="text-slate-400 hover:text-rose-500 transition-colors"><X size={14}/></button>
                              </div>
                              <p className="mb-2"><strong>1.</strong> Escolha Receita ou Despesa.</p>
                              <p className="mb-2"><strong>2.</strong> Preencha valor e descrição.</p>
                              <p className="mb-2"><strong>3.</strong> Defina a frequência (Mensal, etc).</p>
                              <p className="mb-2"><strong>4.</strong> Escolha o dia do vencimento.</p>
                              <p>O sistema lançará automaticamente na data!</p>
                          </div>
                      )}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 flex-1 overflow-y-auto lg:overflow-hidden custom-scrollbar">
                      <div className="bg-slate-50 dark:bg-slate-800/30 p-6 sm:p-8 rounded-[2.5rem] border-2 dark:border-slate-800 flex flex-col lg:h-full lg:max-h-[60vh] lg:overflow-hidden h-auto shrink-0">
                          <h4 className="text-xs font-black uppercase tracking-widest mb-6 flex items-center gap-2 text-indigo-500 border-b dark:border-slate-700 pb-2 flex-shrink-0"><Clock size={16}/> {editingRule ? 'Editar Regra' : 'Criar Nova Regra'}</h4>
                          
                          <div className="space-y-5 lg:flex-1 lg:overflow-y-auto pr-2 custom-scrollbar">
                              <div className="flex bg-white dark:bg-slate-900 p-1.5 rounded-2xl shadow-sm border dark:border-slate-700">
                                  <button onClick={() => setRuleForm({...ruleForm, type: TransactionType.INCOME})} className={`flex-1 py-3 rounded-xl font-black text-[10px] uppercase transition-all flex items-center justify-center gap-2 ${ruleForm.type === TransactionType.INCOME ? 'bg-emerald-500 text-white shadow-md' : 'text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'}`}><ArrowUpRight size={14}/> Receita</button>
                                  <button onClick={() => setRuleForm({...ruleForm, type: TransactionType.EXPENSE})} className={`flex-1 py-3 rounded-xl font-black text-[10px] uppercase transition-all flex items-center justify-center gap-2 ${ruleForm.type === TransactionType.EXPENSE ? 'bg-rose-500 text-white shadow-md' : 'text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'}`}><ArrowDownRight size={14}/> Despesa</button>
                              </div>
                              
                              <div className="space-y-1.5">
                                  <label className="text-[9px] font-black text-slate-400 uppercase ml-2 tracking-widest">O que é?</label>
                                  <input type="text" placeholder="Ex: Salário, Aluguel" value={ruleForm.description} onChange={e => setRuleForm({...ruleForm, description: e.target.value})} className="w-full p-4 bg-white dark:bg-slate-900 rounded-2xl font-black dark:text-white border-none outline-none focus:ring-2 focus:ring-indigo-500 text-sm uppercase transition-all shadow-sm" />
                              </div>

                              <div className="space-y-1.5">
                                  <label className="text-[9px] font-black text-slate-400 uppercase ml-2 tracking-widest">Qual valor?</label>
                                  <div className="relative group">
                                      <span className="absolute left-5 top-1/2 -translate-y-1/2 font-black text-slate-300 text-xl group-focus-within:text-indigo-500 transition-colors">{getCurrencySymbol()}</span>
                                      <input type="number" placeholder="0.00" value={ruleForm.amount} onChange={e => setRuleForm({...ruleForm, amount: parseFloat(e.target.value)})} className="w-full pl-10 pr-6 py-4 bg-white dark:bg-slate-900 rounded-2xl font-black text-2xl text-indigo-600 border-none outline-none focus:ring-2 focus:ring-indigo-500 transition-all shadow-sm" />
                                  </div>
                              </div>

                              <div className="grid grid-cols-2 gap-4">
                                  <div className="space-y-1.5">
                                      <label className="text-[9px] font-black text-slate-400 uppercase ml-2 tracking-widest">Frequência</label>
                                      <select value={ruleForm.frequency} onChange={e => setRuleForm({...ruleForm, frequency: e.target.value as any})} className="w-full p-4 bg-white dark:bg-slate-900 rounded-2xl font-bold text-[10px] uppercase outline-none dark:text-white appearance-none cursor-pointer shadow-sm">
                                          <option value="monthly">Mensal</option>
                                          <option value="weekly">Semanal</option>
                                          <option value="yearly">Anual</option>
                                      </select>
                                  </div>
                                  <div className="space-y-1.5">
                                      <label className="text-[9px] font-black text-slate-400 uppercase ml-2 tracking-widest">Dia</label>
                                      <input type="number" min="1" max="31" value={ruleForm.day} onChange={e => setRuleForm({...ruleForm, day: parseInt(e.target.value)})} className="w-full p-4 bg-white dark:bg-slate-900 rounded-2xl font-black text-center outline-none dark:text-white shadow-sm" placeholder="Dia" />
                                  </div>
                              </div>

                              {hasMarkerPerm && (
                                  <div className="space-y-1.5">
                                      <label className="text-[9px] font-black text-slate-400 uppercase ml-2 tracking-widest">Quem paga/recebe?</label>
                                      <div className="flex gap-2 flex-wrap bg-white dark:bg-slate-900 p-2 rounded-2xl shadow-sm">
                                          {users.map(u => {
                                              if (u.isGroupAssistant) return null; 
                                              if (shouldHideAdminInLists && (u.id === 'admin_master' || u.isAdmin)) return null; 
                                              return (
                                                  <button key={u.id} onClick={() => setRuleForm({...ruleForm, userId: u.id, isCollective: false})} className={`flex-1 py-2.5 rounded-xl text-[9px] font-black uppercase transition-all ${ruleForm.userId === u.id ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}>
                                                      {u.name.split(' ')[0]}
                                                  </button>
                                              );
                                          })}
                                          <button onClick={() => setRuleForm({...ruleForm, userId: 'all', isCollective: true})} className={`flex-1 py-2.5 rounded-xl text-[9px] font-black uppercase transition-all ${ruleForm.userId === 'all' ? 'bg-amber-50 dark:bg-amber-900/30 text-amber-600' : 'text-slate-400 hover:text-slate-600'}`}>Todos Meio a Meio</button>
                                      </div>
                                  </div>
                              )}

                              <div className="space-y-1.5">
                                  <label className="text-[9px] font-black text-slate-400 uppercase ml-2 tracking-widest">Categoria</label>
                                  <select value={ruleForm.category} onChange={e => setRuleForm({...ruleForm, category: e.target.value})} className="w-full p-4 bg-white dark:bg-slate-900 rounded-2xl font-bold text-[10px] uppercase outline-none dark:text-white shadow-sm appearance-none">
                                      {Object.values(Category).map(cat => <option key={cat} value={cat}>{cat}</option>)}
                                  </select>
                              </div>
                          </div>

                          <div className="pt-4 mt-4 border-t dark:border-slate-800 space-y-2 flex-shrink-0">
                              <button onClick={handleSaveRule} className="w-full py-4 bg-slate-900 dark:bg-blue-600 text-white rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] shadow-xl hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2">
                                  <Save size={16} /> {editingRule ? 'Salvar Alterações' : 'Salvar Automação'}
                              </button>
                              {editingRule && <button onClick={() => { setEditingRule(null); setRuleForm({description: '', amount: 0, type: TransactionType.EXPENSE, category: Category.UTILITIES, userId: 'all', frequency: 'monthly', day: 5, active: true}); }} className="w-full py-3 bg-white dark:bg-slate-900 text-slate-400 rounded-2xl font-black uppercase text-[9px] tracking-widest border-2 border-slate-100 dark:border-slate-700 hover:text-rose-500 hover:border-rose-200">Cancelar Edição</button>}
                          </div>
                      </div>

                      <div className="lg:col-span-2 flex flex-col lg:h-full lg:overflow-hidden lg:max-h-[60vh] h-auto min-h-[300px]">
                          <h4 className="text-xs font-black uppercase tracking-widest mb-4 flex items-center gap-2 text-slate-400 flex-shrink-0"><Repeat size={16}/> Regras Ativas ({recurringRules.length})</h4>
                          
                          <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
                              {recurringRules.length === 0 ? (
                                  <div className="h-full flex flex-col items-center justify-center text-slate-300 gap-6 min-h-[300px] border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-[2.5rem]">
                                      <div className="p-6 bg-slate-50 dark:bg-slate-800 rounded-full"><ShieldCheck size={40} className="opacity-20"/></div>
                                      <p className="text-[10px] font-black uppercase tracking-[0.2em]">Nenhuma regra configurada</p>
                                  </div>
                              ) : (
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4">
                                      {recurringRules.map(rule => (
                                          <div key={rule.id} className={`relative p-6 rounded-[2rem] border-2 transition-all flex flex-col justify-between group ${rule.active ? 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 hover:border-indigo-500 shadow-sm' : 'bg-slate-50 dark:bg-slate-800/50 border-transparent opacity-60 grayscale'}`}>
                                              <div>
                                                  <div className="flex justify-between items-start mb-4">
                                                      <span className={`text-[8px] font-black uppercase px-2 py-1 rounded-lg ${rule.type === TransactionType.INCOME ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>{rule.type === TransactionType.INCOME ? 'Receita' : 'Despesa'}</span>
                                                      <div className="flex items-center gap-1">
                                                          <button onClick={() => { setEditingRule(rule); setRuleForm(rule); }} className="p-2 bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-blue-600 rounded-xl transition-all"><Edit2 size={14}/></button>
                                                          <button onClick={() => handleDeleteRule(rule.id)} className="p-2 bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-rose-600 rounded-xl transition-all"><Trash2 size={14}/></button>
                                                      </div>
                                                  </div>

                                                  <h5 className="font-black text-sm uppercase dark:text-white leading-tight mb-1 truncate" title={rule.description}>{rule.description}</h5>
                                                  <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wide">{rule.category}</p>
                                              </div>
                                              
                                              <div className="mt-6 flex justify-between items-end border-t dark:border-slate-800 pt-4">
                                                  <div>
                                                      <div className="flex items-center gap-1 text-[8px] font-black text-indigo-500 uppercase tracking-widest mb-1">
                                                          <CalendarClock size={10}/> {rule.frequency === 'monthly' ? `Dia ${rule.day}` : rule.frequency === 'weekly' ? `Semanal` : `Anual`}
                                                      </div>
                                                      <p className={`text-2xl font-black tracking-tighter ${rule.type === TransactionType.INCOME ? 'text-emerald-500' : 'text-rose-500'}`}>{formatCurrency(rule.amount)}</p>
                                                  </div>
                                                  <button onClick={() => toggleRuleActive(rule.id)} title={rule.active ? "Desativar" : "Ativar"} className={`p-3 rounded-xl transition-all shadow-sm ${rule.active ? 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100' : 'bg-slate-200 text-slate-500'}`}>
                                                      <Power size={18}/>
                                                  </button>
                                              </div>
                                          </div>
                                      ))}
                                  </div>
                              )}
                          </div>
                      </div>
                  </div>
              </div>
          </div>
      )}

      {/* CONFIRMAÇÃO DE IMPORTAÇÃO/EXPORTAÇÃO E GUIA DE USO */}
      {importPreview && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-sm" onClick={() => setImportPreview(null)}></div>
          <div className="bg-white dark:bg-slate-900 rounded-[3rem] w-full max-w-lg p-10 relative z-10 shadow-2xl border-4 dark:border-slate-800 animate-scale-in">
             <div className="text-center mb-6">
               <div className="mx-auto w-20 h-20 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mb-4"><FileSpreadsheet size={40}/></div>
               <h3 className="text-2xl font-black uppercase dark:text-white">Confirmar Importação?</h3>
               <p className="text-sm text-slate-500 mt-2 font-bold uppercase">{importPreview.length} registros encontrados no arquivo.</p>
             </div>
             <div className="flex gap-3">
               <button onClick={confirmImport} className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-black uppercase text-xs shadow-lg hover:bg-blue-700">Sim, Importar</button>
               <button onClick={() => setImportPreview(null)} className="flex-1 py-4 bg-slate-100 text-slate-500 rounded-2xl font-black uppercase text-xs hover:bg-slate-200">Cancelar</button>
             </div>
          </div>
        </div>
      )}

      {showExportConfirm && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-sm" onClick={() => setShowExportConfirm(false)}></div>
          <div className="bg-white dark:bg-slate-900 rounded-[3rem] w-full max-w-lg p-10 relative z-10 shadow-2xl border-4 dark:border-slate-800 animate-scale-in">
             <div className="text-center mb-6">
               <div className="mx-auto w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-4"><Download size={40}/></div>
               <h3 className="text-2xl font-black uppercase dark:text-white">Exportar Dados?</h3>
               <p className="text-sm text-slate-500 mt-2 font-bold uppercase">Gerar planilha CSV com os dados filtrados?</p>
             </div>
             <div className="flex gap-3">
               <button onClick={confirmExport} className="flex-1 py-4 bg-emerald-600 text-white rounded-2xl font-black uppercase text-xs shadow-lg hover:bg-emerald-700">Confirmar Download</button>
               <button onClick={() => setShowExportConfirm(false)} className="flex-1 py-4 bg-slate-100 text-slate-500 rounded-2xl font-black uppercase text-xs hover:bg-slate-200">Cancelar</button>
             </div>
          </div>
        </div>
      )}

      {showMainGuide && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-sm" onClick={() => setShowMainGuide(false)}></div>
          <div className="bg-white dark:bg-slate-900 rounded-[3rem] w-full max-w-lg p-8 relative z-10 shadow-2xl border-4 dark:border-slate-800 animate-scale-in">
             <div className="flex justify-between items-center mb-6">
               <div className="flex items-center gap-3">
                 <div className="p-3 bg-blue-100 text-blue-600 rounded-xl"><Info size={24}/></div>
                 <h3 className="text-xl font-black uppercase dark:text-white">Como usar Transações</h3>
               </div>
               <button onClick={() => setShowMainGuide(false)} className="p-2 text-slate-300 hover:text-rose-500"><X size={24}/></button>
             </div>
             <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
               <p><strong className="text-blue-600 uppercase text-xs">1. Botões Superiores:</strong> Use Receita (+) para dinheiro que entra e Despesa (-) para dinheiro que sai.</p>
               <p><strong className="text-blue-600 uppercase text-xs">2. Filtros:</strong> Use a lupa para buscar por nome ou valor e o calendário para mudar as datas.</p>
               <p><strong className="text-blue-600 uppercase text-xs">3. Cofre:</strong> O ícone de porquinho serve para guardar dinheiro em uma meta específica.</p>
               <p><strong className="text-blue-600 uppercase text-xs">4. Recorrência:</strong> O botão "Lançamentos Fixos" cria contas que se repetem todo mês automaticamente (ex: Aluguel).</p>
               <p><strong className="text-blue-600 uppercase text-xs">5. Importar/Exportar:</strong> Use os ícones na barra de filtro para trazer dados de planilhas ou baixar seus dados.</p>
             </div>
             <button onClick={() => setShowMainGuide(false)} className="w-full mt-8 py-4 bg-slate-900 text-white rounded-2xl font-black uppercase text-xs hover:bg-black">Entendi</button>
          </div>
        </div>
      )}

      {isModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
              <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md" onClick={() => setIsModalOpen(false)}></div>
              <div className="bg-white dark:bg-slate-900 rounded-[3rem] w-full max-w-lg p-10 relative z-10 shadow-2xl border-4 dark:border-slate-800 animate-scale-in">
                  <div className="flex justify-between items-center mb-8">
                      <h3 className="text-3xl font-black uppercase tracking-tighter">{editingId ? 'Editar' : 'Novo'} Lançamento</h3>
                      <button onClick={() => setIsModalOpen(false)} className="p-2 text-slate-300 hover:text-rose-500 transition-all">
                        <X size={28} />
                      </button>
                  </div>
                  <form onSubmit={handleSubmit} className="space-y-6">
                      <div className="flex bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl">
                          <button type="button" onClick={() => setDadosForm({...dadosForm, type: TransactionType.INCOME})} className={`flex-1 py-3 rounded-xl font-black text-[10px] uppercase transition-all ${dadosForm.type === TransactionType.INCOME ? 'bg-emerald-500 text-white shadow-lg' : 'text-slate-400'}`}>Receita (+)</button>
                          <button type="button" onClick={() => setDadosForm({...dadosForm, type: TransactionType.EXPENSE})} className={`flex-1 py-3 rounded-xl font-black text-[10px] uppercase transition-all ${dadosForm.type === TransactionType.EXPENSE ? 'bg-rose-500 text-white shadow-lg' : 'text-slate-400'}`}>Despesa (-)</button>
                      </div>

                      {hasMarkerPerm && (
                          <div className="space-y-2">
                            <label className="text-[9px] font-black text-slate-400 uppercase px-2 tracking-widest text-center block">Responsável pelo Lançamento</label>
                            <div className="grid grid-cols-3 gap-2">
                                {users.filter(u => u.id !== 'all').map(u => {
                                    if (u.isGroupAssistant) return null; 
                                    if (shouldHideAdminInLists && (u.id === 'admin_master' || u.isAdmin)) return null; 
                                    return (
                                        <button key={u.id} type="button" onClick={() => setDadosForm({...dadosForm, userId: u.id, isCollective: false})} className={`py-3 rounded-2xl border-2 font-black text-[9px] uppercase transition-all ${dadosForm.userId === u.id ? 'border-blue-500 bg-blue-50 text-blue-600' : 'border-slate-100 dark:border-slate-800 text-slate-400'}`}>
                                            {u.name.split(' ')[0]}
                                        </button>
                                    );
                                })}
                                <button type="button" onClick={() => setDadosForm({...dadosForm, userId: 'all', isCollective: true})} className={`py-3 rounded-2xl border-2 font-black text-[9px] uppercase transition-all ${dadosForm.userId === 'all' ? 'border-amber-500 bg-amber-50 text-amber-700' : 'border-slate-100 dark:border-slate-800 text-slate-400'}`}>
                                    Todos Meio a Meio
                                </button>
                            </div>
                          </div>
                      )}

                      <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-1">
                              <label className="text-[9px] font-black text-slate-400 uppercase px-2">Data</label>
                              <input type="date" required value={dadosForm.date} onChange={e => setDadosForm({...dadosForm, date: e.target.value})} className="w-full px-2 py-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold dark:text-white border-none outline-none focus:ring-2 focus:ring-blue-500 text-xs sm:text-sm text-center uppercase" />
                          </div>
                          <div className="space-y-1">
                              <label className="text-[9px] font-black text-slate-400 uppercase px-2">Categoria</label>
                              <select value={dadosForm.category} onChange={e => setDadosForm({...dadosForm, category: e.target.value})} className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold dark:text-white border-none outline-none focus:ring-2 focus:ring-blue-500 appearance-none uppercase text-[10px]">
                                  {Object.values(Category).map(cat => <option key={cat} value={cat}>{cat}</option>)}
                              </select>
                          </div>
                      </div>

                      <div className="space-y-1">
                          <label className="text-[9px] font-black text-slate-400 uppercase px-2">Descrição</label>
                          <input type="text" required value={dadosForm.description} onChange={e => setDadosForm({...dadosForm, description: e.target.value})} className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold dark:text-white border-none outline-none focus:ring-2 focus:ring-blue-500 uppercase" />
                      </div>

                      <div className="relative">
                        <span className="absolute left-6 top-1/2 -translate-y-1/2 font-black text-slate-300 text-2xl">{getCurrencySymbol()}</span>
                        <input type="number" step="0.01" required placeholder="0.00" value={dadosForm.amount} onChange={e => setDadosForm({...dadosForm, amount: e.target.value})} className="w-full pl-16 pr-4 py-6 bg-slate-50 dark:bg-slate-800 rounded-[2rem] font-black text-4xl text-blue-600 border-none outline-none text-center" />
                      </div>
                      
                      <button type="submit" className="w-full py-5 bg-slate-900 dark:bg-blue-600 text-white rounded-3xl font-black uppercase tracking-widest shadow-2xl hover:bg-black dark:hover:bg-blue-700 transition-all flex items-center justify-center gap-3">
                          {editingId ? 'Atualizar Registro' : 'Confirmar Lançamento'} <ArrowRight size={20} />
                      </button>
                  </form>
              </div>
          </div>
      )}
    </div>
  );
};

export default Transactions;
