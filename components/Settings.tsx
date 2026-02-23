
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Transaction, BudgetLimit, CloudConfig, UserProfile, UserThemePreferences, HistoryItem, DeletedGroup, BrandingConfig } from '../types';
import ThemeCustomizer from './ThemeCustomizer';
import { 
  Database, RefreshCw, ShieldCheck, Palette, UserCircle, Globe, 
  UserPlus, Trash2, Edit3, Check, UserMinus, EyeOff, Eye, Lock, Save, CheckCircle, XCircle, HardDrive, X,
  Info, BookOpen, Terminal, Youtube, ExternalLink, AlertTriangle, Copy, Link as LinkIcon,
  History, RotateCcw, Search, Filter, Receipt, Target, FileText, Sparkles, RefreshCcw, Users, Smartphone, Download, Share, PlusSquare, Link2, Unlink, Layers, Grid, Hash, Crown, Recycle, Shield, Award, ArrowUp, ArrowDown, User, Power, Baby, VenetianMask, Move, Briefcase, Image as ImageIcon, Scaling, Layout, CheckCircle2, Monitor, Play, MousePointer2, SaveAll, Clock, Unlock, Mail, GripVertical, CalendarHeart, ToggleLeft, ToggleRight, Tag, Plus, Calendar, Settings as SettingsIcon, Flag, MessageSquare, UserCheck, Gem, Upload
} from 'lucide-react';

// Função auxiliar para converter links do Google Drive em links diretos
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

