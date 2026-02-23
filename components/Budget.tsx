
import React, { useState, useMemo } from 'react';
import { Transaction, TransactionType, Category, BudgetLimit, FinancialGoal, UserProfile } from '../types';
import { Plus, Target, PiggyBank, ArrowRight, Zap, Info, TrendingUp, DollarSign, Wallet, CheckCircle2, ChevronDown, ChevronUp, Trash2, ShieldAlert } from 'lucide-react';

interface BudgetProps {
  transactions: Transaction[];
  budgets: BudgetLimit[];
  onSaveBudget: (budget: BudgetLimit) => void;
  onAddTransaction: (t: Omit<Transaction, 'id'>) => void;
  goals: FinancialGoal[];
  onAddGoal: (goal: FinancialGoal) => void;
  onUpdateGoal: (goal: FinancialGoal) => void;
  onDeleteGoal?: (id: string) => void;
  currentUserId: string;
  users: UserProfile[];
  currencyCode: string;
}

const PERCENTAGES = [1, 3, 5, 7, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100];

const Budget: React.FC<BudgetProps> = ({ transactions, budgets, onAddTransaction, goals, onAddGoal, onUpdateGoal, onDeleteGoal, currentUserId, users, currencyCode }) => {
  const currentMonth = new Date().getMonth();
  
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [isVaultModalOpen, setIsVaultModalOpen] = useState<FinancialGoal | null>(null);
  const [isSimulateModalOpen, setIsSimulateModalOpen] = useState<FinancialGoal | null>(null);
  const [vaultAmount, setVaultAmount] = useState('');

  // New Goal State
  const [newGoalName, setNewGoalName] = useState('');
  const [newGoalTarget, setNewGoalTarget] = useState('');
  const [newGoalColor, setNewGoalColor] = useState('#3b82f6');

  const formatCurrency = (val: number) => val.toLocaleString('pt-BR', { style: 'currency', currency: currencyCode });

  const handleCreateGoal = () => {
      if (!newGoalName || !newGoalTarget) return;
      const currentUser = users.find(u => u.id === currentUserId);
      onAddGoal({
          id: `goal_${Date.now()}`,
          name: newGoalName,
          targetAmount: parseFloat(newGoalTarget),
          currentAmount: 0,
          color: newGoalColor,
          userId: currentUserId,
          groupId: currentUser?.groupId
      });
      setIsGoalModalOpen(false);
      setNewGoalName('');
      setNewGoalTarget('');
      setNewGoalColor('#3b82f6');
  };

  const getCurrencySymbol = () => {
      if (currencyCode === 'BRL') return 'R$';
      if (currencyCode === 'USD') return '$';
      return '€';
  };

  const totals = useMemo(() => {
    const income = transactions.filter(t => new Date(t.date).getMonth() === currentMonth).filter(t => t.type === TransactionType.INCOME).reduce((acc, t) => acc + t.amount, 0);
    const expense = transactions.filter(t => new Date(t.date).getMonth() === currentMonth).filter(t => t.type === TransactionType.EXPENSE).reduce((acc, t) => acc + t.amount, 0);
    return { income, expense, balance: income - expense };
  }, [transactions, currentMonth]);

  const handleVaultSave = () => {
    if (!isVaultModalOpen || !vaultAmount) return;
    const amount = parseFloat(vaultAmount);
    
    onUpdateGoal({
        ...isVaultModalOpen,
        currentAmount: isVaultModalOpen.currentAmount + amount
    });

    onAddTransaction({
        description: `Cofre: ${isVaultModalOpen.name}`,
        amount: amount,
        type: TransactionType.EXPENSE,
        category: Category.SAVINGS,
        date: new Date().toISOString().split('T')[0],
        notes: `Reserva para meta ${isVaultModalOpen.name}`,
        userId: currentUserId === 'all' ? (users.find(u => u.id !== 'all')?.id || 'all') : currentUserId
    });

    setIsVaultModalOpen(null);
    setVaultAmount('');
  };

  return (
    <div className="space-y-8 animate-fade-in pb-20 pt-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-900 dark:text-white uppercase tracking-tighter flex items-center gap-3">
            <PiggyBank className="text-amber-500" size={32} /> Metas & Cofres
          </h2>
          <p className="text-slate-400 font-bold text-[10px] uppercase tracking-widest mt-1">Planejamento Estratégico de Objetivos</p>
        </div>
        <button onClick={() => setIsGoalModalOpen(true)} className="bg-blue-600 text-white px-8 py-4 rounded-2xl font-black uppercase text-xs flex items-center gap-3 shadow-xl hover:bg-blue-700 active:scale-95 transition-all">
            <Plus size={20} /> Nova Meta
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-[2rem] border-2 border-slate-50 dark:border-slate-800 shadow-sm transition-all hover:scale-[1.02]">
          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Saldo Mês Atual</p>
          <p className="text-3xl font-black text-blue-600 tracking-tighter">{formatCurrency(totals.balance)}</p>
          <div className="flex items-center gap-1.5 mt-3 text-[8px] font-black text-emerald-500 uppercase"><CheckCircle2 size={12}/> Disponível para alocação</div>
        </div>
        <div className="bg-white dark:bg-slate-900 p-6 rounded-[2rem] border-2 border-slate-50 dark:border-slate-800 shadow-sm transition-all hover:scale-[1.02]">
          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Taxa de Poupança</p>
          <p className="text-3xl font-black text-emerald-600 tracking-tighter">{((totals.balance / totals.income) * 100 || 0).toFixed(1)}%</p>
          <p className="text-[8px] text-slate-400 mt-3 font-bold uppercase tracking-widest">Eficiência Mensal</p>
        </div>
      </div>

      <div className="space-y-6">
        <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.3em] flex items-center gap-3">
            <Target className="text-blue-500" size={20} /> Meus Cofres Ativos
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {goals.map(goal => {
            const progress = (goal.currentAmount / goal.targetAmount) * 100;
            const isEmergency = goal.id === 'emergency_vault';
            
            return (
              <div key={goal.id} className={`bg-white dark:bg-slate-900 p-8 rounded-[3rem] border-2 shadow-sm relative overflow-hidden group transition-all hover:border-blue-500 ${isEmergency ? 'border-rose-100 dark:border-rose-900/30' : 'border-slate-50 dark:border-slate-800'}`}>
                <div className="absolute top-0 right-0 w-3 h-full transition-all group-hover:w-4" style={{ backgroundColor: goal.color }}></div>
                
                <div className="flex justify-between items-start mb-6">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-2xl text-2xl shadow-inner border border-white dark:border-slate-700">
                        {goal.icon || (isEmergency ? '🚑' : '🎯')}
                    </div>
                    <div>
                        <h4 className="font-black text-slate-900 dark:text-white uppercase tracking-tighter text-lg leading-tight">{goal.name}</h4>
                        <div className="flex items-center gap-1.5 mt-1">
                            {isEmergency && <span className="px-1.5 py-0.5 bg-rose-50 dark:bg-rose-900/30 text-rose-600 rounded text-[7px] font-black uppercase">Mandatário</span>}
                            <span className="text-[8px] text-slate-400 font-bold uppercase tracking-widest">Faltam {formatCurrency(Math.max(0, goal.targetAmount - goal.currentAmount))}</span>
                        </div>
                    </div>
                  </div>
                  {!isEmergency && onDeleteGoal && (
                    <button onClick={() => onDeleteGoal(goal.id)} className="p-2 text-slate-200 hover:text-rose-500 transition-colors"><Trash2 size={16} /></button>
                  )}
                  {isEmergency && <ShieldAlert size={16} className="text-rose-200" />}
                </div>
                
                <div className="space-y-3 mb-8">
                   <div className="flex justify-between text-[10px] font-black uppercase text-slate-500 tracking-widest">
                      <span>{formatCurrency(goal.currentAmount)}</span>
                      <span className="text-blue-600">{progress.toFixed(1)}%</span>
                   </div>
                   <div className="w-full h-4 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden border-2 border-white dark:border-slate-700 shadow-inner">
                      <div className="h-full transition-all duration-1000 shadow-lg" style={{ width: `${Math.min(progress, 100)}%`, backgroundColor: goal.color }}></div>
                   </div>
                   <p className="text-right text-[8px] text-slate-400 font-black uppercase tracking-widest">Alvo: {formatCurrency(goal.targetAmount)}</p>
                </div>

                <div className="flex gap-2">
                    <button onClick={() => setIsVaultModalOpen(goal)} className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-black text-[10px] uppercase shadow-lg hover:bg-blue-700 active:scale-95 transition-all flex items-center justify-center gap-2">
                        <Plus size={16} /> Alimentar
                    </button>
                    <button onClick={() => setIsSimulateModalOpen(goal)} className="px-4 py-4 bg-slate-50 dark:bg-slate-800 text-slate-400 rounded-2xl hover:text-blue-600 transition-all">
                        <TrendingUp size={20} />
                    </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* MODAL SIMULADOR DE MARCOS (CONQUISTA) */}
      {isSimulateModalOpen && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/95 backdrop-blur-xl" onClick={() => setIsSimulateModalOpen(null)}></div>
          <div className="bg-white dark:bg-slate-900 rounded-[3rem] w-full max-w-2xl p-8 sm:p-12 relative z-10 shadow-2xl border-4 dark:border-slate-800 flex flex-col max-h-[90vh] animate-scale-in">
             <div className="flex justify-between items-center mb-10">
                <div className="flex items-center gap-4">
                    <div className="p-4 bg-blue-600 text-white rounded-3xl shadow-xl"><TrendingUp size={28} /></div>
                    <div>
                        <h3 className="text-2xl font-black uppercase dark:text-white tracking-tighter">Plano de Conquista</h3>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Marcos de Evolução para {isSimulateModalOpen.name}</p>
                    </div>
                </div>
                <button onClick={() => setIsSimulateModalOpen(null)} className="p-2 text-slate-300 hover:text-rose-500 transition-all"><Plus size={32} className="rotate-45" /></button>
             </div>

             <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-3 pb-8">
                {PERCENTAGES.map(pct => {
                    const targetVal = isSimulateModalOpen.targetAmount * (pct / 100);
                    const isCompleted = isSimulateModalOpen.currentAmount >= targetVal;
                    const diff = targetVal - isSimulateModalOpen.currentAmount;

                    return (
                        <div key={pct} className={`p-5 rounded-2xl border-2 flex justify-between items-center transition-all ${isCompleted ? 'bg-emerald-50/30 border-emerald-200 dark:bg-emerald-950/10 dark:border-emerald-900/30' : 'bg-slate-50 dark:bg-slate-800/40 border-transparent dark:border-slate-800'}`}>
                            <div className="flex items-center gap-5">
                                <div className={`w-12 h-12 rounded-xl font-black flex items-center justify-center text-sm shadow-sm ${isCompleted ? 'bg-emerald-500 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-500'}`}>
                                    {pct}%
                                </div>
                                <div>
                                    <p className={`text-[10px] font-black uppercase tracking-widest ${isCompleted ? 'text-emerald-600' : 'text-slate-400'}`}>
                                        {isCompleted ? 'Marco Alcançado' : 'Objetivo Intermediário'}
                                    </p>
                                    <h4 className={`text-sm font-black uppercase tracking-tight ${isCompleted ? 'text-emerald-700 dark:text-emerald-400' : 'dark:text-white'}`}>
                                        Alvo: {formatCurrency(targetVal)}
                                    </h4>
                                </div>
                            </div>
                            <div className="text-right">
                                {isCompleted ? (
                                    <div className="flex items-center gap-2 text-emerald-600 font-black uppercase text-[9px] bg-emerald-100 px-3 py-1.5 rounded-full"><CheckCircle2 size={12}/> Concluído</div>
                                ) : (
                                    <>
                                        <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Esforço Restante</p>
                                        <p className="text-lg font-black text-blue-600 tracking-tighter">+{formatCurrency(diff)}</p>
                                    </>
                                )}
                            </div>
                        </div>
                    );
                })}
             </div>
             
             <div className="mt-8 p-6 bg-slate-900 rounded-[2rem] border-2 border-blue-500/30 text-white flex justify-between items-center">
                <div>
                    <p className="text-[9px] font-black uppercase text-blue-400 tracking-[0.3em] mb-1">Total do Projeto</p>
                    <p className="text-3xl font-black tracking-tighter">{formatCurrency(isSimulateModalOpen.targetAmount)}</p>
                </div>
                <div className="text-right">
                    <p className="text-[9px] font-black uppercase text-slate-400 tracking-[0.3em] mb-1">Saldo Atual</p>
                    <p className="text-2xl font-black tracking-tighter">{formatCurrency(isSimulateModalOpen.currentAmount)}</p>
                </div>
             </div>
          </div>
        </div>
      )}

      {/* MODAL ALIMENTAR COFRE */}
      {isVaultModalOpen && (
        <div className="fixed inset-0 z-[160] flex items-center justify-center p-4">
            <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md" onClick={() => setIsVaultModalOpen(null)}></div>
            <div className="bg-white dark:bg-slate-900 rounded-[3rem] w-full max-w-sm p-8 relative z-10 shadow-2xl space-y-6 border-4 dark:border-slate-800 animate-scale-in">
                <div className="flex items-center gap-4">
                    <div className="p-4 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 rounded-2xl shadow-inner"><PiggyBank size={32} /></div>
                    <div>
                        <h4 className="font-black text-slate-900 dark:text-white uppercase tracking-tighter text-lg leading-tight">Alimentar Cofre</h4>
                        <p className="text-[9px] text-slate-400 uppercase font-black tracking-widest">{isVaultModalOpen.name}</p>
                    </div>
                </div>
                <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Valor para Reservar</label>
                    <div className="relative">
                        <span className="absolute left-6 top-1/2 -translate-y-1/2 font-black text-slate-300 text-2xl">{getCurrencySymbol()}</span>
                        <input type="number" value={vaultAmount} onChange={e => setVaultAmount(e.target.value)} placeholder="0.00" className="w-full pl-12 pr-6 py-6 bg-slate-50 dark:bg-slate-800 rounded-3xl outline-none focus:ring-2 focus:ring-blue-500 font-black text-4xl text-blue-600 border-none text-center shadow-inner" />
                    </div>
                    <p className="text-[8px] text-slate-400 font-bold uppercase tracking-tighter text-center mt-2">Dedução automática do fluxo mensal</p>
                </div>
                <div className="flex flex-col gap-2">
                    <button onClick={handleVaultSave} className="w-full py-5 bg-blue-600 text-white rounded-3xl font-black uppercase text-xs tracking-[0.2em] shadow-xl active:scale-95 transition-all">Confirmar Depósito</button>
                    <button onClick={() => setIsVaultModalOpen(null)} className="w-full py-4 bg-slate-100 dark:bg-slate-800 text-slate-400 rounded-3xl font-black uppercase text-[10px] tracking-widest">Cancelar</button>
                </div>
            </div>
        </div>
      )}

      {/* MODAL CRIAR META */}
      {isGoalModalOpen && (
        <div className="fixed inset-0 z-[160] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md" onClick={() => setIsGoalModalOpen(false)}></div>
          <div className="bg-white dark:bg-slate-900 rounded-[3rem] w-full max-w-md p-8 sm:p-10 relative z-10 shadow-2xl space-y-8 border-4 dark:border-slate-800 animate-scale-in">
            <h3 className="text-3xl font-black uppercase dark:text-white tracking-tighter text-center">Criar Nova Meta</h3>
            
            <div className="space-y-6">
                <div className="space-y-2">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-2">Identificação do Sonho</label>
                    <input 
                        type="text" 
                        value={newGoalName}
                        onChange={(e) => setNewGoalName(e.target.value)}
                        placeholder="Ex: Viagem, Carro, Casamento" 
                        className="w-full p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border-none dark:text-white outline-none focus:ring-2 focus:ring-blue-500 uppercase font-black text-sm" 
                    />
                </div>
                <div className="space-y-2">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-2">Valor Alvo ({currencyCode})</label>
                    <input 
                        type="number" 
                        value={newGoalTarget}
                        onChange={(e) => setNewGoalTarget(e.target.value)}
                        placeholder="1000.00" 
                        className="w-full p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border-none dark:text-white outline-none focus:ring-2 focus:ring-blue-500 font-black text-lg text-blue-600" 
                    />
                </div>
                <div className="space-y-2">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-2">Paleta Visual</label>
                    <div className="grid grid-cols-5 gap-2">
                    {['#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#64748b', '#000000', '#f43f5e', '#0ea5e9', '#111111'].map(c => (
                        <button 
                            key={c} 
                            onClick={() => setNewGoalColor(c)} 
                            className={`h-10 rounded-xl border-4 shadow-sm transition-transform active:scale-90 hover:scale-105 ${newGoalColor === c ? 'border-slate-900 dark:border-white scale-110' : 'border-white dark:border-slate-800'}`} 
                            style={{ backgroundColor: c }}
                        ></button>
                    ))}
                    </div>
                </div>
                <button 
                  onClick={handleCreateGoal}
                  className="w-full py-5 bg-slate-900 text-white rounded-3xl font-black uppercase text-xs tracking-[0.3em] shadow-2xl hover:bg-black active:scale-95 transition-all"
                >
                    Inaugurar Meta
                </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 10px; }
        .dark .custom-scrollbar::-webkit-scrollbar-thumb { background: #1e293b; }
      `}</style>
    </div>
  );
};

export default Budget;
