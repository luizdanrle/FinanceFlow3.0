
import React, { useState, useMemo, useRef } from 'react';
import { Transaction, TransactionType, Category, UserProfile } from '../types';
import { 
  ArrowUpCircle, ArrowDownCircle, Filter, Calendar, Search, TrendingUp, TrendingDown, 
  DollarSign, Users, User, Share2, X, Download, PieChart as PieIcon, List as ListIcon, 
  Table as TableIcon, Activity, BarChart3, Layout, Check, ArrowLeft, Receipt, Calculator, ArrowUpRight, ArrowDownRight,
  Upload, FileSpreadsheet, RefreshCw, HelpCircle, Info, ChevronUp, ChevronDown
} from 'lucide-react';
import { 
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend, 
  BarChart, Bar, XAxis, YAxis, CartesianGrid 
} from 'recharts';

interface FinancialFlowProps {
  transactions: Transaction[];
  users: UserProfile[];
}

type ModalViewMode = 'detailed' | 'table' | 'pie' | 'bar';

const FinancialFlow: React.FC<FinancialFlowProps> = ({ transactions, users }) => {
  const [viewMode, setViewMode] = useState<'all' | 'income' | 'expense'>('all');
  const [period, setPeriod] = useState<'monthly' | 'yearly'>('monthly');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 7));
  const [userFilter, setUserFilter] = useState<string>('all');
  const [showMainGuide, setShowMainGuide] = useState(false);
  const [showExportConfirm, setShowExportConfirm] = useState(false);

  // Identificar usuário logado para lógica de grupo
  const loggedInUser = useMemo(() => {
      const session = localStorage.getItem('finance_flow_session');
      return session ? JSON.parse(session) : null;
  }, []);

  const [subReport, setSubReport] = useState<{
    isOpen: boolean;
    title: string;
    type: 'income' | 'expense' | 'net';
    data: any[];
    total: number;
    colorClass: string;
    viewMode: ModalViewMode;
  } | null>(null);

  const subReportRef = useRef<HTMLDivElement>(null);
  const listContainerRef = useRef<HTMLDivElement>(null);

  const formatCurrency = (val: number) => val.toLocaleString('pt-BR', { style: 'currency', currency: 'EUR' });

  const handleDownloadElementAsImage = async (element: HTMLElement | null, fileName: string) => {
    if (!element) return;
    const html2canvasLib = (window as any).html2canvas;
    if (!html2canvasLib) return;
    try {
      const isDark = document.documentElement.classList.contains('dark');
      const canvas = await html2canvasLib(element, { backgroundColor: isDark ? '#0f172a' : '#ffffff', scale: 2, useCORS: true, windowWidth: 1600, onclone: (clonedDoc: Document) => { const scrollables = clonedDoc.querySelectorAll('.overflow-y-auto, .overflow-hidden, .max-h-\\[85vh\\], .overflow-x-auto'); scrollables.forEach((el: any) => { el.style.overflow = 'visible'; el.style.height = 'auto'; el.style.maxHeight = 'none'; el.style.width = 'auto'; }); clonedDoc.querySelectorAll('[data-html2canvas-ignore="true"]').forEach((el: any) => { el.style.display = 'none'; }); } });
      const link = document.createElement('a'); link.download = `${fileName}_${selectedDate}.png`; link.href = canvas.toDataURL('image/png'); link.click();
    } catch (error) { console.error("Erro ao gerar imagem:", error); }
  };

  const baseFilteredData = useMemo(() => {
    // FILTER: Exclui transações marcadas como excludeFromGlobal
    const validTransactions = transactions.filter(t => !t.excludeFromGlobal);

    return validTransactions.filter(t => {
      const isPeriodMatch = period === 'monthly' ? t.date.startsWith(selectedDate) :
                           period === 'yearly' ? t.date.startsWith(selectedDate.slice(0, 4)) : true;
      
      const isTypeMatch = viewMode === 'all' || t.type === viewMode;
      return isPeriodMatch && isTypeMatch;
    });
  }, [transactions, viewMode, period, selectedDate]);

  const globalStats = useMemo(() => {
    // Se for membro de grupo, o global deve ser a soma de TODOS os membros do grupo.
    let data = baseFilteredData;
    
    if (loggedInUser?.groupId && !loggedInUser.isAdmin) {
        const groupIds = users.filter(u => u.groupId === loggedInUser.groupId).map(u => u.id);
        data = baseFilteredData.filter(t => groupIds.includes(t.userId) || t.userId === 'all' || t.isCollective);
    }

    const incomeTrans = data.filter(t => t.type === TransactionType.INCOME);
    const expenseTrans = data.filter(t => t.type === TransactionType.EXPENSE);
    const income = incomeTrans.reduce((acc, t) => acc + t.amount, 0);
    const expense = expenseTrans.reduce((acc, t) => acc + t.amount, 0);
    return { income, expense, net: income - expense, incomeTrans, expenseTrans, allTrans: data };
  }, [baseFilteredData, loggedInUser, users]);

  const userStats = useMemo(() => {
    // FILTRAGEM: Remove Diretor e Supervisor. Mantém apenas Chefe (GroupAssistant) e Membros.
    let targetUsers = users.filter(u => u.isGroupAssistant || u.isMember);
    
    // Se logado tiver grupo, mostra APENAS membros do mesmo grupo (incluindo a si mesmo e aos outros)
    if (loggedInUser?.groupId && !loggedInUser.isAdmin) {
        targetUsers = targetUsers.filter(u => u.groupId === loggedInUser.groupId);
    }

    return targetUsers.map(user => {
      // Cálculo Individual para cada card
      const myTrans = baseFilteredData.filter(t => 
          t.userId === user.id || 
          (t.userId === 'all' && user.groupId === loggedInUser?.groupId) || 
          (t.isCollective && user.groupId === loggedInUser?.groupId)
      );

      let inc = 0;
      let exp = 0;
      const processedTrans: any[] = [];

      myTrans.forEach(t => {
          const isItemCollective = t.userId === 'all' || t.isCollective;
          let amount = t.amount;

          // Divide por 2 se for coletivo para visualização individual
          if (isItemCollective) {
              amount = t.amount / 2;
          }

          if (t.type === TransactionType.INCOME) inc += amount;
          else exp += amount;

          processedTrans.push({ ...t, amount, originalAmount: t.amount, isShared: isItemCollective });
      });

      // Lógica de renomeação do card do Chefe e subtítulos
      let label = user.name;
      let subTitle = 'Cálculo Individual (Membro)';

      if (user.isGroupAssistant) {
          label = "Membros Consolidados Somados";
          // Mantendo subtítulo consistente, ou se preferir indicar a consolidação:
          subTitle = "Soma Total do Grupo"; 
      }

      return {
          ...user,
          income: inc,
          expense: exp,
          net: inc - exp,
          transactions: processedTrans,
          label,
          subTitle
      };
    });
  }, [baseFilteredData, users, loggedInUser]);

  const tableData = useMemo(() => {
    const filtered = baseFilteredData.filter(t => {
        if (userFilter === 'all') return true;
        if (userFilter === 'collective') return t.userId === 'collective' || t.isCollective || t.userId === 'all';
        
        const selectedUser = users.find(u => u.id === userFilter);
        
        // Se for Alta Hierarquia OU tiver permissão de grupo, mostra tudo do grupo
        if ((selectedUser?.isDirector || selectedUser?.isSupervisor || selectedUser?.isGroupAssistant || selectedUser?.canViewGroupData) && selectedUser.groupId) {
             const groupUserIds = users.filter(sub => sub.groupId === selectedUser.groupId).map(sub => sub.id);
             return (t.userId === 'all' || t.isCollective) || groupUserIds.includes(t.userId);
        }

        if (selectedUser?.isMember) {
             // Membros veem seus dados. Se tiver no mesmo grupo do logado, OK.
             return t.userId === userFilter || t.userId === 'all' || t.isCollective;
        }

        return t.userId === userFilter;
    });

    return filtered.map(t => {
        let effectiveAmount = t.amount;
        const selectedUser = users.find(u => u.id === userFilter);
        
        // Se for membro vendo coletivo, aplica 50%
        if (selectedUser?.isMember && !selectedUser.canViewGroupData && (t.isCollective || t.userId === 'all')) {
            effectiveAmount = t.amount / 2;
        }
        
        return {
            ...t,
            effectiveAmount
        };
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  }, [baseFilteredData, userFilter, users]);

  const tableTotals = useMemo(() => {
      let income = 0; let expense = 0;
      tableData.forEach(t => { 
          if (t.type === TransactionType.INCOME) income += (t as any).effectiveAmount; 
          else expense += (t as any).effectiveAmount; 
      });
      return { income, expense, net: income - expense, count: tableData.length };
  }, [tableData]);

  const handleExport = () => { setShowExportConfirm(true); };

  const confirmExport = () => {
    const headers = ['Data', 'Descricao', 'Categoria', 'Valor', 'Tipo', 'Responsavel'];
    const rows = tableData.map(t => [t.date, `"${t.description}"`, t.category, t.amount.toFixed(2).replace('.', ','), t.type === TransactionType.INCOME ? 'Receita' : 'Despesa', users.find(u => u.id === t.userId)?.name || 'Todos']);
    const csvContent = [headers.join(';'), ...rows.map(r => r.join(';'))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a'); link.href = url; link.download = `fluxo_financeiro_export_${selectedDate}.csv`; link.click();
    setShowExportConfirm(false);
  };

  const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#f43f5e', '#8b5cf6', '#06b6d4'];

  const renderSubReportContent = () => {
      if (!subReport) return null;
      const data = subReport.data;
      const getPieData = () => { const catMap: Record<string, number> = {}; data.forEach(t => { catMap[t.category] = (catMap[t.category] || 0) + t.amount; }); return Object.entries(catMap).map(([name, value]) => ({ name, value })).sort((a,b) => b.value - a.value); };

      if (subReport.viewMode === 'pie') { return ( <div className="h-[400px] w-full mt-4"> <ResponsiveContainer width="100%" height="100%"> <PieChart> <Pie data={getPieData()} cx="50%" cy="50%" innerRadius={80} outerRadius={120} paddingAngle={5} dataKey="value"> {getPieData().map((_, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)} </Pie> <RechartsTooltip formatter={(val: number) => formatCurrency(val)} /> <Legend /> </PieChart> </ResponsiveContainer> </div> ); }
      if (subReport.viewMode === 'bar') { return ( <div className="h-[400px] w-full mt-4"> <ResponsiveContainer width="100%" height="100%"> <BarChart data={getPieData()} layout="vertical"> <CartesianGrid strokeDasharray="3 3" horizontal={false} opacity={0.1} /> <XAxis type="number" hide /> <YAxis dataKey="name" type="category" width={100} tick={{fontSize: 10, fontWeight: 'bold'}} /> <RechartsTooltip formatter={(val: number) => formatCurrency(val)} /> <Bar dataKey="value" fill="#3b82f6" radius={[0, 10, 10, 0]} barSize={20} /> </BarChart> </ResponsiveContainer> </div> ); }
      if (subReport.viewMode === 'table') { return ( <div className="overflow-x-auto rounded-3xl border-2 dark:border-slate-800 mt-4"> <table className="w-full text-left text-[10px]"> <thead className="bg-slate-100 dark:bg-slate-800 text-slate-500 font-black uppercase"> <tr> <th className="px-4 py-3">Data</th> <th className="px-4 py-3">Descrição</th> <th className="px-4 py-3">Responsável</th> <th className="px-4 py-3 text-right">Valor</th> </tr> </thead> <tbody className="divide-y dark:divide-slate-800"> {data.map((t, idx) => { const u = users.find(usr => usr.id === t.userId); return ( <tr key={idx} className="dark:text-slate-300"> <td className="px-4 py-3 font-mono">{new Date(t.date).toLocaleDateString('pt-BR')}</td> <td className="px-4 py-3 uppercase font-bold">{t.description} {t.isShared && '(50%)'}</td> <td className="px-4 py-3 uppercase">{u?.name.split(' ')[0] || 'Todos'}</td> <td className="px-4 py-3 uppercase">{t.category}</td> <td className={`px-4 py-3 text-right font-black ${t.type === TransactionType.INCOME ? 'text-emerald-500' : 'text-rose-500'}`}>{formatCurrency(t.amount)}</td> </tr> ); })} </tbody> </table> </div> ); }
      
      return ( 
        <div className="space-y-3 mt-4"> 
            {data.map((t, idx) => {
                const user = users.find(u => u.id === t.userId);
                return ( 
                    <div key={idx} className="p-5 bg-slate-50 dark:bg-slate-800 rounded-2xl flex justify-between items-center border border-transparent hover:border-blue-500 transition-all"> 
                        <div className="flex items-center gap-4"> 
                            <div className={`p-3 rounded-xl ${t.type === TransactionType.INCOME ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}> {t.type === TransactionType.INCOME ? <ArrowUpCircle size={18}/> : <ArrowDownCircle size={18}/>} </div> 
                            <div> 
                                <div className="flex items-center gap-2 mb-1"> 
                                    <span className="text-[9px] font-black text-blue-600 font-mono">{new Date(t.date).toLocaleDateString('pt-BR')}</span> 
                                    <span className={`text-[7px] px-2 py-0.5 rounded font-black uppercase bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300`}>{t.category}</span> 
                                    {t.isShared && <span className="text-[7px] px-2 py-0.5 rounded font-black uppercase bg-amber-100 text-amber-700">Compartilhado</span>} 
                                </div> 
                                <p className="text-sm font-black dark:text-white uppercase truncate max-w-[250px]">{t.description}</p> 
                                <div className="flex items-center gap-1 mt-1">
                                   <div className="w-4 h-4 rounded-full flex items-center justify-center text-[7px] text-white font-bold" style={{backgroundColor: user?.color}}>
                                       {user?.initials}
                                   </div>
                                   <span className="text-[8px] font-bold text-slate-400 uppercase">{user?.name.split(' ')[0]}</span>
                                </div>
                                {t.isShared && (
                                    <p className="text-[7px] text-amber-600 dark:text-amber-500 font-bold uppercase mt-1 tracking-tight border-l-2 border-amber-300 dark:border-amber-700 pl-1">
                                        Por ser valor de todos. Foram divido por dois.
                                    </p>
                                )}
                            </div> 
                        </div> 
                        <div className="text-right"> 
                            <p className={`text-lg font-black tracking-tighter ${t.type === TransactionType.INCOME ? 'text-emerald-500' : 'text-rose-500'}`}> {t.type === TransactionType.INCOME ? '+' : '-'}{formatCurrency(t.amount)} </p> 
                        </div> 
                    </div> 
                );
            })} 
        </div> 
      );
  };

  return (
    <div className="space-y-8 animate-fade-in pb-10 relative pt-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-4">
            <div>
              <h2 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tighter">Fluxo Financeiro</h2>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Auditoria Consolidada e Individual</p>
            </div>
            <button onClick={() => setShowMainGuide(true)} className="p-2 bg-blue-50 dark:bg-slate-800 text-blue-600 rounded-full hover:bg-blue-100 transition-colors mt-2 self-start"><HelpCircle size={18}/></button>
        </div>
        
        <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl transition-colors">
          <button onClick={() => setViewMode('all')} className={`px-4 py-2 rounded-lg text-[9px] font-black uppercase transition-all ${viewMode === 'all' ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600 dark:text-blue-400' : 'text-slate-500'}`}>TUDO</button>
          <button onClick={() => setViewMode('income')} className={`px-4 py-2 rounded-lg text-[9px] font-black uppercase transition-all ${viewMode === 'income' ? 'bg-white dark:bg-slate-700 shadow-sm text-emerald-600' : 'text-slate-500'}`}>RECEITAS</button>
          <button onClick={() => setViewMode('expense')} className={`px-4 py-2 rounded-lg text-[9px] font-black uppercase transition-all ${viewMode === 'expense' ? 'bg-white dark:bg-slate-700 shadow-sm text-rose-600' : 'text-slate-500'}`}>DESPESAS</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div onClick={() => setSubReport({ isOpen: true, title: 'Relatório Global de Receitas', type: 'income', data: globalStats.incomeTrans, total: globalStats.income, colorClass: 'text-emerald-500', viewMode: 'detailed' })} className="bg-white dark:bg-slate-900 p-6 rounded-[2.5rem] border-2 border-slate-100 dark:border-slate-800 shadow-sm transition-all hover:scale-[1.02] hover:border-emerald-500 cursor-pointer group"> <div className="flex items-center gap-3 mb-4"> <div className="p-3 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 rounded-2xl"><TrendingUp size={24} /></div> <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest group-hover:text-emerald-500 transition-colors">Somatório Receitas</span> </div> <p className="text-3xl font-black text-emerald-600">{formatCurrency(globalStats.income)}</p> <p className="text-[8px] font-bold text-slate-400 uppercase mt-2 tracking-widest flex items-center gap-1"><ArrowUpCircle size={10}/> Toque para detalhes</p> </div>
        <div onClick={() => setSubReport({ isOpen: true, title: 'Relatório Global de Despesas', type: 'expense', data: globalStats.expenseTrans, total: globalStats.expense, colorClass: 'text-rose-500', viewMode: 'detailed' })} className="bg-white dark:bg-slate-900 p-6 rounded-[2.5rem] border-2 border-slate-100 dark:border-slate-800 shadow-sm transition-all hover:scale-[1.02] hover:border-rose-500 cursor-pointer group"> <div className="flex items-center gap-3 mb-4"> <div className="p-3 bg-rose-100 dark:bg-rose-900/30 text-rose-600 rounded-2xl"><TrendingDown size={24} /></div> <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest group-hover:text-rose-500 transition-colors">Somatório Despesas</span> </div> <p className="text-3xl font-black text-rose-600">{formatCurrency(globalStats.expense)}</p> <p className="text-[8px] font-bold text-slate-400 uppercase mt-2 tracking-widest flex items-center gap-1"><ArrowDownCircle size={10}/> Toque para detalhes</p> </div>
        <div onClick={() => setSubReport({ isOpen: true, title: 'Resultado Final Consolidado', type: 'net', data: globalStats.allTrans, total: globalStats.net, colorClass: globalStats.net >= 0 ? 'text-blue-600' : 'text-rose-600', viewMode: 'detailed' })} className={`p-6 rounded-[2.5rem] border-2 shadow-sm transition-all hover:scale-[1.02] cursor-pointer group ${globalStats.net >= 0 ? 'bg-blue-50 dark:bg-blue-900/10 border-blue-100 dark:border-blue-900/50 hover:border-blue-500' : 'bg-rose-50 dark:bg-rose-900/10 border-rose-100 dark:border-rose-900/50 hover:border-rose-500'}`}> <div className="flex items-center gap-3 mb-4"> <div className={`p-3 rounded-2xl ${globalStats.net >= 0 ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600' : 'bg-rose-100 dark:bg-rose-900/30 text-rose-600'}`}><DollarSign size={24} /></div> <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest group-hover:text-slate-600 dark:group-hover:text-white transition-colors">Resultado Final</span> </div> <p className={`text-3xl font-black ${globalStats.net >= 0 ? 'text-blue-600' : 'text-rose-600'}`}>{formatCurrency(globalStats.net)}</p> <p className="text-[8px] font-bold text-slate-400 uppercase mt-2 tracking-widest flex items-center gap-1"><Activity size={10}/> Auditoria Completa</p> </div>
      </div>

      <div className="space-y-6">
        <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
            <Users size={16} /> Comparativo Individual (Incluso 50% das Coletivas para Membros)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {userStats.map(u => (
                <div key={u.id} className="bg-white dark:bg-slate-900 rounded-[3rem] border-2 border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden relative group">
                    <div className="absolute top-0 left-0 w-2 h-full transition-all group-hover:w-3" style={{ backgroundColor: u.color }}></div>
                    <div className="p-8">
                        <div className="flex justify-between items-center mb-8">
                            <div className="flex items-center gap-4">
                                <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-black text-xl shadow-lg border-4 border-white dark:border-slate-800" style={{ backgroundColor: u.color }}>
                                    {u.initials}
                                </div>
                                <div>
                                    <h4 className="font-black text-slate-900 dark:text-white uppercase tracking-tighter text-lg">
                                        {u.label}
                                    </h4>
                                    <p className="text-[8px] text-slate-400 uppercase font-black tracking-widest">
                                        {u.subTitle}
                                    </p>
                                </div>
                            </div>
                            <div className={`px-4 py-1.5 rounded-full text-[8px] font-black uppercase ${u.net >= 0 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400'}`}>
                                {u.net >= 0 ? 'Superávit' : 'Déficit'}
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 mb-8">
                            <div onClick={() => setSubReport({ isOpen: true, title: `Receitas: ${u.label}`, type: 'income', data: u.transactions.filter(t => t.type === TransactionType.INCOME), total: u.income, colorClass: 'text-emerald-500', viewMode: 'detailed' })} className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-[2rem] border border-slate-100 dark:border-slate-700 cursor-pointer hover:bg-emerald-50 dark:hover:bg-emerald-900/10 hover:border-emerald-200 transition-all"> <p className="text-[8px] font-black text-slate-400 uppercase mb-1 tracking-widest">{u.isGroupAssistant ? 'Entradas Grupo' : 'Minhas Receitas'}</p> <p className="text-lg font-black text-emerald-600">{formatCurrency(u.income)}</p> </div>
                            <div onClick={() => setSubReport({ isOpen: true, title: `Despesas: ${u.label}`, type: 'expense', data: u.transactions.filter(t => t.type === TransactionType.EXPENSE), total: u.expense, colorClass: 'text-rose-500', viewMode: 'detailed' })} className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-[2rem] border border-slate-100 dark:border-slate-700 cursor-pointer hover:bg-rose-50 dark:hover:bg-rose-900/10 hover:border-rose-200 transition-all"> <p className="text-[8px] font-black text-slate-400 uppercase mb-1 tracking-widest">{u.isGroupAssistant ? 'Saídas Grupo' : 'Minhas Despesas'}</p> <p className="text-lg font-black text-rose-600">{formatCurrency(u.expense)}</p> </div>
                        </div>

                        <div onClick={() => setSubReport({ isOpen: true, title: `Extrato Líquido: ${u.label}`, type: 'net', data: u.transactions, total: u.net, colorClass: u.net >= 0 ? 'text-blue-500' : 'text-rose-500', viewMode: 'detailed' })} className="flex items-end justify-between cursor-pointer p-2 -m-2 rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"> <div> <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Saldo de Crédito Final</p> <p className={`text-3xl font-black ${u.net >= 0 ? 'text-slate-900 dark:text-white' : 'text-rose-600'}`}> {formatCurrency(u.net)} </p> </div> <div className="opacity-10 group-hover:opacity-20 transition-opacity"> <User size={64} /> </div> </div>
                    </div>
                </div>
            ))}
        </div>
      </div>

      <div ref={listContainerRef} className="bg-white dark:bg-slate-900 rounded-[3rem] border-2 border-slate-100 dark:border-slate-800 overflow-hidden shadow-xl">
        <div className="p-6 bg-slate-50 dark:bg-slate-800/50 flex flex-col sm:flex-row justify-between items-center gap-6 border-b dark:border-slate-800">
           <div className="flex flex-col gap-2 w-full sm:w-auto">
              <div className="flex items-center gap-2 bg-white dark:bg-slate-900 p-2 rounded-xl border dark:border-slate-700 shadow-sm w-fit group hover:border-blue-500 transition-colors">
                <Calendar size={14} className="text-slate-400" />
                <input type="month" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} className="bg-transparent text-[10px] font-black text-slate-900 dark:text-white outline-none uppercase w-auto min-w-[220px]" />
              </div>
              <div className="flex items-center gap-2 bg-white dark:bg-slate-900 p-2 rounded-xl border dark:border-slate-700 shadow-sm w-fit group hover:border-blue-500 transition-colors">
                <Filter size={14} className="text-slate-400" />
                <select value={userFilter} onChange={e => setUserFilter(e.target.value)} className="bg-transparent text-[10px] font-black text-slate-900 dark:text-white outline-none cursor-pointer uppercase w-auto min-w-[220px]">
                    <option value="all">Todos Lançamentos</option>
                    <option value="collective">Apenas Coletivos</option>
                    {users.filter(u => u.isDirector || u.isSupervisor || u.isGroupAssistant || u.isMember).map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
              </div>
           </div>
           
           <div className="flex items-center gap-2">
               <button onClick={handleExport} className="p-2 bg-white dark:bg-slate-800 border-2 dark:border-slate-700 rounded-xl text-emerald-600 shadow-sm hover:bg-emerald-100 transition-all" title="Exportar Tabela"><Download size={14}/></button>
               <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-2">{tableData.length} transações listadas</span>
           </div>
        </div>

        <div className="p-6 bg-slate-900 text-white flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-4">
                <div>
                    <p className="text-[8px] text-slate-400 font-bold uppercase tracking-widest mb-1">Receitas Selecionadas</p>
                    <p className="text-xl font-black text-emerald-400">{formatCurrency(tableTotals.income)}</p>
                </div>
                <div className="h-8 w-px bg-slate-700"></div>
                <div>
                    <p className="text-[8px] text-slate-400 font-bold uppercase tracking-widest mb-1">Despesas Selecionadas</p>
                    <p className="text-xl font-black text-rose-400">{formatCurrency(tableTotals.expense)}</p>
                </div>
            </div>
            <div>
                <p className="text-[8px] text-slate-400 font-bold uppercase tracking-widest mb-1 text-right">Resultado Final da Tabela</p>
                <p className={`text-2xl font-black tracking-tighter text-right ${tableTotals.net >= 0 ? 'text-white' : 'text-rose-500'}`}>{formatCurrency(tableTotals.net)}</p>
            </div>
        </div>

        <div className="overflow-x-auto">
            <table className="w-full text-left">
                <thead className="bg-slate-50 dark:bg-slate-800 text-[9px] font-black uppercase text-slate-500 border-b dark:border-slate-700">
                    <tr>
                        <th className="px-6 py-4">Data</th>
                        <th className="px-6 py-4">Descrição</th>
                        <th className="px-6 py-4">Responsável</th>
                        <th className="px-6 py-4">Categoria</th>
                        <th className="px-6 py-4 text-right">Valor Efetivo</th>
                    </tr>
                </thead>
                <tbody className="divide-y dark:divide-slate-800">
                    {tableData.map(t => {
                        const user = users.find(u => u.id === t.userId);
                        return (
                            <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                                <td className="px-6 py-4 font-mono text-[10px] text-slate-500">{new Date(t.date).toLocaleDateString()}</td>
                                <td className="px-6 py-4 font-bold text-xs uppercase dark:text-white">
                                    {t.description}
                                    {(t.isCollective || t.userId === 'all') && <span className="ml-2 text-[8px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-black">Coletivo (50%)</span>}
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-2">
                                        <div className="w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-bold text-white" style={{backgroundColor: user?.color}}>
                                            {user?.initials}
                                        </div>
                                        <span className="text-[9px] font-bold uppercase text-slate-500">{user?.name.split(' ')[0]}</span>
                                    </div>
                                </td>
                                <td className="px-6 py-4 text-[9px] font-bold uppercase text-slate-400">{t.category}</td>
                                <td className={`px-6 py-4 text-right font-black text-sm ${t.type === TransactionType.INCOME ? 'text-emerald-600' : 'text-rose-600'}`}>
                                    {t.type === TransactionType.INCOME ? '+' : '-'}{formatCurrency((t as any).effectiveAmount)}
                                </td>
                            </tr>
                        );
                    })}
                    {tableData.length === 0 && (
                        <tr><td colSpan={5} className="px-6 py-10 text-center text-slate-400 font-bold uppercase text-xs">Nenhum dado para exibir</td></tr>
                    )}
                </tbody>
            </table>
        </div>
      </div>

      {/* CONFIRMAÇÃO DE EXPORTAÇÃO */}
      {showExportConfirm && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-sm" onClick={() => setShowExportConfirm(false)}></div>
          <div className="bg-white dark:bg-slate-900 rounded-[3rem] w-full max-w-lg p-10 relative z-10 shadow-2xl border-4 dark:border-slate-800 animate-scale-in">
             <div className="text-center mb-6">
               <div className="mx-auto w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-4"><FileSpreadsheet size={40}/></div>
               <h3 className="text-2xl font-black uppercase dark:text-white">Exportar Relatório?</h3>
               <p className="text-sm text-slate-500 mt-2 font-bold uppercase">Gerar planilha CSV com os dados da tabela atual?</p>
             </div>
             <div className="flex gap-3">
               <button onClick={confirmExport} className="flex-1 py-4 bg-emerald-600 text-white rounded-2xl font-black uppercase text-xs shadow-lg hover:bg-emerald-700">Confirmar Download</button>
               <button onClick={() => setShowExportConfirm(false)} className="flex-1 py-4 bg-slate-100 text-slate-500 rounded-2xl font-black uppercase text-xs hover:bg-slate-200">Cancelar</button>
             </div>
          </div>
        </div>
      )}

      {/* RENDER MODAL SUB REPORT */}
      {subReport && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
              <div className="fixed inset-0 bg-slate-950/95 backdrop-blur-xl" onClick={() => setSubReport(null)}></div>
              <div ref={subReportRef} className="bg-white dark:bg-slate-900 rounded-[3rem] w-full max-w-4xl p-8 relative z-10 shadow-2xl border-4 dark:border-slate-800 flex flex-col max-h-[85vh] animate-scale-in">
                  <div className="flex justify-between items-center mb-6">
                      <div>
                          <h3 className="text-2xl font-black uppercase dark:text-white tracking-tighter">{subReport.title}</h3>
                          <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mt-1">Detalhamento de Métricas</p>
                      </div>
                      <div className="flex gap-2" data-html2canvas-ignore="true">
                          <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                              <button onClick={() => setSubReport({...subReport, viewMode: 'detailed'})} className={`p-2 rounded-lg transition-all ${subReport.viewMode === 'detailed' ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600' : 'text-slate-400'}`}><ListIcon size={16}/></button>
                              <button onClick={() => setSubReport({...subReport, viewMode: 'table'})} className={`p-2 rounded-lg transition-all ${subReport.viewMode === 'table' ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600' : 'text-slate-400'}`}><TableIcon size={16}/></button>
                              <button onClick={() => setSubReport({...subReport, viewMode: 'pie'})} className={`p-2 rounded-lg transition-all ${subReport.viewMode === 'pie' ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600' : 'text-slate-400'}`}><PieIcon size={16}/></button>
                              <button onClick={() => setSubReport({...subReport, viewMode: 'bar'})} className={`p-2 rounded-lg transition-all ${subReport.viewMode === 'bar' ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600' : 'text-slate-400'}`}><Activity size={16}/></button>
                          </div>
                          <button onClick={() => handleDownloadElementAsImage(subReportRef.current, 'relatorio_analise')} className="p-3 bg-slate-100 dark:bg-slate-800 rounded-xl hover:text-blue-600 transition-colors"><Download size={18}/></button>
                          <button onClick={() => setSubReport(null)} className="p-3 text-slate-300 hover:text-rose-500 transition-colors"><X size={24}/></button>
                      </div>
                  </div>

                  <div className="flex-1 overflow-y-auto custom-scrollbar p-2">
                      <div className={`p-8 bg-slate-900 text-white rounded-[2.5rem] border-2 border-blue-500/30 shadow-xl relative group mb-8`}>
                          <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform"><Receipt size={120}/></div>
                          <div className="flex items-center gap-3 border-b border-white/10 pb-4 mb-6"><Calculator size={20} className="text-blue-400" /><h4 className="text-xs font-black uppercase tracking-[0.3em]">Consolidado</h4></div>
                          <div className="relative z-10">
                              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Calculado</p>
                              <span className={`text-5xl font-black tracking-tighter break-all leading-none drop-shadow-2xl ${subReport.colorClass}`}>
                                  {formatCurrency(subReport.total)}
                              </span>
                              <p className="text-[10px] font-bold text-slate-500 uppercase mt-4">{subReport.data.length} Transações</p>
                          </div>
                      </div>
                      
                      {renderSubReportContent()}
                  </div>
              </div>
          </div>
      )}

      {/* GUIA GERAL DO USUÁRIO */}
      {showMainGuide && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-sm" onClick={() => setShowMainGuide(false)}></div>
          <div className="bg-white dark:bg-slate-900 rounded-[3rem] w-full max-w-lg p-8 relative z-10 shadow-2xl border-4 dark:border-slate-800 animate-scale-in">
             <div className="flex justify-between items-center mb-6">
               <div className="flex items-center gap-3">
                 <div className="p-3 bg-blue-100 text-blue-600 rounded-xl"><Info size={24}/></div>
                 <h3 className="text-xl font-black uppercase dark:text-white">Guia de Fluxo Financeiro</h3>
               </div>
               <button onClick={() => setShowMainGuide(false)} className="p-2 text-slate-300 hover:text-rose-500"><X size={24}/></button>
             </div>
             <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
               <p><strong className="text-blue-600 uppercase text-xs">1. Filtros:</strong> Use os botões Receitas/Despesas para filtrar os tipos de transação.</p>
               <p><strong className="text-blue-600 uppercase text-xs">2. Cards:</strong> Clique em qualquer card colorido para ver um relatório detalhado do que compõe aquele valor.</p>
               <p><strong className="text-blue-600 uppercase text-xs">3. Usuários:</strong> Os cards individuais mostram o balanço de cada membro. Se for um item compartilhado (ex: Aluguel), o valor é dividido por 2 no card individual.</p>
               <p><strong className="text-blue-600 uppercase text-xs">4. Tabela:</strong> A tabela inferior mostra todas as transações do mês selecionado. Você pode filtrar por pessoa ou ver apenas os itens coletivos.</p>
             </div>
             <button onClick={() => setShowMainGuide(false)} className="w-full mt-8 py-4 bg-slate-900 text-white rounded-2xl font-black uppercase text-xs hover:bg-black">Entendi</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default FinancialFlow;
