
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Transaction, TransactionType, Category, UserProfile, AppModule } from '../types';
import { 
  Plus, Calendar as CalendarIcon, ChevronLeft, ChevronRight, 
  X, EyeOff, Eye, Search, Edit2, Trash2,
  ArrowRight, Users, Layout, Filter, Info, RefreshCw, Settings as SettingsIcon,
  Download, Upload, Star, AlertTriangle, Layers, TrendingUp, TrendingDown,
  Calculator, PieChart as PieIcon, List as ListIcon, AlignLeft, Sparkles, Receipt, FileText, CheckCircle2, MapPin, ChevronUp, ChevronDown, Check,
  BarChart3, LineChart as LineIcon, Activity, Table as TableIcon, Maximize2, MoreHorizontal, MousePointer2, HelpCircle, ArrowUpRight, ArrowDownRight, UserMinus,
  Palmtree, Stethoscope, Armchair, XCircle, Eraser, Clock, Globe
} from 'lucide-react';
import { 
    PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend, 
    BarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line, AreaChart, Area, ScatterChart, Scatter, ZAxis
} from 'recharts';

interface AgendaProps {
  transactions: Transaction[];
  onAddTransaction: (t: Omit<Transaction, 'id'>) => void;
  onUpdateTransaction: (t: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
  users: UserProfile[];
  currentUserId: string;
  currencyCode: string;
  countryCode: string; // Novo
  context?: AppModule;
  isDarkMode?: boolean;
  setIsDarkMode?: (val: boolean) => void;
}

type SortKey = 'date' | 'time' | 'category' | 'description' | 'amount' | 'userId' | 'hoursWorked';
type ModalViewMode = 'list' | 'cards' | 'detailed' | 'pie' | 'icons-sm' | 'icons-md' | 'icons-lg' | 'table' | 'content' | 'bar' | 'line' | 'scatter' | 'area' | 'column';

const STATUS_TYPES: Record<string, { color: string, text: string, icon: any, label: string, priority: number }> = {
  'Falta': { color: 'bg-rose-100 dark:bg-rose-900/30 border-rose-200 dark:border-rose-800', text: 'text-rose-600 dark:text-rose-400', icon: XCircle, label: 'Falta', priority: 4 },
  'Atestado': { color: 'bg-amber-100 dark:bg-amber-900/30 border-amber-200 dark:border-amber-800', text: 'text-amber-600 dark:text-amber-400', icon: Stethoscope, label: 'Atestado', priority: 3 },
  'Férias': { color: 'bg-sky-100 dark:bg-sky-900/30 border-sky-200 dark:border-sky-800', text: 'text-sky-600 dark:text-sky-400', icon: Palmtree, label: 'Férias', priority: 2 },
  'Folga': { color: 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-600', text: 'text-slate-500 dark:text-slate-400', icon: Armchair, label: 'Folga', priority: 1 },
};

const Agenda: React.FC<AgendaProps> = ({ 
    transactions, 
    onAddTransaction, 
    onUpdateTransaction, 
    onDeleteTransaction, 
    users,
    currentUserId,
    currencyCode,
    countryCode,
    context,
    isDarkMode,
    setIsDarkMode
}) => {
  const [view, setView] = useState<'list' | 'calendar'>('calendar');
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDeletingConfirm, setIsDeletingConfirm] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [showMainGuide, setShowMainGuide] = useState(false);
  
  const [selectedDayDate, setSelectedDayDate] = useState<string | null>(null);
  
  const [showColumnPicker, setShowColumnPicker] = useState(false);
  const [dayModalViewMode, setDayModalViewMode] = useState<ModalViewMode>('cards');
  
  const [showPartners, setShowPartners] = useState(false);
  
  const currentUserProfile = users.find(u => u.id === currentUserId);
  const hasPartners = (currentUserProfile?.groupId || currentUserProfile?.isAdmin || currentUserId === 'all' || users.length > 1);
  
  const groupLabel = users.length === 2 ? 'Dupla' : 'Grupo';

  const [detailModal, setDetailModal] = useState<{ 
    type: 'hoje' | 'semana' | 'mes' | 'ano' | 'semanasMensais', 
    isOpen: boolean,
    mode: ModalViewMode
  }>({ type: 'hoje', isOpen: false, mode: 'detailed' });

  const [daySubView, setDaySubView] = useState<{ title: string, transactions: Transaction[], type: string, mode?: ModalViewMode, dateRange?: string } | null>(null);
  
  const importInputRef = useRef<HTMLInputElement>(null);
  const listFooterRef = useRef<HTMLDivElement>(null);
  const listContainerRef = useRef<HTMLDivElement>(null);
  const serviceCardRef = useRef<HTMLDivElement>(null);
  const tipsCardRef = useRef<HTMLDivElement>(null);
  const expenseCardRef = useRef<HTMLDivElement>(null);
  const daySubReportRef = useRef<HTMLDivElement>(null);
  const detailModalReportRef = useRef<HTMLDivElement>(null);

  const [firstDayOfWeek, setFirstDayOfWeek] = useState<number>(0); 
  const [hiddenTransactions, setHiddenTransactions] = useState<Set<string>>(new Set());
  const [visibleColumns, setVisibleColumns] = useState({
    data: true, hora: true, servico: true, descricao: true, usuario: true, horasTrab: true, valor: true
  });

  const columnLabels: Record<string, string> = {
    data: 'Data',
    hora: 'Hora',
    servico: 'Categoria',
    descricao: 'Descrição',
    usuario: 'Responsável',
    horasTrab: 'Duração',
    valor: 'Valor'
  };

  const [searchTerm, setSearchTerm] = useState('');
  const [searchIndex, setSearchIndex] = useState(0);

  useEffect(() => {
    const savedPref = localStorage.getItem(`agenda_first_day_${currentUserId}`);
    if (savedPref !== null) setFirstDayOfWeek(parseInt(savedPref));
    else setFirstDayOfWeek(currentUserId === 'user_luiz' ? 1 : 0);
  }, [currentUserId]);

  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  
  const [includeExtras, setIncludeExtras] = useState(false);
  const [includeExpenses, setIncludeExpenses] = useState(false);
  const [visibleValues, setVisibleValues] = useState(true);
  const [visibleCards, setVisibleCards] = useState({ hoje: true, semana: true, mes: true, ano: true, semanasMensais: true });
  
  const agendaTransactions = useMemo(() => {
      const visibleUserIds = users.map(u => u.id);
      let filtered = transactions.filter(t => 
          t.source === 'agenda' && 
          (visibleUserIds.includes(t.userId) || t.userId === 'all')
      );

      // Também incluir Cash Count (Novo serviço)
      const cashCount = transactions.filter(t => t.source === 'cash_count' && !t.excludeFromGlobal && (visibleUserIds.includes(t.userId) || t.userId === 'all'));
      filtered = [...filtered, ...cashCount];

      if (!showPartners && currentUserId !== 'all') {
          filtered = filtered.filter(t => t.userId === currentUserId);
      }
      return filtered;
  }, [transactions, showPartners, currentUserId, users]);

  const [listStartDate, setListStartDate] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]);
  const [listEndDate, setListEndDate] = useState(new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString().split('T')[0]);
  const [sortConfig, setSortConfig] = useState<{ key: SortKey, direction: 'asc' | 'desc' }>({ key: 'date', direction: 'desc' });

  const formatDuration = (hours: number | undefined) => { if (hours === undefined || hours === 0) return '--'; const totalMinutes = Math.round(hours * 60); const h = Math.floor(totalMinutes / 60); const m = totalMinutes % 60; if (h === 0) return `${m}min`; if (m === 0) return `${h}h`; return `${h}h ${m}m`; };
  
  const parseSmartHours = (input: string): number => { 
      if (!input) return 0; 
      if (input.includes(':')) { 
          const [h, m] = input.split(':').map(Number); 
          return (h || 0) + (m || 0) / 60; 
      } 
      const num = parseFloat(input.replace(',', '.')); 
      if (isNaN(num)) return 0; 
      if (!input.includes('.') && !input.includes(',') && num >= 10) return num / 60; 
      return num; 
  };

  const canUserEdit = (transactionOwnerId: string, isCollective: boolean = false) => {
      const session = localStorage.getItem('finance_flow_session');
      if (!session) return false;
      const loggedInUser = JSON.parse(session);

      const isItemCollective = isCollective || transactionOwnerId === 'all';

      if (loggedInUser.isAdmin || loggedInUser.id === 'admin_master') return true;
      if (transactionOwnerId === loggedInUser.id) return true;

      if (isItemCollective) {
          if (loggedInUser.isMember) return true;
          if (loggedInUser.isDirector || loggedInUser.isSupervisor || loggedInUser.isGroupAssistant) return true;
      }

      const targetUser = users.find(u => u.id === transactionOwnerId);
      if (!targetUser) return false;

      if (loggedInUser.groupId !== targetUser.groupId) return false;

      if (loggedInUser.isDirector) return true;
      if (loggedInUser.isSupervisor) return targetUser.isGroupAssistant || targetUser.isMember;
      if (loggedInUser.isGroupAssistant) return targetUser.isMember;
      if (loggedInUser.isMember) return targetUser.isGroupAssistant ? true : false;

      return false;
  };

  const getSmartDurationLabel = (input: string): string => {
      if (!input) return "";
      if (input.includes(':')) {
          const [h, m] = input.split(':').map(Number);
          if (isNaN(h)) return "";
          return `${h}h ${m || 0}m`;
      }
      const num = parseFloat(input.replace(',', '.'));
      if (isNaN(num)) return "";
      if (num >= 10 && !input.includes('.') && !input.includes(',')) {
          const h = Math.floor(num / 60);
          const m = num % 60;
          return `${h}h ${m}m`;
      }
      const h = Math.floor(num);
      const m = Math.round((num - h) * 60);
      return `${h}h ${m}m`;
  };

  const getCurrencySymbol = () => {
      if (currencyCode === 'BRL') return 'R$';
      if (currencyCode === 'USD') return '$';
      return '€';
  };

  const meses = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
  const diasDaSemanaLabels = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  const sortedWeekLabels = useMemo(() => { const labels = [...diasDaSemanaLabels]; const rotated = [...labels.slice(firstDayOfWeek), ...labels.slice(0, firstDayOfWeek)]; return rotated; }, [firstDayOfWeek]);
  const anos = useMemo(() => { const range = []; for (let i = 2019; i <= 2096; i++) range.push(i); return range; }, []);
  
  // FERIADOS INTERNACIONAIS DINÂMICOS
  const feriadosAtuais = useMemo(() => { 
      const ano = currentMonth.getFullYear(); 
      const fullFormat = (d: Date) => d.toISOString().split('T')[0];
      const feriados: Record<string, { nome: string }> = {};

      const getPascoa = (y: number) => { const f = Math.floor, G = y % 19, C = f(y / 100), H = (C - f(C / 4) - f((8 * C + 13) / 25) + 19 * G + 15) % 30, I = H - f(H / 28) * (1 - f(29 / (H + 1)) * f((21 - G) / 11)), J = (y + f(y / 4) + I + 2 - C + f(C / 4)) % 7, L = I - J, mes = 3 + f((L + 40) / 44), dia = L + 28 - 31 * f(mes / 4); return new Date(y, mes - 1, dia); }; 
      const pascoa = getPascoa(ano); 
      const sextaSanta = new Date(pascoa); sextaSanta.setDate(pascoa.getDate() - 2); 
      const corpusChristi = new Date(pascoa); corpusChristi.setDate(pascoa.getDate() + 60);

      // Comuns
      feriados[fullFormat(new Date(ano, 0, 1))] = { nome: "Ano Novo" };
      feriados[fullFormat(new Date(ano, 11, 25))] = { nome: "Natal" };

      if (countryCode === 'BR') {
          feriados[fullFormat(new Date(ano, 3, 21))] = { nome: "Tiradentes" };
          feriados[fullFormat(new Date(ano, 4, 1))] = { nome: "Dia do Trabalho" };
          feriados[fullFormat(new Date(ano, 8, 7))] = { nome: "Independência" };
          feriados[fullFormat(new Date(ano, 9, 12))] = { nome: "Nsa. Sra. Aparecida" };
          feriados[fullFormat(new Date(ano, 10, 2))] = { nome: "Finados" };
          feriados[fullFormat(new Date(ano, 10, 15))] = { nome: "Proc. da República" };
          feriados[fullFormat(new Date(ano, 1, 28))] = { nome: "Carnaval" }; // Aprox
          feriados[fullFormat(sextaSanta)] = { nome: "Sexta-feira Santa" };
          feriados[fullFormat(corpusChristi)] = { nome: "Corpus Christi" };
      } else if (countryCode === 'PT') {
          feriados[fullFormat(new Date(ano, 3, 25))] = { nome: "Dia da Liberdade" };
          feriados[fullFormat(new Date(ano, 4, 1))] = { nome: "Dia do Trabalhador" };
          feriados[fullFormat(new Date(ano, 5, 10))] = { nome: "Dia de Portugal" };
          feriados[fullFormat(new Date(ano, 7, 15))] = { nome: "Assunção de Nossa Senhora" };
          feriados[fullFormat(new Date(ano, 9, 5))] = { nome: "Implantação da República" };
          feriados[fullFormat(new Date(ano, 10, 1))] = { nome: "Dia de Todos os Santos" };
          feriados[fullFormat(new Date(ano, 11, 1))] = { nome: "Restauração da Independência" };
          feriados[fullFormat(new Date(ano, 11, 8))] = { nome: "Imaculada Conceição" };
          feriados[fullFormat(sextaSanta)] = { nome: "Sexta-feira Santa" };
          feriados[fullFormat(pascoa)] = { nome: "Páscoa" };
      } else if (countryCode === 'US') {
          feriados[fullFormat(new Date(ano, 6, 4))] = { nome: "Independence Day" };
          feriados[fullFormat(new Date(ano, 10, 11))] = { nome: "Veterans Day" };
          feriados[fullFormat(new Date(ano, 11, 25))] = { nome: "Christmas Day" };
          // ... (simplificado, muitos feriados US são móveis como Thanksgiving)
      } else if (countryCode === 'BE') {
          feriados[fullFormat(new Date(ano, 4, 1))] = { nome: "Labor Day" };
          feriados[fullFormat(new Date(ano, 6, 21))] = { nome: "National Day" };
          feriados[fullFormat(new Date(ano, 10, 1))] = { nome: "All Saints' Day" };
          feriados[fullFormat(new Date(ano, 10, 11))] = { nome: "Armistice Day" };
      }

      return feriados;
  }, [currentMonth, countryCode]);

  const formatarMoeda = (val: number, isContentVisible: boolean = true) => (visibleValues && isContentVisible) ? val.toLocaleString('pt-BR', { style: 'currency', currency: currencyCode }) : `${getCurrencySymbol()} •••••`;
  const obterValorReal = (t: Transaction) => (currentUserId !== 'all' && t.isCollective) ? t.amount / 2 : t.amount;
  
  const stats = useMemo(() => { 
    const filterFn = (t: Transaction) => { 
      if (hiddenTransactions.has(t.id)) return false; 
      if (t.category === 'STATUS_DIA') return false;
      const isService = t.category === 'Serviços'; 
      const isExtra = includeExtras && t.category === 'Extra'; 
      const isExpense = includeExpenses && t.type === TransactionType.EXPENSE; 
      const isCashCount = t.source === 'cash_count';
      return (isService || isExtra || isExpense || isCashCount); 
    }; 
    const calcNet = (t: Transaction) => (t.type === TransactionType.EXPENSE ? -obterValorReal(t) : obterValorReal(t)); 
    
    const hojeStr = new Date().toISOString().split('T')[0]; 
    const dataHojeFormatada = new Date().toLocaleDateString('pt-BR', {weekday: 'long', day:'2-digit', month:'long', year:'numeric'}); 
    const hojeTrans = agendaTransactions.filter(t => t.date === hojeStr && filterFn(t)); 
    const totalHoje = hojeTrans.reduce((s, t) => s + calcNet(t), 0); 
    
    const curr = new Date(); 
    const startOfWeek = new Date(curr.setDate(curr.getDate() - curr.getDay() + (curr.getDay() === 0 ? -6 : 1))); 
    startOfWeek.setHours(0,0,0,0); 
    const endOfWeek = new Date(startOfWeek); 
    endOfWeek.setDate(endOfWeek.getDate() + 6); 
    endOfWeek.setHours(23,59,59,999); 
    const semanaRangeStr = `${startOfWeek.toLocaleDateString('pt-BR', {weekday: 'long', day:'2-digit', month:'long', year:'numeric'})} até ${endOfWeek.toLocaleDateString('pt-BR', {weekday: 'long', day:'2-digit', month:'long', year:'numeric'})}`; 
    const semanaTrans = agendaTransactions.filter(t => { const tDate = new Date(t.date + 'T12:00:00'); return tDate >= startOfWeek && tDate <= endOfWeek && filterFn(t); }); 
    const totalSemana = semanaTrans.reduce((s, t) => s + calcNet(t), 0); 
    
    const viewMesStr = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, '0')}`; 
    const mesReferenciaStr = `${meses[currentMonth.getMonth()]} de ${currentMonth.getFullYear()}`; 
    const mesTrans = agendaTransactions.filter(t => t.date.startsWith(viewMesStr) && filterFn(t)); 
    const totalMes = mesTrans.reduce((s, t) => s + calcNet(t), 0); 
    
    const viewAnoStr = currentMonth.getFullYear().toString(); 
    const anoTrans = agendaTransactions.filter(t => t.date.startsWith(viewAnoStr) && filterFn(t)); 
    const totalAno = anoTrans.reduce((s, t) => s + calcNet(t), 0); 
    
    const semanasBreakdown = []; 
    const firstDayMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1); 
    const lastDayMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0); 
    let currentPtr = new Date(firstDayMonth); 
    while (currentPtr <= lastDayMonth) { 
      const wStart = new Date(currentPtr); 
      const dayOfWeek = currentPtr.getDay(); 
      const diffToSun = dayOfWeek === 0 ? 0 : 7 - dayOfWeek; 
      const wEnd = new Date(currentPtr); 
      wEnd.setDate(currentPtr.getDate() + diffToSun); 
      if (wEnd > lastDayMonth) wEnd.setTime(lastDayMonth.getTime()); 
      const wStartStr = wStart.toISOString().split('T')[0]; 
      const wEndStr = wEnd.toISOString().split('T')[0]; 
      const transSemana = agendaTransactions.filter(t => t.date >= wStartStr && t.date <= wEndStr && filterFn(t)); 
      semanasBreakdown.push({ label: `Semana ${semanasBreakdown.length + 1}`, range: `${wStart.toLocaleDateString('pt-BR', {day:'2-digit', month:'2-digit', year:'numeric'})} - ${wEnd.toLocaleDateString('pt-BR', {day:'2-digit', month:'2-digit', year:'numeric'})}`, value: transSemana.reduce((s, t) => s + calcNet(t), 0), clients: transSemana.filter(t => t.category === 'Serviços').length, transactions: transSemana }); 
      currentPtr.setDate(wEnd.getDate() + 1); 
    } 
    
    const breakdownMensalAnual = meses.map((nome, i) => { 
      const mKey = `${currentMonth.getFullYear()}-${String(i + 1).padStart(2, '0')}`; 
      const tms = agendaTransactions.filter(t => t.date.startsWith(mKey) && filterFn(t)); 
      const bruto = tms.filter(t => t.type === TransactionType.INCOME).reduce((s, t) => s + obterValorReal(t), 0); 
      const gasto = tms.filter(t => t.type === TransactionType.EXPENSE).reduce((s, t) => s + obterValorReal(t), 0); 
      return { nome, mKey, bruto, gasto, liquido: bruto - gasto, clients: tms.filter(t => t.category === 'Serviços').length, transactions: tms }; 
    }); 
    
    return { totalHoje, totalSemana, totalMes, totalAno, hojeTrans, semanaTrans, mesTrans, anoTrans, semanasBreakdown, breakdownMensalAnual, dataHojeFormatada, semanaRangeStr, mesReferenciaStr, anoReferencia: currentMonth.getFullYear() }; 
  }, [agendaTransactions, includeExtras, includeExpenses, hiddenTransactions, currentUserId, currentMonth, meses]);
  
  const itensLista = useMemo(() => { let lista = agendaTransactions.filter(t => t.date >= listStartDate && t.date <= listEndDate); if (searchTerm) { const s = searchTerm.toLowerCase(); lista = lista.filter(t => { const user = users.find(u => u.id === t.userId); const dateObj = new Date(t.date + 'T12:00:00'); const dia = dateObj.getDate().toString(); const mesNome = meses[dateObj.getMonth()].toLowerCase(); const ano = dateObj.getFullYear().toString(); const dataFull = dateObj.toLocaleDateString('pt-BR'); const valorStr = t.amount.toString(); const valorRealStr = obterValorReal(t).toFixed(2).toString(); return ( t.description.toLowerCase().includes(s) || t.category.toLowerCase().includes(s) || (user?.name || '').toLowerCase().includes(s) || (t.time || '').toLowerCase().includes(s) || dia === s || mesNome.includes(s) || ano === s || dataFull.includes(s) || valorStr.includes(s) || valorRealStr.includes(s) ); }); } lista = lista.filter(t => (t.category === 'Serviços' || (includeExtras && t.category === 'Extra') || (includeExpenses && t.type === TransactionType.EXPENSE) || t.source === 'cash_count')); const visiveis = lista.filter(t => !hiddenTransactions.has(t.id)); return visiveis.sort((a, b) => { let valA: any = a[sortConfig.key] || 0; let valB: any = b[sortConfig.key] || 0; if (sortConfig.key === 'amount') { valA = obterValorReal(a); valB = obterValorReal(b); } const res = valA < valB ? -1 : valA > valB ? 1 : 0; return sortConfig.direction === 'desc' ? -res : res; }); }, [agendaTransactions, listStartDate, listEndDate, searchTerm, sortConfig, includeExtras, includeExpenses, hiddenTransactions, currentUserId, users, meses]);
  const listTotals = useMemo(() => { const income = itensLista.filter(t => t.type === TransactionType.INCOME).reduce((s, t) => s + obterValorReal(t), 0); const expense = itensLista.filter(t => t.type === TransactionType.EXPENSE).reduce((s, t) => s + obterValorReal(t), 0); const clients = itensLista.filter(t => t.category === 'Serviços').length; return { income, expense, net: income - expense, clients }; }, [itensLista]);
  
  const diasCalendario = useMemo(() => { 
      const ano = currentMonth.getFullYear(); 
      const mes = currentMonth.getMonth(); 
      const primeiraDataMes = new Date(ano, mes, 1); 
      let primeiroIndiceDia = (primeiraDataMes.getDay() - firstDayOfWeek + 7) % 7; 
      const diasNoMes = new Date(ano, mes + 1, 0).getDate(); 
      const dias = []; 
      for (let i = 0; i < primeiroIndiceDia; i++) dias.push(null); 
      for (let i = 1; i <= diasNoMes; i++) { 
          const dStr = `${ano}-${String(mes + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`; 
          const transDia = agendaTransactions.filter(t => t.date === dStr); 
          const srvTrans = transDia.filter(t => (t.category === 'Serviços' || t.source === 'cash_count') && !hiddenTransactions.has(t.id)); 
          const extraTrans = transDia.filter(t => t.category === 'Extra' && !hiddenTransactions.has(t.id)); 
          const expTrans = transDia.filter(t => t.type === TransactionType.EXPENSE && !hiddenTransactions.has(t.id)); 
          
          const statusTrans = transDia
            .filter(t => t.category === 'STATUS_DIA')
            .sort((a, b) => {
                const priorityA = STATUS_TYPES[a.description]?.priority || 0;
                const priorityB = STATUS_TYPES[b.description]?.priority || 0;
                return priorityB - priorityA;
            })[0];
            
          const dayStatus = statusTrans ? statusTrans.description : null;

          dias.push({ 
              dia: i, 
              data: dStr, 
              transactions: transDia, 
              srv: srvTrans.reduce((acc, t) => acc + obterValorReal(t), 0), 
              extra: extraTrans.reduce((acc, t) => acc + obterValorReal(t), 
              0), 
              exp: expTrans.reduce((acc, t) => acc + obterValorReal(t), 0), 
              contagemSrv: srvTrans.length, 
              contagemExtra: extraTrans.length, 
              contagemExp: expTrans.length, 
              feriado: feriadosAtuais[dStr],
              dayStatus,
              statusId: statusTrans?.id
          }); 
      } 
      return dias; 
  }, [currentMonth, agendaTransactions, hiddenTransactions, currentUserId, feriadosAtuais, firstDayOfWeek]);
  
  const currentSelectedDayData = useMemo(() => { if (!selectedDayDate) return null; return diasCalendario.find(d => d && d.data === selectedDayDate) || null; }, [selectedDayDate, diasCalendario]);

  const [dadosForm, setDadosForm] = useState({ date: new Date().toISOString().split('T')[0], time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), hoursWorked: '', description: '', amount: '', type: TransactionType.INCOME, category: 'Serviços', userId: currentUserId === 'all' ? 'user_bruna' : currentUserId, });
  
  const getPlaceholderExemplo = () => { if (dadosForm.type === TransactionType.EXPENSE) return "Supermercado, Aluguel, Uber..."; const isBruna = dadosForm.userId === 'user_bruna'; if (dadosForm.category === 'Serviços') return isBruna ? "Ex: Cliente Maria - Unhas Gel" : "Ex: Atendimento Cliente X"; if (dadosForm.category === 'Extra') return isBruna ? "Ex: Gorjeta Cliente Ana" : "Ex: Venda de Produto / Bônus"; return "Digite a descrição..."; };
  
  const salvarRegistro = (e: React.FormEvent) => { 
      e.preventDefault(); 
      if (!dadosForm.description.trim()) { alert("A descrição é obrigatória."); return; }
      if (!dadosForm.amount) { alert("O valor é obrigatório."); return; }
      if (dadosForm.type !== TransactionType.EXPENSE && dadosForm.userId !== 'user_luiz' && !dadosForm.hoursWorked) { 
          alert("A duração do atendimento é obrigatória."); return; 
      } 
      const finalHours = dadosForm.type === TransactionType.EXPENSE ? 0 : parseSmartHours(dadosForm.hoursWorked); 
      const payload = { ...dadosForm, amount: parseFloat(dadosForm.amount), hoursWorked: finalHours, source: 'agenda' as const }; 
      if (editingTransaction) onUpdateTransaction({ ...payload, id: editingTransaction.id } as Transaction); 
      else onAddTransaction(payload as any); 
      setIsFormOpen(false); 
      setEditingTransaction(null); 
  };

  const handleSetDayStatus = (statusName: string) => {
      if (!selectedDayDate) return;
      const existingStatus = currentSelectedDayData?.transactions.find(t => t.category === 'STATUS_DIA');
      if (existingStatus) {
          if (existingStatus.description === statusName) {
              onDeleteTransaction(existingStatus.id);
          } else {
              onUpdateTransaction({ ...existingStatus, description: statusName });
          }
      } else {
          onAddTransaction({
              date: selectedDayDate,
              time: '00:00',
              description: statusName,
              amount: 0,
              type: TransactionType.INCOME, 
              category: 'STATUS_DIA',
              userId: currentUserId === 'all' ? (users[0]?.id || 'user_bruna') : currentUserId,
              source: 'agenda'
          });
      }
  };

  const handleConfirmDelete = (id: string) => { onDeleteTransaction(id); setIsFormOpen(false); setEditingTransaction(null); setIsDeletingConfirm(false); };
  const handleDownloadElementAsImage = async (element: HTMLElement | null, fileName: string) => { if (!element) return; const html2canvasLib = (window as any).html2canvas; if (!html2canvasLib) return; try { const isDark = document.documentElement.classList.contains('dark'); const canvas = await html2canvasLib(element, { backgroundColor: isDark ? '#0f172a' : '#ffffff', scale: 2, useCORS: true, windowWidth: 1600, windowHeight: element.scrollHeight + 200, onclone: (clonedDoc: Document) => { const scrollables = clonedDoc.querySelectorAll('.overflow-y-auto, .overflow-x-auto, .overflow-hidden, .max-h-\\[95vh\\], .max-h-\\[90vh\\]'); scrollables.forEach((el: any) => { el.style.overflow = 'visible'; el.style.height = 'auto'; el.style.maxHeight = 'none'; el.style.width = 'auto'; }); clonedDoc.querySelectorAll('[data-html2canvas-ignore="true"]').forEach((el: any) => { el.style.display = 'none'; }); } }); const link = document.createElement('a'); link.download = `${fileName}_${new Date().toISOString().split('T')[0]}.png`; link.href = canvas.toDataURL('image/png'); link.click(); } catch (error) { console.error("Erro ao gerar imagem:", error); } };
  const handleToggleHideTransaction = (id: string) => { const newSet = new Set(hiddenTransactions); if (newSet.has(id)) newSet.delete(id); else newSet.add(id); setHiddenTransactions(newSet); };
  const handleExportTable = () => { const headers = ['Data', 'Hora', 'Serviço', 'Descricao', 'Usuario', 'Horas', 'Valor']; const rows = itensLista.map(t => [new Date(t.date).toLocaleDateString('pt-BR'), t.time || '', t.category, t.description, users.find(u => u.id === t.userId)?.name || '', t.hoursWorked || 0, t.amount]); const csv = [headers, ...rows].map(r => r.join(',')).join('\n'); const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' }); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = `listagem_agenda_${new Date().toISOString().split('T')[0]}.csv`; link.click(); };
  const handleImportTable = (e: React.ChangeEvent<HTMLInputElement>) => { const file = e.target.files?.[0]; if (!file) return; const reader = new FileReader(); reader.onload = (evt) => { const text = evt.target?.result as string; const lines = text.split('\n').slice(1); lines.forEach(line => { const parts = line.split(','); if (parts.length >= 7) { onAddTransaction({ date: parts[0], time: parts[1], category: parts[2], description: parts[3], userId: currentUserId === 'all' ? users[0].id : currentUserId, hoursWorked: parseFloat(parts[5]), amount: parseFloat(parts[6]), type: TransactionType.INCOME, source: 'agenda' }); } }); }; reader.readAsText(file); };
  
  const getPieData = (transactions: Transaction[]) => { const data: Record<string, number> = {}; transactions.forEach(t => { const key = t.type === TransactionType.INCOME ? t.category : 'Despesas'; data[key] = (data[key] || 0) + obterValorReal(t); }); return Object.entries(data).map(([name, value]) => ({ name, value })); };
  const getTimelineData = (transactions: Transaction[]) => { const data: Record<string, number> = {}; [...transactions].sort((a,b) => a.date.localeCompare(b.date)).forEach(t => { const key = new Date(t.date + 'T12:00:00').toLocaleDateString('pt-BR', {day:'2-digit', month:'2-digit'}); const val = t.type === TransactionType.INCOME ? obterValorReal(t) : -obterValorReal(t); data[key] = (data[key] || 0) + val; }); return Object.entries(data).map(([name, value]) => ({ name, value })); };
  const getScatterData = (transactions: Transaction[]) => { return transactions.map(t => { const [h, m] = (t.time || '12:00').split(':').map(Number); return { time: h + (m/60), value: obterValorReal(t), name: t.description }; }); };
  const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#f43f5e', '#8b5cf6', '#06b6d4', '#ec4899'];
  
  const HighlightedText = ({ text, highlight }: { text: string, highlight: string }) => { if (!highlight.trim()) return <span>{text}</span>; const regex = new RegExp(`(${highlight})`, 'gi'); const parts = text.split(regex); return ( <span> {parts.map((part, i) => regex.test(part) ? <mark key={i} className="bg-blue-100 text-blue-800 dark:bg-blue-500 dark:text-white rounded-sm px-0.5">{part}</mark> : <span key={i}>{part}</span> )} </span> ); };
  const getCategoryIcon = (cat: string) => { if (cat === 'Serviços') return <Users size={16}/>; if (cat === 'Extra') return <Sparkles size={16}/>; return <TrendingDown size={16}/>; };
  
  const ViewModeSelector = ({ mode, setMode }: { mode: ModalViewMode, setMode: (m: ModalViewMode) => void }) => { const [showDropdown, setShowDropdown] = useState(false); const groups = [ { label: 'Ícones', items: [ { id: 'icons-sm', label: 'Pequeno', icon: <MoreHorizontal size={14}/> }, { id: 'icons-md', label: 'Médio', icon: <Layout size={14}/> }, { id: 'icons-lg', label: 'Grande', icon: <Maximize2 size={14}/> } ]}, { label: 'Estrutura', items: [ { id: 'list', label: 'Lista', icon: <ListIcon size={14}/> }, { id: 'detailed', label: 'Detalhes', icon: <AlignLeft size={14}/> }, { id: 'content', label: 'Conteúdo', icon: <FileText size={14}/> }, { id: 'table', label: 'Tabela', icon: <TableIcon size={14}/> } ]}, { label: 'Gráficos', items: [ { id: 'pie', label: 'Pizza', icon: <PieIcon size={14}/> }, { id: 'bar', label: 'Barras', icon: <Activity size={14}/> }, { id: 'column', label: 'Colunas', icon: <BarChart3 size={14}/> }, { id: 'line', label: 'Linhas', icon: <LineIcon size={14}/> }, { id: 'area', label: 'Área', icon: <TrendingUp size={14}/> }, { id: 'scatter', label: 'Dispersão', icon: <MousePointer2 size={14}/> } ]} ]; return ( <div className="relative shrink-0"> <button onClick={() => setShowDropdown(!showDropdown)} className="flex items-center gap-2 px-3 py-2 bg-white dark:bg-slate-800 border-2 dark:border-slate-700 rounded-xl text-[9px] font-black uppercase shadow-sm hover:border-blue-500 transition-all"> <Layout size={14} className="text-blue-500"/> <span className="hidden sm:inline">Visualização:</span> {mode.replace('-', ' ')} </button> {showDropdown && ( <> <div className="fixed inset-0 z-[180]" onClick={() => setShowDropdown(false)}></div> <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-900 border-2 dark:border-slate-800 rounded-3xl shadow-2xl z-[190] p-3 animate-scale-in max-h-[60vh] overflow-y-auto custom-scrollbar"> {groups.map(group => ( <div key={group.label} className="mb-3 last:mb-0"> <p className="text-[7px] font-black text-slate-400 uppercase tracking-widest mb-1.5 px-2">{group.label}</p> <div className="grid grid-cols-1 gap-0.5"> {group.items.map(item => ( <button key={item.id} onClick={() => { setMode(item.id as ModalViewMode); setShowDropdown(false); }} className={`flex items-center justify-between w-full p-2 rounded-xl transition-all ${mode === item.id ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600' : 'hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500'}`} > <div className="flex items-center gap-2.5"> <span className={mode === item.id ? 'text-blue-600' : 'text-slate-300'}>{item.icon}</span> <span className="text-[9px] font-black uppercase">{item.label}</span> </div> {mode === item.id && <Check size={10} strokeWidth={4} />} </button> ))} </div> </div> ))} </div> </> )} </div> ); };
  const renderDataView = (data: Transaction[], mode: ModalViewMode) => { switch (mode) { case 'icons-sm': case 'icons-md': case 'icons-lg': const size = mode === 'icons-sm' ? 'w-10 h-10' : mode === 'icons-md' ? 'w-16 h-16' : 'w-24 h-24'; const iconSize = mode === 'icons-sm' ? 16 : mode === 'icons-md' ? 24 : 40; return ( <div className="flex flex-wrap gap-3 justify-center py-6"> {data.map(t => ( <div key={t.id} title={`${t.description}: ${formatarMoeda(obterValorReal(t))}`} className={`${size} rounded-2xl flex items-center justify-center transition-all hover:scale-110 cursor-pointer shadow-sm border dark:border-slate-800 ${t.type === TransactionType.INCOME ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600' : 'bg-rose-50 dark:bg-rose-900/20 text-rose-600'}`}> {getCategoryIcon(t.category)} </div> ))} </div> ); case 'table': return ( <div className="overflow-x-auto rounded-3xl border-2 dark:border-slate-800"> <table className="w-full text-left text-[10px]"> <thead className="bg-slate-100 dark:bg-slate-800 text-slate-500 font-black uppercase"> <tr> <th className="px-4 py-3">Data/Hora</th> <th className="px-4 py-3">Descrição</th> <th className="px-4 py-3">Responsável</th> <th className="px-4 py-3 text-right">Valor</th> </tr> </thead> <tbody className="divide-y dark:divide-slate-800"> {data.map(t => ( <tr key={t.id} className="dark:text-slate-300"> <td className="px-4 py-3 font-mono whitespace-nowrap">{new Date(t.date+'T12:00:00').toLocaleDateString('pt-BR', {day:'2-digit', month:'2-digit'})} {t.time || '--:--'}</td> <td className="px-4 py-3 uppercase font-bold">{t.description}</td> <td className="px-4 py-3">{users.find(u => u.id === t.userId)?.name.split(' ')[0]}</td> <td className={`px-4 py-3 text-right font-black ${t.type === TransactionType.INCOME ? 'text-emerald-500' : 'text-rose-500'}`}>{formatarMoeda(obterValorReal(t))}</td> </tr> ))} </tbody> </table> </div> ); case 'content': return ( <div className="grid grid-cols-1 md:grid-cols-2 gap-4"> {data.map(t => ( <div key={t.id} className="p-6 bg-white dark:bg-slate-800 rounded-[2rem] border-2 dark:border-slate-700 shadow-sm space-y-4"> <div className="flex justify-between items-start"> <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-2xl text-blue-600">{getCategoryIcon(t.category)}</div> <span className="text-[10px] font-black text-slate-400 uppercase font-mono">{new Date(t.date+'T12:00:00').toLocaleDateString('pt-BR', {day:'2-digit', month:'2-digit'})} {t.time || '--:--'}</span> </div> <div> <h5 className="text-sm font-black dark:text-white uppercase leading-tight">{t.description}</h5> <p className="text-[9px] text-slate-400 font-bold uppercase mt-1">Categoria: {t.category}</p> </div> <div className="pt-4 border-t dark:border-slate-700 flex justify-between items-center"> <div className="flex items-center gap-2"> <div className="w-5 h-5 rounded-full" style={{backgroundColor: users.find(u => u.id === t.userId)?.color}}></div> <span className="text-[9px] font-black text-slate-500 uppercase">{users.find(u => u.id === t.userId)?.name}</span> </div> <p className={`text-xl font-black ${t.type === TransactionType.INCOME ? 'text-emerald-500' : 'text-rose-500'}`}>{formatarMoeda(obterValorReal(t))}</p> </div> </div> ))} </div> ); case 'pie': return ( <div className="h-[400px] w-full"> <ResponsiveContainer width="100%" height="100%"> <PieChart> <Pie data={getPieData(data)} cx="50%" cy="50%" innerRadius={80} outerRadius={140} paddingAngle={5} dataKey="value"> {getPieData(data).map((_, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)} </Pie> <RechartsTooltip formatter={(val: number) => formatarMoeda(val)} /> <Legend /> </PieChart> </ResponsiveContainer> </div> ); case 'bar': return ( <div className="h-[400px] w-full"> <ResponsiveContainer width="100%" height="100%"> <BarChart data={getPieData(data)} layout="vertical"> <CartesianGrid strokeDasharray="3 3" horizontal={false} opacity={0.1} /> <XAxis type="number" hide /> <YAxis dataKey="name" type="category" width={80} tick={{fontSize: 9, fontWeight: 'bold'}} /> <RechartsTooltip formatter={(val: number) => formatarMoeda(val)} /> <Bar dataKey="value" fill="#3b82f6" radius={[0, 10, 10, 0]} /> </BarChart> </ResponsiveContainer> </div> ); case 'column': return ( <div className="h-[400px] w-full"> <ResponsiveContainer width="100%" height="100%"> <BarChart data={getPieData(data)}> <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.1} /> <XAxis dataKey="name" tick={{fontSize: 9, fontWeight: 'bold'}} /> <YAxis hide /> <RechartsTooltip formatter={(val: number) => formatarMoeda(val)} /> <Bar dataKey="value" fill="#3b82f6" radius={[10, 10, 0, 0]} /> </BarChart> </ResponsiveContainer> </div> ); case 'line': return ( <div className="h-[400px] w-full"> <ResponsiveContainer width="100%" height="100%"> <LineChart data={getTimelineData(data)}> <CartesianGrid strokeDasharray="3 3" opacity={0.1} /> <XAxis dataKey="name" tick={{fontSize: 9, fontWeight: 'bold'}} /> <YAxis hide /> <RechartsTooltip formatter={(val: number) => formatarMoeda(val)} /> <Line type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={4} dot={{r: 6}} /> </LineChart> </ResponsiveContainer> </div> ); case 'area': return ( <div className="h-[400px] w-full"> <ResponsiveContainer width="100%" height="100%"> <AreaChart data={getTimelineData(data)}> <defs> <linearGradient id="colorArea" x1="0" y1="0" x2="0" y2="1"> <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/> <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/> </linearGradient> </defs> <CartesianGrid strokeDasharray="3 3" opacity={0.1} /> <XAxis dataKey="name" tick={{fontSize: 9, fontWeight: 'bold'}} /> <YAxis hide /> <RechartsTooltip formatter={(val: number) => formatarMoeda(val)} /> <Area type="monotone" dataKey="value" stroke="#3b82f6" fillOpacity={1} fill="url(#colorArea)" /> </AreaChart> </ResponsiveContainer> </div> ); case 'scatter': return ( <div className="h-[400px] w-full"> <ResponsiveContainer width="100%" height="100%"> <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}> <CartesianGrid opacity={0.1} /> <XAxis type="number" dataKey="time" name="Horário" domain={[0, 24]} tickFormatter={(h) => `${Math.floor(h)}:00`} /> <YAxis type="number" dataKey="value" name="Valor" tickFormatter={(v) => `${getCurrencySymbol()}${v}`} /> <ZAxis type="number" range={[100, 1000]} /> <RechartsTooltip cursor={{ strokeDasharray: '3 3' }} formatter={(val: number) => formatarMoeda(val)} /> <Scatter name="Lançamentos" data={getScatterData(data)} fill="#3b82f6" /> </ScatterChart> </ResponsiveContainer> </div> ); case 'detailed': return ( <div className="space-y-3"> {data.map(t => { const user = users.find(u => u.id === t.userId); return ( <div key={t.id} className="p-5 bg-slate-50 dark:bg-slate-800 rounded-2xl flex justify-between items-center border border-transparent hover:border-blue-500 transition-all"> <div> <div className="flex items-center gap-2 mb-1"><span className="text-[9px] font-black text-blue-600 font-mono">{new Date(t.date+'T12:00:00').toLocaleDateString('pt-BR', {day:'2-digit', month:'2-digit'})} às {t.time || '--:--'}</span><span className={`text-[7px] px-2 py-0.5 rounded font-black uppercase ${t.category === 'Serviços' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'}`}>{t.category}</span></div> <p className="text-sm font-black dark:text-white uppercase truncate max-w-[300px]">{t.description}</p> <div className="flex items-center gap-2 mt-1"> <div className="w-4 h-4 rounded-full flex items-center justify-center text-[7px] text-white font-bold" style={{backgroundColor: user?.color}}>{user?.initials}</div> <span className="text-[8px] font-bold text-slate-400 uppercase">{user?.name}</span> </div> </div> <div className="text-right"><p className={`text-lg font-black tracking-tighter ${t.type === TransactionType.INCOME ? 'text-emerald-500' : 'text-rose-500'}`}>{formatarMoeda(obterValorReal(t))}</p></div> </div> ); })} </div> ); default: return ( <div className="grid grid-cols-1 sm:grid-cols-2 gap-3"> {data.map(t => { const user = users.find(u => u.id === t.userId); return ( <div key={t.id} className="p-4 bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800 flex justify-between items-center"> <div><p className="text-[7px] font-black text-blue-600 font-mono mb-0.5">{new Date(t.date+'T12:00:00').toLocaleDateString('pt-BR', {day:'2-digit', month:'2-digit'})} {t.time}</p><p className="text-[9px] font-black text-slate-700 dark:text-slate-200 uppercase truncate max-w-[100px]">{t.description}</p> <div className="flex items-center gap-1 mt-0.5"> <div className="w-3 h-3 rounded-full flex items-center justify-center text-[6px] text-white font-bold" style={{backgroundColor: user?.color}}>{user?.initials}</div> <span className="text-[7px] text-slate-400 uppercase">{user?.name.split(' ')[0]}</span> </div> </div> <div className="text-right"><p className="text-[11px] font-black text-emerald-500">{formatarMoeda(obterValorReal(t))}</p></div> </div> ); })} </div> ); } };

  const renderFinancialSummary = (data: Transaction[]) => {
    const income = data.filter(t => t.type === TransactionType.INCOME).reduce((acc, t) => acc + obterValorReal(t), 0);
    const expense = data.filter(t => t.type === TransactionType.EXPENSE).reduce((acc, t) => acc + obterValorReal(t), 0);
    const balance = income - expense;

    return (
        <div className="bg-slate-900 text-white p-6 rounded-[2rem] shadow-xl mb-6 border-4 border-slate-800 relative overflow-hidden group shrink-0">
            <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity"><Calculator size={100} /></div>
            <div className="relative z-10">
                <div className="flex items-center gap-3 mb-6 border-b border-slate-700 pb-4">
                    <div className="p-2 bg-blue-600 rounded-lg"><Calculator size={20} /></div>
                    <h4 className="font-black uppercase tracking-widest text-sm">Resumo Consolidado</h4>
                </div>
                <div className="space-y-3 font-mono text-xs sm:text-sm">
                    <div className="flex justify-between items-center">
                        <span className="text-slate-400 font-bold uppercase tracking-wider flex items-center gap-2"><ArrowUpRight size={14} className="text-emerald-500"/> Entradas Totais</span>
                        <span className="text-emerald-400 font-black tracking-tighter">{formatarMoeda(income)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                        <span className="text-slate-400 font-bold uppercase tracking-wider flex items-center gap-2"><ArrowDownRight size={14} className="text-rose-500"/> Saídas Totais</span>
                        <span className="text-rose-400 font-black tracking-tighter">-{formatarMoeda(expense)}</span>
                    </div>
                    <div className="h-px bg-slate-700 my-3"></div>
                    <div className="flex justify-between items-end">
                        <span className="text-blue-400 font-black uppercase tracking-widest text-[10px] mb-1">Saldo Líquido Acumulado</span>
                        <span className={`text-2xl sm:text-3xl font-black tracking-tighter ${balance >= 0 ? 'text-white' : 'text-rose-500'}`}>{formatarMoeda(balance)}</span>
                    </div>
                </div>
            </div>
        </div>
    );
  };

  const navigateSearch = (dir: 'next' | 'prev') => {
      if (itensLista.length === 0) return;
      let newIdx = searchIndex;
      if (dir === 'next') newIdx = (searchIndex + 1) % itensLista.length;
      else newIdx = (searchIndex - 1 + itensLista.length) % itensLista.length;
      setSearchIndex(newIdx);
  };

  return (
    <div className="space-y-4 sm:space-y-6 animate-fade-in pb-24 px-1 sm:px-0 transition-colors relative pt-12">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-4 no-print">
        <div className="w-full text-left lg:text-left flex items-start gap-4 justify-start lg:justify-start">
          <div>
            <div className="flex items-center gap-3 mb-1 justify-start lg:justify-start">
              <div className="p-2 bg-blue-600 text-white rounded-xl shadow-lg"><CalendarIcon size={20} /></div>
              <h2 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tighter uppercase leading-none">Minha Agenda</h2>
            </div>
            <div className="flex flex-wrap items-center gap-2 mt-2 justify-start lg:justify-start">
              <span className="text-[9px] font-black uppercase bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded text-slate-400 flex items-center gap-1"><Globe size={10}/> {countryCode}</span>
              <button onClick={() => setIncludeExtras(!includeExtras)} className={`px-3 py-1.5 rounded-full text-[9px] font-black uppercase transition-all flex items-center gap-1.5 ${includeExtras ? 'bg-amber-50 text-white shadow-md' : 'bg-slate-200 dark:bg-slate-800 text-slate-400'}`}>{includeExtras ? <Eye size={10}/> : <EyeOff size={10}/>} Extras</button>
              <button onClick={() => setIncludeExpenses(!includeExpenses)} className={`px-3 py-1.5 rounded-full text-[9px] font-black uppercase transition-all flex items-center gap-1.5 ${includeExpenses ? 'bg-rose-500 text-white shadow-md' : 'bg-slate-200 dark:bg-slate-800 text-slate-400'}`}>{includeExpenses ? <Eye size={10}/> : <EyeOff size={10}/>} Despesas</button>
              
              {hasPartners && (
                  <button onClick={() => setShowPartners(!showPartners)} className={`px-3 py-1.5 rounded-full text-[9px] font-black uppercase transition-all flex items-center gap-1.5 ${showPartners ? 'bg-indigo-600 text-white shadow-md' : 'bg-slate-200 dark:bg-slate-800 text-slate-400'}`}>
                      {showPartners ? <Eye size={10}/> : <EyeOff size={10}/>} 
                      {showPartners ? groupLabel : 'Individual'}
                  </button>
              )}
            </div>
          </div>
          <button onClick={() => setShowMainGuide(true)} className="p-2 bg-blue-50 dark:bg-slate-800 text-blue-600 rounded-full hover:bg-blue-100 transition-colors self-start mt-2"><HelpCircle size={18}/></button>
        </div>
        <div className="flex w-full sm:w-auto justify-between sm:justify-end gap-2">
            <button onClick={() => setVisibleValues(!visibleValues)} className="p-3 bg-white dark:bg-slate-900 border-2 dark:border-slate-800 rounded-xl text-slate-300 transition-all shadow-sm">{visibleValues ? <EyeOff size={20}/> : <Eye size={20}/>}</button>
            <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border dark:border-slate-700">
                <button onClick={() => setView('calendar')} className={`px-4 py-2 rounded-lg text-[9px] font-black transition-all uppercase ${view === 'calendar' ? 'bg-white dark:bg-slate-700 text-blue-600 shadow-sm' : 'text-slate-400'}`}>Calendário</button>
                <button onClick={() => setView('list')} className={`px-4 py-2 rounded-lg text-[9px] font-black transition-all uppercase ${view === 'list' ? 'bg-white dark:bg-slate-700 text-blue-600 shadow-sm' : 'text-slate-400'}`}>Listagem</button>
            </div>
        </div>
      </div>

      {showMainGuide && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-sm" onClick={() => setShowMainGuide(false)}></div>
          <div className="bg-white dark:bg-slate-900 rounded-[3rem] w-full max-w-lg p-8 relative z-10 shadow-2xl border-4 dark:border-slate-800 animate-scale-in">
             <div className="flex justify-between items-center mb-6">
               <div className="flex items-center gap-3">
                 <div className="p-3 bg-blue-100 text-blue-600 rounded-xl"><Info size={24}/></div>
                 <h3 className="text-xl font-black uppercase dark:text-white">Guia da Agenda</h3>
               </div>
               <button onClick={() => setShowMainGuide(false)} className="p-2 text-slate-300 hover:text-rose-500"><X size={24}/></button>
             </div>
             <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                <p><strong className="text-blue-600 uppercase text-xs">1. Calendário e Registros:</strong> Clique em um dia para ver os atendimentos ou <strong className="text-emerald-600">registrar novos lançamentos</strong> diretamente na data.</p>
                <p><strong className="text-blue-600 uppercase text-xs">2. Relatórios Rápidos:</strong> Toque nos cards (Hoje, Semana, Mês) para abrir o resumo financeiro imediato.</p>
                <p><strong className="text-blue-600 uppercase text-xs">3. Status do Dia:</strong> Dentro do dia, use os botões coloridos para marcar Folga, Falta, etc.</p>
                {hasPartners && (
                    <p><strong className="text-blue-600 uppercase text-xs">4. Grupo vs Individual:</strong> Use o botão "Dupla/Grupo" ao lado de Despesas para alternar entre ver os dados somados dos parceiros ou apenas os seus.</p>
                )}
                <p><strong className="text-blue-600 uppercase text-xs">5. Gestão de Cards:</strong> Use os botões pequenos de olho no topo para <strong className="text-indigo-600">ocultar ou reexibir</strong> cards que você usa menos (ex: Semanas, Ano).</p>
             </div>
             <button onClick={() => setShowMainGuide(false)} className="w-full mt-8 py-4 bg-slate-900 text-white rounded-2xl font-black uppercase text-xs hover:bg-black">Entendi</button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2 no-print overflow-x-auto pb-2 scrollbar-none">
         {Object.entries(visibleCards).map(([card, isVisible]) => (
            <button key={card} onClick={() => setVisibleCards({...visibleCards, [card as keyof typeof visibleCards]: !isVisible})} className={`px-3 py-1.5 whitespace-nowrap rounded-lg text-[8px] font-black uppercase border-2 transition-all flex items-center gap-2 ${isVisible ? 'bg-slate-100 border-slate-200 text-slate-600' : 'bg-white border-dashed border-slate-300 text-slate-300'}`}>{isVisible ? <EyeOff size={10}/> : <Eye size={10}/>} {card === 'semanasMensais' ? 'Semanas' : card}</button>
         ))}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4 no-print relative">
          {visibleCards.hoje && (
              <button onClick={() => setDetailModal({type: 'hoje', isOpen: true, mode: 'detailed'})} className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-3xl border-2 dark:border-slate-800 shadow-sm group text-center cursor-pointer hover:border-emerald-500 transition-all active:scale-95 outline-none focus:ring-2 focus:ring-emerald-500">
                  <p className="text-[8px] sm:text-[9px] font-black uppercase text-slate-400 tracking-widest mb-1">Hoje - {new Date().toLocaleDateString('pt-BR', {day:'2-digit', month:'2-digit'})}</p>
                  <h3 className="text-sm sm:text-xl font-black text-emerald-500 truncate">{formatarMoeda(stats.totalHoje)}</h3>
                  <p className="text-[7px] font-black text-slate-400 uppercase mt-1">{stats.hojeTrans.length} Atendimentos</p>
              </button>
          )}
          {visibleCards.semanasMensais && (
              <button onClick={() => setDetailModal({type: 'semanasMensais', isOpen: true, mode: 'icons-lg'})} className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-3xl border-2 border-dashed border-blue-200 dark:border-slate-800 shadow-sm text-center cursor-pointer hover:border-blue-500 transition-all active:scale-95 outline-none focus:ring-2 focus:ring-blue-500">
                  <p className="text-[8px] sm:text-[9px] font-black uppercase text-blue-600 tracking-widest mb-1">Semanas: {meses[currentMonth.getMonth()]}</p>
                  <h3 className="text-sm sm:text-xl font-black text-slate-900 dark:text-white truncate">{formatarMoeda(stats.totalMes)}</h3>
                  <p className="text-[7px] font-black text-slate-400 uppercase mt-1">{stats.semanasBreakdown.length} Períodos</p>
              </button>
          )}
          {visibleCards.semana && (
              <button onClick={() => setDetailModal({type: 'semana', isOpen: true, mode: 'detailed'})} className="bg-gradient-to-br from-blue-600 to-indigo-700 p-4 sm:p-5 rounded-3xl shadow-xl text-center cursor-pointer hover:brightness-110 transition-all active:scale-95 outline-none focus:ring-2 focus:ring-white">
                  <p className="text-[8px] sm:text-[9px] font-black uppercase text-white/60 tracking-widest mb-1">Semana Atual</p>
                  <h3 className="text-sm sm:text-xl font-black text-white truncate">{formatarMoeda(stats.totalSemana)}</h3>
                  <p className="text-[7px] font-black text-white/40 uppercase mt-1">{stats.semanaTrans.length} Atendimentos</p>
              </button>
          )}
          {visibleCards.mes && (
              <button onClick={() => setDetailModal({type: 'mes', isOpen: true, mode: 'detailed'})} className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-3xl border-2 dark:border-slate-800 shadow-sm text-center cursor-pointer hover:border-blue-500 transition-all active:scale-95 outline-none focus:ring-2 focus:ring-blue-500">
                  <p className="text-[8px] sm:text-[9px] font-black uppercase text-slate-400 tracking-widest mb-1">Total {meses[currentMonth.getMonth()]}</p>
                  <h3 className="text-sm sm:text-xl font-black text-blue-600 truncate">{formatarMoeda(stats.totalMes)}</h3>
                  <p className="text-[7px] font-black text-slate-400 uppercase mt-1">{stats.mesTrans.length} Atendimentos</p>
              </button>
          )}
          {visibleCards.ano && (
              <button onClick={() => setDetailModal({type: 'ano', isOpen: true, mode: 'icons-lg'})} className="bg-slate-900 text-white p-4 sm:p-5 rounded-3xl border-2 border-slate-800 shadow-2xl text-center cursor-pointer hover:border-blue-500 transition-all active:scale-95 outline-none focus:ring-2 focus:ring-blue-500">
                  <p className="text-[8px] sm:text-[9px] font-black uppercase text-slate-400 tracking-widest mb-1">Balanço {stats.anoReferencia}</p>
                  <h3 className="text-sm sm:text-xl font-black text-white truncate">{formatarMoeda(stats.totalAno)}</h3>
                  <p className="text-[7px] font-black text-slate-400 uppercase mt-1">{stats.anoTrans.length} Atendimentos</p>
              </button>
          )}
      </div>

      {view === 'calendar' ? (
        <div className="bg-white dark:bg-slate-900 rounded-[2rem] border-[4px] border-slate-50 dark:border-slate-800 p-3 sm:p-6 shadow-2xl no-print overflow-hidden text-center relative">
            <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
                <div className="text-center sm:text-left flex items-center gap-4">
                    <button type="button" className="p-3 bg-slate-100 dark:bg-slate-800 rounded-xl text-slate-400 cursor-pointer hover:text-blue-600 transition-all hover:bg-slate-200 dark:hover:bg-slate-700 outline-none focus:ring-2 focus:ring-blue-500" onClick={() => setIsSettingsModalOpen(true)}><SettingsIcon size={20} /></button>
                    <div>
                        <span className="text-[8px] font-black text-slate-300 uppercase tracking-widest">Calendário Interativo</span>
                        <div className="flex items-center gap-3 justify-center sm:justify-start">
                            <h4 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white uppercase leading-none">{meses[currentMonth.getMonth()]}</h4>
                            <h4 className="text-xl sm:text-2xl font-black text-blue-600 uppercase leading-none">{currentMonth.getFullYear()}</h4>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl border dark:border-slate-700">
                    <button onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))} className="p-2 text-slate-400"><ChevronLeft size={16}/></button>
                    <select value={currentMonth.getMonth()} onChange={e => setCurrentMonth(new Date(currentMonth.getFullYear(), parseInt(e.target.value), 1))} className="bg-transparent text-[9px] font-black uppercase outline-none dark:text-white">{meses.map((m, i) => <option key={i} value={i}>{m}</option>)}</select>
                    <select value={currentMonth.getFullYear()} onChange={e => setCurrentMonth(new Date(parseInt(e.target.value), currentMonth.getMonth(), 1))} className="bg-transparent text-[9px] font-black uppercase outline-none dark:text-white">{anos.map(a => <option key={a} value={a}>{a}</option>)}</select>
                    <button onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))} className="p-2 text-slate-400"><ChevronRight size={16}/></button>
                </div>
            </div>
            <div className="grid grid-cols-7 gap-1">
                {sortedWeekLabels.map(d => <div key={d} className="text-center text-[8px] font-black text-slate-300 uppercase py-2 tracking-widest">{d}</div>)}
                {diasCalendario.map((day, i) => {
                    const statusConfig = day?.dayStatus ? STATUS_TYPES[day.dayStatus] : null;
                    
                    // Lógica de Cores da Legenda
                    let cellBg = 'bg-white dark:bg-slate-900 hover:border-blue-500';
                    if (statusConfig) cellBg = statusConfig.color;
                    else if (day) {
                        const net = (day.srv + day.extra) - day.exp;
                        if (net > 0) cellBg = 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-100 dark:border-emerald-900/30';
                        else if (net < 0) cellBg = 'bg-rose-50/50 dark:bg-rose-950/20 border-rose-100 dark:border-rose-900/30';
                    } else {
                        cellBg = 'opacity-0 pointer-events-none';
                    }

                    const StatusIcon = statusConfig?.icon;

                    return (
                        <div key={i} onClick={() => day && setSelectedDayDate(day.data)} className={`aspect-square border dark:border-slate-800 rounded-xl p-1 relative transition-all duration-300 ${cellBg} ${day ? 'cursor-pointer active:scale-95' : ''}`}>
                            {day && (
                                <>
                                    <div className="flex justify-between items-start mb-1">
                                        <span className={`text-[9px] sm:text-lg font-black ${statusConfig ? statusConfig.text : (new Date(day.data).toDateString() === new Date().toDateString() ? 'text-blue-600' : 'text-slate-400')}`}>{day.dia}</span>
                                        {day.feriado && <span title={day.feriado.nome}><Star size={10} className="text-amber-400 fill-amber-400 animate-pulse" /></span>}
                                        {statusConfig && StatusIcon && <StatusIcon size={12} className={statusConfig.text} />}
                                    </div>
                                    {!statusConfig ? (
                                        <>
                                            <div className="space-y-0.5">{day.srv > 0 && <div className="bg-emerald-50 dark:bg-emerald-900/20 px-1 py-0.5 rounded text-[7px] font-black text-emerald-700 truncate">{getCurrencySymbol()}{day.srv.toFixed(0)}</div>}{day.extra > 0 && <div className="bg-amber-50 dark:bg-emerald-900/20 px-1 py-0.5 rounded text-[7px] font-black text-amber-700 truncate">{getCurrencySymbol()}{day.extra.toFixed(0)}</div>}{day.exp > 0 && <div className="bg-rose-50 dark:bg-rose-900/20 px-1 py-0.5 rounded text-[7px] font-black text-rose-700 truncate">-{getCurrencySymbol()}{day.exp.toFixed(0)}</div>}</div>
                                            <div className="absolute bottom-1 right-1 flex gap-1">{day.contagemSrv > 0 && <span className="text-[6px] font-black text-slate-300">👥{day.contagemSrv}</span>}{day.contagemExtra > 0 && <span className="text-[6px] font-black text-slate-300">✨{day.contagemExtra}</span>}</div>
                                        </>
                                    ) : (
                                        <div className="flex h-full items-center justify-center">
                                            <span className={`text-[7px] font-black uppercase tracking-widest opacity-70 ${statusConfig.text}`}>{statusConfig.label}</span>
                                        </div>
                                    )}
                                    {day.feriado && <div className="absolute bottom-1 left-1 max-w-[80%] overflow-hidden"><span className="text-[5px] font-black text-rose-500 uppercase truncate block">{day.feriado.nome}</span></div>}
                                </>
                            )}
                        </div>
                    );
                })}
            </div>
            <div className="mt-8 pt-6 border-t dark:border-slate-800 flex flex-wrap justify-center gap-6 no-print">
                <div className="flex items-center gap-2"><div className="w-3 h-3 bg-emerald-500 rounded-full"></div><span className="text-[9px] font-black uppercase text-slate-400">Atendimentos</span></div>
                <div className="flex items-center gap-2"><div className="w-3 h-3 bg-amber-500 rounded-full"></div><span className="text-[9px] font-black uppercase text-slate-400">Gorjetas / Extra</span></div>
                <div className="flex items-center gap-2"><div className="w-3 h-3 bg-rose-500 rounded-full"></div><span className="text-[9px] font-black uppercase text-slate-400">Despesas</span></div>
                <div className="flex items-center gap-2"><Star size={12} className="text-amber-400 fill-amber-400"/><span className="text-[9px] font-black uppercase text-slate-400">Feriados Ativos</span></div>
                
                <div className="w-full h-px bg-slate-100 dark:bg-slate-800 my-2"></div>
                
                {Object.values(STATUS_TYPES).map(type => {
                    const bgClass = type.color.split(' ')[0];
                    return (
                       <div key={type.label} className="flex items-center gap-2">
                           <div className={`w-3 h-3 rounded-full border ${bgClass}`}></div>
                           <span className="text-[9px] font-black uppercase text-slate-400">{type.label}</span>
                       </div>
                    );
                })}
            </div>
            <div className="mt-4 flex flex-wrap justify-center gap-3">{Object.entries(feriadosAtuais).map(([data, feriado]: any) => (<div key={data} className="px-3 py-1 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-100 dark:border-slate-700 transition-all hover:bg-slate-100"><span className="text-[7px] font-black text-rose-500 uppercase">{new Date(data+'T12:00:00').toLocaleDateString('pt-BR', {day:'2-digit', month:'short'})}: {feriado.nome}</span></div>))}</div>
        </div>
      ) : (
        <div className="space-y-3 no-print text-center">
            {/* ... (List view content unchanged for brevity, uses same data) ... */}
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

                  <button onClick={() => { setHiddenTransactions(new Set()); setSearchTerm(''); setSearchIndex(0); setListStartDate(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]); setListEndDate(new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString().split('T')[0]); }} title="Restaurar Tabela" className="p-2 px-3 bg-slate-50 dark:bg-slate-800 border-2 dark:border-slate-700 rounded-xl text-slate-400 shadow-sm active:rotate-180 transition-all flex items-center gap-2 hover:bg-white dark:hover:bg-slate-700">
                      <RefreshCw size={11} /><span className="text-[8px] font-black uppercase">Limpar</span>
                  </button>

                  <div className="relative">
                        <button onClick={() => setShowColumnPicker(!showColumnPicker)} title="Ocultar Colunas" className={`p-2 bg-white dark:bg-slate-900 border-2 rounded-xl transition-all shadow-sm ${showColumnPicker ? 'border-blue-500 text-blue-600' : 'dark:border-slate-800 text-slate-300'}`}><Layout size={12}/></button>
                        {showColumnPicker && (
                            <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border-2 dark:border-slate-800 z-[60] p-2 animate-scale-in">
                                {Object.entries(columnLabels).map(([key, label]) => {
                                    const isVisible = (visibleColumns as any)[key];
                                    return (
                                        <button key={key} onClick={() => setVisibleColumns(prev => ({...prev, [key]: !isVisible}))} className={`w-full flex items-center justify-between p-3 rounded-xl text-[8px] font-black uppercase transition-all ${isVisible ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600' : 'text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'}`}>
                                            {label}
                                            {isVisible && <Check size={10} strokeWidth={4} />}
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                  </div>

                  <div className="flex items-center gap-2 ml-2 border-l pl-2 border-slate-200 dark:border-slate-700">
                      <button onClick={handleExportTable} title="Exportar CSV" className="p-2 bg-slate-50 dark:bg-slate-800 border-2 dark:border-slate-700 rounded-xl text-emerald-600 shadow-sm hover:bg-emerald-100 transition-all"><Download size={12} /></button>
                      <button onClick={() => importInputRef.current?.click()} title="Importar CSV" className="p-2 bg-slate-50 dark:bg-slate-800 border-2 dark:border-slate-700 rounded-xl text-blue-600 shadow-sm hover:bg-blue-100 transition-all"><Upload size={12} /></button>
                      <input type="file" ref={importInputRef} className="hidden" accept=".csv" onChange={handleImportTable} />
                  </div>

                  {searchTerm && itensLista.length > 0 && (
                        <div className="px-3 py-2 bg-blue-50 dark:bg-blue-900/20 text-blue-600 rounded-xl flex items-center gap-3 animate-scale-in">
                            <span className="text-[8px] font-black uppercase">{searchIndex + 1} de {itensLista.length} localizados</span>
                            <div className="flex gap-1">
                                <button onClick={() => navigateSearch('prev')} className="p-1 hover:bg-blue-100 rounded transition-colors"><ChevronUp size={12}/></button>
                                <button onClick={() => navigateSearch('next')} className="p-1 hover:bg-blue-100 rounded transition-colors"><ChevronDown size={12}/></button>
                            </div>
                        </div>
                  )}
              </div>
              
              <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center bg-white dark:bg-slate-900 px-1 py-1 rounded-2xl border-2 dark:border-slate-800 shadow-sm w-fit group hover:border-blue-500 transition-colors">
                      <CalendarIcon size={11} className="text-slate-300 mr-1 shrink-0" />
                      <input 
                      type="date" 
                      value={listStartDate} 
                      onChange={e => setListStartDate(e.target.value)} 
                      className="bg-transparent text-[7px] sm:text-[6px] font-black uppercase outline-none dark:text-white w-[118px]" 
                      />
                      <ArrowRight size={8} className="mx-0.5 text-slate-200 shrink-0" />
                      <input 
                      type="date" 
                      value={listEndDate} 
                      onChange={e => setListEndDate(e.target.value)} 
                      className="bg-transparent text-[7px] sm:text-[6px] font-black uppercase outline-none dark:text-white w-[118px]" 
                      />
                  </div>
              </div>
            </div>

            <div ref={listContainerRef} className="bg-white dark:bg-slate-900 rounded-[2rem] border-2 dark:border-slate-800 overflow-hidden shadow-2xl mt-4">
                <div className="overflow-x-auto">
                    <table className="w-full text-center border-collapse">
                        <thead className="bg-slate-100 dark:bg-slate-800 text-[9px] font-black uppercase text-slate-500 border-b dark:border-slate-700">
                            <tr>
                                {visibleColumns.data && <th className="px-4 py-4">Data</th>}
                                {visibleColumns.hora && <th className="px-2 md:px-4 py-4">Hora</th>}
                                {visibleColumns.servico && <th className="px-4 py-4">Serviço</th>}
                                {visibleColumns.descricao && <th className="px-4 py-4">Descrição</th>}
                                {visibleColumns.usuario && <th className="px-4 py-4">Responsável</th>}
                                {visibleColumns.horasTrab && <th className="px-4 py-4">Duração</th>}
                                {visibleColumns.valor && <th className="px-4 py-4">Valor</th>}
                                <th className="px-4 py-4">Ações</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y dark:divide-slate-800 text-[10px] font-bold">
                            {itensLista.map((t, idx) => {
                                const user = users.find(u => u.id === t.userId);
                                const isFocused = searchTerm && searchIndex === idx;
                                const isAllowedToEdit = canUserEdit(t.userId, t.isCollective);

                                return (
                                    <tr key={t.id} className={`hover:bg-blue-50/40 dark:hover:bg-slate-800/40 transition-all group relative ${isFocused ? 'bg-blue-50/30 dark:bg-blue-900/20 border-l-4 border-blue-500' : ''}`}>
                                        {visibleColumns.data && (
                                            <td className="px-2 md:px-4 py-3 text-slate-400 font-mono whitespace-nowrap relative">
                                                {isFocused && <div className="absolute left-0 top-1 bottom-1 w-1 bg-blue-500 rounded-r-full shadow-[0_0_12px_rgba(59,130,246,0.8)] flex items-center"><MapPin size={8} className="text-white ml-0.5"/></div>}
                                                <HighlightedText text={new Date(t.date).toLocaleDateString('pt-BR', {day:'2-digit', month:'2-digit', year:'numeric'})} highlight={searchTerm} />
                                            </td>
                                        )}
                                        {visibleColumns.hora && <td className="px-2 md:px-4 py-3 text-blue-600 font-mono"><HighlightedText text={t.time || '--:--'} highlight={searchTerm} /></td>}
                                        {visibleColumns.servico && <td className="px-4 py-3"><span className={`text-[7px] font-black uppercase px-2 py-0.5 rounded-full ${t.category === 'Serviços' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}><HighlightedText text={t.category} highlight={searchTerm} /></span></td>}
                                        {visibleColumns.descricao && <td className="px-2 md:px-4 py-3 text-slate-900 dark:text-white uppercase truncate max-w-[100px] md:max-w-[200px]"><HighlightedText text={t.description} highlight={searchTerm} /></td>}
                                        {visibleColumns.usuario && (
                                            <td className="px-4 py-3">
                                                <div className="flex items-center justify-center gap-1.5">
                                                    <div className="w-5 h-5 rounded-full flex items-center justify-center text-[7px] text-white font-black shadow-sm" style={{backgroundColor: user?.color}}>
                                                        {user?.initials}
                                                    </div>
                                                    <span className="hidden sm:inline text-[8px] uppercase"><HighlightedText text={user?.name.split(' ')[0] || ''} highlight={searchTerm} /></span>
                                                </div>
                                            </td>
                                        )}
                                        {visibleColumns.horasTrab && <td className="px-4 py-3 text-slate-600 dark:text-slate-400 font-mono">{formatDuration(t.hoursWorked)}</td>}
                                        {visibleColumns.valor && <td className={`px-2 md:px-4 py-3 font-black whitespace-nowrap ${t.type === TransactionType.INCOME ? 'text-emerald-500' : 'text-rose-500'}`}>{visibleValues ? <HighlightedText text={obterValorReal(t).toFixed(2)} highlight={searchTerm} /> : `${getCurrencySymbol()} •••••`}</td>}
                                        <td className="px-2 md:px-4 py-3">
                                          <div className="flex justify-center gap-1 opacity-100 md:opacity-30 md:group-hover:opacity-100 transition-all">
                                            <button onClick={() => handleToggleHideTransaction(t.id)} title="Ocultar" className="p-2 md:p-2.5 bg-slate-50 text-slate-300 rounded-xl hover:text-slate-600"><EyeOff size={14}/></button>
                                            
                                            {isAllowedToEdit && (
                                                <>
                                                    <button onClick={() => { setEditingTransaction(t); setDadosForm({...t, amount: t.amount.toString(), hoursWorked: t.hoursWorked?.toString() || ''} as any); setIsFormOpen(true); }} className="p-2 md:p-2.5 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100"><Edit2 size={14}/></button>
                                                    <button onClick={() => { setEditingTransaction(t); setIsDeletingConfirm(true); setIsFormOpen(true); }} className="p-2 md:p-2.5 bg-rose-50 text-rose-600 rounded-xl hover:bg-rose-100"><Trash2 size={14}/></button>
                                                </>
                                            )}
                                          </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                <div ref={listFooterRef} onClick={() => setDaySubView({ title: 'Relatório Consolidado', transactions: itensLista, type: 'consolidado', dateRange: `${new Date(listStartDate + 'T12:00:00').toLocaleDateString('pt-BR', {weekday: 'long', day: '2-digit', month: 'long', year: 'numeric'})} até ${new Date(listEndDate + 'T12:00:00').toLocaleDateString('pt-BR', {weekday: 'long', day: '2-digit', month: 'long', year: 'numeric'})}` })} className="bg-slate-900 text-white p-5 flex flex-col md:flex-row justify-between items-center cursor-pointer hover:bg-black transition-all group overflow-hidden relative gap-4">
                    <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10"><Calculator size={60} /></div>
                    <div className="flex flex-wrap justify-center md:justify-start gap-4 md:gap-6 relative z-10 w-full md:w-auto">
                        <div><p className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1 text-center md:text-left">Total Bruto</p><p className="text-xl font-black text-emerald-400">{formatarMoeda(listTotals.income)}</p></div>
                        <div className="h-10 w-px bg-slate-800 hidden md:block"></div>
                        <div><p className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1 text-center md:text-left">Total Saídas</p><p className="text-xl font-black text-rose-400">-{formatarMoeda(listTotals.expense)}</p></div>
                        <div className="h-10 w-px bg-slate-800 hidden md:block"></div>
                        <div><p className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1 text-center md:text-left">Clientes</p><p className="text-xl font-black text-blue-400 text-center md:text-left">{listTotals.clients}</p></div>
                    </div>
                    <div className="flex items-center justify-between md:justify-end gap-4 relative z-10 w-full md:w-auto">
                        <div className="text-right flex-1 md:flex-none"><p className="text-[10px] font-black uppercase text-blue-500">Saldo Líquido Período</p><p className="text-xl md:text-2xl font-black">{formatarMoeda(listTotals.net)}</p></div>
                        <button onClick={(e) => { e.stopPropagation(); handleDownloadElementAsImage(listContainerRef.current, 'relatorio_listagem_completa'); }} className="p-3 bg-white/10 rounded-xl hover:bg-white/20 transition-all" data-html2canvas-ignore="true"><Download size={20}/></button>
                    </div>
                </div>
            </div>
        </div>
      )}

      {/* ... (rest of modals remains the same) ... */}
      <button 
        onClick={() => { setEditingTransaction(null); setDadosForm({...dadosForm, date: new Date().toISOString().split('T')[0], description: '', amount: ''}); setIsFormOpen(true); }}
        className="fixed bottom-6 right-6 p-4 bg-blue-600 text-white rounded-full shadow-2xl z-50 hover:scale-110 active:scale-95 transition-transform group border-4 border-white dark:border-slate-900"
        title="Novo Agendamento"
      >
        <Plus size={32} strokeWidth={2.5} className="group-hover:rotate-90 transition-transform duration-300" />
      </button>

      {/* ... detailModal logic ... */}
      {detailModal.isOpen && (
        <div className="fixed inset-0 z-[160] flex items-center justify-center p-4">
            <div className="fixed inset-0 bg-slate-950/95 backdrop-blur-xl" onClick={() => setDetailModal({...detailModal, isOpen: false})}></div>
            <div ref={detailModalReportRef} className="bg-white dark:bg-slate-900 rounded-[2.5rem] w-full max-w-5xl p-8 relative z-10 shadow-2xl border-4 dark:border-slate-800 flex flex-col max-h-[90vh] animate-scale-in">
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h3 className="text-2xl font-black uppercase dark:text-white tracking-tighter">
                            {detailModal.type === 'hoje' && 'Resumo de Hoje'}
                            {detailModal.type === 'semana' && 'Semana Atual'}
                            {detailModal.type === 'mes' && `Visão ${meses[currentMonth.getMonth()]}`}
                            {detailModal.type === 'ano' && `Balanço ${stats.anoReferencia}`}
                            {detailModal.type === 'semanasMensais' && 'Breakdown Semanal'}
                        </h3>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                            {detailModal.type === 'hoje' && stats.dataHojeFormatada}
                            {detailModal.type === 'semana' && stats.semanaRangeStr}
                            {detailModal.type === 'mes' && stats.mesReferenciaStr}
                            {detailModal.type === 'ano' && `Ano de ${stats.anoReferencia}`}
                            {detailModal.type === 'semanasMensais' && `Análise por Períodos de ${meses[currentMonth.getMonth()]}`}
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        {detailModal.type !== 'ano' && <ViewModeSelector mode={detailModal.mode} setMode={(m) => setDetailModal({...detailModal, mode: m})} />}
                        <button onClick={() => handleDownloadElementAsImage(detailModalReportRef.current, `relatorio_${detailModal.type}`)} className="p-3 bg-slate-100 dark:bg-slate-800 rounded-xl hover:text-blue-600 transition-colors"><Download size={18}/></button>
                        <button onClick={() => setDetailModal({...detailModal, isOpen: false})} className="p-3 text-slate-300 hover:text-rose-500 transition-colors"><X size={24}/></button>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar p-2">
                    {(detailModal.type === 'hoje' || detailModal.type === 'semana' || detailModal.type === 'mes') && (
                        renderFinancialSummary(
                            detailModal.type === 'hoje' ? stats.hojeTrans :
                            detailModal.type === 'semana' ? stats.semanaTrans :
                            stats.mesTrans
                        )
                    )}

                    {detailModal.type === 'semanasMensais' ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {stats.semanasBreakdown.map((sem, i) => (
                                <div key={i} onClick={() => setDaySubView({title: sem.label, transactions: sem.transactions, type: 'semana_spec', dateRange: sem.range})} className="p-6 bg-slate-50 dark:bg-slate-800/50 rounded-[2rem] border border-slate-100 dark:border-slate-700 hover:border-blue-500 cursor-pointer transition-all group">
                                    <div className="flex justify-between items-start mb-4">
                                        <span className="text-[9px] font-black uppercase text-slate-400 tracking-widest">{sem.range}</span>
                                        <ArrowRight size={16} className="text-slate-300 group-hover:text-blue-500 transition-colors -rotate-45 group-hover:rotate-0"/>
                                    </div>
                                    <h4 className="text-lg font-black dark:text-white uppercase mb-1">{sem.label}</h4>
                                    <p className="text-2xl font-black text-blue-600">{formatarMoeda(sem.value)}</p>
                                    <p className="text-[9px] font-bold text-slate-400 uppercase mt-2">{sem.clients} Clientes</p>
                                </div>
                            ))}
                        </div>
                    ) : detailModal.type === 'ano' ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 pb-4">
                            {stats.breakdownMensalAnual.map((mes, i) => (
                                <div key={i} onClick={() => setDaySubView({title: `Relatório ${mes.nome} ${stats.anoReferencia}`, transactions: mes.transactions, type: 'mensal_detalhado', dateRange: `${mes.nome} de ${stats.anoReferencia}`})} className="bg-slate-50 dark:bg-slate-950/40 p-5 rounded-[2rem] border border-slate-100 dark:border-slate-800 hover:border-blue-500 cursor-pointer transition-all group relative overflow-hidden">
                                    <div className="flex justify-between items-center mb-3">
                                        <h4 className="text-sm font-black uppercase dark:text-white">{mes.nome}</h4>
                                        <ArrowRight size={14} className="text-slate-300 group-hover:text-blue-500 transition-colors -rotate-45 group-hover:rotate-0"/>
                                    </div>
                                    <div className="space-y-1">
                                        <div className="flex justify-between text-[9px] font-bold uppercase text-slate-400">
                                            <span>Entradas</span>
                                            <span className="text-emerald-500">{formatarMoeda(mes.bruto)}</span>
                                        </div>
                                        <div className="flex justify-between text-[9px] font-bold uppercase text-slate-400">
                                            <span>Saídas</span>
                                            <span className="text-rose-500">{formatarMoeda(mes.gasto)}</span>
                                        </div>
                                        <div className="h-px bg-slate-200 dark:bg-slate-700 my-1"></div>
                                        <div className="flex justify-between text-[10px] font-black uppercase">
                                            <span className="text-slate-500">Líquido</span>
                                            <span className={mes.liquido >= 0 ? 'text-blue-600' : 'text-rose-600'}>{formatarMoeda(mes.liquido)}</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                       renderDataView(
                           detailModal.type === 'hoje' ? stats.hojeTrans :
                           detailModal.type === 'semana' ? stats.semanaTrans :
                           detailModal.type === 'mes' ? stats.mesTrans :
                           [], 
                           detailModal.mode
                       )
                    )}
                </div>
            </div>
        </div>
      )}

      {/* ... daySubView, forms, settings modals (no changes needed) ... */}
      {daySubView && (
          <div className="fixed inset-0 z-[170] flex items-center justify-center p-4">
              <div className="fixed inset-0 bg-slate-950/95 backdrop-blur-xl" onClick={() => setDaySubView(null)}></div>
              <div ref={daySubReportRef} className="bg-white dark:bg-slate-900 rounded-[2.5rem] w-full max-w-4xl p-8 relative z-10 shadow-2xl border-4 dark:border-slate-800 flex flex-col max-h-[90vh] animate-scale-in">
                  <div className="flex justify-between items-center mb-6">
                      <div>
                          <h3 className="text-2xl font-black uppercase dark:text-white tracking-tighter">{daySubView.title}</h3>
                          {daySubView.dateRange && <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">{daySubView.dateRange}</p>}
                      </div>
                      <div className="flex items-center gap-2">
                          <ViewModeSelector mode={daySubView.mode || 'list'} setMode={(m) => setDaySubView({...daySubView, mode: m})} />
                          <button onClick={() => handleDownloadElementAsImage(daySubReportRef.current, `relatorio_${daySubView.type}`)} className="p-3 bg-slate-100 dark:bg-slate-800 rounded-xl hover:text-blue-600 transition-colors"><Download size={18}/></button>
                          <button onClick={() => setDaySubView(null)} className="p-3 text-slate-300 hover:text-rose-500 transition-colors"><X size={24}/></button>
                      </div>
                  </div>
                  <div className="flex-1 overflow-y-auto custom-scrollbar p-2">
                      {(daySubView.type === 'semana_spec' || daySubView.type === 'mensal_detalhado' || daySubView.type === 'consolidado') && (
                          renderFinancialSummary(daySubView.transactions)
                      )}
                      
                      <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-4 flex items-center gap-2 border-b dark:border-slate-800 pb-2"><ListIcon size={14}/> Lançamentos Detalhados</h4>
                      {renderDataView(daySubView.transactions, daySubView.mode || 'list')}
                  </div>
              </div>
          </div>
      )}

      {/* ... selectedDayModal, isFormOpen, isSettingsModalOpen ... */}
      {selectedDayDate && currentSelectedDayData && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-2 sm:p-4">
              <div className="fixed inset-0 bg-slate-950/95 backdrop-blur-xl" onClick={() => setSelectedDayDate(null)}></div>
              <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] w-full max-w-6xl p-4 sm:p-8 relative z-10 shadow-2xl border-4 dark:border-slate-800 flex flex-col max-h-[95vh] animate-scale-in overflow-hidden">
                  <div className="flex flex-wrap justify-between items-center mb-6 no-print gap-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-slate-900 text-white rounded-2xl shadow-lg shrink-0"><CalendarIcon size={20} /></div>
                        <div>
                          <h3 className="text-sm sm:text-xl font-black text-slate-900 dark:text-white uppercase leading-none">{new Date(selectedDayDate + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</h3>
                          <div className="flex items-center gap-2 mt-1">
                             <div className="px-2 py-0.5 bg-blue-50 dark:bg-blue-900/30 text-blue-600 rounded text-[8px] font-black uppercase tracking-widest">Saldo do Dia: {formatarMoeda(currentSelectedDayData.srv + currentSelectedDayData.extra - currentSelectedDayData.exp)}</div>
                             {currentSelectedDayData.feriado && <p className="text-[8px] font-black text-rose-500 uppercase tracking-widest flex items-center gap-1"><Star size={10} fill="currentColor"/> {currentSelectedDayData.feriado.nome}</p>}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 ml-auto">
                          <ViewModeSelector mode={dayModalViewMode} setMode={setDayModalViewMode} />
                          <button onClick={() => { setEditingTransaction(null); setDadosForm({...dadosForm, date: selectedDayDate, description: '', amount: ''}); setIsFormOpen(true); }} className="p-2.5 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100 shadow-sm transition-all shrink-0"><Plus size={18}/></button>
                          <button onClick={() => setSelectedDayDate(null)} className="p-2 text-slate-300 hover:text-rose-500 transition-all shrink-0"><X size={24}/></button>
                      </div>
                  </div>

                  <div className="mb-4 bg-slate-50 dark:bg-slate-800/50 p-2 rounded-2xl border dark:border-slate-700 flex flex-wrap gap-2 items-center justify-center sm:justify-start">
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-2">Definir Status:</span>
                      {Object.keys(STATUS_TYPES).map(type => {
                          const conf = STATUS_TYPES[type];
                          const isActive = currentSelectedDayData.dayStatus === type;
                          const Icon = conf.icon;
                          
                          return (
                              <button 
                                  key={type}
                                  onClick={() => handleSetDayStatus(type)}
                                  className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase flex items-center gap-1.5 transition-all border ${isActive ? `${conf.color} ${conf.text} shadow-sm` : 'bg-white dark:bg-slate-800 border-transparent text-slate-400 hover:border-slate-200 dark:hover:border-slate-600'}`}
                              >
                                  <Icon size={12} /> {conf.label}
                              </button>
                          );
                      })}
                      {currentSelectedDayData.dayStatus && (
                          <button onClick={() => onDeleteTransaction(currentSelectedDayData.statusId!)} className="px-3 py-1.5 bg-white dark:bg-slate-800 text-slate-400 hover:text-rose-500 rounded-xl text-[9px] font-black uppercase flex items-center gap-1.5 transition-all border border-transparent hover:border-rose-200 ml-auto">
                              <Eraser size={12}/> Limpar
                          </button>
                      )}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 flex-1 overflow-hidden overflow-y-auto lg:overflow-hidden pb-4">
                      <div ref={serviceCardRef} className="bg-slate-50 dark:bg-slate-800/50 rounded-[2rem] border-2 dark:border-slate-700 flex flex-col overflow-hidden group min-h-[250px]">
                         <div onClick={() => setDaySubView({title: 'Relatório Atendimentos', transactions: currentSelectedDayData.transactions.filter((t:any) => t.category === 'Serviços' || t.source === 'cash_count'), type: 'srv', dateRange: new Date(selectedDayDate + 'T12:00:00').toLocaleDateString('pt-BR', {weekday: 'long', day:'2-digit', month:'long', year:'numeric'}) })} className="p-4 border-b dark:border-slate-700 flex justify-between items-center bg-white dark:bg-slate-800 cursor-pointer hover:bg-emerald-50 dark:hover:bg-emerald-900/10 transition-all">
                             <div className="flex items-center gap-3"><div className="p-2 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 rounded-xl"><Users size={16}/></div><div><h4 className="text-[10px] font-black uppercase text-slate-900 dark:text-white">Atendimentos</h4><p className="text-[7px] font-bold text-slate-400 uppercase">Análise</p></div></div>
                             <ArrowRight size={14} className="text-slate-300 group-hover:text-emerald-500 transition-colors -rotate-45 group-hover:rotate-0"/>
                         </div>
                         <div className="p-6 flex-1 flex flex-col justify-center items-center text-center">
                             <h3 className="text-3xl font-black text-emerald-500">{formatarMoeda(currentSelectedDayData.srv)}</h3>
                             <p className="text-[9px] font-bold text-slate-400 uppercase mt-2">{currentSelectedDayData.contagemSrv} Registros</p>
                         </div>
                      </div>

                      <div ref={tipsCardRef} className="bg-slate-50 dark:bg-slate-800/50 rounded-[2rem] border-2 dark:border-slate-700 flex flex-col overflow-hidden group min-h-[250px]">
                         <div onClick={() => setDaySubView({title: 'Relatório Extras', transactions: currentSelectedDayData.transactions.filter((t:any) => t.category === 'Extra'), type: 'extra', dateRange: new Date(selectedDayDate + 'T12:00:00').toLocaleDateString('pt-BR', {weekday: 'long', day:'2-digit', month:'long', year:'numeric'}) })} className="p-4 border-b dark:border-slate-700 flex justify-between items-center bg-white dark:bg-slate-800 cursor-pointer hover:bg-amber-50 dark:hover:bg-amber-900/10 transition-all">
                             <div className="flex items-center gap-3"><div className="p-2 bg-amber-100 dark:bg-amber-900/30 text-amber-600 rounded-xl"><Sparkles size={16}/></div><div><h4 className="text-[10px] font-black uppercase text-slate-900 dark:text-white">Extras</h4><p className="text-[7px] font-bold text-slate-400 uppercase">Gorjetas/Bônus</p></div></div>
                             <ArrowRight size={14} className="text-slate-300 group-hover:text-amber-500 transition-colors -rotate-45 group-hover:rotate-0"/>
                         </div>
                         <div className="p-6 flex-1 flex flex-col justify-center items-center text-center">
                             <h3 className="text-3xl font-black text-amber-500">{formatarMoeda(currentSelectedDayData.extra)}</h3>
                             <p className="text-[9px] font-bold text-slate-400 uppercase mt-2">{currentSelectedDayData.contagemExtra} Registros</p>
                         </div>
                      </div>

                      <div ref={expenseCardRef} className="bg-slate-50 dark:bg-slate-800/50 rounded-[2rem] border-2 dark:border-slate-700 flex flex-col overflow-hidden group min-h-[250px]">
                         <div onClick={() => setDaySubView({title: 'Relatório Despesas', transactions: currentSelectedDayData.transactions.filter((t:any) => t.type === TransactionType.EXPENSE), type: 'exp', dateRange: new Date(selectedDayDate + 'T12:00:00').toLocaleDateString('pt-BR', {weekday: 'long', day:'2-digit', month:'long', year:'numeric'}) })} className="p-4 border-b dark:border-slate-700 flex justify-between items-center bg-white dark:bg-slate-800 cursor-pointer hover:bg-rose-50 dark:hover:bg-rose-900/10 transition-all">
                             <div className="flex items-center gap-3"><div className="p-2 bg-rose-100 dark:bg-rose-900/30 text-rose-600 rounded-xl"><TrendingDown size={16}/></div><div><h4 className="text-[10px] font-black uppercase text-slate-900 dark:text-white">Despesas</h4><p className="text-[7px] font-bold text-slate-400 uppercase">Saídas</p></div></div>
                             <ArrowRight size={14} className="text-slate-300 group-hover:text-rose-500 transition-colors -rotate-45 group-hover:rotate-0"/>
                         </div>
                         <div className="p-6 flex-1 flex flex-col justify-center items-center text-center">
                             <h3 className="text-3xl font-black text-rose-500">{formatarMoeda(currentSelectedDayData.exp)}</h3>
                             <p className="text-[9px] font-bold text-slate-400 uppercase mt-2">{currentSelectedDayData.contagemExp} Registros</p>
                         </div>
                      </div>
                  </div>
              </div>
          </div>
      )}

      {isFormOpen && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
              {/* ... form content unchanged ... */}
              <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md" onClick={() => setIsFormOpen(false)}></div>
              <div className="bg-white dark:bg-slate-900 rounded-[3rem] w-full max-w-lg p-8 relative z-10 shadow-2xl border-4 dark:border-slate-800 flex flex-col max-h-[90vh] animate-scale-in">
                  <div className="flex justify-between items-center mb-6">
                      <h3 className="text-2xl font-black uppercase tracking-tighter">{editingTransaction ? 'Editar Registro' : 'Novo Agendamento'}</h3>
                      <button onClick={() => setIsFormOpen(false)} className="p-2 text-slate-300 hover:text-rose-500 transition-colors"><X size={24}/></button>
                  </div>
                  
                  {isDeletingConfirm ? (
                      <div className="text-center space-y-6 py-4">
                          <div className="mx-auto w-20 h-20 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center"><AlertTriangle size={40}/></div>
                          <div>
                              <h4 className="text-xl font-black uppercase">Tem certeza?</h4>
                              <p className="text-xs font-bold text-slate-400 uppercase mt-2">Essa ação não pode ser desfeita.</p>
                          </div>
                          <div className="flex gap-3">
                              <button onClick={() => handleConfirmDelete(editingTransaction!.id)} className="flex-1 py-4 bg-rose-600 text-white rounded-2xl font-black uppercase text-xs shadow-lg">Sim, Excluir</button>
                              <button onClick={() => setIsDeletingConfirm(false)} className="flex-1 py-4 bg-slate-100 dark:bg-slate-800 text-slate-500 rounded-2xl font-black uppercase text-xs">Cancelar</button>
                          </div>
                      </div>
                  ) : (
                      <form onSubmit={salvarRegistro} className="space-y-4 overflow-y-auto custom-scrollbar pr-2">
                          {/* ... form inputs ... */}
                          <div className="flex bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl">
                              <button type="button" onClick={() => setDadosForm({...dadosForm, type: TransactionType.INCOME, category: 'Serviços'})} className={`flex-1 py-3 rounded-xl font-black text-[10px] uppercase transition-all ${dadosForm.type === TransactionType.INCOME ? 'bg-emerald-500 text-white shadow-lg' : 'text-slate-400'}`}>Receita</button>
                              <button type="button" onClick={() => setDadosForm({...dadosForm, type: TransactionType.EXPENSE, category: 'Outros', hoursWorked: ''})} className={`flex-1 py-3 rounded-xl font-black text-[10px] uppercase transition-all ${dadosForm.type === TransactionType.EXPENSE ? 'bg-rose-500 text-white shadow-lg' : 'text-slate-400'}`}>Despesa</button>
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-1">
                                  <label className="text-[9px] font-black text-slate-400 uppercase px-2">Data</label>
                                  <input type="date" required value={dadosForm.date} onChange={e => setDadosForm({...dadosForm, date: e.target.value})} className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold dark:text-white border-none outline-none focus:ring-2 focus:ring-blue-500 text-xs uppercase" />
                              </div>
                              <div className="space-y-1">
                                  <label className="text-[9px] font-black text-slate-400 uppercase px-2">Hora</label>
                                  <input type="time" required value={dadosForm.time} onChange={e => setDadosForm({...dadosForm, time: e.target.value})} className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold dark:text-white border-none outline-none focus:ring-2 focus:ring-blue-500 text-xs uppercase" />
                              </div>
                          </div>

                          <div className="space-y-1">
                              <label className="text-[9px] font-black text-slate-400 uppercase px-2">Categoria</label>
                              <div className="grid grid-cols-3 gap-2">
                                  {dadosForm.type === TransactionType.INCOME ? (
                                      <>
                                          <button type="button" onClick={() => setDadosForm({...dadosForm, category: 'Serviços'})} className={`py-3 rounded-xl font-black text-[9px] uppercase border-2 transition-all ${dadosForm.category === 'Serviços' ? 'border-blue-500 bg-blue-50 text-blue-600' : 'border-slate-100 dark:border-slate-800 text-slate-400'}`}>Serviços</button>
                                          <button type="button" onClick={() => setDadosForm({...dadosForm, category: 'Extra'})} className={`py-3 rounded-xl font-black text-[9px] uppercase border-2 transition-all ${dadosForm.category === 'Extra' ? 'border-amber-500 bg-amber-50 text-amber-600' : 'border-slate-100 dark:border-slate-800 text-slate-400'}`}>Extra</button>
                                          <button type="button" onClick={() => setDadosForm({...dadosForm, category: 'Outros'})} className={`py-3 rounded-xl font-black text-[9px] uppercase border-2 transition-all ${dadosForm.category === 'Outros' ? 'border-slate-300 bg-slate-100 text-slate-600' : 'border-slate-100 dark:border-slate-800 text-slate-400'}`}>Outros</button>
                                      </>
                                  ) : (
                                      <>
                                          <button type="button" onClick={() => setDadosForm({...dadosForm, category: Category.FOOD})} className={`py-3 rounded-xl font-black text-[9px] uppercase border-2 transition-all ${dadosForm.category === Category.FOOD ? 'border-rose-500 bg-rose-50 text-rose-600' : 'border-slate-100 dark:border-slate-800 text-slate-400'}`}>Alim.</button>
                                          <button type="button" onClick={() => setDadosForm({...dadosForm, category: Category.TRANSPORT})} className={`py-3 rounded-xl font-black text-[9px] uppercase border-2 transition-all ${dadosForm.category === Category.TRANSPORT ? 'border-rose-500 bg-rose-50 text-rose-600' : 'border-slate-100 dark:border-slate-800 text-slate-400'}`}>Transp.</button>
                                          <button type="button" onClick={() => setDadosForm({...dadosForm, category: Category.OTHER})} className={`py-3 rounded-xl font-black text-[9px] uppercase border-2 transition-all ${dadosForm.category === Category.OTHER ? 'border-rose-500 bg-rose-50 text-rose-600' : 'border-slate-100 dark:border-slate-800 text-slate-400'}`}>Outros</button>
                                      </>
                                  )}
                              </div>
                          </div>

                          <div className="space-y-1">
                              <label className="text-[9px] font-black text-slate-400 uppercase px-2">Quem?</label>
                              <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                                  {users.map(u => {
                                      if (currentUserId !== 'all' && u.id !== currentUserId && u.id !== 'all') return null;
                                      if (u.id === 'all' || u.id === 'admin_master') return null; 
                                      return (
                                          <button key={u.id} type="button" onClick={() => setDadosForm({...dadosForm, userId: u.id})} className={`px-4 py-3 rounded-xl font-black text-[9px] uppercase border-2 transition-all whitespace-nowrap ${dadosForm.userId === u.id ? 'border-indigo-500 bg-indigo-50 text-indigo-600' : 'border-slate-100 dark:border-slate-800 text-slate-400'}`}>
                                              {u.name}
                                          </button>
                                      );
                                  })}
                              </div>
                          </div>

                          <div className="space-y-1">
                              <label className="text-[9px] font-black text-slate-400 uppercase px-2">Descrição</label>
                              <input type="text" required placeholder={getPlaceholderExemplo()} value={dadosForm.description} onChange={e => setDadosForm({...dadosForm, description: e.target.value})} className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold dark:text-white border-none outline-none focus:ring-2 focus:ring-blue-500 text-sm uppercase" />
                          </div>

                          {dadosForm.type === TransactionType.INCOME && (
                              <div className="space-y-1">
                                  <label className="text-[9px] font-black text-slate-400 uppercase px-2">Duração (Horas ou Minutos)</label>
                                  <div className="relative">
                                      <input 
                                        type="text" 
                                        placeholder="Ex: 90 ou 1.5" 
                                        value={dadosForm.hoursWorked} 
                                        onChange={e => setDadosForm({...dadosForm, hoursWorked: e.target.value})} 
                                        className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold dark:text-white border-none outline-none focus:ring-2 focus:ring-blue-500 text-sm" 
                                      />
                                      <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                                          <Clock size={16}/>
                                      </div>
                                  </div>
                                  {dadosForm.hoursWorked && getSmartDurationLabel(dadosForm.hoursWorked.toString()) && (
                                      <p className="px-2 text-[10px] font-black uppercase text-blue-500 animate-pulse flex items-center gap-1">
                                          <Sparkles size={10}/> Sugestão Inteligente: {getSmartDurationLabel(dadosForm.hoursWorked.toString())}
                                      </p>
                                  )}
                              </div>
                          )}

                          <div className="relative pt-2">
                              <span className="absolute left-6 top-1/2 mt-1 -translate-y-1/2 font-black text-slate-300 text-2xl">{getCurrencySymbol()}</span>
                              <input type="number" step="0.01" required placeholder="0.00" value={dadosForm.amount} onChange={e => setDadosForm({...dadosForm, amount: e.target.value})} className="w-full pl-16 pr-4 py-6 bg-slate-50 dark:bg-slate-800 rounded-[2rem] font-black text-4xl text-blue-600 border-none outline-none text-center" />
                          </div>

                          <button type="submit" className="w-full py-5 bg-slate-900 text-white rounded-3xl font-black uppercase tracking-widest shadow-2xl hover:bg-black transition-all active:scale-95">
                              {editingTransaction ? 'Salvar Alterações' : 'Confirmar Agendamento'}
                          </button>
                      </form>
                  )}
              </div>
          </div>
      )}

      {isSettingsModalOpen && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
              {/* ... settings modal content ... */}
              <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setIsSettingsModalOpen(false)}></div>
              <div className="bg-white dark:bg-slate-900 rounded-[2rem] w-full max-w-sm p-8 relative z-10 shadow-xl border-2 dark:border-slate-800 animate-scale-in">
                  <div className="flex justify-between items-center mb-6">
                      <h3 className="text-xl font-black uppercase">Configurações</h3>
                      <button onClick={() => setIsSettingsModalOpen(false)}><X size={24} className="text-slate-400"/></button>
                  </div>
                  <div className="space-y-4">
                      <div>
                          <label className="text-[10px] font-black text-slate-400 uppercase block mb-2">Primeiro Dia da Semana</label>
                          <div className="grid grid-cols-2 gap-2">
                              <button onClick={() => { setFirstDayOfWeek(0); localStorage.setItem(`agenda_first_day_${currentUserId}`, '0'); setIsSettingsModalOpen(false); }} className={`p-4 rounded-xl font-black uppercase text-xs border-2 transition-all ${firstDayOfWeek === 0 ? 'border-blue-500 bg-blue-50 text-blue-600' : 'border-slate-100 dark:border-slate-800 text-slate-400'}`}>Domingo</button>
                              <button onClick={() => { setFirstDayOfWeek(1); localStorage.setItem(`agenda_first_day_${currentUserId}`, '1'); setIsSettingsModalOpen(false); }} className={`p-4 rounded-xl font-black uppercase text-xs border-2 transition-all ${firstDayOfWeek === 1 ? 'border-blue-500 bg-blue-50 text-blue-600' : 'border-slate-100 dark:border-slate-800 text-slate-400'}`}>Segunda</button>
                          </div>
                      </div>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};

export default Agenda;
