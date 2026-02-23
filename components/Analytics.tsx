import React, { useState, useMemo, useRef } from 'react';
import { Transaction, TransactionType, UserProfile } from '../types';
import { 
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend, LineChart, Line
} from 'recharts';
import { 
  TrendingUp, TrendingDown, Wallet, Calendar, BarChart3, 
  ArrowUpRight, ArrowDownRight, Sparkles, FileText, 
  Loader2, ArrowRightLeft, PieChart as PieIcon, Printer, User as UserIcon,
  Layers, ClipboardList, ScanSearch, Trash2, ImagePlus, Settings, List, Table, Activity, X, ArrowLeft, Receipt, Calculator, Download, HelpCircle, Info, RefreshCw
} from 'lucide-react';
import { generateBusinessReport, AIOptions } from '../services/geminiService';

interface AnalyticsProps {
  transactions: Transaction[];
  users: UserProfile[];
  currencyCode: string;
}

const COLORS_A = ['#3b82f6', '#60a5fa', '#93c5fd', '#bfdbfe', '#dbeafe'];
const EXPENSE_COLORS = ['#f43f5e', '#f59e0b', '#8b5cf6', '#64748b', '#0ea5e9', '#10b981'];
const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#f43f5e', '#8b5cf6', '#06b6d4'];

