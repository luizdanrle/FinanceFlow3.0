
export enum TransactionType {
  INCOME = 'income',
  EXPENSE = 'expense',
}

export enum Category {
  FOOD = 'Alimentação',
  HOUSING = 'Moradia',
  TRANSPORT = 'Transporte',
  ENTERTAINMENT = 'Lazer',
  SHOPPING = 'Compras',
  SALARY = 'Salário',
  INVESTMENT = 'Investimentos',
  UTILITIES = 'Contas',
  HEALTH = 'Saúde',
  SAVINGS = 'Reserva/Meta',
  OTHER = 'Outros',
  EXTRA = 'Extra',
  SHIFT = 'Turno/Escala', // Para contexto Work
  CHILD_EXPENSE = 'Filhos', // Para contexto Shared
  PAYROLL = 'Folha Pgto', // Para contexto Enterprise
  CASH_COUNT = 'Atend. Controle de Caixa & Serviços' // Renomeado
}

export type AppModule = 'personal' | 'shared' | 'enterprise' | 'work';

export interface BrandingConfig {
  appName?: string;
  sidebarName?: string;
  loginLogoUrl: string;
  loginLogoZoom: number;
  loginTitle: string;
  loginSubtitle: string;
  sidebarEmblemUrl: string;
  sidebarEmblemZoom: number;
  reportLogoUrl?: string; // New: Logo for general reports
  loginBgUrl?: string;
  appBgUrl?: string;
  recentBgUrls?: string[];
  customPresets?: { id: string, name: string, url: string, preview: string }[];
  deletedFactoryIds?: string[];
  holidayMap?: Record<string, string>;
  customHolidays?: { id: string, date: string, label: string, url: string }[];
}

export interface UserProfile {
  id: string;
  numericalId?: number;
  name: string;
  email?: string;
  birthDate?: string; // Novo campo
  color: string;
  initials: string;
  sex?: 'M' | 'F';
  isActive?: boolean;
  isOnline?: boolean;
  canViewGroupData?: boolean;
  isVisibleToInferiors?: boolean;
  username?: string;
  password?: string;
  isAdmin?: boolean;
  isGroupAssistant?: boolean;
  isSupervisor?: boolean;
  isDirector?: boolean;
  isMember?: boolean;
  groupId?: string;
  originalGroupId?: string;
  deletedAt?: string;
  uiPermissions?: string[];
  chatBackgroundUrl?: string;
  customBranding?: BrandingConfig;
  
  // Contextos Específicos
  linkedChildren?: string[]; // IDs dos filhos que este usuário pode ver (Shared)
  roleInEnterprise?: 'manager' | 'employee'; // (Enterprise)
  shiftPattern?: string; // (Work)
  isGroupLeader?: boolean; // Novo campo: Líder do Grupo (para Concierge Diamante)
  createdAt?: string; // Data de criação
}

export interface ChildProfile {
  id: string;
  name: string;
  parentIds: string[]; // IDs dos pais que compartilham este filho
  color: string;
}

export interface DiamondTicket {
  id: string;
  userId: string;
  subject: string;
  message: string;
  status: 'open' | 'admin_replied' | 'closed';
  adminResponse?: string;
  createdAt: string;
  isLifetimeNegotiation?: boolean;
  category?: string;
  messages?: TicketMessage[];
}

export interface ChatAttachment {
  id: string;
  type: 'image' | 'video' | 'document';
  url: string;
  name?: string;
  isViewOnce?: boolean;
  viewLimit?: number;
  currentViews?: number;
  timerSeconds?: number;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  receiverId: string;
  text: string;
  timestamp: string;
  read: boolean;
  isDeleted?: boolean;
  deletedAt?: string;
  originalText?: string;
  isEdited?: boolean;
  editedAt?: string;
  attachment?: ChatAttachment;
  clearedFor?: string[];
}

export interface DeletedGroup {
  groupId: string;
  users: UserProfile[];
  deletedAt: string;
}

