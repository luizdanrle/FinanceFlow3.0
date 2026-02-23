
import { createClient } from '@supabase/supabase-js';
import { Transaction, BudgetLimit, SupabaseConfig, FinancialGoal, RecurringTransaction, UserProfile, BrandingConfig, SubCustomer, SubPlan, Subscription, SubPayment } from '../types';
import { DbOrganization, DbProfile, DbTransaction, DbCategory, DbBankAccount, DbGoal, DbClient, DbInvoice, DbTask } from '../types_db';

const TABLE_NAME = 'finance_flow_data'; // Legacy table

// Helper to generate deterministic UUID from string
async function stringToUuid(str: string): Promise<string> {
  const msgBuffer = new TextEncoder().encode(str);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  // Format as UUID: 8-4-4-4-12
  return `${hashHex.substring(0, 8)}-${hashHex.substring(8, 12)}-4${hashHex.substring(13, 16)}-a${hashHex.substring(17, 20)}-${hashHex.substring(20, 32)}`;
}

export const saveToSupabase = async (
  transactions: Transaction[],
  budgets: BudgetLimit[],
  goals: FinancialGoal[],
  recurringRules: RecurringTransaction[],
  users: UserProfile[],
  branding: BrandingConfig,
  config: SupabaseConfig,
  subControlData?: any
): Promise<string> => {
  if (!config.url || !config.anonKey || !config.syncId) {
    throw new Error("Configuração incompleta do Supabase (URL, Chave ou ID de Sincronização ausentes)");
  }

  try {
    const supabase = createClient(config.url, config.anonKey, {
        auth: { persistSession: false }
    });

    // 1. LEGACY BACKUP (JSON BLOB) - Mantém compatibilidade
    const syncId = config.syncId.trim().toLowerCase();
    const dataPayload = {
      version: '2.0',
      timestamp: new Date().toISOString(),
      transactions,
      budgets,
      goals,
      recurringRules,
      users,
      branding,
      subControlData
    };

    const { error: legacyError } = await supabase
      .from(TABLE_NAME)
      .upsert({ id: syncId, content: dataPayload, updated_at: new Date().toISOString() }, { onConflict: 'id' });

    if (legacyError) console.warn("Legacy Backup Warning:", legacyError.message);

    // 2. RELATIONAL SYNC (NEW ARCHITECTURE)
    // Identificar Organização (Usa o syncId como semente para o ID da Org)
    const orgId = await stringToUuid(`org_${syncId}`);
    
    // Upsert Organization
    await supabase.from('organizations').upsert({
        id: orgId,
        name: branding.appName || 'Minha Organização',
        logo_url: branding.loginLogoUrl,
        created_at: new Date().toISOString()
    });

    // Upsert Profiles (Users)
    for (const user of users) {
        const userId = await stringToUuid(user.id);
        // Nota: Em produção real, o ID deveria bater com auth.users. Aqui simulamos.
        const { error: profileError } = await supabase.from('profiles').upsert({
            id: userId, // Idealmente seria o ID do Auth, mas aqui usamos determinístico
            org_id: orgId,
            full_name: user.name,
            avatar_url: '',
            role: user.isAdmin ? 'owner' : (user.isDirector ? 'admin' : 'member'),
            created_at: new Date().toISOString()
        }, { onConflict: 'id' });
        
        if (profileError) {
            console.log('Profile upsert warning:', profileError.message);
        }
    }

    // Upsert Categories (Extract from transactions)
    const uniqueCategories = Array.from(new Set(transactions.map(t => t.category)));
    const categoryMap = new Map<string, string>(); // Name -> UUID

    for (const catName of uniqueCategories) {
        const catId = await stringToUuid(`cat_${orgId}_${catName}`);
        categoryMap.set(catName as string, catId);
        await supabase.from('categories').upsert({
            id: catId,
            org_id: orgId,
            name: catName,
            type: 'EXPENSE', // Default, logicamente precisaria inferir
            created_at: new Date().toISOString()
        });
    }

    // Upsert Transactions
    const dbTransactions: DbTransaction[] = await Promise.all(transactions.map(async t => ({
        id: await stringToUuid(t.id),
        org_id: orgId,
        description: t.description,
        amount: t.amount,
        date: t.date,
        status: 'PAID', // Assumindo pago se está no histórico
        type: t.type === 'income' ? 'INCOME' : 'EXPENSE',
        category_id: categoryMap.get(t.category as string),
        created_at: new Date().toISOString()
    })));

    if (dbTransactions.length > 0) {
        const { error: transError } = await supabase.from('transactions').upsert(dbTransactions);
        if (transError) throw new Error(`Erro ao sincronizar transações: ${transError.message}`);
    }

    // Upsert Goals
    const dbGoals = await Promise.all(goals.map(async g => ({
        id: await stringToUuid(g.id),
        org_id: orgId,
        name: g.name,
        target_amount: g.targetAmount,
        current_amount: g.currentAmount,
        deadline: g.deadline,
        created_at: new Date().toISOString()
    })));

    if (dbGoals.length > 0) {
        await supabase.from('goals').upsert(dbGoals);
    }

    // Upsert SubControl Data (Clients, Plans, Subs)
    if (subControlData) {
        // Plans
        if (subControlData.plans) {
            const dbPlans = await Promise.all(subControlData.plans.map(async (p: SubPlan) => ({
                id: await stringToUuid(p.id),
                name: p.name,
                price: p.price,
                limits: { max_users: p.maxUsers },
                created_at: new Date().toISOString()
            })));
            await supabase.from('plans').upsert(dbPlans);
        }

        // Clients
        if (subControlData.customers) {
            const dbClients = await Promise.all(subControlData.customers.map(async (c: SubCustomer) => ({
                id: await stringToUuid(c.id),
                org_id: orgId,
                name: c.name,
                email: c.email,
                created_at: new Date().toISOString()
            })));
            await supabase.from('clients').upsert(dbClients);
        }
    }

    return "Sincronização Completa (Legacy + Relational) com Sucesso!";

  } catch (err: any) {
    console.error("Supabase Save Exception:", err);
    if (err instanceof TypeError && (err.message.includes('Failed to fetch') || err.message.includes('Network request failed'))) {
        throw new Error("Erro de Conexão: Não foi possível conectar ao Supabase.");
    }
    throw new Error(err.message || "Erro desconhecido ao salvar no Supabase");
  }
};