const getStandardHolidays = () => {
    const year = new Date().getFullYear();
    const f = Math.floor;
    const G = year % 19;
    const C = f(year / 100);
    const H = (C - f(C / 4) - f((8 * C + 13) / 25) + 19 * G + 15) % 30;
    const I = H - f(H / 28) * (1 - f(29 / (H + 1)) * f((21 - G) / 11));
    const J = (year + f(year / 4) + I + 2 - C + f(C / 4)) % 7;
    const L = I - J;
    const month = 3 + f((L + 40) / 44);
    const day = L + 28 - 31 * f(month / 4);
    const pascoa = new Date(year, month - 1, day);
    const sextaSanta = new Date(pascoa);
    sextaSanta.setDate(pascoa.getDate() - 2);

    const fmt = (d: Date) => `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    return [
        { label: 'Ano Novo (01-01)', date: '01-01' },
        { label: 'Sexta-feira Santa', date: fmt(sextaSanta) },
        { label: 'Páscoa', date: fmt(pascoa) },
        { label: 'Dia da Liberdade (04-25)', date: '04-25' },
        { label: 'Dia do Trabalhador (05-01)', date: '05-01' },
        { label: 'Dia de Portugal (06-10)', date: '06-10' },
        { label: 'Natal (12-25)', date: '12-25' }
    ];
};

const BACKGROUND_PRESETS = [
  { id: 'none', name: 'Padrão Limpo', url: '', preview: 'https://images.unsplash.com/photo-1557683311-eac922347aa1?q=80&w=200&auto=format&fit=crop' },
  { id: 'simpsons', name: 'Simpsons Family', url: 'https://media.giphy.com/media/l2Je0oOcT4cioSIfu/giphy.gif', preview: 'https://media.giphy.com/media/l2Je0oOcT4cioSIfu/giphy.gif' },
  { id: 'old-lady', name: 'Old Lady Typing', url: 'https://media.giphy.com/media/26ufnwz3wDUli7GU0/giphy.gif', preview: 'https://media.giphy.com/media/26ufnwz3wDUli7GU0/giphy.gif' },
  { id: 'fireworks', name: 'Fireworks', url: 'https://media.giphy.com/media/peAFQfg7Ol6IE/giphy.gif', preview: 'https://media.giphy.com/media/peAFQfg7Ol6IE/giphy.gif' },
  { id: 'scrooge', name: 'Scrooge McDuck', url: 'https://media.giphy.com/media/gQdejV5BBChHi/giphy.gif', preview: 'https://media.giphy.com/media/gQdejV5BBChHi/giphy.gif' },
  { id: 'money-rain', name: 'Futurama Money', url: 'https://media.giphy.com/media/sDcfxFDozb3bO/giphy.gif', preview: 'https://media.giphy.com/media/sDcfxFDozb3bO/giphy.gif' },
  { id: 'particles', name: 'Red Particles', url: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExNHR4M3V4M3V4M3V4M3V4M3V4M3V4M3V4M3V4JmN0PWc/uR3VshFTOX864/giphy.gif', preview: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExNHR4M3V4M3V4M3V4M3V4M3V4M3V4M3V4M3V4JmN0PWc/uR3VshFTOX864/giphy.gif' },
];

interface SettingsProps {
  transactions: Transaction[];
  budgets: BudgetLimit[];
  onImportData: (transactions: Transaction[], budgets: BudgetLimit[]) => void;
  cloudConfig: CloudConfig;
  onUpdateCloudConfig: (config: CloudConfig) => void;
  onTriggerSync: () => void;
  onRestoreBackup: () => void;
  isSyncing: boolean;
  lastSyncTime: Date | null;
  isDarkMode: boolean;
  setIsDarkMode: (val: boolean) => void;
  userThemes: UserThemePreferences;
  onUpdateUserTheme: (userId: string, themeId: string) => void;
  users: UserProfile[];
  onUpdateUsers: (users: UserProfile[]) => void;
  allUserLabel: string;
  onUpdateAllUserLabel: (label: string) => void;
  loggedInUserId: string;
  history?: HistoryItem[];
  onRestore?: (log: HistoryItem) => void;
  onPermanentDelete?: (logId: string) => void;
  installPrompt?: any;
  setInstallPrompt?: (prompt: any) => void;
  
  deletedUsers?: UserProfile[];
  onSoftDeleteUser?: (id: string) => void;
  onRestoreUser?: (id: string) => void;
  onPermDeleteUser?: (id: string) => void;

  deletedGroups?: DeletedGroup[];
  disabledGroupIds?: string[];
  onSoftDeleteGroup?: (groupId: string) => void;
  onRestoreGroup?: (group: DeletedGroup) => void;
  onPermDeleteGroup?: (groupId: string) => void;
  onToggleGroupStatus?: (groupId: string) => void;

  branding: BrandingConfig;
  onUpdateBranding: (config: BrandingConfig) => void;
  currencyCode: string;
}

const Settings: React.FC<SettingsProps> = ({ 
    cloudConfig, onUpdateCloudConfig, onTriggerSync, onRestoreBackup, isSyncing, lastSyncTime, userThemes, onUpdateUserTheme, users, onUpdateUsers, allUserLabel, onUpdateAllUserLabel, loggedInUserId,
    history = [], onRestore, onPermanentDelete, installPrompt, setInstallPrompt,
    deletedUsers = [], onSoftDeleteUser, onRestoreUser, onPermDeleteUser,
    deletedGroups = [], disabledGroupIds = [], onSoftDeleteGroup, onRestoreGroup, onPermDeleteGroup, onToggleGroupStatus,
    branding, onUpdateBranding, currencyCode
}) => {
  const isAdmin = users.find(u => u.id === loggedInUserId)?.isAdmin || loggedInUserId === 'all';
  const [activeTab, setActiveTab] = useState<'visual' | 'cloud' | 'members' | 'history' | 'brand'>('visual');
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [userForm, setUserForm] = useState<Partial<UserProfile>>({});
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  
  const [brandingContext, setBrandingContext] = useState<{ type: 'global' | 'group' | 'user', id?: string }>({ type: 'global' });
  const [localBranding, setLocalBranding] = useState<BrandingConfig>(branding);
  
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  
  const [holidayForm, setHolidayForm] = useState<{ date: string, label: string, url: string }>({ date: '', label: '', url: '' });
  const [holidayDragOver, setHolidayDragOver] = useState(false);

  const [customizingUserId, setCustomizingUserId] = useState<string>(loggedInUserId);
  const [hiddenGroupIds, setHiddenGroupIds] = useState<string[]>([]);
  const [dragOverGroup, setDragOverGroup] = useState<string | null>(null);
  const [activeMembersTab, setActiveMembersTab] = useState<'active' | 'trash_members' | 'trash_groups'>('active');

  useEffect(() => {
      let targetBranding = branding;

      if (brandingContext.type === 'user' && brandingContext.id) {
          const u = users.find(u => u.id === brandingContext.id);
          if (u?.customBranding) targetBranding = u.customBranding;
      } else if (brandingContext.type === 'group' && brandingContext.id) {
          const u = users.find(u => u.groupId === brandingContext.id);
          if (u?.customBranding) targetBranding = u.customBranding;
      }

      setLocalBranding(targetBranding);
  }, [brandingContext, branding, users]);

  const handleSaveBrandingPart = useCallback((updates: Partial<BrandingConfig>) => {
    const newBranding = { ...localBranding, ...updates };
    setLocalBranding(newBranding);

    if (brandingContext.type === 'global') {
        onUpdateBranding(newBranding);
    } else {
        const updatedUsers = users.map(u => {
            if (brandingContext.type === 'user' && u.id === brandingContext.id) {
                return { ...u, customBranding: newBranding };
            }
            if (brandingContext.type === 'group' && u.groupId === brandingContext.id) {
                return { ...u, customBranding: newBranding };
            }
            return u;
        });
        onUpdateUsers(updatedUsers);
    }
    
    if (cloudConfig.autoSync) {
        onTriggerSync();
    }
    
    setShowSuccessToast(true);
    setTimeout(() => setShowSuccessToast(false), 3000);
  }, [localBranding, onUpdateBranding, onUpdateUsers, brandingContext, users, cloudConfig.autoSync, onTriggerSync]);

  const addToRecents = (url: string) => {
      if (!url || url.length < 5) return;
      const currentRecents = localBranding.recentBgUrls || [];
      if (!currentRecents.includes(url)) {
          const newRecents = [url, ...currentRecents].slice(0, 10); 
          handleSaveBrandingPart({ recentBgUrls: newRecents });
      }
  };

  const handleDragStartRecents = (e: React.DragEvent, url: string) => { e.dataTransfer.setData("presetUrl", url); };
  const handleDragOverPreset = (e: React.DragEvent) => { e.preventDefault(); };

  const handleDropCustomPreset = (e: React.DragEvent) => {
      e.preventDefault();
      const url = e.dataTransfer.getData("presetUrl");
      if (url) {
          const newPreset = { id: `custom_${Date.now()}`, name: 'Novo Modelo', url: url, preview: getDriveDirectLink(url) };
          const updates = { customPresets: [...(localBranding.customPresets || []), newPreset] };
          handleSaveBrandingPart(updates);
      }
  };

  const activeHolidays = useMemo(() => localBranding.customHolidays || [], [localBranding]);
  const standardHolidaysList = useMemo(() => getStandardHolidays(), []);

  const handleHolidaySelectDate = (e: React.ChangeEvent<HTMLSelectElement>) => {
      const selectedLabel = e.target.value;
      const holiday = standardHolidaysList.find(h => h.label === selectedLabel);
      if (holiday) {
          setHolidayForm(prev => ({ ...prev, label: holiday.label, date: holiday.date }));
      }
  };

  const handleHolidaySelectPreset = (url: string) => {
      if (!holidayForm.date) return;
      
      const newHoliday = {
          id: `holiday_${holidayForm.date}`,
          date: holidayForm.date,
          label: holidayForm.label,
          url: url
      };

      const updatedHolidays = activeHolidays.filter(h => h.date !== holidayForm.date);
      updatedHolidays.push(newHoliday);

      const newMap = { ...(localBranding.holidayMap || {}) };
      newMap[holidayForm.date] = url;

      handleSaveBrandingPart({ customHolidays: updatedHolidays, holidayMap: newMap });
      setHolidayForm({ date: '', label: '', url: '' });
  };

  const handleRemoveHoliday = (date: string) => {
      const updatedHolidays = activeHolidays.filter(h => h.date !== date);
      const newMap = { ...(localBranding.holidayMap || {}) };
      delete newMap[date];
      handleSaveBrandingPart({ customHolidays: updatedHolidays, holidayMap: newMap });
  };

  const activeGroups = useMemo(() => {
      const groups = new Set<string>();
      users.forEach(u => { if (u.groupId) groups.add(u.groupId); });
      return Array.from(groups).sort((a, b) => (parseInt(a.replace(/\D/g, '')) || 0) - (parseInt(b.replace(/\D/g, '')) || 0));
  }, [users]);

  const pendingUsers = useMemo(() => {
      return users.filter(u => u.isActive === false);
  }, [users]);

  const membersAdmin = useMemo(() => {
      return users.filter(u => (u.id === 'admin_master' || u.isAdmin || u.isDirector) && u.isActive !== false);
  }, [users]);

  const membersLoose = useMemo(() => {
      return users.filter(u => !u.groupId && u.id !== 'admin_master' && !u.isAdmin && !u.isDirector && u.isActive !== false);
  }, [users]);

  const toggleRole = (userId: string, role: 'isAdmin' | 'isDirector' | 'isSupervisor' | 'isGroupAssistant' | 'isMember' | 'isGroupLeader') => {
      const updatedUsers = users.map(u => {
          if (u.id === userId) return { ...u, [role]: !u[role] };
          return u;
      });
      onUpdateUsers(updatedUsers);
  };

  const toggleUiPermission = (userId: string, perm: string) => {
      const user = users.find(u => u.id === userId);
      if (!user) return;
      const currentPerms = user.uiPermissions || ['cards', 'buttons', 'markers'];
      let newPerms;
      if (currentPerms.includes(perm)) newPerms = currentPerms.filter(p => p !== perm);
      else newPerms = [...currentPerms, perm];
      const updatedUsers = users.map(u => u.id === userId ? { ...u, uiPermissions: newPerms } : u);
      onUpdateUsers(updatedUsers);
  };

  const toggleGroupView = (userId: string) => {
      const updatedUsers = users.map(u => u.id === userId ? { ...u, canViewGroupData: !u.canViewGroupData } : u);
      onUpdateUsers(updatedUsers);
  };

  const toggleUserStatus = (userId: string) => {
      const updatedUsers = users.map(u => u.id === userId ? { ...u, isActive: !u.isActive } : u);
      onUpdateUsers(updatedUsers);
  };

  const approveUser = (userId: string) => {
      const updatedUsers = users.map(u => u.id === userId ? { ...u, isActive: true } : u);
      onUpdateUsers(updatedUsers);
  };

  const rejectUser = (userId: string) => {
      const updatedUsers = users.filter(u => u.id !== userId);
      onUpdateUsers(updatedUsers);
  };

  const handleAddUser = (e: React.FormEvent) => {
      e.preventDefault();
      if (!userForm.name || !userForm.username) return;
      const newGroupId = userForm.groupId ? userForm.groupId.trim() : undefined;
      const newUser: UserProfile = {
          id: userForm.id || `user_${Date.now()}`,
          numericalId: users.length + 1,
          name: userForm.name,
          username: userForm.username,
          password: userForm.password || '123',
          color: userForm.color || '#3b82f6',
          initials: userForm.initials || userForm.name.slice(0, 2).toUpperCase(),
          isActive: true,
          groupId: newGroupId,
          isAdmin: userForm.isAdmin,
          isDirector: userForm.isDirector,
          isSupervisor: userForm.isSupervisor,
          isGroupAssistant: userForm.isGroupAssistant,
          isMember: userForm.isMember,
          canViewGroupData: userForm.canViewGroupData
      };
      if (editingUserId) {
          onUpdateUsers(users.map(u => u.id === editingUserId ? { ...u, ...newUser } : u));
          setEditingUserId(null);
      } else {
          onUpdateUsers([...users, newUser]);
      }
      setIsUserModalOpen(false);
      setUserForm({});
  };

  const startEditUser = (u: UserProfile) => {
      setEditingUserId(u.id);
      setUserForm(u);
      setIsUserModalOpen(true);
  };

  const handleCreateGroup = () => {
      const numericGroups = activeGroups.map(g => parseInt(g.replace(/\D/g, ''))).filter(n => !isNaN(n));
      const nextId = numericGroups.length > 0 ? Math.max(...numericGroups) + 1 : 1;
      const groupId = nextId.toString();
      const baseId = `group_${groupId}_${Date.now()}`;
      const newUsers: UserProfile[] = [
          { id: `${baseId}_dir`, numericalId: users.length + 1, name: `DIRETOR G${groupId}`, username: `diretor${groupId}`, password: '123', color: '#8b5cf6', initials: `D${groupId}`, isActive: true, groupId: groupId, isAdmin: false, isDirector: true, isSupervisor: false, isGroupAssistant: false, isMember: true, canViewGroupData: true, uiPermissions: ['cards', 'buttons', 'markers', 'chat'] },
          { id: `${baseId}_sup`, numericalId: users.length + 2, name: `SUPERVISOR G${groupId}`, username: `supervisor${groupId}`, password: '123', color: '#3b82f6', initials: `S${groupId}`, isActive: true, groupId: groupId, isAdmin: false, isDirector: false, isSupervisor: true, isGroupAssistant: false, isMember: true, canViewGroupData: true, uiPermissions: ['cards', 'buttons', 'markers', 'chat'] },
          { id: `${baseId}_chefe`, numericalId: users.length + 3, name: `CHEFE G${groupId}`, username: `chefe${groupId}`, password: '123', color: '#f59e0b', initials: `C${groupId}`, isActive: true, groupId: groupId, isAdmin: false, isDirector: false, isSupervisor: false, isGroupAssistant: true, isMember: true, canViewGroupData: true, uiPermissions: ['cards', 'buttons', 'markers', 'chat'] },
          { id: `${baseId}_membro`, numericalId: users.length + 4, name: `MEMBRO G${groupId}`, username: `membro${groupId}`, password: '123', color: '#ec4899', initials: `M${groupId}`, isActive: true, groupId: groupId, isAdmin: false, isDirector: false, isSupervisor: false, isGroupAssistant: false, isMember: true, canViewGroupData: false, uiPermissions: ['cards', 'buttons', 'markers', 'chat'] }
      ];
      onUpdateUsers([...users, ...newUsers]);
  };

  const handleDragStart = (e: React.DragEvent, userId: string) => { e.dataTransfer.setData("userId", userId); e.dataTransfer.effectAllowed = "move"; };
  const handleDragOver = (e: React.DragEvent, groupId: string) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; if (dragOverGroup !== groupId) setDragOverGroup(groupId); };
  const handleDrop = (e: React.DragEvent, targetGroupId: string) => { e.preventDefault(); setDragOverGroup(null); const userId = e.dataTransfer.getData("userId"); if (userId) { const user = users.find(u => u.id === userId); if (user && user.groupId !== targetGroupId) { const updated = users.map(u => u.id === userId ? { ...u, groupId: targetGroupId } : u); onUpdateUsers(updated); } } };

  const handleDeletePreset = (id: string, isFactory: boolean) => {
      if (isFactory) {
          const currentDeleted = localBranding.deletedFactoryIds || [];
          handleSaveBrandingPart({ deletedFactoryIds: [...currentDeleted, id] });
      } else {
          const currentCustom = localBranding.customPresets || [];
          handleSaveBrandingPart({ customPresets: currentCustom.filter(p => p.id !== id) });
      }
  };

  const handleDeleteRecentUrl = (url: string) => {
      const currentRecents = localBranding.recentBgUrls || [];
      handleSaveBrandingPart({ recentBgUrls: currentRecents.filter(u => u !== url) });
  };

  const handleDropHoliday = (e: React.DragEvent) => {
      e.preventDefault();
      setHolidayDragOver(false);
      const url = e.dataTransfer.getData("presetUrl");
      if (url && holidayForm.date) {
           handleHolidaySelectPreset(url);
      }
  };

  // --- MEMBER TABLE COMPONENT (Extracted to prevent re-renders) ---
  const MemberTable = React.memo(({ 
      members, title, groupId, isDropZone = false,
      dragOverGroup, onDragOver, onDrop,
      onToggleGroupStatus, onSoftDeleteGroup, onAddUser,
      onDragStart, toggleRole, toggleUiPermission, toggleGroupView, toggleUserStatus,
      onEditUser, onSoftDeleteUser
  }: { 
      members: UserProfile[], title?: string, groupId?: string, isDropZone?: boolean,
      dragOverGroup: string | null,
      onDragOver: (e: React.DragEvent, id: string) => void,
      onDrop: (e: React.DragEvent, id: string) => void,
      onToggleGroupStatus?: (id: string) => void,
      onSoftDeleteGroup?: (id: string) => void,
      onAddUser: (groupId: string) => void,
      onDragStart: (e: React.DragEvent, id: string) => void,
      toggleRole: (id: string, role: any) => void,
      toggleUiPermission: (id: string, perm: string) => void,
      toggleGroupView: (id: string) => void,
      toggleUserStatus: (id: string) => void,
      onEditUser: (u: UserProfile) => void,
      onSoftDeleteUser?: (id: string) => void
  }) => (
      <div 
        className={`bg-slate-900 rounded-3xl border overflow-hidden mb-8 shadow-xl transition-all ${dragOverGroup === (groupId || '') && isDropZone ? 'border-indigo-500 ring-2 ring-indigo-500/50 scale-[1.01]' : 'border-slate-800'}`}
        onDragOver={(e) => isDropZone && groupId ? onDragOver(e, groupId) : undefined}
        onDrop={(e) => isDropZone && groupId ? onDrop(e, groupId) : undefined}
      >
          {title && (
              <div className="p-4 border-b border-slate-800 flex flex-wrap gap-2 justify-between items-center bg-slate-900">
                  <div className="flex items-center gap-3 min-w-0">
                      {groupId && <div className="px-3 py-1 bg-blue-600 rounded-lg text-white font-black text-xs shrink-0">{groupId}</div>}
                      <h4 className="text-sm font-black text-white uppercase tracking-widest truncate">{title}</h4>
                  </div>
                  <div className="flex gap-2 shrink-0">
                      {onToggleGroupStatus && groupId && <button onClick={() => onToggleGroupStatus(groupId)} className="p-2 bg-slate-800 rounded-lg text-white hover:text-emerald-400"><Power size={14}/></button>}
                      {onSoftDeleteGroup && groupId && <button onClick={() => onSoftDeleteGroup(groupId)} className="p-2 bg-slate-800 rounded-lg text-white hover:text-rose-500"><Trash2 size={14}/></button>}
                      <button onClick={() => onAddUser(groupId || '')} className="px-3 py-1 bg-slate-800 rounded-lg text-[9px] font-black text-white uppercase hover:bg-blue-600 transition-colors flex items-center gap-1"><Plus size={10}/> Add</button>
                  </div>
              </div>
          )}
          <div className="overflow-x-auto">
              <table className="w-full text-left">
                  <thead className="bg-slate-950 text-[9px] font-black text-slate-500 uppercase tracking-widest">
                      <tr>
                          <th className="px-6 py-4">ID</th>
                          <th className="px-6 py-4">Membro</th>
                          <th className="px-6 py-4">Credenciais</th>
                          <th className="px-6 py-4 text-center">Grupo</th>
                          <th className="px-6 py-4 text-center">Hierarquia</th>
                          <th className="px-6 py-4 text-center">Permissões UI</th>
                          <th className="px-6 py-4 text-center">Visão Grupo</th>
                          <th className="px-6 py-4 text-center">Status</th>
                          <th className="px-6 py-4 text-center">Ações</th>
                      </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-xs font-bold text-slate-300">
                      {members.map(u => {
                          const perms = u.uiPermissions || ['cards', 'buttons', 'markers'];
                          return (
                              <tr key={u.id} className="hover:bg-slate-800/50 transition-colors group cursor-grab active:cursor-grabbing" draggable={true} onDragStart={(e) => onDragStart(e, u.id)}>
                                  <td className="px-6 py-4 text-slate-500 font-mono text-[10px]">#{u.numericalId || '--'}</td>
                                  <td className="px-6 py-4">
                                      <div className="flex items-center gap-3">
                                          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-black text-[10px]" style={{ backgroundColor: u.color }}>{u.initials}</div>
                                          <div><p className="text-white uppercase font-black text-xs">{u.name}</p><p className="text-[9px] text-slate-500 uppercase">{u.isAdmin ? 'ADMINISTRADOR' : u.isDirector ? 'DIRETOR' : u.isSupervisor ? 'SUPERVISOR' : u.isGroupAssistant ? 'CHEFE' : 'MEMBRO'}</p></div>
                                      </div>
                                  </td>
                                  <td className="px-6 py-4 text-slate-400">@{u.username}</td>
                                  <td className="px-6 py-4 text-center">{u.groupId ? <span className="px-2 py-1 bg-blue-900/50 text-blue-400 rounded-md text-[9px] font-mono border border-blue-900">#{u.groupId}</span> : <span className="text-slate-600">--</span>}</td>
                                  <td className="px-6 py-4">
                                      <div className="flex items-center justify-center gap-2">
                                          <button onClick={() => toggleRole(u.id, 'isDirector')} title="Diretor" className={`p-1 rounded transition-colors ${u.isDirector ? 'text-purple-400 bg-purple-400/10' : 'text-slate-700 hover:text-slate-500'}`}><Crown size={14}/></button>
                                          <button onClick={() => toggleRole(u.id, 'isSupervisor')} title="Supervisor" className={`p-1 rounded transition-colors ${u.isSupervisor ? 'text-blue-400 bg-blue-400/10' : 'text-slate-700 hover:text-slate-500'}`}><Shield size={14}/></button>
                                          <button onClick={() => toggleRole(u.id, 'isGroupAssistant')} title="Chefe de Grupo" className={`p-1 rounded transition-colors ${u.isGroupAssistant ? 'text-amber-400 bg-amber-400/10' : 'text-slate-700 hover:text-slate-500'}`}><Award size={14}/></button>
                                          <button onClick={() => toggleRole(u.id, 'isGroupLeader')} title="Líder do Grupo (Concierge)" className={`p-1 rounded transition-colors ${u.isGroupLeader ? 'text-emerald-400 bg-emerald-400/10' : 'text-slate-700 hover:text-slate-500'}`}><Gem size={14}/></button>
                                          <button onClick={() => toggleRole(u.id, 'isMember')} title="Membro" className={`p-1 rounded transition-colors ${u.isMember ? 'text-slate-200 bg-slate-700' : 'text-slate-700 hover:text-slate-500'}`}><User size={14}/></button>
                                      </div>
                                  </td>
                                  <td className="px-6 py-4">
                                      <div className="flex items-center justify-center gap-3">
                                          <button onClick={() => toggleUiPermission(u.id, 'cards')} className={perms.includes('cards') ? 'text-white' : 'text-slate-700'} title="Acesso Cards"><Layout size={14}/></button>
                                          <button onClick={() => toggleUiPermission(u.id, 'buttons')} className={perms.includes('buttons') ? 'text-white' : 'text-slate-700'} title="Acesso Botões"><MousePointer2 size={14}/></button>
                                          <button onClick={() => toggleUiPermission(u.id, 'markers')} className={perms.includes('markers') ? 'text-white' : 'text-slate-700'} title="Acesso Marcadores"><Tag size={14}/></button>
                                          <button onClick={() => toggleUiPermission(u.id, 'chat')} className={perms.includes('chat') ? 'text-emerald-500' : 'text-slate-700'} title="Acesso Chat"><MessageSquare size={14}/></button>
                                      </div>
                                  </td>
                                  <td className="px-6 py-4 text-center">
                                      {u.isAdmin || u.id === 'admin_master' ? <span className="text-[9px] text-indigo-400 font-black uppercase flex items-center justify-center gap-1"><Globe size={10}/> Global</span> : <button onClick={() => toggleGroupView(u.id)} className={`px-3 py-1 rounded-full text-[9px] font-black uppercase transition-all flex items-center justify-center gap-1 mx-auto ${u.canViewGroupData ? 'bg-white text-blue-600' : 'bg-slate-800 text-slate-500'}`}>{u.canViewGroupData ? <Eye size={10}/> : <EyeOff size={10}/>} {u.canViewGroupData ? 'Permitido' : 'Bloqueado'}</button>}
                                  </td>
                                  <td className="px-6 py-4 text-center">
                                      {u.id === 'admin_master' ? <span className="text-emerald-500 text-[9px] font-black uppercase flex items-center justify-center gap-1"><CheckCircle2 size={10}/> Sempre Ativo</span> : <button onClick={() => toggleUserStatus(u.id)} className={`px-3 py-1 rounded-full text-[9px] font-black uppercase transition-all flex items-center justify-center gap-1 mx-auto ${u.isActive ? 'bg-emerald-500 text-white' : 'bg-slate-800 text-slate-500'}`}><Power size={10}/> {u.isActive ? 'Ativo' : 'Inativo'}</button>}
                                  </td>
                                  <td className="px-6 py-4 text-center">
                                      <div className="flex items-center justify-center gap-2 opacity-50 group-hover:opacity-100 transition-opacity">
                                          <button onClick={() => onEditUser(u)} className="p-1.5 bg-white text-blue-600 rounded-lg hover:scale-110 transition-transform"><Edit3 size={12}/></button>
                                          {u.id !== 'admin_master' && onSoftDeleteUser && <button onClick={() => onSoftDeleteUser(u.id)} className="p-1.5 bg-rose-500 text-white rounded-lg hover:scale-110 transition-transform"><Trash2 size={12}/></button>}
                                      </div>
                                  </td>
                              </tr>
                          );
                      })}
                  </tbody>
              </table>
          </div>
      </div>
  ));

  return (
    <div className="space-y-8 animate-fade-in pb-24 relative pt-12">
      {showSuccessToast && (
        <div className="fixed top-8 left-1/2 -translate-x-1/2 z-[300] animate-bounce-subtle">
           <div className="bg-emerald-600 text-white px-8 py-4 rounded-[2rem] shadow-2xl flex items-center gap-4 border-4 border-emerald-500">
              <div className="bg-white text-emerald-600 p-1.5 rounded-full"><CheckCircle2 size={24}/></div>
              <p className="font-black uppercase text-xs tracking-widest">Alterações de Marca Aplicadas!</p>
           </div>
        </div>
      )}

      {/* --- MENU TABS --- */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div><h2 className="text-3xl font-black uppercase tracking-tighter">Configurações</h2><p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Controle de Dados e Visual</p></div>
        <div className="grid grid-cols-2 md:flex bg-white dark:bg-slate-900 p-1.5 rounded-3xl md:rounded-[2.5rem] border-2 dark:border-slate-800 shadow-xl w-full lg:w-auto">
            <button onClick={() => setActiveTab('visual')} className={`px-4 md:px-6 py-3 md:py-4 rounded-2xl text-[9px] md:text-[10px] font-black uppercase flex items-center justify-center md:justify-start gap-2 md:gap-3 transition-all ${activeTab === 'visual' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600'}`}><Palette size={14}/> Visual</button>
            {isAdmin && (
              <>
                <button onClick={() => setActiveTab('brand')} className={`px-4 md:px-6 py-3 md:py-4 rounded-2xl text-[9px] md:text-[10px] font-black uppercase flex items-center justify-center md:justify-start gap-2 md:gap-3 transition-all ${activeTab === 'brand' ? 'bg-amber-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600'}`}><ImageIcon size={14}/> Marca</button>
                <button onClick={() => setActiveTab('cloud')} className={`px-4 md:px-6 py-3 md:py-4 rounded-2xl text-[9px] md:text-[10px] font-black uppercase flex items-center justify-center md:justify-start gap-2 md:gap-3 transition-all ${activeTab === 'cloud' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600'}`}><Globe size={14}/> Backup</button>
                <button onClick={() => setActiveTab('history')} className={`px-4 md:px-6 py-3 md:py-4 rounded-2xl text-[9px] md:text-[10px] font-black uppercase flex items-center justify-center md:justify-start gap-2 md:gap-3 transition-all ${activeTab === 'history' ? 'bg-amber-500 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600'}`}><History size={14}/> Histórico</button>
                <button onClick={() => setActiveTab('members')} className={`px-4 md:px-6 py-3 md:py-4 rounded-2xl text-[9px] md:text-[10px] font-black uppercase flex items-center justify-center md:justify-start gap-2 md:gap-3 transition-all ${activeTab === 'members' ? 'bg-slate-900 dark:bg-slate-700 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600'}`}><UserCircle size={14}/> Membros</button>
              </>
            )}
        </div>
      </div>

      {/* BRANDING TAB - FULLY RESTORED */}
      {activeTab === 'brand' && isAdmin && (
        <section className="space-y-8 animate-scale-in">
           {/* Context Selector */}
           <div className="bg-slate-900 p-6 rounded-[2rem] border border-slate-800 shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
               <div className="flex items-center gap-4">
                   <div className="p-3 bg-amber-500 text-white rounded-2xl shadow-lg"><ImageIcon size={24}/></div>
                   <div>
                       <h4 className="text-xl font-black uppercase text-white tracking-tighter">Gestão de Marca</h4>
                       <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Identidade Visual do Ecossistema</p>
                   </div>
               </div>
               <div className="flex items-center gap-2 bg-slate-800 p-1.5 rounded-2xl">
                   <div className="px-3 py-2 text-[9px] font-black uppercase text-slate-400">Contexto:</div>
                   <select 
                       value={brandingContext.type === 'global' ? 'global' : `${brandingContext.type}:${brandingContext.id}`}
                       onChange={(e) => {
                           const val = e.target.value;
                           if (val === 'global') setBrandingContext({ type: 'global' });
                           else {
                               const [type, id] = val.split(':');
                               setBrandingContext({ type: type as any, id });
                           }
                       }}
                       className="bg-slate-900 text-white text-xs font-bold uppercase rounded-xl border-none outline-none py-2 pl-3 pr-8 cursor-pointer hover:bg-black transition-colors"
                   >
                       <option value="global">Global (Padrão)</option>
                       <optgroup label="Grupos">
                           {activeGroups.map(g => <option key={`group:${g}`} value={`group:${g}`}>Grupo #{g}</option>)}
                       </optgroup>
                       <optgroup label="Usuários Individuais">
                           {users.map(u => <option key={`user:${u.id}`} value={`user:${u.id}`}>{u.name}</option>)}
                       </optgroup>
                   </select>
               </div>
           </div>
           
           <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* CARD 1: LOGOS & IDENTIDADE */}
              <div className="bg-slate-900 p-8 rounded-[3.5rem] border border-slate-800 shadow-xl relative overflow-hidden group">
                 <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity"><Lock size={120}/></div>
                 <div className="relative z-10 space-y-6">
                    <div className="flex justify-between items-center mb-4">
                        <h4 className="text-sm font-black uppercase tracking-widest flex items-center gap-3 text-white"><Lock size={18} className="text-blue-500"/> Logos & Identidade</h4>
                        <span className="text-[8px] font-black uppercase text-slate-500 tracking-widest">Clique para editar</span>
                    </div>
                    
                    <div className="space-y-4">
                        <div className="space-y-1">
                            <label className="text-[8px] font-black text-slate-400 uppercase ml-2">Nome do App (Cabeçalho)</label>
                            <input type="text" value={localBranding.appName || ''} onChange={e => setLocalBranding({...localBranding, appName: e.target.value})} className="w-full p-4 rounded-2xl bg-slate-800 text-white border border-slate-700 focus:border-blue-500 outline-none text-xs font-bold" />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[8px] font-black text-slate-400 uppercase ml-2">URL da Logo Principal</label>
                            <input type="text" value={localBranding.loginLogoUrl || ''} onChange={e => { const val = getDriveDirectLink(e.target.value); setLocalBranding({...localBranding, loginLogoUrl: val}); addToRecents(val); }} className="w-full p-4 rounded-2xl bg-slate-800 text-white border border-slate-700 focus:border-blue-500 outline-none text-[10px] font-mono" placeholder="https://..." />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1">
                                <label className="text-[8px] font-black text-slate-400 uppercase ml-2">Zoom da Logo</label>
                                <input type="range" min="0.5" max="3" step="0.1" value={localBranding.loginLogoZoom || 1.4} onChange={e => setLocalBranding({...localBranding, loginLogoZoom: parseFloat(e.target.value)})} className="w-full accent-blue-500 h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer" />
                            </div>
                            <div className="space-y-1">
                                <label className="text-[8px] font-black text-slate-400 uppercase ml-2">Título do Login</label>
                                <input type="text" value={localBranding.loginTitle || ''} onChange={e => setLocalBranding({...localBranding, loginTitle: e.target.value})} className="w-full p-3 rounded-xl bg-slate-800 text-white border-none text-xs font-bold" />
                            </div>
                        </div>
                        
                        {/* PREVIEW DA LOGO */}
                        <div className="flex justify-center py-4 bg-slate-800/50 rounded-2xl border border-slate-800">
                            <div className="w-24 h-24 bg-white dark:bg-slate-800 rounded-full flex items-center justify-center shadow-lg border-2 border-slate-200 dark:border-slate-700 overflow-hidden relative">
                                <div className="absolute inset-0 bg-gradient-to-tr from-slate-100 to-white dark:from-slate-800 dark:to-slate-900 opacity-50"></div>
                                <img src={getDriveDirectLink(localBranding.loginLogoUrl)} style={{ transform: `scale(${localBranding.loginLogoZoom})` }} className="w-full h-full object-cover relative z-10" />
                            </div>
                            <div className="ml-4 flex flex-col justify-center">
                                <span className="text-[8px] font-black text-slate-400 uppercase">Preview Login</span>
                                <span className="text-xs font-black text-white uppercase">{localBranding.loginTitle || 'Título'}</span>
                            </div>
                        </div>

                        <div className="space-y-1">
                            <label className="text-[8px] font-black text-slate-400 uppercase ml-2">Subtítulo do Login</label>
                            <input type="text" value={localBranding.loginSubtitle || ''} onChange={e => setLocalBranding({...localBranding, loginSubtitle: e.target.value})} className="w-full p-3 rounded-xl bg-slate-800 text-white border-none text-xs font-bold" />
                        </div>
                        <button onClick={() => handleSaveBrandingPart({})} className="w-full py-3 bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase hover:bg-blue-700 transition-all shadow-lg">Salvar Identidade</button>
                    </div>
                 </div>
              </div>

              {/* CARD 2: PROTETORES ANIMADOS */}
              <div className="bg-slate-900 p-8 rounded-[3.5rem] border border-slate-800 shadow-xl relative overflow-hidden group">
                 <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity"><Monitor size={120}/></div>
                 <div className="relative z-10 space-y-6">
                    <div className="flex justify-between items-center mb-4">
                        <h4 className="text-sm font-black uppercase tracking-widest flex items-center gap-3 text-white"><Monitor size={18} className="text-emerald-500"/> Protetores Animados</h4>
                        <span className="text-[8px] font-black uppercase text-slate-500 tracking-widest">Clique para selecionar</span>
                    </div>

                    {/* Modelos de Fábrica */}
                    <div>
                        <p className="text-[8px] font-black text-slate-400 uppercase mb-2">Modelos de Fábrica</p>
                        <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
                            {BACKGROUND_PRESETS.filter(p => !(localBranding.deletedFactoryIds || []).includes(p.id)).map(preset => (
                                <div key={preset.id} onClick={() => { setLocalBranding(prev => ({ ...prev, loginBgUrl: preset.url, appBgUrl: preset.url })); handleSaveBrandingPart({ loginBgUrl: preset.url, appBgUrl: preset.url }); }} className="w-16 h-16 rounded-xl border-2 border-slate-700 overflow-hidden cursor-pointer hover:scale-110 transition-transform relative group/item shrink-0">
                                    {preset.id === 'none' ? <div className="w-full h-full bg-slate-800"></div> : <img src={preset.preview} className="w-full h-full object-cover" />}
                                    <button onClick={(e) => { e.stopPropagation(); handleDeletePreset(preset.id, true); }} className="absolute top-0 right-0 bg-rose-500 text-white p-0.5 rounded-bl-lg opacity-0 group-hover/item:opacity-100"><X size={10}/></button>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Meus Modelos (Drag & Drop) */}
                    <div 
                        onDragOver={handleDragOverPreset} 
                        onDrop={handleDropCustomPreset}
                        className={`p-4 rounded-2xl border-2 border-dashed border-slate-700 bg-slate-800/50 flex flex-wrap gap-3 min-h-[80px] items-center justify-center transition-all ${holidayDragOver ? 'border-emerald-500 bg-emerald-900/20' : ''}`}
                    >
                        {(localBranding.customPresets || []).length === 0 ? (
                            <p className="text-[9px] font-bold text-slate-500 uppercase text-center w-full">Meus Modelos (Arraste recentes pra cá)</p>
                        ) : (
                            localBranding.customPresets?.map(p => (
                                <div key={p.id} onClick={() => { setLocalBranding(prev => ({ ...prev, loginBgUrl: p.url, appBgUrl: p.url })); handleSaveBrandingPart({ loginBgUrl: p.url, appBgUrl: p.url }); }} className="w-16 h-16 rounded-xl border-2 border-slate-600 overflow-hidden cursor-pointer hover:border-emerald-500 transition-all relative group/custom shrink-0">
                                    <img src={p.preview} className="w-full h-full object-cover" />
                                    <button onClick={(e) => { e.stopPropagation(); handleDeletePreset(p.id, false); }} className="absolute top-0 right-0 bg-rose-500 text-white p-0.5 rounded-bl-lg opacity-0 group-hover/custom:opacity-100"><X size={10}/></button>
                                </div>
                            ))
                        )}
                    </div>

                    {/* Links Recentes */}
                    <div>
                        <p className="text-[8px] font-black text-slate-400 uppercase mb-2 flex items-center gap-1"><Clock size={10}/> Links Recentes (Histórico)</p>
                        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
                            {(localBranding.recentBgUrls || []).map((url, idx) => (
                                <div key={idx} draggable onDragStart={(e) => handleDragStartRecents(e, url)} className="w-10 h-10 rounded-lg border border-slate-700 overflow-hidden cursor-grab shrink-0 relative group/recent">
                                    <img src={getDriveDirectLink(url)} className="w-full h-full object-cover" />
                                    <button onClick={() => handleDeleteRecentUrl(url)} className="absolute inset-0 bg-black/50 hidden group-hover/recent:flex items-center justify-center text-white"><X size={12}/></button>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Inputs Manuais */}
                    <div className="space-y-2 pt-2 border-t border-slate-800">
                        <div className="space-y-1">
                            <label className="text-[8px] font-black text-slate-400 uppercase ml-2">URL Manual (Fundo Login)</label>
                            <input type="text" value={localBranding.loginBgUrl || ''} onChange={e => { setLocalBranding({...localBranding, loginBgUrl: e.target.value}); addToRecents(e.target.value); }} className="w-full p-3 rounded-xl bg-slate-800 text-white border border-slate-700 text-[10px] font-mono" />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[8px] font-black text-slate-400 uppercase ml-2">URL Manual (Fundo Interno App)</label>
                            <input type="text" value={localBranding.appBgUrl || ''} onChange={e => { setLocalBranding({...localBranding, appBgUrl: e.target.value}); addToRecents(e.target.value); }} className="w-full p-3 rounded-xl bg-slate-800 text-white border border-slate-700 text-[10px] font-mono" />
                        </div>
                        <button onClick={() => handleSaveBrandingPart({ loginBgUrl: localBranding.loginBgUrl, appBgUrl: localBranding.appBgUrl })} className="w-full py-3 bg-emerald-600 text-white rounded-xl text-[10px] font-black uppercase hover:bg-emerald-700 transition-all shadow-lg mt-2">Salvar Fundos</button>
                    </div>
                 </div>
              </div>

              {/* CARD 3: AUTOMAÇÃO DE FERIADOS */}
              <div 
                className={`bg-slate-900 p-8 rounded-[3.5rem] border border-slate-800 shadow-xl relative overflow-hidden group ${holidayDragOver ? 'ring-2 ring-emerald-500' : ''}`}
                onDragOver={(e) => { e.preventDefault(); setHolidayDragOver(true); }}
                onDragLeave={() => setHolidayDragOver(false)}
                onDrop={handleDropHoliday}
              >
                 <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity"><CalendarHeart size={120}/></div>
                 <div className="relative z-10 space-y-6">
                    <div className="flex justify-between items-center mb-4">
                        <h4 className="text-sm font-black uppercase tracking-widest flex items-center gap-3 text-white"><CalendarHeart size={18} className="text-amber-500"/> Automação de Feriados</h4>
                        <span className="text-[8px] font-black uppercase text-slate-500 tracking-widest">Clique para editar</span>
                    </div>

                    <div className="space-y-4">
                        <div className="space-y-1">
                            <label className="text-[8px] font-black text-slate-400 uppercase ml-2">Escolha o Feriado</label>
                            <select onChange={handleHolidaySelectDate} value={holidayForm.label} className="w-full p-4 rounded-2xl bg-slate-800 text-white border border-slate-700 text-xs font-bold uppercase cursor-pointer">
                                <option value="">Selecione uma data...</option>
                                {standardHolidaysList.map((h, i) => <option key={i} value={h.label}>{h.label}</option>)}
                            </select>
                        </div>

                        {holidayForm.date && (
                            <div className="space-y-3 animate-fade-in">
                                <div>
                                    <label className="text-[8px] font-black text-slate-400 uppercase ml-2">URL Personalizada</label>
                                    <div className="flex gap-2">
                                        <input 
                                            type="text" 
                                            value={holidayForm.url} 
                                            onChange={(e) => setHolidayForm(prev => ({ ...prev, url: e.target.value }))}
                                            placeholder="Cole o link da imagem/GIF aqui..." 
                                            className="w-full p-3 rounded-xl bg-slate-800 text-white border border-slate-700 text-[10px] font-mono"
                                        />
                                        <button onClick={() => handleHolidaySelectPreset(holidayForm.url)} disabled={!holidayForm.url} className="px-4 bg-amber-600 text-white rounded-xl text-[9px] font-black uppercase hover:bg-amber-700 disabled:opacity-50">OK</button>
                                    </div>
                                </div>

                                <p className="text-[8px] font-black text-slate-400 uppercase">Ou selecione um Modelo:</p>
                                <div className="flex gap-2 flex-wrap">
                                    {BACKGROUND_PRESETS.filter(p => p.id !== 'none').map(p => (
                                        <div key={p.id} onClick={() => handleHolidaySelectPreset(p.url)} className={`w-14 h-14 rounded-xl border-2 overflow-hidden cursor-pointer relative ${holidayForm.url === p.url ? 'border-amber-500 ring-2 ring-amber-500/50' : 'border-slate-700 hover:border-slate-500'}`}>
                                            <img src={p.preview} className="w-full h-full object-cover"/>
                                            {holidayForm.url === p.url && <div className="absolute inset-0 bg-black/40 flex items-center justify-center"><Check size={16} className="text-white"/></div>}
                                        </div>
                                    ))}
                                </div>
                                <p className="text-[8px] text-slate-500 italic text-center pt-2">Ou arraste um link recente pra cá para usar modelo customizado.</p>
                            </div>
                        )}

                        {activeHolidays.length > 0 && (
                            <div className="mt-4 pt-4 border-t border-slate-800 space-y-2">
                                {activeHolidays.map(h => (
                                    <div key={h.id} className="flex justify-between items-center p-3 bg-slate-800 rounded-xl border border-slate-700">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-lg overflow-hidden border border-slate-600"><img src={getDriveDirectLink(h.url)} className="w-full h-full object-cover"/></div>
                                            <div>
                                                <p className="text-[10px] font-bold text-white uppercase">{h.label}</p>
                                                <p className="text-[8px] text-slate-400 font-mono">{h.date}</p>
                                            </div>
                                        </div>
                                        <button onClick={() => handleRemoveHoliday(h.date)} className="p-2 text-rose-500 hover:bg-rose-900/20 rounded-lg flex items-center gap-1 text-[8px] font-black uppercase"><Trash2 size={10}/> Remover Automação desta Data</button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                 </div>
              </div>

              {/* CARD 4: EMBLEMA INTERNO */}
              <div className="bg-slate-900 p-8 rounded-[3.5rem] border border-slate-800 shadow-xl relative overflow-hidden group">
                 <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity"><Layout size={120}/></div>
                 <div className="relative z-10 space-y-6">
                    <div className="flex justify-between items-center mb-4">
                        <h4 className="text-sm font-black uppercase tracking-widest flex items-center gap-3 text-white"><Layout size={18} className="text-blue-500"/> Emblema Interno</h4>
                        <span className="text-[8px] font-black uppercase text-slate-500 tracking-widest">Clique para editar</span>
                    </div>
                    
                    <div className="space-y-4">
                        <div className="space-y-1">
                            <label className="text-[8px] font-black text-slate-400 uppercase ml-2">Nome do Emblema (Sidebar)</label>
                            <input type="text" value={localBranding.sidebarName || ''} onChange={e => setLocalBranding({...localBranding, sidebarName: e.target.value})} className="w-full p-4 rounded-2xl bg-slate-800 text-white border border-slate-700 focus:border-blue-500 outline-none text-xs font-bold" />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[8px] font-black text-slate-400 uppercase ml-2">URL do Emblema</label>
                            <input type="text" value={localBranding.sidebarEmblemUrl || ''} onChange={e => setLocalBranding({...localBranding, sidebarEmblemUrl: getDriveDirectLink(e.target.value)})} className="w-full p-4 rounded-2xl bg-slate-800 text-white border border-slate-700 focus:border-blue-500 outline-none text-[10px] font-mono" />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[8px] font-black text-slate-400 uppercase ml-2">Zoom do Emblema</label>
                            <input type="range" min="0.5" max="3" step="0.1" value={localBranding.sidebarEmblemZoom || 1.8} onChange={e => setLocalBranding({...localBranding, sidebarEmblemZoom: parseFloat(e.target.value)})} className="w-full accent-blue-500 h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer" />
                        </div>
                        
                        {/* Preview */}
                        <div className="flex justify-center py-4 bg-slate-800/50 rounded-2xl border border-slate-800">
                            <div className="w-10 h-10 bg-white dark:bg-slate-800 rounded-full flex items-center justify-center shadow-lg border-2 border-slate-200 dark:border-slate-700 overflow-hidden">
                                <img src={getDriveDirectLink(localBranding.sidebarEmblemUrl)} style={{ transform: `scale(${localBranding.sidebarEmblemZoom})` }} className="w-full h-full object-cover" />
                            </div>
                            <div className="ml-3 flex flex-col justify-center">
                                <span className="text-[8px] font-black text-slate-400 uppercase">Símbolo Sidebar</span>
                                <span className="text-xs font-black text-white uppercase">{localBranding.sidebarName || 'IVAD'}</span>
                            </div>
                        </div>

                        <button onClick={() => handleSaveBrandingPart({})} className="w-full py-3 bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase hover:bg-blue-700 transition-all shadow-lg">Salvar Emblema</button>
                    </div>
                 </div>
              </div>

              {/* CARD 5: LOGO RELATÓRIOS GERAIS */}
              <div className="bg-slate-900 p-8 rounded-[3.5rem] border border-slate-800 shadow-xl relative overflow-hidden group">
                 <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity"><FileText size={120}/></div>
                 <div className="relative z-10 space-y-6">
                    <div className="flex justify-between items-center mb-4">
                        <h4 className="text-sm font-black uppercase tracking-widest flex items-center gap-3 text-white"><FileText size={18} className="text-amber-500"/> Logo Relatórios</h4>
                        <span className="text-[8px] font-black uppercase text-slate-500 tracking-widest">Clique para editar</span>
                    </div>
                    
                    <div className="space-y-4">
                        <div className="space-y-1">
                            <label className="text-[8px] font-black text-slate-400 uppercase ml-2">URL da Logo (Relatórios)</label>
                            <div className="flex gap-2">
                                <input type="text" value={localBranding.reportLogoUrl || ''} onChange={e => setLocalBranding({...localBranding, reportLogoUrl: getDriveDirectLink(e.target.value)})} className="w-full p-4 rounded-2xl bg-slate-800 text-white border border-slate-700 focus:border-blue-500 outline-none text-[10px] font-mono" placeholder="https://..." />
                                <label className="p-4 bg-slate-800 text-slate-400 rounded-2xl border border-slate-700 hover:text-white hover:border-blue-500 cursor-pointer transition-colors flex items-center justify-center">
                                    <Upload size={18}/>
                                    <input type="file" accept="image/*" className="hidden" onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) {
                                            const reader = new FileReader();
                                            reader.onloadend = () => {
                                                setLocalBranding({...localBranding, reportLogoUrl: reader.result as string});
                                            };
                                            reader.readAsDataURL(file);
                                        }
                                    }}/>
                                </label>
                            </div>
                        </div>
                        
                        {/* Preview */}
                        <div className="flex justify-center py-4 bg-slate-800/50 rounded-2xl border border-slate-800">
                            <div className="w-32 h-16 bg-white rounded-lg flex items-center justify-center shadow-lg border border-slate-200 overflow-hidden p-2">
                                {localBranding.reportLogoUrl ? (
                                    <img src={getDriveDirectLink(localBranding.reportLogoUrl)} className="w-full h-full object-contain" />
                                ) : (
                                    <span className="text-[8px] text-slate-400 font-bold uppercase">Sem Logo</span>
                                )}
                            </div>
                        </div>

                        <button onClick={() => handleSaveBrandingPart({})} className="w-full py-3 bg-amber-600 text-white rounded-xl text-[10px] font-black uppercase hover:bg-amber-700 transition-all shadow-lg">Salvar Logo Relatórios</button>
                    </div>
                 </div>
              </div>
           </div>
        </section>
      )}

      {/* VISUAL TAB */}
      {activeTab === 'visual' && (
        <section className="space-y-8 animate-scale-in">
            <div className="bg-white dark:bg-slate-900 p-8 rounded-[3rem] border-2 dark:border-slate-800 shadow-xl">
                <ThemeCustomizer currentThemeId={userThemes[customizingUserId] || userThemes['all']} onSelectTheme={(themeId) => onUpdateUserTheme(customizingUserId, themeId)} />
            </div>
        </section>
      )}

      {/* CLOUD TAB */}
      {activeTab === 'cloud' && isAdmin && (
        <section className="space-y-8 animate-scale-in">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="bg-white dark:bg-slate-900 p-8 rounded-[3rem] border-2 dark:border-slate-800 shadow-xl">
                    <h4 className="text-xs font-black uppercase text-emerald-600 mb-6 flex items-center gap-2"><Database size={16}/> Supabase (Relational Sync)</h4>
                    
                    <div className="space-y-4 mb-6">
                        <label className="flex items-center gap-3 cursor-pointer p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl">
                            <input 
                                type="checkbox" 
                                checked={cloudConfig.supabase.enabled} 
                                onChange={e => onUpdateCloudConfig({...cloudConfig, supabase: {...cloudConfig.supabase, enabled: e.target.checked}})}
                                className="w-5 h-5 text-emerald-600 rounded-lg"
                            />
                            <span className="text-xs font-black uppercase text-slate-600 dark:text-slate-300">Ativar Sincronização Supabase</span>
                        </label>

                        {cloudConfig.supabase.enabled && (
                            <div className="space-y-3 animate-fade-in">
                                <div>
                                    <label className="text-[9px] font-black text-slate-400 uppercase ml-2">Project URL</label>
                                    <input 
                                        type="text" 
                                        value={cloudConfig.supabase.url} 
                                        onChange={e => onUpdateCloudConfig({...cloudConfig, supabase: {...cloudConfig.supabase, url: e.target.value}})}
                                        className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border-none outline-none font-mono text-[10px] dark:text-white" 
                                        placeholder="https://xyz.supabase.co"
                                    />
                                </div>
                                <div>
                                    <label className="text-[9px] font-black text-slate-400 uppercase ml-2">Anon Key</label>
                                    <input 
                                        type="password" 
                                        value={cloudConfig.supabase.anonKey} 
                                        onChange={e => onUpdateCloudConfig({...cloudConfig, supabase: {...cloudConfig.supabase, anonKey: e.target.value}})}
                                        className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border-none outline-none font-mono text-[10px] dark:text-white" 
                                        placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                                    />
                                </div>
                                <div>
                                    <label className="text-[9px] font-black text-slate-400 uppercase ml-2">Sync ID (Identificador Único)</label>
                                    <input 
                                        type="text" 
                                        value={cloudConfig.supabase.syncId} 
                                        onChange={e => onUpdateCloudConfig({...cloudConfig, supabase: {...cloudConfig.supabase, syncId: e.target.value}})}
                                        className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border-none outline-none font-mono text-[10px] dark:text-white" 
                                        placeholder="my-org-backup-01"
                                    />
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="flex gap-4">
                        <button onClick={onTriggerSync} disabled={isSyncing || !cloudConfig.supabase.enabled} className="flex-1 px-6 py-4 bg-slate-900 dark:bg-white dark:text-slate-900 text-white rounded-3xl font-black uppercase text-xs shadow-xl hover:scale-105 transition-transform flex items-center justify-center gap-3 disabled:opacity-50 disabled:hover:scale-100">
                            {isSyncing ? <RefreshCw size={18} className="animate-spin"/> : <RefreshCw size={18}/>} 
                            {isSyncing ? 'Sincronizando...' : 'Sincronizar Agora'}
                        </button>
                        <button onClick={onRestoreBackup} disabled={isSyncing || !cloudConfig.supabase.enabled} className="px-6 py-4 bg-rose-600 text-white rounded-3xl font-black uppercase text-xs shadow-xl hover:scale-105 transition-transform flex items-center justify-center gap-3 disabled:opacity-50 disabled:hover:scale-100">
                            <RotateCcw size={18}/> Restaurar
                        </button>
                    </div>
                    
                    {lastSyncTime && (
                        <p className="text-center text-[9px] font-bold text-slate-400 uppercase mt-4">
                            Última Sincronização: {lastSyncTime.toLocaleString()}
                        </p>
                    )}
                </div>
            </div>
        </section>
      )}

      {/* HISTORY TAB */}
      {activeTab === 'history' && isAdmin && (
        <section className="space-y-6 animate-scale-in">
            <div className="bg-white dark:bg-slate-900 rounded-[3rem] shadow-xl border-2 dark:border-slate-800 overflow-hidden">
                <div className="p-6 bg-slate-50 dark:bg-slate-800 border-b dark:border-slate-700"><h4 className="font-black text-slate-500 uppercase text-xs tracking-widest">Registro de Atividades</h4></div>
                <div className="max-h-[500px] overflow-y-auto p-4 space-y-3 custom-scrollbar">
                    {history.map(item => (
                        <div key={item.id} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl">
                            <div>
                                <p className="text-[10px] font-black uppercase text-slate-500">{new Date(item.timestamp).toLocaleString()}</p>
                                <p className="text-xs font-bold dark:text-white mt-1 uppercase">{item.action} - {item.itemType}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
      )}

      {/* MEMBERS TAB (UPDATED) */}
      {activeTab === 'members' && isAdmin && (
        <section className="space-y-8 animate-scale-in">
            <div className="bg-slate-900 dark:bg-slate-950 p-8 rounded-[3rem] border border-slate-800 shadow-2xl relative overflow-hidden">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 mb-8 relative z-10">
                    <div>
                        <h4 className="text-sm font-black uppercase tracking-widest text-white flex items-center gap-2"><UserCircle size={18} className="text-blue-500"/> Gestão de Membros</h4>
                        <p className="text-[9px] font-bold text-slate-500 uppercase mt-1">Controle de acessos do ecossistema</p>
                    </div>
                    
                    <div className="flex gap-3">
                        <div className="flex bg-slate-800 p-1 rounded-xl">
                            <button onClick={() => setActiveMembersTab('active')} className={`px-4 py-2 rounded-lg text-[9px] font-black uppercase transition-all ${activeMembersTab === 'active' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}>Membros Ativos</button>
                            <button onClick={() => setActiveMembersTab('trash_members')} className={`px-4 py-2 rounded-lg text-[9px] font-black uppercase transition-all ${activeMembersTab === 'trash_members' ? 'bg-rose-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}>Lixeira Membros ({deletedUsers.length})</button>
                        </div>
                        <button onClick={handleCreateGroup} className="px-6 py-3 bg-amber-500 text-white rounded-xl text-[9px] font-black uppercase hover:bg-amber-600 transition-colors flex items-center gap-2 shadow-lg"><Crown size={14}/> Criar Grupo</button>
                        <button onClick={() => { setEditingUserId(null); setUserForm({ color: '#3b82f6', isActive: true, isMember: true }); setIsUserModalOpen(true); }} className="px-6 py-3 bg-blue-600 text-white rounded-xl text-[9px] font-black uppercase hover:bg-blue-700 transition-colors flex items-center gap-2 shadow-lg"><UserPlus size={14}/> Add Membro</button>
                    </div>
                </div>

                {activeMembersTab === 'active' && (
                    <div className="space-y-8 relative z-10">
                        
                        {/* SEÇÃO DE SOLICITAÇÕES PENDENTES (NOVO) */}
                        {pendingUsers.length > 0 && (
                            <div className="bg-amber-900/20 border border-amber-500/30 p-6 rounded-3xl animate-pulse-subtle">
                                <h5 className="text-[10px] font-black uppercase text-amber-500 flex items-center gap-2 mb-4"><UserCheck size={14}/> Solicitações de Acesso ({pendingUsers.length})</h5>
                                <div className="space-y-3">
                                    {pendingUsers.map(u => (
                                        <div key={u.id} className="bg-slate-950/80 p-4 rounded-2xl flex justify-between items-center border border-amber-500/20">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center text-white font-bold text-[10px]">{u.initials}</div>
                                                <div>
                                                    <p className="text-white font-black text-xs uppercase">{u.name}</p>
                                                    <p className="text-[9px] text-slate-400">Usuário: {u.username} • Grupo: {u.groupId || 'N/A'}</p>
                                                </div>
                                            </div>
                                            <div className="flex gap-2">
                                                <button onClick={() => approveUser(u.id)} className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-[9px] font-black uppercase hover:bg-emerald-700 transition-colors flex items-center gap-1"><CheckCircle2 size={12}/> Aprovar</button>
                                                <button onClick={() => rejectUser(u.id)} className="px-4 py-2 bg-rose-600 text-white rounded-xl text-[9px] font-black uppercase hover:bg-rose-700 transition-colors flex items-center gap-1"><XCircle size={12}/> Recusar</button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* 1. MEMBROS ADMIN */}
                        <div className="space-y-4">
                            <h5 className="text-[10px] font-black uppercase text-slate-400 flex items-center gap-2"><Shield size={14}/> Membros Admin</h5>
                            <MemberTable 
                                members={membersAdmin}
                                dragOverGroup={dragOverGroup}
                                onDragOver={handleDragOver}
                                onDrop={handleDrop}
                                onAddUser={(groupId) => { setEditingUserId(null); setUserForm({ groupId: groupId || '', color: '#3b82f6', isActive: true, isMember: true }); setIsUserModalOpen(true); }}
                                onDragStart={handleDragStart}
                                toggleRole={toggleRole}
                                toggleUiPermission={toggleUiPermission}
                                toggleGroupView={toggleGroupView}
                                toggleUserStatus={toggleUserStatus}
                                onEditUser={startEditUser}
                                onSoftDeleteUser={onSoftDeleteUser}
                            />
                        </div>

                        {/* 2. GRUPOS (Drop Zones) */}
                        {activeGroups.map(groupId => (
                            <div key={groupId} className="space-y-4">
                                <MemberTable 
                                    groupId={groupId}
                                    title={`GRUPO #${groupId.toUpperCase()}`}
                                    members={users.filter(u => u.groupId === groupId && !u.isAdmin && u.id !== 'admin_master' && u.isActive !== false)}
                                    isDropZone={true}
                                    dragOverGroup={dragOverGroup}
                                    onDragOver={handleDragOver}
                                    onDrop={handleDrop}
                                    onToggleGroupStatus={onToggleGroupStatus}
                                    onSoftDeleteGroup={onSoftDeleteGroup}
                                    onAddUser={(groupId) => { setEditingUserId(null); setUserForm({ groupId: groupId || '', color: '#3b82f6', isActive: true, isMember: true }); setIsUserModalOpen(true); }}
                                    onDragStart={handleDragStart}
                                    toggleRole={toggleRole}
                                    toggleUiPermission={toggleUiPermission}
                                    toggleGroupView={toggleGroupView}
                                    toggleUserStatus={toggleUserStatus}
                                    onEditUser={startEditUser}
                                    onSoftDeleteUser={onSoftDeleteUser}
                                />
                            </div>
                        ))}

                        {/* 3. MEMBROS SOLTOS (Drop Zone) */}
                        <div className="space-y-4">
                            <h5 className="text-[10px] font-black uppercase text-slate-400 flex items-center gap-2"><User size={14}/> Membros Soltos</h5>
                            <MemberTable 
                                members={membersLoose} 
                                isDropZone={true} 
                                groupId="" 
                                dragOverGroup={dragOverGroup}
                                onDragOver={handleDragOver}
                                onDrop={handleDrop}
                                onAddUser={(groupId) => { setEditingUserId(null); setUserForm({ groupId: groupId || '', color: '#3b82f6', isActive: true, isMember: true }); setIsUserModalOpen(true); }}
                                onDragStart={handleDragStart}
                                toggleRole={toggleRole}
                                toggleUiPermission={toggleUiPermission}
                                toggleGroupView={toggleGroupView}
                                toggleUserStatus={toggleUserStatus}
                                onEditUser={startEditUser}
                                onSoftDeleteUser={onSoftDeleteUser}
                            />
                        </div>
                    </div>
                )}

                {/* AREA DE LIXEIRA */}
                {activeMembersTab === 'trash_members' && (
                    <div className="space-y-4 relative z-10">
                        <h5 className="text-[10px] font-black uppercase text-rose-500 flex items-center gap-2"><Trash2 size={14}/> Lixeira de Membros</h5>
                        {deletedUsers.length > 0 ? (
                            <div className="bg-slate-900 rounded-3xl border border-slate-800 overflow-hidden">
                                <table className="w-full text-left">
                                    <thead className="bg-slate-950 text-[9px] font-black text-slate-500 uppercase tracking-widest">
                                        <tr>
                                            <th className="px-6 py-4">Membro</th>
                                            <th className="px-6 py-4">Grupo Original</th>
                                            <th className="px-6 py-4 text-center">Ações</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-800 text-xs font-bold text-slate-300">
                                        {deletedUsers.map(u => (
                                            <tr key={u.id}>
                                                <td className="px-6 py-4 uppercase">{u.name}</td>
                                                <td className="px-6 py-4 text-slate-500">{u.originalGroupId || 'N/A'}</td>
                                                <td className="px-6 py-4 text-center flex justify-center gap-2">
                                                    <button onClick={() => onRestoreUser && onRestoreUser(u.id)} className="p-2 bg-emerald-500/20 text-emerald-500 rounded-lg hover:bg-emerald-500 hover:text-white"><RotateCcw size={14}/></button>
                                                    <button onClick={() => onPermDeleteUser && onPermDeleteUser(u.id)} className="p-2 bg-rose-500/20 text-rose-500 rounded-lg hover:bg-rose-500 hover:text-white"><X size={14}/></button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <p className="text-center text-slate-500 text-xs uppercase font-bold py-10">Lixeira Vazia</p>
                        )}
                    </div>
                )}

                {/* FORMULÁRIO DE EDIÇÃO/CRIAÇÃO (MODAL) */}
                {(isUserModalOpen) && (
                    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
                        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md" onClick={() => { setEditingUserId(null); setUserForm({}); setIsUserModalOpen(false); }}></div>
                        <div className="bg-white dark:bg-slate-900 p-8 rounded-[3rem] border-2 dark:border-slate-800 shadow-xl w-full max-w-lg relative z-10 animate-scale-in">
                            <h4 className="text-sm font-black uppercase tracking-widest text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                                {editingUserId ? <Edit3 size={18}/> : <UserPlus size={18}/>} 
                                {editingUserId ? 'Editar Perfil' : 'Novo Membro'}
                            </h4>
                            
                            <form onSubmit={handleAddUser} className="space-y-4">
                                <div className="space-y-1">
                                    <label className="text-[9px] font-black text-slate-400 uppercase ml-2">Nome Completo</label>
                                    <input type="text" value={userForm.name || ''} onChange={e => setUserForm({...userForm, name: e.target.value})} className="w-full p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border-none outline-none font-bold text-xs dark:text-white" placeholder="Ex: João Silva" required />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1">
                                        <label className="text-[9px] font-black text-slate-400 uppercase ml-2">Usuário (Login)</label>
                                        <input type="text" value={userForm.username || ''} onChange={e => setUserForm({...userForm, username: e.target.value})} className="w-full p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border-none outline-none font-bold text-xs dark:text-white" placeholder="joao.silva" required />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[9px] font-black text-slate-400 uppercase ml-2">Senha</label>
                                        <input type="text" value={userForm.password || ''} onChange={e => setUserForm({...userForm, password: e.target.value})} className="w-full p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border-none outline-none font-bold text-xs dark:text-white" placeholder="******" />
                                    </div>
                                </div>
                                
                                <div className="space-y-1">
                                    <label className="text-[9px] font-black text-slate-400 uppercase ml-2">ID do Grupo (Vazio = Lobby)</label>
                                    <input type="text" value={userForm.groupId || ''} onChange={e => setUserForm({...userForm, groupId: e.target.value})} className="w-full p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border-none outline-none font-bold text-xs dark:text-white" placeholder="Ex: grupo_a" />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1">
                                        <label className="text-[9px] font-black text-slate-400 uppercase ml-2">Cor do Avatar</label>
                                        <input type="color" value={userForm.color || '#3b82f6'} onChange={e => setUserForm({...userForm, color: e.target.value})} className="w-full h-12 rounded-2xl bg-slate-50 dark:bg-slate-800 border-none cursor-pointer" />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[9px] font-black text-slate-400 uppercase ml-2">Iniciais</label>
                                        <input type="text" maxLength={2} value={userForm.initials || ''} onChange={e => setUserForm({...userForm, initials: e.target.value.toUpperCase()})} className="w-full p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border-none outline-none font-black text-center uppercase dark:text-white" placeholder="JS" />
                                    </div>
                                </div>

                                <div className="space-y-2 pt-2">
                                    <label className="text-[9px] font-black text-slate-400 uppercase ml-2">Hierarquia & Permissões</label>
                                    <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-2xl space-y-2">
                                        <label className="flex items-center gap-3 cursor-pointer p-2 hover:bg-white dark:hover:bg-slate-700 rounded-xl transition-colors">
                                            <input type="checkbox" checked={userForm.isAdmin || false} onChange={e => setUserForm({...userForm, isAdmin: e.target.checked})} className="w-4 h-4 text-indigo-600 rounded" />
                                            <span className="text-[10px] font-bold uppercase flex-1 dark:text-white">Administrador (Total)</span>
                                            <Shield size={14} className="text-slate-400"/>
                                        </label>
                                        <label className="flex items-center gap-3 cursor-pointer p-2 hover:bg-white dark:hover:bg-slate-700 rounded-xl transition-colors">
                                            <input type="checkbox" checked={userForm.isDirector || false} onChange={e => setUserForm({...userForm, isDirector: e.target.checked})} className="w-4 h-4 text-indigo-600 rounded" />
                                            <span className="text-[10px] font-bold uppercase flex-1 dark:text-white">Diretor (Ver Tudo)</span>
                                            <Briefcase size={14} className="text-slate-400"/>
                                        </label>
                                        <label className="flex items-center gap-3 cursor-pointer p-2 hover:bg-white dark:hover:bg-slate-700 rounded-xl transition-colors">
                                            <input type="checkbox" checked={userForm.isSupervisor || false} onChange={e => setUserForm({...userForm, isSupervisor: e.target.checked})} className="w-4 h-4 text-indigo-600 rounded" />
                                            <span className="text-[10px] font-bold uppercase flex-1 dark:text-white">Supervisor (Ver Grupo + Chefes)</span>
                                            <Eye size={14} className="text-slate-400"/>
                                        </label>
                                        <label className="flex items-center gap-3 cursor-pointer p-2 hover:bg-white dark:hover:bg-slate-700 rounded-xl transition-colors">
                                            <input type="checkbox" checked={userForm.isGroupAssistant || false} onChange={e => setUserForm({...userForm, isGroupAssistant: e.target.checked})} className="w-4 h-4 text-indigo-600 rounded" />
                                            <span className="text-[10px] font-bold uppercase flex-1 dark:text-white">Chefe de Grupo (Ver Membros)</span>
                                            <Crown size={14} className="text-slate-400"/>
                                        </label>
                                        <label className="flex items-center gap-3 cursor-pointer p-2 hover:bg-white dark:hover:bg-slate-700 rounded-xl transition-colors">
                                            <input type="checkbox" checked={userForm.isMember || true} onChange={e => setUserForm({...userForm, isMember: e.target.checked})} className="w-4 h-4 text-indigo-600 rounded" />
                                            <span className="text-[10px] font-bold uppercase flex-1 dark:text-white">Membro (Operacional)</span>
                                            <User size={14} className="text-slate-400"/>
                                        </label>
                                    </div>
                                </div>

                                <div className="flex gap-2 pt-2">
                                    <button type="submit" className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-black uppercase text-xs hover:bg-blue-700 transition-transform flex items-center justify-center gap-2 shadow-xl">
                                        {editingUserId ? <Save size={16}/> : <PlusSquare size={16}/>} {editingUserId ? 'Salvar' : 'Criar'}
                                    </button>
                                    <button type="button" onClick={() => { setEditingUserId(null); setUserForm({}); setIsUserModalOpen(false); }} className="px-6 py-4 bg-slate-100 dark:bg-slate-800 text-slate-500 rounded-2xl font-black uppercase text-[10px] hover:text-rose-500 transition-colors">
                                        Cancelar
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </section>
      )}
    </div>
  );
};

export default Settings;