export interface Transaction {
  id: string;
  userId: string;
  date: string;
  time?: string;
  duration?: string;
  hoursWorked?: number;
  amount: number;
  type: TransactionType;
  category: Category | string;
  description: string;
  notes?: string;
  isCollective?: boolean;
  source?: 'agenda' | 'manual' | 'recurring' | 'cash_count';
  excludeFromGlobal?: boolean; // Novo campo para ocultar de dashboards globais
  relatedServiceId?: string; // Link com CurrencyCounter
  
  // Campos de Contexto
  relatedChildId?: string; // Para Shared
  relatedEmployeeId?: string; // Para Enterprise
  shiftType?: string; // Para Work
}

export interface RecurringTransaction {
  id: string;
  description: string;
  amount: number;
  type: TransactionType;
  category: Category | string;
  userId: string;
  isCollective: boolean;
  frequency: 'weekly' | 'monthly' | 'yearly';
  day: number;
  month?: number;
  lastGenerated?: string;
  active: boolean;
}

export interface BudgetLimit {
  category: string;
  limit: number;
  isFixed: boolean;
  fixedDay?: number;
}

export interface FinancialGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline?: string;
  color: string;
  icon?: string;
  userId?: string;
  groupId?: string;
}

export interface HistoryItem {
  id: string;
  itemId: string;
  itemType: 'transaction' | 'goal' | 'budget';
  action: 'created' | 'deleted' | 'restored';
  data: any;
  timestamp: string;
  userId: string;
}

export interface FinancialSummary {
  totalBalance: number;
  totalIncome: number;
  totalExpense: number;
  savingsRate: number;
}

export interface Message {
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}

export interface DriveConfig {
  enabled: boolean;
  clientId: string;
  apiKey: string;
  folderId: string;
}

export interface SupabaseConfig {
  enabled: boolean;
  url: string;
  anonKey: string;
  syncId: string;
}

export interface CloudConfig {
  autoSync: boolean;
  drive: DriveConfig;
  supabase: SupabaseConfig;
}

export type HomeLayout = 'modern' | 'glass' | 'compact' | 'zen' | 'executive';

export interface AppTheme {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  surface: string;
  isDark: boolean;
  layout: HomeLayout;
}

export type UserThemePreferences = Record<string, string>;

export interface SubCustomer {
  id: string;
  name: string;
  email: string;
  linkedGroupId: string;
  status: 'active' | 'inactive';
  trialStartDate?: string; // Data de início do trial
  isLifetime?: boolean; // Plano Vitalício Diamante
}

export interface SubPlan {
  id: string;
  name: string;
  price: number;
  billingCycle: 'monthly' | 'quarterly' | 'semiannual' | 'yearly';
  maxUsers: number; // Limite base antes do add-on
}

export interface Subscription {
  id: string;
  customerId: string;
  planId: string;
  startDate: string;
  nextRenewal: string;
  status: 'active' | 'overdue' | 'cancelled' | 'trial';
  extraUsersCount?: number; // Add-on de compartilhamento
}

export interface SubPayment {
  id: string;
  subscriptionId: string;
  amount: number;
  date: string;
  method: 'credit_card' | 'transfer' | 'cash';
  status?: 'paid' | 'unpaid' | 'none';
}

export interface SystemNotification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'ticket_reply' | 'admin_alert';
  targetType: 'all' | 'all_groups' | 'group' | 'user';
  targetId?: string;
  createdAt: string;
  expiresAt?: string;
  read?: boolean; // New: Read status
  ticketId?: string; // New: Link to ticket
  sender?: 'Atendente' | 'Equipe Técnica' | 'Sistema' | 'Usuário'; // New: Sender identity
}

export interface TicketMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: string;
  isAdmin: boolean;
}

export interface DiamondTicket {
  id: string;
  userId: string;
  subject: string;
  message: string; // Initial message
  status: 'open' | 'admin_replied' | 'closed';
  adminResponse?: string; // Deprecated in favor of messages array, but kept for compatibility
  createdAt: string;
  isLifetimeNegotiation?: boolean;
  category?: string; // New: Plan type or category
  messages?: TicketMessage[]; // New: Chat history
}