export const loadFromSupabase = async (
  config: SupabaseConfig
): Promise<{ 
  transactions: Transaction[], 
  budgets: BudgetLimit[],
  goals: FinancialGoal[],
  recurringRules: RecurringTransaction[],
  users: UserProfile[],
  branding?: BrandingConfig,
  timestamp?: string,
  subControlData?: any
} | null> => {
  if (!config.url || !config.anonKey || !config.syncId) return null;

  try {
    const supabase = createClient(config.url, config.anonKey, {
        auth: { persistSession: false }
    });
    const syncId = config.syncId.trim().toLowerCase();

    // Load from Legacy Table (Easier for restoring full frontend state)
    const { data, error } = await supabase
      .from(TABLE_NAME)
      .select('content')
      .eq('id', syncId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      console.error("Supabase Load Error:", error);
      return null;
    }

    if (data && data.content) {
      return {
        transactions: data.content.transactions || [],
        budgets: data.content.budgets || [],
        goals: data.content.goals || [],
        recurringRules: data.content.recurringRules || [],
        users: data.content.users || [],
        branding: data.content.branding,
        timestamp: data.content.timestamp,
        subControlData: data.content.subControlData
      };
    }
  } catch (err) {
    console.error("Supabase Load Exception:", err);
    return null;
  }

  return null;
};