const Analytics: React.FC<AnalyticsProps> = ({ transactions = [], users = [], currencyCode }) => {
  const [selectedUser, setSelectedUser] = useState<string>('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'agenda' | 'manual'>('all');
  const [showMainGuide, setShowMainGuide] = useState(false);
  
  // Filtros de Período
  const [periodType, setPeriodType] = useState<'monthly' | 'weekly' | 'yearly'>('monthly');
  const [dateA, setDateA] = useState(new Date().toISOString().split('T')[0].slice(0, 7)); // YYYY-MM
  const [dateB, setDateB] = useState<string>('');
  const [isComparing, setIsComparing] = useState(false);
  
  // IA
  const [aiReport, setAiReport] = useState<string | null>(null);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [aiOptions, setAiOptions] = useState<AIOptions>({ tone: 'professional', summary: false });
  const [showAIOptions, setShowAIOptions] = useState(false);

  const formatCurrency = (value: number) => 
    (value || 0).toLocaleString('pt-BR', { style: 'currency', currency: currencyCode });

  const getFilteredData = (dateRef: string) => {
      if (!dateRef) return { data: [], total: 0, income: 0, expense: 0, count: 0 };

      let startDate, endDate;

      if (periodType === 'monthly') {
          const [year, month] = dateRef.split('-').map(Number);
          startDate = new Date(year, month - 1, 1);
          endDate = new Date(year, month, 0);
          endDate.setHours(23, 59, 59, 999);
      } else if (periodType === 'yearly') {
          const year = parseInt(dateRef);
          startDate = new Date(year, 0, 1);
          endDate = new Date(year, 11, 31, 23, 59, 59);
      } else {
          // Weekly (simplificado para data específica no input date)
          startDate = new Date(dateRef);
          endDate = new Date(dateRef);
          endDate.setHours(23, 59, 59, 999);
      }

      let filtered = transactions.filter(t => {
          const tDate = new Date(t.date + 'T12:00:00');
          return tDate >= startDate && tDate <= endDate && !t.excludeFromGlobal;
      });

      if (selectedUser !== 'all') {
          filtered = filtered.filter(t => t.userId === selectedUser);
      }

      if (sourceFilter !== 'all') {
          filtered = filtered.filter(t => t.source === sourceFilter);
      }

      const income = filtered.filter(t => t.type === TransactionType.INCOME).reduce((acc, t) => acc + t.amount, 0);
      const expense = filtered.filter(t => t.type === TransactionType.EXPENSE).reduce((acc, t) => acc + t.amount, 0);

      return {
          data: filtered,
          income,
          expense,
          net: income - expense,
          count: filtered.length
      };
  };

  const statsA = useMemo(() => getFilteredData(dateA), [dateA, transactions, selectedUser, sourceFilter, periodType]);
  const statsB = useMemo(() => isComparing ? getFilteredData(dateB) : null, [dateB, isComparing, transactions, selectedUser, sourceFilter, periodType]);

  const handleGenerateReport = async () => {
      setIsGeneratingReport(true);
      const userName = selectedUser === 'all' ? 'Administrador' : users.find(u => u.id === selectedUser)?.name || 'Usuário';
      
      const report = await generateBusinessReport(
          dateA,
          statsA,
          isComparing ? dateB : null,
          statsB,
          userName,
          aiOptions
      );
      setAiReport(report);
      setIsGeneratingReport(false);
  };

  const renderComparisonCard = (title: string, valA: number, valB: number | undefined, type: 'currency' | 'number', icon: any) => {
      const diff = valB !== undefined ? valA - valB : 0;
      const pct = valB ? ((valA - valB) / valB) * 100 : 0;
      const isPositive = diff >= 0;
      const isExpense = title === 'Despesas';
      // Para despesas, aumento é "ruim" (vermelho) e redução é "bom" (verde), mas mantemos lógica padrão financeira de diff
      
      return (
          <div className="bg-white dark:bg-slate-900 p-6 rounded-[2rem] border-2 dark:border-slate-800 shadow-sm transition-all hover:scale-[1.02]">
              <div className="flex justify-between items-center mb-4">
                  <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">{title}</p>
                  <div className="p-2 bg-slate-100 dark:bg-slate-800 rounded-xl text-slate-500">{icon}</div>
              </div>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white">
                  {type === 'currency' ? formatCurrency(valA) : valA}
              </h3>
              {isComparing && valB !== undefined && (
                  <div className="mt-2 flex items-center gap-2">
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded ${isPositive ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                          {isPositive ? '+' : ''}{type === 'currency' ? formatCurrency(diff) : diff}
                      </span>
                      <span className="text-[9px] text-slate-400 font-bold">({pct.toFixed(1)}%)</span>
                  </div>
              )}
          </div>
      );
  };

  const categoryData = useMemo(() => {
      const data: Record<string, number> = {};
      statsA.data.forEach(t => {
          data[t.category] = (data[t.category] || 0) + t.amount;
      });
      return Object.entries(data)
          .map(([name, value]) => ({ name, value }))
          .sort((a, b) => b.value - a.value)
          .slice(0, 6);
  }, [statsA]);

  return (
    <div className="space-y-8 animate-fade-in pb-24 pt-12">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
                <h2 className="text-3xl font-black text-slate-900 dark:text-white uppercase tracking-tighter flex items-center gap-2">
                    <BarChart3 className="text-blue-600" /> Análise de Negócio
                </h2>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Inteligência de Dados e Relatórios</p>
            </div>
            
            <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
               <button onClick={() => { setPeriodType('monthly'); setDateA(new Date().toISOString().slice(0, 7)); }} className={`px-4 py-2 rounded-lg text-[9px] font-black uppercase transition-all ${periodType === 'monthly' ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600' : 'text-slate-500'}`}>Mensal</button>
               <button onClick={() => { setPeriodType('yearly'); setDateA(new Date().getFullYear().toString()); }} className={`px-4 py-2 rounded-lg text-[9px] font-black uppercase transition-all ${periodType === 'yearly' ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600' : 'text-slate-500'}`}>Anual</button>
            </div>
        </div>

        {/* Filters Bar */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-[2rem] border-2 dark:border-slate-800 shadow-sm flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800 p-2 rounded-xl border dark:border-slate-700">
                <Calendar size={14} className="text-slate-400"/>
                <input 
                    type={periodType === 'monthly' ? 'month' : 'number'} 
                    value={dateA} 
                    onChange={e => setDateA(e.target.value)} 
                    className="bg-transparent text-xs font-bold outline-none w-32 dark:text-white"
                />
            </div>

            <div className="flex items-center gap-2">
                <input type="checkbox" id="compare" checked={isComparing} onChange={e => setIsComparing(e.target.checked)} className="w-4 h-4 rounded text-blue-600" />
                <label htmlFor="compare" className="text-[10px] font-black uppercase text-slate-500 cursor-pointer">Comparar</label>
            </div>

            {isComparing && (
                <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800 p-2 rounded-xl border dark:border-slate-700 animate-scale-in">
                    <Calendar size={14} className="text-amber-500"/>
                    <input 
                        type={periodType === 'monthly' ? 'month' : 'number'} 
                        value={dateB} 
                        onChange={e => setDateB(e.target.value)} 
                        className="bg-transparent text-xs font-bold outline-none w-32 dark:text-white"
                    />
                </div>
            )}

            <div className="h-8 w-px bg-slate-200 dark:bg-slate-700 mx-2"></div>

            <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800 p-2 rounded-xl border dark:border-slate-700">
                <UserIcon size={14} className="text-slate-400"/>
                <select value={selectedUser} onChange={e => setSelectedUser(e.target.value)} className="bg-transparent text-[10px] font-bold outline-none uppercase w-32 cursor-pointer dark:text-white">
                    <option value="all">Todos Usuários</option>
                    {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
            </div>
        </div>

        {/* KPI Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {renderComparisonCard('Faturamento', statsA.income, isComparing ? statsB?.income : undefined, 'currency', <TrendingUp size={18}/>)}
            {renderComparisonCard('Despesas', statsA.expense, isComparing ? statsB?.expense : undefined, 'currency', <TrendingDown size={18}/>)}
            {renderComparisonCard('Lucro Líquido', statsA.net, isComparing ? statsB?.net : undefined, 'currency', <Wallet size={18}/>)}
            {renderComparisonCard('Transações', statsA.count, isComparing ? statsB?.count : undefined, 'number', <Receipt size={18}/>)}
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-8 rounded-[3rem] border-2 dark:border-slate-800 shadow-sm">
                <h3 className="text-sm font-black uppercase text-slate-500 mb-6 tracking-widest flex items-center gap-2"><BarChart3 size={16}/> Composição por Categoria</h3>
                <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={categoryData} layout="vertical">
                            <CartesianGrid strokeDasharray="3 3" horizontal={false} opacity={0.1} />
                            <XAxis type="number" hide />
                            <YAxis dataKey="name" type="category" width={100} tick={{fontSize: 10, fontWeight: 'bold'}} />
                            <Tooltip formatter={(val: number) => formatCurrency(val)} cursor={{fill: 'transparent'}} />
                            <Bar dataKey="value" fill="#3b82f6" radius={[0, 10, 10, 0]} barSize={30} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
            <div className="bg-white dark:bg-slate-900 p-8 rounded-[3rem] border-2 dark:border-slate-800 shadow-sm">
                <h3 className="text-sm font-black uppercase text-slate-500 mb-6 tracking-widest flex items-center gap-2"><PieIcon size={16}/> Distribuição</h3>
                <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie data={categoryData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="value">
                                {categoryData.map((_, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                            </Pie>
                            <Tooltip formatter={(val: number) => formatCurrency(val)} />
                            <Legend />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>

        {/* AI Report Section */}
        <div className="bg-slate-900 text-white p-8 rounded-[3rem] shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 p-10 opacity-10"><Sparkles size={120}/></div>
            <div className="relative z-10">
                <div className="flex justify-between items-start mb-6">
                    <div>
                        <h3 className="text-2xl font-black uppercase tracking-tighter flex items-center gap-2"><Sparkles className="text-amber-400"/> Consultor de Negócios IA</h3>
                        <p className="text-xs text-slate-400 uppercase font-bold mt-1">Análise estratégica baseada nos dados do período</p>
                    </div>
                    <div className="flex gap-2">
                        <button onClick={() => setShowAIOptions(!showAIOptions)} className="p-2 bg-white/10 rounded-xl hover:bg-white/20 transition-all"><Settings size={16}/></button>
                    </div>
                </div>

                {showAIOptions && (
                    <div className="mb-6 p-4 bg-white/5 rounded-2xl border border-white/10 animate-fade-in">
                        <p className="text-[10px] font-black uppercase text-slate-400 mb-2">Tom de Voz</p>
                        <div className="flex gap-2">
                            {['professional', 'casual', 'media', 'emoji'].map((t: any) => (
                                <button key={t} onClick={() => setAiOptions({...aiOptions, tone: t})} className={`px-3 py-1 rounded-lg text-[9px] font-bold uppercase transition-all ${aiOptions.tone === t ? 'bg-blue-600 text-white' : 'bg-white/10 text-slate-400'}`}>
                                    {t}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {aiReport ? (
                    <div className="bg-black/30 p-6 rounded-3xl border border-white/10 font-mono text-xs leading-relaxed whitespace-pre-wrap">
                        {aiReport}
                    </div>
                ) : (
                    <div className="text-center py-10 border-2 border-dashed border-slate-700 rounded-3xl">
                        <p className="text-slate-500 font-bold uppercase text-xs mb-4">Nenhum relatório gerado ainda</p>
                        <button onClick={handleGenerateReport} disabled={isGeneratingReport} className="px-8 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-black uppercase text-xs shadow-lg transition-all flex items-center justify-center gap-2 mx-auto disabled:opacity-50">
                            {isGeneratingReport ? <Loader2 size={16} className="animate-spin"/> : <Sparkles size={16}/>}
                            Gerar Análise Completa
                        </button>
                    </div>
                )}
            </div>
        </div>
    </div>
  );
};

export default Analytics;