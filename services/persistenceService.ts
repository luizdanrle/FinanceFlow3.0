
import { Transaction, BudgetLimit, FinancialGoal, UserProfile, RecurringTransaction, BrandingConfig, ChatMessage, DiamondTicket } from '../types';

const KEYS = {
  TRANSACTIONS: 'finance_flow_transactions',
  BUDGETS: 'finance_flow_budgets',
  GOALS: 'finance_flow_goals',
  RECURRING: 'finance_flow_recurring',
  USERS: 'finance_flow_users',
  BRANDING: 'finance_flow_branding',
  MESSAGES: 'finance_flow_messages',
  TICKETS: 'finance_flow_tickets',
  HISTORY: 'finance_flow_history',
  USER_THEMES: 'finance_flow_user_themes'
};

export const persistenceService = {
  saveTransactions: (data: Transaction[]) => localStorage.setItem(KEYS.TRANSACTIONS, JSON.stringify(data)),
  loadTransactions: (): Transaction[] => JSON.parse(localStorage.getItem(KEYS.TRANSACTIONS) || '[]'),

  saveBudgets: (data: BudgetLimit[]) => localStorage.setItem(KEYS.BUDGETS, JSON.stringify(data)),
  loadBudgets: (): BudgetLimit[] => JSON.parse(localStorage.getItem(KEYS.BUDGETS) || '[]'),

  saveGoals: (data: FinancialGoal[]) => localStorage.setItem(KEYS.GOALS, JSON.stringify(data)),
  loadGoals: (): FinancialGoal[] => JSON.parse(localStorage.getItem(KEYS.GOALS) || '[]'),

  saveRecurring: (data: RecurringTransaction[]) => localStorage.setItem(KEYS.RECURRING, JSON.stringify(data)),
  loadRecurring: (): RecurringTransaction[] => JSON.parse(localStorage.getItem(KEYS.RECURRING) || '[]'),

  saveUsers: (data: UserProfile[]) => localStorage.setItem(KEYS.USERS, JSON.stringify(data)),
  loadUsers: (): UserProfile[] | null => {
    const data = localStorage.getItem(KEYS.USERS);
    return data ? JSON.parse(data) : null;
  },

  saveBranding: (data: BrandingConfig) => localStorage.setItem(KEYS.BRANDING, JSON.stringify(data)),
  loadBranding: (): BrandingConfig | null => {
    const data = localStorage.getItem(KEYS.BRANDING);
    return data ? JSON.parse(data) : null;
  },

  saveMessages: (data: ChatMessage[]) => localStorage.setItem(KEYS.MESSAGES, JSON.stringify(data)),
  loadMessages: (): ChatMessage[] => JSON.parse(localStorage.getItem(KEYS.MESSAGES) || '[]'),

  saveTickets: (data: DiamondTicket[]) => localStorage.setItem(KEYS.TICKETS, JSON.stringify(data)),
  loadTickets: (): DiamondTicket[] => JSON.parse(localStorage.getItem(KEYS.TICKETS) || '[]'),

  saveHistory: (data: any[]) => localStorage.setItem(KEYS.HISTORY, JSON.stringify(data)),
  loadHistory: (): any[] => JSON.parse(localStorage.getItem(KEYS.HISTORY) || '[]'),

  saveUserThemes: (data: any) => localStorage.setItem(KEYS.USER_THEMES, JSON.stringify(data)),
  loadUserThemes: (): any => JSON.parse(localStorage.getItem(KEYS.USER_THEMES) || '{}'),
  
  clearAll: () => {
      Object.values(KEYS).forEach(key => localStorage.removeItem(key));
  }
};
