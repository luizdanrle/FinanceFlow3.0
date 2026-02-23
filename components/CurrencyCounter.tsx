
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Transaction, TransactionType, Category, UserProfile, BrandingConfig } from '../types';
import { Coins, Save, Calendar, Clock, RotateCcw, List, Calculator, Trash2, User, FileText, CheckCircle2, AlertCircle, Banknote, CircleDollarSign, Plus, ArrowRight, MapPin, Search, Edit2, Download, Printer, X, Receipt, Building2, UserCircle, Globe, ToggleRight, ToggleLeft, CheckSquare, Image as ImageIcon, Upload } from 'lucide-react';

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

interface CurrencyCounterProps {
  onAddTransaction: (t: Omit<Transaction, 'id'>) => void;
  onUpdateTransaction: (t: Transaction) => void; // Novo
  transactions: Transaction[];
  currentUserId: string;
  users?: UserProfile[]; 
  branding?: BrandingConfig;
}

type CurrencyType = 'BRL' | 'USD' | 'EUR';

interface ServiceOrder {
  id: string;
  clientName: string;
  description: string;
  address: string;
  totalBudget: number;
  totalPaid: number;
  status: 'pending' | 'completed';
  createdAt: string;
  lastUpdate: string;
  history: {
    date: string;
    amount: number;
    method: 'cash' | 'pix' | 'card' | 'mixed';
  }[];
  excludeFromGlobal?: boolean; 
}

const DENOMINATIONS = {
  BRL: [200, 100, 50, 20, 10, 5, 2, 1, 0.50, 0.25, 0.10, 0.05],
  USD: [100, 50, 20, 10, 5, 2, 1, 0.50, 0.25, 0.10, 0.05, 0.01],
  EUR: [500, 200, 100, 50, 20, 10, 5, 2, 1, 0.50, 0.20, 0.10, 0.05, 0.02, 0.01]
};

const MoneyInputItem = ({ denom, isCoin, value, onChange, currency, formatMoney }: any) => (
    <div className={`flex flex-col items-center justify-center p-2 rounded-xl border ${isCoin ? 'bg-amber-50/50 border-amber-100 dark:bg-amber-900/10 dark:border-amber-900/30' : 'bg-blue-50/50 border-blue-100 dark:bg-blue-900/10 dark:border-blue-900/30'}`}>
        <span className={`text-[10px] font-black ${isCoin ? 'text-amber-700 dark:text-amber-500' : 'text-blue-700 dark:text-blue-400'}`}>
            {formatMoney(denom).replace(currency === 'BRL' ? 'R$' : currency === 'EUR' ? '€' : '$', '').trim()}
        </span>
        <input 
            type="number" 
            min="0"
            placeholder="0"
            value={value || ''}
            onChange={(e) => onChange(denom, e.target.value)}
            className="w-14 h-8 my-1 text-center text-sm font-bold rounded-lg border-2 border-slate-200 dark:border-slate-700 focus:border-emerald-500 outline-none bg-white dark:bg-slate-900 dark:text-white"
        />
        <span className="text-[9px] font-bold text-emerald-600 dark:text-emerald-500">
            {value > 0 ? formatMoney(denom * value).replace(currency === 'BRL' ? 'R$' : currency === 'EUR' ? '€' : '$', '') : '-'}
        </span>
    </div>
);

