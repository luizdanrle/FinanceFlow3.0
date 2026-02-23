
import { SubCustomer, SubPlan, Subscription, SubPayment, UserProfile, SystemNotification } from "../types";

const STORAGE_KEYS = {
  CUSTOMERS: 'subcontrol_customers',
  PLANS: 'subcontrol_plans',
  SUBSCRIPTIONS: 'subcontrol_subscriptions',
  PAYMENTS: 'subcontrol_payments',
  NOTIFICATIONS: 'subcontrol_notifications',
  TRASH: 'subcontrol_trash'
};

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

class MockService {
  
  // Initialize Data (CLEAN SLATE - NO DEMOS)
  async init() {
    // Se não existir dados, cria arrays vazios em vez de demos.
    // Isso impede que dados apagados voltem como demos.
    if (!localStorage.getItem(STORAGE_KEYS.CUSTOMERS)) {
      localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify([]));
    }

    if (!localStorage.getItem(STORAGE_KEYS.PLANS)) {
      localStorage.setItem(STORAGE_KEYS.PLANS, JSON.stringify([]));
    }

    if (!localStorage.getItem(STORAGE_KEYS.SUBSCRIPTIONS)) {
      localStorage.setItem(STORAGE_KEYS.SUBSCRIPTIONS, JSON.stringify([]));
    }

