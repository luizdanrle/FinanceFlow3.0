
export interface DbOrganization {
  id: string;
  name: string;
  logo_url?: string;
  plan_id?: string;
  created_at: string;
}

export interface DbProfile {
  id: string;
  org_id: string;
  full_name?: string;
  avatar_url?: string;
  role: 'owner' | 'admin' | 'manager' | 'member' | 'viewer';
  created_at: string;
}

export interface DbBankAccount {
  id: string;
  org_id: string;
  name: string;
  balance: number;
  currency: string;
  created_at: string;
}

export interface DbCategory {
  id: string;
  org_id: string;
  name: string;
  type: 'INCOME' | 'EXPENSE';
  color?: string;
  parent_id?: string;
  created_at: string;
}

export interface DbTransaction {
  id: string;
  org_id: string;
  description: string;
  amount: number;
  date: string;
  status: 'PAID' | 'PENDING' | 'CANCELED';
  type: 'INCOME' | 'EXPENSE';
  category_id?: string;
  account_id?: string;
  recurrence_rule?: string;
  attachment_url?: string;
  created_at: string;
}

export interface DbGoal {
  id: string;
  org_id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  deadline?: string;
  created_at: string;
}

export interface DbClient {
  id: string;
  org_id: string;
  name: string;
  email?: string;
  phone?: string;
  address?: any;
  created_at: string;
}

export interface DbInvoice {
  id: string;
  org_id: string;
  client_id?: string;
  amount: number;
  due_date?: string;
  status: 'UNPAID' | 'PAID' | 'OVERDUE' | 'VOID';
  pdf_url?: string;
  created_at: string;
}

export interface DbTask {
  id: string;
  org_id: string;
  title: string;
  description?: string;
  status: 'TODO' | 'IN_PROGRESS' | 'DONE' | 'ARCHIVED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  assignee_id?: string;
  due_date?: string;
  created_at: string;
}
