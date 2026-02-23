
import React, { useState } from 'react';
import { Transaction, TransactionType, BudgetLimit, HomeLayout, UserProfile } from '../types';
import { ArrowUpRight, ArrowDownRight, DollarSign, Wallet, Bell, FileText, CalendarDays, Zap, Target, AlertCircle, Sparkles, TrendingUp, ChevronRight, X, ArrowUpCircle, ArrowDownCircle, User } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';

interface DashboardProps {
  transactions: Transaction[];
  budgets: BudgetLimit[];
  layout?: HomeLayout;
  users: UserProfile[];
  currentUserId: string;
  loggedInUser: UserProfile | null;
  currencyCode: string;
}

const Dashboard: React.FC<DashboardProps> = ({ transactions, budgets, layout = 'modern', users, currentUserId, loggedInUser, currencyCode }) => {
  const [showNotifications, setShowNotifications] = useState(false);
  
  // Estado para Modal de Detalhes
  const [detailType, setDetailType] = useState<'balance' | 'income' | 'expense' | 'savings' | null>(null);

  const formatCurrency = (amount: number) => {
    return amount.toLocaleString('pt-BR', { style: 'currency', currency: currencyCode });
  };

  // Verifica permissão para ver marcadores (responsáveis)
  // Se undefined, assume true para compatibilidade, ou segue a lógica de Settings.tsx
  const hasMarkerPerm = loggedInUser?.uiPermissions?.includes('markers') ?? true;

  // Determina o nome para exibir nos cards (Visão)
  const viewLabel = currentUserId === 'all' ? 'Global' : users.find(u => u.id === currentUserId)?.name.split(' ')[0] || 'Pessoal';

  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();

  // FILTER: Exclui transações marcadas como excludeFromGlobal
  const validTransactions = transactions.filter(t => !t.excludeFromGlobal);

  // Filtrar transações do mês atual para os cards
  const currentMonthTransactions = validTransactions.filter(t => {
      const d = new Date(t.date);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  });

  const totalIncome = currentMonthTransactions
    .filter(t => t.type === TransactionType.INCOME)
    .reduce((acc, curr) => acc + curr.amount, 0);

  const totalExpense = currentMonthTransactions
    .filter(t => t.type === TransactionType.EXPENSE)
    .reduce((acc, curr) => acc + curr.amount, 0);

  const allTotalIncome = validTransactions
    .filter(t => t.type === TransactionType.INCOME)
    .reduce((acc, curr) => acc + curr.amount, 0);

  const allTotalExpense = validTransactions
    .filter(t => t.type === TransactionType.EXPENSE)
    .reduce((acc, curr) => acc + curr.amount, 0);

  const balance = allTotalIncome - allTotalExpense;
  
  // Taxa de poupança geralmente é sobre o fluxo do mês
  const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpense) / totalIncome) * 100 : 0;

  const totalBudgeted = budgets.reduce((acc, b) => acc + b.limit, 0);
  const budgetUtilization = totalBudgeted > 0 ? (totalExpense / totalBudgeted) * 100 : 0;

  const sortedTransactions = [...validTransactions].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  
  let runningBalance = 0;
  const chartData = sortedTransactions.map(t => {
    runningBalance += t.type === TransactionType.INCOME ? t.amount : -t.amount;
    return {
      date: t.date,
      balance: runningBalance,
      amount: t.type === TransactionType.INCOME ? t.amount : -t.amount
    };
  });

  const recentTransactions = [...validTransactions]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

  const budgetAlerts = budgets.map(b => {
      const spent = validTransactions
        .filter(t => 
            t.category === b.category && 
            t.type === TransactionType.EXPENSE &&
            new Date(t.date).getMonth() === currentMonth &&
            new Date(t.date).getFullYear() === currentYear
        )
        .reduce((sum: number, t) => sum + t.amount, 0);
      
      const percentage = b.limit > 0 ? (spent / b.limit) * 100 : 0;
      return { category: b.category, spent, limit: b.limit, percentage };
  }).filter(alert => alert.percentage >= 80);

  // ESTILOS DINÂMICOS POR LAYOUT
  const getLayoutClasses = () => {
    switch (layout) {
      case 'glass': return {
        card: "bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl border border-white/20 dark:border-white/5 rounded-[3rem] shadow-2xl",
        header: "text-center py-10",
        grid: "gap-8"
      };
      case 'executive': return {
        card: "bg-white dark:bg-slate-900 border-2 dark:border-slate-800 rounded-none shadow-none",
        header: "border-l-8 border-blue-600 pl-6",
        grid: "gap-1"
      };
      case 'compact': return {
        card: "bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm",
        header: "flex justify-between items-center mb-4",
        grid: "grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-2"
      };
      case 'zen': return {
        card: "bg-transparent p-0 border-none shadow-none",
        header: "text-center mb-16",
        grid: "grid-cols-1 md:grid-cols-1 lg:grid-cols-2 gap-12"
      };
      default: return {
        card: "bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800",
        header: "flex justify-between items-start mb-6",
        grid: "grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
      };
    }
  };

  const layoutStyles = getLayoutClasses();

  const StatCard = ({ title, amount, icon: Icon, colorClass, bgClass, isPercentage, subtext, onClick }: any) => (
    <button onClick={onClick} className={`${layoutStyles.card} p-6 flex items-start justify-between hover:scale-[1.02] transition-all group overflow-hidden relative text-left w-full focus:ring-4 focus:ring-blue-500/20 outline-none`}>
      <div className="relative z-10">
        <p className="text-slate-500 dark:text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1">{title}</p>
        <h3 className="text-3xl font-black text-slate-900 dark:text-white tracking-tighter">
          {isPercentage ? `${amount.toFixed(1)}%` : formatCurrency(amount)}
        </h3>
        {subtext && <p className="text-[9px] font-bold text-slate-400 dark:text-slate-500 mt-3 uppercase tracking-tighter opacity-70">{subtext}</p>}
        
        {/* INDICADOR DE RESPONSÁVEL NOS CARDS */}
        {hasMarkerPerm && (
            <div className="mt-4 flex items-center gap-1.5 opacity-60 group-hover:opacity-100 transition-opacity">
                <User size={10} className="text-slate-400" />
                <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Visão: {viewLabel}</span>
            </div>
        )}
      </div>
      <div className={`p-4 rounded-2xl ${bgClass} dark:opacity-50 group-hover:rotate-12 transition-all relative z-10`}>
        <Icon size={24} className={colorClass} />
      </div>
      {layout === 'glass' && <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 dark:bg-white/5 rounded-full -mr-16 -mt-16 blur-2xl"></div>}
    </button>
  );

  const renderDetailTable = () => {
      let data: Transaction[] = [];
      let title = "";
      
      if (detailType === 'balance') {
          data = validTransactions; // Histórico completo
          title = "Histórico Completo (Saldo)";
      } else if (detailType === 'income') {
          data = currentMonthTransactions.filter(t => t.type === TransactionType.INCOME);
          title = "Receitas do Mês";
      } else if (detailType === 'expense') {
          data = currentMonthTransactions.filter(t => t.type === TransactionType.EXPENSE);
          title = "Despesas do Mês";
      } else if (detailType === 'savings') {
          // Poupança é conceitual, vamos mostrar o fluxo do mês para entender a sobra
          data = currentMonthTransactions;
          title = "Fluxo para Cálculo de Poupança";
      }

      // Ordenar por data decrescente
      data.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

      return (
          <div className="flex flex-col h-full max-h-[80vh]">
              <div className="flex justify-between items-center mb-6">
                  <h3 className="text-2xl font-black uppercase text-slate-900 dark:text-white tracking-tighter">{title}</h3>
                  <button onClick={() => setDetailType(null)} className="p-2 text-slate-400 hover:text-rose-500"><X size={24}/></button>
              </div>
              
              {detailType === 'savings' && (
                  <div className="bg-slate-100 dark:bg-slate-800 p-4 rounded-2xl mb-4 text-center">
                      <p className="text-xs font-black uppercase text-slate-500 mb-1">Cálculo da Taxa</p>
                      <p className="text-lg font-black dark:text-white">
                          (Receitas {formatCurrency(totalIncome)} - Despesas {formatCurrency(totalExpense)}) ÷ Receitas
                      </p>
                      <p className="text-emerald-500 font-black text-2xl mt-2">{savingsRate.toFixed(1)}%</p>
                  </div>
              )}

              <div className="overflow-y-auto custom-scrollbar flex-1 rounded-2xl border-2 dark:border-slate-800">
                  <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 dark:bg-slate-800 text-[9px] font-black uppercase text-slate-500 sticky top-0 z-10">
                          <tr>
                              <th className="px-6 py-4">Data</th>
                              <th className="px-6 py-4">Descrição</th>
                              {hasMarkerPerm && <th className="px-6 py-4">Responsável</th>}
                              <th className="px-6 py-4">Categoria</th>
                              <th className="px-6 py-4 text-right">Valor</th>
                          </tr>
                      </thead>
                      <tbody className="divide-y dark:divide-slate-800">
                          {data.map(t => {
                              const tUser = users.find(u => u.id === t.userId);
                              return (
                                  <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                      <td className="px-6 py-3 font-mono text-xs text-slate-500">{new Date(t.date).toLocaleDateString('pt-BR')}</td>
                                      <td className="px-6 py-3 font-bold uppercase text-slate-700 dark:text-slate-300">{t.description}</td>
                                      {hasMarkerPerm && (
                                          <td className="px-6 py-3">
                                              {t.isCollective || t.userId === 'all' ? (
                                                  <span className="text-[9px] font-black uppercase text-amber-500">Coletivo</span>
                                              ) : (
                                                  <span className="text-[9px] font-black uppercase text-slate-500">{tUser?.name.split(' ')[0]}</span>
                                              )}
                                          </td>
                                      )}
                                      <td className="px-6 py-3 text-[10px] uppercase text-slate-400">{t.category}</td>
                                      <td className={`px-6 py-3 text-right font-black ${t.type === TransactionType.INCOME ? 'text-emerald-500' : 'text-rose-500'}`}>
                                          {t.type === TransactionType.INCOME ? '+' : '-'}{formatCurrency(t.amount)}
                                      </td>
                                  </tr>
                              );
                          })}
                          {data.length === 0 && (
                              <tr>
                                  <td colSpan={hasMarkerPerm ? 5 : 4} className="px-6 py-10 text-center text-slate-400 text-xs font-black uppercase">Nenhum registro encontrado</td>
                              </tr>
                          )}
                      </tbody>
                  </table>
              </div>
          </div>
      );
  };

  return (
    <div className={`space-y-8 animate-fade-in relative pb-16 pt-12`}>
      {/* HEADER DINÂMICO */}
      <div className={layoutStyles.header}>
        <div className={layout === 'zen' ? 'max-w-2xl mx-auto' : ''}>
            <h2 className={`text-2xl font-black text-slate-900 dark:text-white tracking-tighter uppercase ${layout === 'executive' ? 'text-2xl' : ''}`}>
                {layout === 'zen' ? 'Seu Momento Financeiro' : 'Painel de Controle'}
            </h2>
            <p className="text-slate-500 dark:text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-1">
                {layout === 'glass' ? 'Sincronia Fluida e Inteligente' : 'Visão analítica do patrimônio'}
            </p>
        </div>
      </div>

      {/* GRADE DE ESTATÍSTICAS */}
      <div className={layoutStyles.grid}>
        <StatCard 
          title="Saldo Atual" 
          amount={balance} 
          icon={Wallet} 
          colorClass="text-blue-600 dark:text-blue-400"
          bgClass="bg-blue-50 dark:bg-blue-900/30"
          subtext="Patrimônio em conta"
          onClick={() => setDetailType('balance')}
        />
        <StatCard 
          title="Receita (Mês)" 
          amount={totalIncome} 
          icon={ArrowUpRight} 
          colorClass="text-emerald-600 dark:text-emerald-400"
          bgClass="bg-emerald-50 dark:bg-emerald-900/30"
          subtext="Entradas totais"
          onClick={() => setDetailType('income')}
        />
        <StatCard 
          title="Despesas (Mês)" 
          amount={totalExpense} 
          icon={ArrowDownRight} 
          colorClass="text-rose-600 dark:text-rose-400"
          bgClass="bg-rose-50 dark:bg-rose-900/30"
          subtext={`${budgetUtilization.toFixed(0)}% do planejado`}
          onClick={() => setDetailType('expense')}
        />
        <StatCard 
          title="Taxa de Poupança" 
          amount={savingsRate} 
          icon={Zap} 
          colorClass="text-amber-600 dark:text-amber-400"
          bgClass="bg-amber-50 dark:bg-amber-900/30"
          isPercentage={true}
          subtext="Capacidade de investimento"
          onClick={() => setDetailType('savings')}
        />
      </div>

      {/* MODAL DE DETALHES */}
      {detailType && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
              <div className="fixed inset-0 bg-slate-950/95 backdrop-blur-md" onClick={() => setDetailType(null)}></div>
              <div className="bg-white dark:bg-slate-900 w-full max-w-4xl p-8 rounded-[3rem] relative z-10 shadow-2xl border-4 dark:border-slate-800 animate-scale-in">
                  {renderDetailTable()}
              </div>
          </div>
      )}

      {/* CORPO DO DASHBOARD */}
      {layout !== 'zen' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className={`${layoutStyles.card} lg:col-span-2 p-8`}>
                <div className="flex justify-between items-center mb-8">
                    <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-widest flex items-center gap-3">
                        <TrendingUp size={20} className="text-blue-600" /> Fluxo Temporal
                    </h3>
                    <div className="flex gap-2">
                        <div className="w-2 h-2 rounded-full bg-blue-600"></div>
                        <div className="w-2 h-2 rounded-full bg-slate-200"></div>
                    </div>
                </div>
                <div className="h-[350px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                        <defs>
                        <linearGradient id="colorBalance" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4}/>
                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                        </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" className="dark:opacity-5" />
                        <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10, fontWeight: '900'}} tickFormatter={(val) => new Date(val).toLocaleDateString('pt-BR', {month:'short', day:'numeric'})} />
                        <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} tickFormatter={(val) => `${currencyCode === 'EUR' ? '€' : currencyCode === 'BRL' ? 'R$' : '$'}${val}`} />
                        <Tooltip formatter={(value: number) => formatCurrency(value)} contentStyle={{borderRadius: '24px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', backgroundColor: '#0f172a', color: '#fff'}} itemStyle={{color: '#fff'}} />
                        <Area type="monotone" dataKey="balance" stroke="#3b82f6" strokeWidth={5} fillOpacity={1} fill="url(#colorBalance)" />
                    </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>

            <div className="space-y-6">
                {budgetAlerts.length > 0 && (
                    <div className="bg-rose-600 p-6 rounded-[2.5rem] text-white shadow-xl shadow-rose-500/20 animate-pulse-subtle">
                        <h3 className="text-xs font-black uppercase tracking-widest flex items-center gap-3 mb-5">
                            <AlertCircle size={20} /> Atenção Crítica
                        </h3>
                        <div className="space-y-4">
                            {budgetAlerts.slice(0, 2).map((alert, idx) => (
                                <div key={idx} className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20">
                                    <div className="flex justify-between text-[10px] font-black uppercase mb-2">
                                        <span>{alert.category}</span>
                                        <span>{alert.percentage.toFixed(0)}%</span>
                                    </div>
                                    <div className="w-full bg-black/20 h-2 rounded-full overflow-hidden">
                                        <div className="h-full bg-white shadow-[0_0_10px_white]" style={{ width: `${Math.min(alert.percentage, 100)}%` }} />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <div className={`${layoutStyles.card} p-8`}>
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-widest">Atividade</h3>
                        <ChevronRight size={18} className="text-slate-300" />
                    </div>
                    <div className="space-y-5">
                        {recentTransactions.map((t) => {
                            const transactionUser = users.find(u => u.id === t.userId);
                            const isShared = t.isCollective || t.userId === 'all';

                            return (
                                <div key={t.id} className="flex items-center justify-between p-3 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-2xl transition-all group">
                                    <div className="flex items-center gap-4">
                                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-inner ${t.type === TransactionType.INCOME ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600' : 'bg-rose-100 dark:bg-rose-900/40 text-rose-600'}`}>
                                            {t.type === TransactionType.INCOME ? <ArrowUpRight size={20} /> : <ArrowDownRight size={20} />}
                                        </div>
                                        <div>
                                            <p className="font-black text-slate-900 dark:text-white text-xs uppercase tracking-tight line-clamp-1">{t.description}</p>
                                            <p className="text-[9px] font-bold text-slate-400 uppercase mt-1 flex items-center gap-2">
                                                {t.category}
                                                {hasMarkerPerm && (
                                                    <span className="flex items-center gap-1 border-l pl-2 border-slate-300 dark:border-slate-700">
                                                        {isShared ? (
                                                            <span className="text-amber-500">Coletivo</span>
                                                        ) : (
                                                            <>
                                                                <span className="w-3 h-3 rounded-full inline-block" style={{backgroundColor: transactionUser?.color}}></span>
                                                                {transactionUser?.name.split(' ')[0]}
                                                            </>
                                                        )}
                                                    </span>
                                                )}
                                            </p>
                                        </div>
                                    </div>
                                    <span className={`font-black text-sm tracking-tighter ${t.type === TransactionType.INCOME ? 'text-emerald-500' : 'text-rose-500'}`}>
                                        {t.type === TransactionType.INCOME ? '+' : '-'}{formatCurrency(t.amount)}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
      )}

      {layout === 'zen' && (
          <div className="max-w-4xl mx-auto py-10 space-y-12">
              <div className="text-center">
                  <p className="text-[12px] font-black text-blue-600 uppercase tracking-[0.5em] mb-4">Seu Saldo Consolidado</p>
                  <h1 className="text-7xl font-black text-slate-900 dark:text-white tracking-tighter">{formatCurrency(balance)}</h1>
                  <p className="text-slate-400 font-medium mt-6 text-lg">"O segredo da riqueza é gastar o que sobra depois de economizar."</p>
              </div>
              <div className="flex justify-center gap-20">
                  <div className="text-center">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Entradas</p>
                      <p className="text-3xl font-black text-emerald-500">{formatCurrency(totalIncome)}</p>
                  </div>
                  <div className="text-center">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Saídas</p>
                      <p className="text-3xl font-black text-rose-500">{formatCurrency(totalExpense)}</p>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};

export default Dashboard;