    if (!localStorage.getItem(STORAGE_KEYS.PAYMENTS)) {
      localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify([]));
    }

    if (!localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS)) {
      localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify([]));
    }
    
    if (!localStorage.getItem(STORAGE_KEYS.TRASH)) {
        localStorage.setItem(STORAGE_KEYS.TRASH, JSON.stringify([]));
    }
  }

  // --- SYNC & AUTO-DISCOVERY ---
  async syncGroupsFromUsers(users: UserProfile[]): Promise<void> {
      // 1. Identificar todos os GroupIDs únicos reais
      const realGroupIds = [...new Set(users.map(u => u.groupId).filter(g => g && g !== ''))];
      
      const customers = await this.getCustomers();
      let hasChanges = false;

      // 2. Verificar quais grupos ainda não são clientes
      realGroupIds.forEach(groupId => {
          const exists = customers.find(c => c.linkedGroupId === groupId);
          if (!exists && groupId) {
              // 3. Criar Cliente Automaticamente (Inativo = Bloqueado)
              const newCustomer: SubCustomer = {
                  id: `auto_c_${Date.now()}_${groupId}`,
                  name: `Grupo #${groupId} (Auto)`,
                  email: `grupo${groupId}@sistema.local`,
                  linkedGroupId: groupId,
                  status: 'inactive' // Padrão bloqueado até ativar assinatura
              };
              customers.push(newCustomer);
              hasChanges = true;
          }
      });

      if (hasChanges) {
          localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(customers));
      }
  }

  // --- CLOUD BACKUP HELPERS ---
  // Captura TUDO para enviar pro backup (Supabase/Drive)
  async getAllData() {
      return {
          customers: await this.getCustomers(),
          plans: await this.getPlans(),
          subscriptions: await this.getSubscriptions(),
          payments: await this.getPayments(),
          notifications: await this.getSystemNotifications(),
          trash: JSON.parse(localStorage.getItem(STORAGE_KEYS.TRASH) || '[]')
      };
  }

  // Recebe do backup e salva no localStorage
  async loadData(data: any) {
      if (!data) return;
      if (data.customers) localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(data.customers));
      if (data.plans) localStorage.setItem(STORAGE_KEYS.PLANS, JSON.stringify(data.plans));
      if (data.subscriptions) localStorage.setItem(STORAGE_KEYS.SUBSCRIPTIONS, JSON.stringify(data.subscriptions));
      if (data.payments) localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(data.payments));
      if (data.notifications) localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(data.notifications));
      if (data.trash) localStorage.setItem(STORAGE_KEYS.TRASH, JSON.stringify(data.trash));
  }

  // --- TRASH SYSTEM ---
  private async moveToTrash(item: any, type: 'customer' | 'plan' | 'sub' | 'payment') {
      const trash = JSON.parse(localStorage.getItem(STORAGE_KEYS.TRASH) || '[]');
      trash.push({ ...item, _deletedAt: new Date().toISOString(), _type: type });
      localStorage.setItem(STORAGE_KEYS.TRASH, JSON.stringify(trash));
  }

  async getTrash(type: 'customer' | 'plan' | 'sub' | 'payment'): Promise<any[]> {
      // await delay(200); // Removido delay artificial para UI mais rápida
      const trash = JSON.parse(localStorage.getItem(STORAGE_KEYS.TRASH) || '[]');
      return trash.filter((t: any) => t._type === type);
  }

  async restoreItem(id: string, type: 'customer' | 'plan' | 'sub' | 'payment'): Promise<void> {
      const trash = JSON.parse(localStorage.getItem(STORAGE_KEYS.TRASH) || '[]');
      const itemIndex = trash.findIndex((t: any) => t.id === id);
      
      if (itemIndex === -1) return;
      
      const item = trash[itemIndex];
      // Remove metadata de lixeira
      const { _deletedAt, _type, ...restoredItem } = item;
      
      trash.splice(itemIndex, 1);
      localStorage.setItem(STORAGE_KEYS.TRASH, JSON.stringify(trash));

      // Salva de volta na tabela original
      if (type === 'customer') await this.saveCustomer(restoredItem);
      if (type === 'plan') await this.savePlan(restoredItem);
      if (type === 'sub') await this.saveSubscription(restoredItem);
      if (type === 'payment') await this.savePayment(restoredItem);
  }

  // --- CUSTOMERS ---
  async getCustomers(): Promise<SubCustomer[]> {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOMERS) || '[]');
  }

  async saveCustomer(customer: SubCustomer): Promise<void> {
    const customers = await this.getCustomers();
    const index = customers.findIndex(c => c.id === customer.id);
    if (index >= 0) customers[index] = customer;
    else customers.push(customer);
    localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(customers));
  }

  async saveCustomers(customers: SubCustomer[]): Promise<void> {
    localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(customers));
  }

  async softDeleteCustomer(id: string): Promise<void> {
    const customers = await this.getCustomers();
    const item = customers.find(c => c.id === id);
    if (item) {
        await this.moveToTrash(item, 'customer');
        localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(customers.filter(c => c.id !== id)));
    }
  }
  async deleteCustomer(id: string) { return this.softDeleteCustomer(id); }

  // --- PLANS ---
  async getPlans(): Promise<SubPlan[]> {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.PLANS) || '[]');
  }

  async savePlan(plan: SubPlan): Promise<void> {
    const plans = await this.getPlans();
    const index = plans.findIndex(p => p.id === plan.id);
    if (index >= 0) plans[index] = plan;
    else plans.push(plan);
    localStorage.setItem(STORAGE_KEYS.PLANS, JSON.stringify(plans));
  }

  async savePlans(plans: SubPlan[]): Promise<void> {
    localStorage.setItem(STORAGE_KEYS.PLANS, JSON.stringify(plans));
  }

  async softDeletePlan(id: string): Promise<void> {
    const plans = await this.getPlans();
    const item = plans.find(p => p.id === id);
    if (item) {
        await this.moveToTrash(item, 'plan');
        localStorage.setItem(STORAGE_KEYS.PLANS, JSON.stringify(plans.filter(p => p.id !== id)));
    }
  }
  async deletePlan(id: string) { return this.softDeletePlan(id); }

  // --- SUBSCRIPTIONS ---
  async getSubscriptions(): Promise<Subscription[]> {
    const subs: Subscription[] = JSON.parse(localStorage.getItem(STORAGE_KEYS.SUBSCRIPTIONS) || '[]');
    const now = new Date();
    const updatedSubs = subs.map(s => {
      const renewal = new Date(s.nextRenewal);
      if (s.status === 'active' && renewal < now) {
        return { ...s, status: 'overdue' as const };
      }
      return s;
    });
    // Atualiza status de vencimento automaticamente, mas não salva em loop infinito
    return updatedSubs;
  }

  async saveSubscription(sub: Subscription): Promise<void> {
    const subs = await this.getSubscriptions();
    const index = subs.findIndex(s => s.id === sub.id);
    if (index >= 0) subs[index] = sub;
    else subs.push(sub);
    localStorage.setItem(STORAGE_KEYS.SUBSCRIPTIONS, JSON.stringify(subs));
  }

  async saveSubscriptions(subscriptions: Subscription[]): Promise<void> {
    localStorage.setItem(STORAGE_KEYS.SUBSCRIPTIONS, JSON.stringify(subscriptions));
  }

  async softDeleteSubscription(id: string): Promise<void> {
    const subs = await this.getSubscriptions();
    const item = subs.find(s => s.id === id);
    if (item) {
        await this.moveToTrash(item, 'sub');
        localStorage.setItem(STORAGE_KEYS.SUBSCRIPTIONS, JSON.stringify(subs.filter(s => s.id !== id)));
    }
  }
  async deleteSubscription(id: string) { return this.softDeleteSubscription(id); }

  // --- PAYMENTS ---
  async getPayments(): Promise<SubPayment[]> {
    const payments = JSON.parse(localStorage.getItem(STORAGE_KEYS.PAYMENTS) || '[]');
    return payments.map((p: any) => ({ ...p, status: p.status || 'paid' }));
  }

  async savePayment(payment: SubPayment): Promise<void> {
    const payments = await this.getPayments();
    const index = payments.findIndex(p => p.id === payment.id);
    
    const paymentToSave = { ...payment, status: payment.status || 'paid' };

    if (index >= 0) {
        payments[index] = paymentToSave;
    } else {
        payments.unshift(paymentToSave);
        // Atualiza assinatura apenas se for novo pagamento
        const subs = await this.getSubscriptions();
        const subIndex = subs.findIndex(s => s.id === payment.subscriptionId);
        if (subIndex >= 0) {
          const sub = subs[subIndex];
          const newRenewal = new Date(sub.nextRenewal);
          const baseDate = sub.status === 'overdue' ? new Date() : newRenewal;
          baseDate.setDate(baseDate.getDate() + 30); // Add 30 days
          
          subs[subIndex] = { ...sub, nextRenewal: baseDate.toISOString(), status: 'active' };
          localStorage.setItem(STORAGE_KEYS.SUBSCRIPTIONS, JSON.stringify(subs));
        }
    }
    localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(payments));
  }

  async savePayments(payments: SubPayment[]): Promise<void> {
    localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(payments));
  }

  async softDeletePayment(id: string): Promise<void> {
      const payments = await this.getPayments();
      const item = payments.find(p => p.id === id);
      if (item) {
          await this.moveToTrash(item, 'payment');
          localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(payments.filter(p => p.id !== id)));
      }
  }
  async deletePayment(id: string) { return this.softDeletePayment(id); }

  // --- SYSTEM NOTIFICATIONS ---
  async getSystemNotifications(): Promise<SystemNotification[]> {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS) || '[]');
  }

  async saveSystemNotification(notification: SystemNotification): Promise<void> {
      const notifs = await this.getSystemNotifications();
      // Remove notificações expiradas ou muito antigas (mais de 30 dias)
      const now = new Date();
      const cleanNotifs = notifs.filter(n => {
          const created = new Date(n.createdAt);
          const diffDays = (now.getTime() - created.getTime()) / (1000 * 3600 * 24);
          return diffDays < 30; 
      });
      
      cleanNotifs.unshift(notification);
      localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(cleanNotifs));
  }

  async deleteSystemNotification(id: string): Promise<void> {
      const notifs = await this.getSystemNotifications();
      const updated = notifs.filter(n => n.id !== id);
      localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(updated));
  }

  // --- ACCESS CONTROL CHECK ---
  async checkGroupAccess(groupId: string): Promise<boolean> {
    if (!groupId) return true;
    const customers = await this.getCustomers();
    const targetCustomer = customers.find(c => c.linkedGroupId === groupId);
    if (!targetCustomer) return false;
    if (targetCustomer.status === 'inactive') return false;
    const subs = await this.getSubscriptions();
    const activeSub = subs.find(s => s.customerId === targetCustomer.id && s.status === 'active');
    return !!activeSub;
  }
}

export const mockService = new MockService();