const CurrencyCounter: React.FC<CurrencyCounterProps> = ({ onAddTransaction, onUpdateTransaction, transactions, currentUserId, users, branding }) => {
  const [currency, setCurrency] = useState<CurrencyType>('BRL');
  const [counts, setCounts] = useState<Record<number, number>>({});
  const [view, setView] = useState<'entry' | 'active' | 'reports' | 'registration'>('entry');
  
  // Dados do Serviço
  const [clientName, setClientName] = useState('');
  const [serviceDesc, setServiceDesc] = useState('');
  const [address, setAddress] = useState(''); 
  const [totalBudget, setTotalBudget] = useState('');
  const [pixAmount, setPixAmount] = useState('');
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  
  // Visibilidade Global
  const [includeInGlobal, setIncludeInGlobal] = useState(false);

  // Dados do Prestador (Empresa/Profissional)
  const [providerName, setProviderName] = useState('');
  const [providerDoc, setProviderDoc] = useState('');
  const [providerLogoUrl, setProviderLogoUrl] = useState('');
  const [providerSuccess, setProviderSuccess] = useState(false);

  // Estados para Recibo/Análise
  const [receiptData, setReceiptData] = useState<ServiceOrder | null>(null);
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);
  const receiptRef = useRef<HTMLDivElement>(null);

  // Estado para Confirmação de Exclusão
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const currentUserProfile = users?.find(u => u.id === currentUserId);

  const [services, setServices] = useState<ServiceOrder[]>([]);

  useEffect(() => {
      const saved = localStorage.getItem('finance_flow_services');
      if (saved) {
          setServices(JSON.parse(saved));
      }
      const savedProvider = localStorage.getItem('finance_flow_provider_info');
      if (savedProvider) {
          const { name, doc, logoUrl } = JSON.parse(savedProvider);
          setProviderName(name || '');
          setProviderDoc(doc || '');
          setProviderLogoUrl(logoUrl || '');
      }
      setCounts({});
  }, [currency]);

  useEffect(() => {
      if (services.length > 0) {
          localStorage.setItem('finance_flow_services', JSON.stringify(services));
      }
  }, [services]);

  const handleSaveProvider = () => {
      localStorage.setItem('finance_flow_provider_info', JSON.stringify({ name: providerName, doc: providerDoc, logoUrl: providerLogoUrl }));
      setProviderSuccess(true);
      setTimeout(() => setProviderSuccess(false), 3000);
  };

  const handleClientNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = e.target.value;
      setClientName(val);
      const previousService = services.find(s => s.clientName.toLowerCase() === val.toLowerCase());
      if (previousService && !selectedServiceId) {
          setAddress(previousService.address || '');
          setServiceDesc(previousService.description || ''); 
      }
  };

  const handleCountChange = (denom: number, qtyStr: string) => {
      const qty = parseInt(qtyStr) || 0;
      setCounts(prev => ({ ...prev, [denom]: qty }));
  };

  const cashTotal = useMemo(() => {
      return Object.entries(counts).reduce((acc, [denom, qty]) => acc + (parseFloat(denom) * (qty as number)), 0);
  }, [counts]);

  const formatMoney = (val: number) => {
      if (currency === 'USD') return val.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
      return val.toLocaleString('pt-BR', { style: 'currency', currency: currency });
  };

  const notes = useMemo(() => DENOMINATIONS[currency].filter(val => val >= (currency === 'BRL' ? 2 : 5)), [currency]);
  const coins = useMemo(() => DENOMINATIONS[currency].filter(val => val < (currency === 'BRL' ? 2 : 5)), [currency]);

  const handleSelectService = (service: ServiceOrder) => {
      setSelectedServiceId(service.id);
      setClientName(service.clientName);
      setServiceDesc(service.description);
      setAddress(service.address || '');
      setTotalBudget(service.totalBudget.toString());
      setIncludeInGlobal(!service.excludeFromGlobal); 
      setCounts({}); 
      setPixAmount(''); 
      setView('entry'); 
  };

  const clearForm = () => {
      setCounts({});
      setClientName('');
      setServiceDesc('');
      setAddress('');
      setTotalBudget('');
      setPixAmount('');
      setSelectedServiceId(null);
      setIncludeInGlobal(false);
  };

  const handleFinishPayment = () => {
      const budgetVal = parseFloat(totalBudget) || 0;
      const pixVal = parseFloat(pixAmount) || 0;
      const totalPaymentNow = cashTotal + pixVal;

      if (totalPaymentNow === 0 && budgetVal === 0) return alert("Insira algum valor ou orçamento.");
      if (!clientName.trim()) return alert("Nome do cliente é obrigatório.");

      const now = new Date();
      const timestamp = now.toISOString();

      let newService: ServiceOrder;

      if (selectedServiceId) {
          const existing = services.find(s => s.id === selectedServiceId);
          if (!existing) return;
          
          const newTotalPaid = existing.totalPaid + totalPaymentNow;
          const newStatus = newTotalPaid >= existing.totalBudget - 0.01 ? 'completed' : 'pending';

          newService = {
              ...existing,
              totalPaid: newTotalPaid,
              status: newStatus,
              lastUpdate: timestamp,
              history: [...existing.history, { date: timestamp, amount: totalPaymentNow, method: cashTotal > 0 && pixVal > 0 ? 'mixed' : (cashTotal > 0 ? 'cash' : 'pix') }],
              excludeFromGlobal: !includeInGlobal 
          };

          setServices(prev => prev.map(s => s.id === selectedServiceId ? newService : s));
      } else {
          if (budgetVal <= 0) return alert("Defina o valor total do orçamento.");
          
          const serviceId = `svc_${Date.now()}`;
          const status = totalPaymentNow >= budgetVal - 0.01 ? 'completed' : 'pending';

          newService = {
              id: serviceId,
              clientName,
              description: serviceDesc || 'Serviço Diverso',
              address,
              totalBudget: budgetVal,
              totalPaid: totalPaymentNow,
              status,
              createdAt: timestamp,
              lastUpdate: timestamp,
              history: [{ date: timestamp, amount: totalPaymentNow, method: cashTotal > 0 && pixVal > 0 ? 'mixed' : (cashTotal > 0 ? 'cash' : 'pix') }],
              excludeFromGlobal: !includeInGlobal 
          };
          
          setServices(prev => [newService, ...prev]);
      }

      // Adiciona Transação no App Global se houver pagamento AGORA
      if (totalPaymentNow > 0) {
          onAddTransaction({
              description: `Recebimento: ${clientName} (${serviceDesc})`,
              amount: totalPaymentNow,
              type: TransactionType.INCOME,
              category: Category.CASH_COUNT, 
              date: now.toISOString().split('T')[0],
              userId: currentUserId,
              isCollective: false,
              source: 'cash_count',
              notes: `Endereço: ${address} | Espécie: ${formatMoney(cashTotal)} | Pix: ${formatMoney(pixVal)} | Resta: ${formatMoney(Math.max(0, newService.totalBudget - newService.totalPaid))}`,
              excludeFromGlobal: !includeInGlobal,
              relatedServiceId: newService.id // Vínculo Crucial
          });
      }

      // Se estamos editando e mudou a flag global, precisamos atualizar as transações ANTIGAS desse serviço
      if (selectedServiceId) {
          const relatedTransactions = transactions.filter(t => t.relatedServiceId === selectedServiceId);
          relatedTransactions.forEach(t => {
              if (t.excludeFromGlobal !== !includeInGlobal) {
                  onUpdateTransaction({ ...t, excludeFromGlobal: !includeInGlobal });
              }
          });
      }

      alert("Atendimento salvo!");
      clearForm();
      setView('active');
  };

  const getPendingAmount = () => {
      const budget = parseFloat(totalBudget) || 0;
      const pix = parseFloat(pixAmount) || 0;
      let alreadyPaid = 0;
      if (selectedServiceId) {
          const s = services.find(x => x.id === selectedServiceId);
          if (s) alreadyPaid = s.totalPaid;
      }
      const totalPayingNow = cashTotal + pix;
      const remaining = budget - (alreadyPaid + totalPayingNow);
      return remaining > 0 ? remaining : 0;
  };

  const handleDeleteService = (id: string) => {
      setServices(prev => prev.filter(s => s.id !== id));
      setDeleteConfirmId(null);
  };

  const toggleGlobalInclusion = (id: string, e: React.MouseEvent) => {
      e.stopPropagation();
      
      // 1. Update Local Service State
      setServices(prev => prev.map(s => {
          if (s.id === id) {
              const newState = !s.excludeFromGlobal;
              
              // 2. Update Related Global Transactions
              const relatedTransactions = transactions.filter(t => t.relatedServiceId === id);
              relatedTransactions.forEach(t => {
                  onUpdateTransaction({ ...t, excludeFromGlobal: newState });
              });

              return { ...s, excludeFromGlobal: newState };
          }
          return s;
      }));
  };

  const toggleAllGlobal = () => {
      const allIncluded = services.every(s => !s.excludeFromGlobal);
      const newState = !allIncluded; // Se todos incluidos, exclui todos. Senão, inclui todos.

      setServices(prev => prev.map(s => {
          // Update transactions for each service
          const relatedTransactions = transactions.filter(t => t.relatedServiceId === s.id);
          relatedTransactions.forEach(t => {
              onUpdateTransaction({ ...t, excludeFromGlobal: !newState });
          });
          return { ...s, excludeFromGlobal: !newState };
      }));
  };

  // --- RECIBO GENERATION ---
  const handleOpenReceipt = (service: ServiceOrder) => {
      setReceiptData(service);
      setIsReceiptOpen(true);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          const reader = new FileReader();
          reader.onloadend = () => {
              setProviderLogoUrl(reader.result as string);
          };
          reader.readAsDataURL(file);
      }
  };

  const handleDownloadReceipt = async () => {
      if (!receiptRef.current) return;
      const html2canvasLib = (window as any).html2canvas;
      if (!html2canvasLib) return;

      try {
          const element = receiptRef.current;
          
          // Pre-process images to handle CORS
          const images = element.querySelectorAll('img');
          const originalSrcs: string[] = [];
          
          for (let i = 0; i < images.length; i++) {
              const img = images[i];
              originalSrcs[i] = img.src;
              
              // If it's a Google Drive thumbnail, try to fetch it and convert to base64
              if (img.src.includes('drive.google.com')) {
                  try {
                      const response = await fetch(img.src, { mode: 'cors' });
                      const blob = await response.blob();
                      const reader = new FileReader();
                      await new Promise((resolve) => {
                          reader.onloadend = () => {
                              img.src = reader.result as string;
                              resolve(null);
                          };
                          reader.readAsDataURL(blob);
                      });
                  } catch (e) {
                      console.warn("Failed to convert image to base64, html2canvas might fail for this image:", img.src);
                      // Fallback: html2canvas might still fail, but we tried.
                      // Alternatively, we could hide the image if it fails?
                      // img.style.display = 'none'; 
                  }
              }
          }

          const originalOverflow = element.style.overflow;
          const originalHeight = element.style.height;
          
          element.style.overflow = 'visible';
          element.style.height = 'auto';

          const canvas = await html2canvasLib(element, {
              backgroundColor: '#ffffff',
              scale: 2,
              useCORS: true,
              allowTaint: true,
              scrollY: -window.scrollY,
              logging: false, // Disable logging to reduce console noise
              ignoreElements: (element: any) => {
                  // Ignore elements with specific class if needed
                  return false; 
              }
          });

          // Restore original styles and image srcs
          element.style.overflow = originalOverflow;
          element.style.height = originalHeight;
          
          for (let i = 0; i < images.length; i++) {
              images[i].src = originalSrcs[i];
          }

          const link = document.createElement('a');
          link.download = `Recibo_${receiptData?.clientName}_${new Date().toISOString().split('T')[0]}.png`;
          link.href = canvas.toDataURL('image/png');
          link.click();
      } catch (error) {
          console.error("Erro ao gerar recibo", error);
          alert("Erro ao gerar a imagem do recibo. Tente novamente ou verifique se as imagens (logos) são acessíveis.");
      }
  };

  return (
    <div className="h-full flex flex-col space-y-4 animate-fade-in pb-24 pt-12">
        {/* HEADER */}
        <div className="flex flex-col gap-4">
            <div className="flex flex-col justify-start">
                <div className="mb-4">
                    <h2 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tighter flex items-center gap-2">
                        <Calculator className="text-emerald-600" size={24} /> Atendimentos
                    </h2>
                    <p className="text-slate-400 font-bold text-[9px] uppercase tracking-widest">Controle de Caixa & Serviços</p>
                </div>
                <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl overflow-x-auto max-w-full w-fit scrollbar-none">
                    <button onClick={() => setView('entry')} className={`px-3 py-2 rounded-lg text-[9px] font-black uppercase transition-all flex items-center gap-1 whitespace-nowrap ${view === 'entry' ? 'bg-white dark:bg-slate-700 shadow-sm text-emerald-600' : 'text-slate-500'}`}>
                        <Plus size={12}/> Novo
                    </button>
                    <button onClick={() => setView('active')} className={`px-3 py-2 rounded-lg text-[9px] font-black uppercase transition-all flex items-center gap-1 whitespace-nowrap ${view === 'active' ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600' : 'text-slate-500'}`}>
                        <Clock size={12}/> Ativos
                    </button>
                    <button onClick={() => setView('reports')} className={`px-3 py-2 rounded-lg text-[9px] font-black uppercase transition-all flex items-center gap-1 whitespace-nowrap ${view === 'reports' ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-600 dark:text-white' : 'text-slate-500'}`}>
                        <List size={12}/> Histórico
                    </button>
                    <button onClick={() => setView('registration')} className={`px-3 py-2 rounded-lg text-[9px] font-black uppercase transition-all flex items-center gap-1 whitespace-nowrap ${view === 'registration' ? 'bg-white dark:bg-slate-700 shadow-sm text-amber-500' : 'text-slate-500'}`}>
                        <Building2 size={12}/> Cadastro
                    </button>
                </div>
            </div>
        </div>

        {/* --- VIEW: NOVO ATENDIMENTO --- */}
        {view === 'entry' && (
            <div className="flex-1 flex flex-col lg:flex-row gap-6 overflow-y-auto custom-scrollbar">
                {/* COLUNA 1: CONTADOR */}
                <div className="flex-1 bg-white dark:bg-slate-900 rounded-[2rem] p-4 border-2 dark:border-slate-800 shadow-sm h-fit">
                    <div className="flex justify-between items-center mb-4 border-b dark:border-slate-800 pb-2">
                        <h3 className="text-xs font-black uppercase tracking-widest text-slate-500 flex items-center gap-2"><Coins size={14}/> Contador de Espécie</h3>
                        <div className="flex gap-1">
                            {(['BRL', 'USD', 'EUR'] as CurrencyType[]).map(c => (
                                <button key={c} onClick={() => setCurrency(c)} className={`px-2 py-1 rounded text-[8px] font-black uppercase ${currency === c ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-400'}`}>{c}</button>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div>
                            <p className="text-[9px] font-bold text-blue-500 uppercase mb-2 ml-1">Cédulas / Papel</p>
                            <div className="grid grid-cols-4 gap-2">
                                {notes.map(d => (
                                    <MoneyInputItem 
                                        key={d} denom={d} value={counts[d]} 
                                        onChange={handleCountChange} currency={currency} formatMoney={formatMoney} 
                                    />
                                ))}
                            </div>
                        </div>
                        <div>
                            <p className="text-[9px] font-bold text-amber-500 uppercase mb-2 ml-1">Moedas Metálicas</p>
                            <div className="grid grid-cols-4 gap-2">
                                {coins.map(d => (
                                    <MoneyInputItem 
                                        key={d} denom={d} isCoin value={counts[d]} 
                                        onChange={handleCountChange} currency={currency} formatMoney={formatMoney} 
                                    />
                                ))}
                            </div>
                        </div>
                    </div>
                    
                    <div className="mt-6 p-4 bg-slate-900 text-white rounded-2xl flex justify-between items-center">
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Total Espécie</span>
                        <span className="text-2xl font-black text-emerald-400">{formatMoney(cashTotal)}</span>
                    </div>
                </div>

                {/* COLUNA 2: DADOS SERVIÇO */}
                <div className="flex-1 bg-white dark:bg-slate-900 rounded-[2rem] p-6 border-2 dark:border-slate-800 shadow-xl h-fit lg:sticky lg:top-4">
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="text-xl font-black uppercase tracking-tighter dark:text-white flex items-center gap-2">
                            {selectedServiceId ? <Edit2 size={18} className="text-blue-500"/> : <Plus size={18} className="text-emerald-500"/>}
                            {selectedServiceId ? 'Continuar Serviço' : 'Novo Serviço'}
                        </h3>
                        {selectedServiceId && <button onClick={clearForm} className="text-[10px] font-bold text-rose-500 hover:underline uppercase">Cancelar Edição</button>}
                    </div>

                    <div className="space-y-4">
                        <div className="space-y-1">
                            <label className="text-[9px] font-black text-slate-400 uppercase ml-2 flex justify-between">
                                <span>Cliente (Busca ou Novo)</span>
                                <Search size={10}/>
                            </label>
                            <div className="relative">
                                <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300"/>
                                <input 
                                    list="clients-list" 
                                    value={clientName} 
                                    onChange={handleClientNameChange} 
                                    placeholder="Digite para buscar ou criar..." 
                                    className="w-full pl-10 p-3 bg-slate-50 dark:bg-slate-800 rounded-xl font-bold dark:text-white outline-none focus:ring-2 focus:ring-blue-500 uppercase text-xs"
                                    disabled={!!selectedServiceId}
                                />
                                <datalist id="clients-list">
                                    {Array.from(new Set(services.map(s => s.clientName))).map(name => (
                                        <option key={name} value={name}/>
                                    ))}
                                </datalist>
                            </div>
                        </div>

                        <div className="space-y-1">
                            <label className="text-[9px] font-black text-slate-400 uppercase ml-2">Local / Endereço</label>
                            <div className="relative">
                                <MapPin size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300"/>
                                <input 
                                    type="text" 
                                    value={address} 
                                    onChange={(e) => setAddress(e.target.value)} 
                                    placeholder="Endereço do serviço" 
                                    className="w-full pl-10 p-3 bg-slate-50 dark:bg-slate-800 rounded-xl font-bold dark:text-white outline-none focus:ring-2 focus:ring-blue-500 uppercase text-xs"
                                />
                            </div>
                        </div>

                        <div className="space-y-1">
                            <label className="text-[9px] font-black text-slate-400 uppercase ml-2">Descrição</label>
                            <input 
                                type="text" 
                                value={serviceDesc} 
                                onChange={(e) => setServiceDesc(e.target.value)} 
                                placeholder="O que foi feito?" 
                                className="w-full p-3 bg-slate-50 dark:bg-slate-800 rounded-xl font-bold dark:text-white outline-none focus:ring-2 focus:ring-blue-500 uppercase text-xs"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3 pt-2">
                            <div className="space-y-1">
                                <label className="text-[9px] font-black text-slate-500 uppercase ml-1">Orçamento Total</label>
                                <input 
                                    type="number" 
                                    value={totalBudget} 
                                    onChange={(e) => setTotalBudget(e.target.value)} 
                                    className="w-full bg-slate-100 dark:bg-slate-800 p-3 rounded-xl text-center font-black outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
                                    placeholder="0.00"
                                    disabled={!!selectedServiceId}
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="text-[9px] font-black text-blue-500 uppercase ml-1">Extra (Pix/Cartão)</label>
                                <input 
                                    type="number" 
                                    value={pixAmount} 
                                    onChange={(e) => setPixAmount(e.target.value)} 
                                    placeholder="0.00"
                                    className="w-full bg-blue-50 dark:bg-blue-900/20 p-3 rounded-xl text-center font-black outline-none focus:ring-2 focus:ring-blue-500 text-blue-600 dark:text-blue-400"
                                />
                            </div>
                        </div>

                        <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-xl space-y-2 mt-4">
                            <div className="flex justify-between text-xs uppercase font-bold text-slate-500">
                                <span>Total Pago Agora (Espécie + Extra)</span>
                                <span className="text-emerald-500">{formatMoney(cashTotal + (parseFloat(pixAmount)||0))}</span>
                            </div>
                            <div className="flex justify-between text-xs uppercase font-bold text-slate-500">
                                <span>Restante Pendente</span>
                                <span className={getPendingAmount() > 0 ? "text-rose-500" : "text-slate-400"}>{formatMoney(getPendingAmount())}</span>
                            </div>
                        </div>

                        <label className="flex items-center gap-3 cursor-pointer p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors border border-transparent hover:border-slate-200 dark:hover:border-slate-700">
                            <input 
                                type="checkbox" 
                                checked={includeInGlobal} 
                                onChange={(e) => setIncludeInGlobal(e.target.checked)} 
                                className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
                            />
                            <div className="flex flex-col">
                                <span className="text-[9px] font-black uppercase text-slate-600 dark:text-slate-300">Incluir nos Relatórios Gerais?</span>
                                <span className="text-[8px] text-slate-400">Se marcado, aparecerá na Agenda, Fluxo e Dashboard.</span>
                            </div>
                        </label>

                        <button onClick={handleFinishPayment} className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-black uppercase tracking-widest shadow-xl hover:bg-emerald-700 active:scale-95 transition-all flex items-center justify-center gap-2 mt-4 text-xs">
                            <CheckCircle2 size={18}/> Salvar Atendimento
                        </button>
                    </div>
                </div>
            </div>
        )}

        {/* ... REGISTRATION VIEW ... */}
        {view === 'registration' && (
            <div className="flex-1 bg-white dark:bg-slate-900 rounded-[2.5rem] border-2 dark:border-slate-800 shadow-xl p-4 md:p-8 flex flex-col max-w-2xl mx-auto w-full relative overflow-y-auto custom-scrollbar">
                {providerSuccess && (
                    <div className="absolute top-4 right-4 z-20 bg-emerald-500 text-white px-6 py-3 rounded-2xl shadow-xl flex items-center gap-2 animate-bounce-subtle">
                        <CheckCircle2 size={18}/>
                        <span className="text-xs font-black uppercase tracking-widest">Salvamento Concluído!</span>
                    </div>
                )}

                <div className="flex items-center gap-4 mb-8">
                    <div className="p-4 bg-amber-100 text-amber-600 rounded-2xl"><Building2 size={32}/></div>
                    <div>
                        <h3 className="text-2xl font-black uppercase tracking-tighter dark:text-white">Cadastro do Prestador</h3>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Dados para Recibos e Faturas</p>
                    </div>
                </div>

                <div className="space-y-6 pb-20 md:pb-0">
                    <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Nome da Empresa ou Profissional</label>
                        <div className="relative">
                            <Building2 size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300"/>
                            <input 
                                type="text" 
                                value={providerName} 
                                onChange={(e) => setProviderName(e.target.value)} 
                                placeholder="Ex: João Silva Serviços ME" 
                                className="w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold dark:text-white border-none outline-none focus:ring-2 focus:ring-amber-500"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">CPF, CNPJ ou RG</label>
                        <div className="relative">
                            <UserCircle size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300"/>
                            <input 
                                type="text" 
                                value={providerDoc} 
                                onChange={(e) => setProviderDoc(e.target.value)} 
                                placeholder="000.000.000-00" 
                                className="w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold dark:text-white border-none outline-none focus:ring-2 focus:ring-amber-500"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Logo da Empresa (URL ou Upload)</label>
                        <div className="relative">
                            <ImageIcon size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300"/>
                            <input 
                                type="text" 
                                value={providerLogoUrl} 
                                onChange={(e) => setProviderLogoUrl(getDriveDirectLink(e.target.value))} 
                                placeholder="https://exemplo.com/logo.png" 
                                className="w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold dark:text-white border-none outline-none focus:ring-2 focus:ring-amber-500 text-xs"
                            />
                        </div>
                        <div className="flex items-center gap-2 mt-2">
                            <label className="flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
                                <Upload size={14} className="text-slate-500"/>
                                <span className="text-[9px] font-bold text-slate-500 uppercase">Carregar Imagem</span>
                                <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                            </label>
                            <span className="text-[9px] text-slate-400">Ou cole o link acima.</span>
                        </div>
                    </div>

                    <button onClick={handleSaveProvider} className="w-full py-4 bg-amber-500 text-white rounded-2xl font-black uppercase tracking-widest shadow-lg hover:bg-amber-600 active:scale-95 transition-all flex items-center justify-center gap-2 mt-4">
                        <Save size={18}/> Salvar Dados
                    </button>
                </div>
            </div>
        )}

        {/* --- VIEW: ACTIVE / PENDÊNCIAS --- */}
        {view === 'active' && (
            <div className="flex-1 bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-xl border-2 dark:border-slate-800 overflow-hidden flex flex-col relative">
                {/* ... */}
                <div className="p-6 border-b dark:border-slate-800 flex justify-between items-center">
                    <h3 className="text-xl font-black text-rose-500 uppercase tracking-tighter flex items-center gap-2"><AlertCircle size={24}/> Serviços em Andamento</h3>
                    <p className="text-[10px] font-bold text-slate-400 uppercase">{services.filter(s => s.status === 'pending').length} Pendentes</p>
                </div>
                
                <div className="flex-1 overflow-y-auto p-4 custom-scrollbar space-y-3 pb-12">
                    {services.filter(s => s.status === 'pending').length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-slate-400 opacity-50 py-10">
                            <CheckCircle2 size={48}/>
                            <p className="text-xs font-black uppercase mt-2">Nenhum serviço pendente!</p>
                        </div>
                    ) : (
                        services.filter(s => s.status === 'pending').map(s => {
                            const pending = s.totalBudget - s.totalPaid;
                            return (
                                <div key={s.id} className="p-5 bg-slate-50 dark:bg-slate-950 rounded-2xl border-l-4 border-rose-500 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 hover:shadow-md transition-all group cursor-pointer" onClick={() => handleOpenReceipt(s)}>
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-1">
                                            <h4 className="font-black text-sm uppercase dark:text-white group-hover:text-blue-500 transition-colors">{s.clientName}</h4>
                                            <span className="text-[8px] bg-slate-200 dark:bg-slate-800 px-1.5 py-0.5 rounded text-slate-500 font-mono">
                                                {new Date(s.lastUpdate).toLocaleDateString()}
                                            </span>
                                            {!s.excludeFromGlobal && (
                                                <span className="text-[8px] bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded font-black uppercase flex items-center gap-1"><Globe size={8}/> Global</span>
                                            )}
                                        </div>
                                        <p className="text-[10px] text-slate-500 font-bold uppercase flex items-center gap-1"><MapPin size={10}/> {s.address || 'Sem endereço'}</p>
                                        <p className="text-[10px] text-slate-500 font-bold uppercase mt-1">{s.description}</p>
                                        <p className="text-[9px] text-slate-400 mt-1">Total: {formatMoney(s.totalBudget)} • Pago: <span className="text-emerald-500">{formatMoney(s.totalPaid)}</span></p>
                                    </div>
                                    <div className="flex items-center gap-4 w-full sm:w-auto justify-end">
                                        <div className="text-right flex-1 sm:flex-none">
                                            <p className="text-[8px] font-black text-rose-400 uppercase">Resta</p>
                                            <p className="text-xl font-black text-rose-600">{formatMoney(pending)}</p>
                                        </div>
                                        <button onClick={(e) => { e.stopPropagation(); handleSelectService(s); }} className="px-4 py-3 bg-blue-600 text-white rounded-xl font-black text-[10px] uppercase hover:bg-blue-700 transition-all shadow-lg whitespace-nowrap flex items-center gap-2">
                                            <Plus size={12}/> Receber
                                        </button>
                                        <button onClick={(e) => { e.stopPropagation(); handleDeleteService(s.id); }} className="p-3 bg-rose-50 text-rose-500 rounded-xl hover:bg-rose-100 transition-all" title="Apagar"><Trash2 size={16}/></button>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                {/* App Logo Footer */}
                {branding?.loginLogoUrl && (
                    <div className="absolute bottom-4 left-6 opacity-30 pointer-events-none">
                        <img src={branding.loginLogoUrl} alt="App Logo" className="h-6 object-contain" referrerPolicy="no-referrer" />
                    </div>
                )}
            </div>
        )}

        {/* --- VIEW: REPORTS (HISTÓRICO) --- */}
        {view === 'reports' && (
            <div className="flex-1 bg-white dark:bg-slate-900 rounded-[2.5rem] border-2 dark:border-slate-800 shadow-xl overflow-hidden p-6 flex flex-col relative">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-black uppercase tracking-tighter dark:text-white">Histórico Geral</h3>
                    <button onClick={toggleAllGlobal} className="px-4 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl text-[9px] font-black uppercase flex items-center gap-2 hover:bg-blue-50 hover:text-blue-600 transition-all">
                        <CheckSquare size={14}/> Alternar Todos Global
                    </button>
                </div>
                
                <div className="overflow-x-auto flex-1">
                    <table className="w-full text-left">
                        <thead className="bg-slate-50 dark:bg-slate-800/50 text-[9px] font-black uppercase text-slate-500 border-b dark:border-slate-700">
                            <tr>
                                <th className="px-6 py-4">Data/Hora</th>
                                <th className="px-6 py-4">Cliente</th>
                                <th className="px-6 py-4">Endereço</th>
                                <th className="px-6 py-4 text-center">Relatório Global</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4 text-right">Total</th>
                                <th className="px-6 py-4 text-center">Ações</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y dark:divide-slate-800">
                            {services.sort((a,b) => new Date(b.lastUpdate).getTime() - new Date(a.lastUpdate).getTime()).map(s => (
                                <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors cursor-pointer" onClick={() => handleOpenReceipt(s)}>
                                    <td className="px-6 py-4 font-mono text-[10px] text-slate-500">
                                        {new Date(s.createdAt || s.lastUpdate).toLocaleDateString()}<br/>
                                        {new Date(s.createdAt || s.lastUpdate).toLocaleTimeString().slice(0,5)}
                                    </td>
                                    <td className="px-6 py-4 font-bold text-xs dark:text-white uppercase hover:text-blue-500">{s.clientName}</td>
                                    <td className="px-6 py-4 text-xs text-slate-500 uppercase">{s.address || '-'}</td>
                                    <td className="px-6 py-4 text-center">
                                        <button onClick={(e) => toggleGlobalInclusion(s.id, e)} className={`p-1.5 rounded-lg transition-all ${!s.excludeFromGlobal ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-200 text-slate-400'}`}>
                                            {!s.excludeFromGlobal ? <ToggleRight size={18}/> : <ToggleLeft size={18}/>}
                                        </button>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`px-2 py-1 rounded text-[8px] font-black uppercase ${s.status === 'completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                                            {s.status === 'completed' ? 'Pago' : 'Pendente'}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-right font-black text-sm dark:text-white">
                                        {formatMoney(s.totalBudget)}
                                    </td>
                                    <td className="px-6 py-4 text-center flex justify-center gap-2">
                                        {s.status === 'pending' && (
                                            <button onClick={(e) => { e.stopPropagation(); handleSelectService(s); }} className="p-2.5 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100 transition-all" title="Continuar"><Plus size={16}/></button>
                                        )}
                                        {deleteConfirmId === s.id ? (
                                            <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                                                <button onClick={() => handleDeleteService(s.id)} className="px-3 py-1.5 bg-rose-600 text-white rounded-lg text-[10px] font-black uppercase hover:bg-rose-700">Sim</button>
                                                <button onClick={() => setDeleteConfirmId(null)} className="px-3 py-1.5 bg-slate-200 text-slate-600 rounded-lg text-[10px] font-black uppercase hover:bg-slate-300">Não</button>
                                            </div>
                                        ) : (
                                            <button onClick={(e) => { e.stopPropagation(); setDeleteConfirmId(s.id); }} className="p-2.5 bg-rose-50 text-rose-500 rounded-xl hover:bg-rose-100 transition-all" title="Apagar"><Trash2 size={16}/></button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* App Logo Footer */}
                {branding?.loginLogoUrl && (
                    <div className="absolute bottom-4 left-6 opacity-30 pointer-events-none">
                        <img src={branding.loginLogoUrl} alt="App Logo" className="h-6 object-contain" referrerPolicy="no-referrer" />
                    </div>
                )}
            </div>
        )}

        {/* ... MODAL RECIBO (UNCHANGED) ... */}
        {isReceiptOpen && receiptData && (
            <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
                <div className="fixed inset-0 bg-slate-950/95 backdrop-blur-md" onClick={() => setIsReceiptOpen(false)}></div>
                <div className="bg-white rounded-[2rem] w-full max-w-lg p-0 relative z-10 shadow-2xl overflow-hidden animate-scale-in flex flex-col max-h-[90vh]">
                    {/* ... (Existing Receipt Content) ... */}
                    <div className="p-6 bg-slate-900 text-white flex justify-between items-center">
                        <h3 className="font-black uppercase tracking-widest text-lg flex items-center gap-2"><Receipt size={20}/> Comprovante / Fatura</h3>
                        <button onClick={() => setIsReceiptOpen(false)} className="p-2 bg-slate-800 rounded-xl hover:bg-rose-600 transition-colors"><X size={16}/></button>
                    </div>
                    
                    <div className="flex-1 overflow-y-auto bg-slate-50 p-8" ref={receiptRef}>
                        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm text-slate-900 relative">
                            <div className="text-center border-b border-slate-100 pb-6 mb-6">
                                {/* Provider Logo */}
                                {providerLogoUrl && (
                                    <div className="flex justify-center mb-4">
                                        <img src={providerLogoUrl} alt="Logo Prestador" className="h-16 object-contain" referrerPolicy="no-referrer" />
                                    </div>
                                )}
                                
                                {/* Usa dados salvos do prestador ou fallback */}
                                <h2 className="text-2xl font-black uppercase tracking-tighter text-slate-900">{providerName || currentUserProfile?.name || 'Prestador de Serviço'}</h2>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Recibo de Atendimento Técnico</p>
                                {(providerDoc) && <p className="text-[9px] text-slate-500 uppercase font-mono mt-1">DOC: {providerDoc}</p>}
                                <p className="text-[9px] text-slate-400 mt-1">ID: {receiptData.id.slice(-8).toUpperCase()}</p>
                            </div>

                            <div className="space-y-6">
                                <div>
                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Cliente</p>
                                    <p className="text-lg font-bold uppercase">{receiptData.clientName}</p>
                                    <p className="text-xs text-slate-500 uppercase">{receiptData.address || 'Endereço não informado'}</p>
                                </div>

                                <div>
                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Descrição do Serviço</p>
                                    <p className="text-sm font-medium text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100 uppercase">{receiptData.description}</p>
                                </div>

                                <div className="grid grid-cols-2 gap-4 border-t border-b border-slate-100 py-6">
                                    <div>
                                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Orçamento</p>
                                        <p className="text-xl font-black text-slate-900">{formatMoney(receiptData.totalBudget)}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Valor Pago</p>
                                        <p className="text-xl font-black text-emerald-600">{formatMoney(receiptData.totalPaid)}</p>
                                    </div>
                                </div>

                                {receiptData.totalBudget - receiptData.totalPaid > 0.01 && (
                                    <div className="bg-rose-50 p-4 rounded-xl text-center border border-rose-100">
                                        <p className="text-[9px] font-black text-rose-400 uppercase tracking-widest">Saldo Devedor</p>
                                        <p className="text-2xl font-black text-rose-600">{formatMoney(receiptData.totalBudget - receiptData.totalPaid)}</p>
                                    </div>
                                )}

                                <div>
                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Histórico de Pagamentos</p>
                                    <div className="space-y-2">
                                        {receiptData.history.map((h, idx) => (
                                            <div key={idx} className="flex justify-between text-xs border-b border-slate-50 pb-1">
                                                <span className="font-mono text-slate-500">{new Date(h.date).toLocaleDateString()}</span>
                                                <span className="font-bold text-slate-700">{formatMoney(h.amount)} ({h.method})</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                            
                            <div className="mt-8 pt-6 border-t border-slate-100 flex justify-between items-end">
                                <div className="text-left">
                                    <p className="text-[9px] text-slate-400 font-medium">Documento gerado eletronicamente em {new Date().toLocaleDateString()}.</p>
                                </div>
                                {/* App Logo Footer */}
                                {(branding?.reportLogoUrl || branding?.loginLogoUrl) && (
                                    <div className="opacity-100">
                                        <img src={branding.reportLogoUrl || branding.loginLogoUrl} alt="App Logo" className="h-16 object-contain" referrerPolicy="no-referrer" />
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="p-6 bg-white border-t border-slate-100 flex gap-3">
                        <button onClick={handleDownloadReceipt} className="flex-1 py-4 bg-slate-900 text-white rounded-xl font-black uppercase text-[10px] tracking-widest hover:bg-black transition-all flex items-center justify-center gap-2">
                            <Download size={16}/> Baixar Imagem
                        </button>
                        <button onClick={() => window.print()} className="p-4 bg-slate-100 text-slate-600 rounded-xl hover:bg-slate-200 transition-all">
                            <Printer size={18}/>
                        </button>
                    </div>
                </div>
            </div>
        )}
    </div>
  );
};

export default CurrencyCounter;
