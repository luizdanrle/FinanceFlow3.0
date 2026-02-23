
import React, { useState, useEffect } from 'react';
import { UserProfile, BrandingConfig } from '../types';
import { Lock, User, Eye, EyeOff, LogIn, ShieldCheck, Sparkles, Fingerprint, CheckCircle2, AlertTriangle, Sun, Moon, Check, UserPlus, Users, ArrowRight } from 'lucide-react';

// Função auxiliar para converter links do Google Drive em links diretos de imagem/GIF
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

interface LoginProps {
  users: UserProfile[];
  onLogin: (user: UserProfile, remember: boolean) => void;
  onRegister: (newUser: Partial<UserProfile>) => void; // Nova prop
  isDarkMode: boolean;
  setIsDarkMode: (val: boolean) => void;
  branding: BrandingConfig;
}

const Login: React.FC<LoginProps> = ({ users, onLogin, onRegister, isDarkMode, setIsDarkMode, branding }) => {
  // Estado de Modo (Login vs Cadastro)
  const [isRegistering, setIsRegistering] = useState(false);
  const [inviteGroupId, setInviteGroupId] = useState('');

  // Estados do Formulário
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  // Estados de Cadastro
  const [regName, setRegName] = useState('');
  const [regUser, setRegUser] = useState('');
  const [regEmail, setRegEmail] = useState(''); // Added email state
  const [regPass, setRegPass] = useState('');
  const [regConfirmPass, setRegConfirmPass] = useState('');
  
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  
  const [isBiometricAvailable, setIsBiometricAvailable] = useState(false);
  const [showRegisterBiometric, setShowRegisterBiometric] = useState(false);
  const [tempUser, setTempUser] = useState<UserProfile | null>(null);
  const [imgError, setImgError] = useState(false);

  // Detectar Link de Convite
  useEffect(() => {
      const params = new URLSearchParams(window.location.search);
      const invite = params.get('invite');
      const groupId = params.get('groupId');
      
      if (invite && groupId) {
          setIsRegistering(true);
          setInviteGroupId(groupId);
          // Clear URL to prevent re-use or confusion
          window.history.replaceState({}, document.title, window.location.pathname);
      }
  }, []);

  useEffect(() => {
    const checkBiometricSupport = async () => {
      // Check if user has logged in at least once before enabling biometrics
      const hasLoggedInOnce = localStorage.getItem('finance_flow_has_logged_in_once');
      
      if (hasLoggedInOnce && window.PublicKeyCredential && 
          typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function') {
        try {
          const available = await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
          setIsBiometricAvailable(available);
          const savedBio = localStorage.getItem('finance_flow_bio_user');
          if (savedBio && available) {
            const bioData = JSON.parse(savedBio);
            if (bioData.username) setUsername(bioData.username);
          }
        } catch (e) { setIsBiometricAvailable(false); }
      }
    };
    checkBiometricSupport();
  }, []);

  const handleBiometricLogin = async () => {
    // ... (existing logic)
    setError(null);
    try {
      const savedBio = localStorage.getItem('finance_flow_bio_user');
      if (!savedBio) return setError('Nenhuma biometria registrada.');
      const bioData = JSON.parse(savedBio);
      
      // Ensure biometric is for THIS device/browser context (localStorage is specific to origin, but let's be safe)
      // The user requested: "biometria é única para aquele dispositivo" - WebAuthn handles this by nature (private key on device).
      
      const credential = await navigator.credentials.get({
        publicKey: {
          challenge: new Uint8Array([1, 2, 3, 4]),
          allowCredentials: [{ id: Uint8Array.from(atob(bioData.credentialId), (c: any) => c.charCodeAt(0)), type: 'public-key' }],
          userVerification: 'required'
        }
      });
      if (credential) {
        const user = users.find(u => u.username === bioData.username && u.isActive !== false);
        if (user) {
            onLogin(user, true);
        }
        else setError('Membro inativo ou não encontrado.');
      }
    } catch (err: any) { if (err.name !== 'NotAllowedError') setError('Falha na biometria.'); }
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const user = users.find(u => u.username?.toLowerCase() === username.toLowerCase() && u.password === password);
    
    if (user) {
      if (user.isActive === false) {
          setError('Sua conta aguarda aprovação do administrador.');
          return;
      }

      // Mark as logged in once
      localStorage.setItem('finance_flow_has_logged_in_once', 'true');

      const savedBio = localStorage.getItem('finance_flow_bio_user');
      const bioData = savedBio ? JSON.parse(savedBio) : null;
      const hasDismissed = localStorage.getItem(`finance_flow_bio_dismissed_${user.username}`);
      
      // Only offer biometrics if available (which now checks hasLoggedInOnce in useEffect, but we just set it true)
      // We need to re-check availability or just assume if it WAS available or if we should check now.
      // Simpler: If browser supports it, and we just logged in, we can offer it for NEXT time.
      // But the requirement says: "só terá acesso ao desbloqueio a biometria depois do segundo acesso".
      // So on 1st login -> set flag. On 2nd login -> show biometric button.
      // Setup can happen after 1st login.
      
      const isBioSupported = window.PublicKeyCredential && typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function';

      if (isBioSupported && (!bioData || bioData.username !== user.username) && !hasDismissed) {
        setTempUser(user);
        setShowRegisterBiometric(true);
      } else {
          onLogin(user, rememberMe);
      }
    } else {
       setError('Credenciais inválidas.');
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);

      if (regPass !== regConfirmPass) {
          setError('As senhas não coincidem.');
          return;
      }
      if (users.some(u => u.username?.toLowerCase() === regUser.toLowerCase())) {
          setError('Este usuário já existe.');
          return;
      }
      if (!regEmail) {
          setError('E-mail é obrigatório.');
          return;
      }

      // LOGIC FOR NEW USERS (NO INVITE) -> TRIAL MODE
      let newGroupId = inviteGroupId;
      let isActive = false; // Default pending

      if (!inviteGroupId) {
          // New user without invite -> Create new group & Activate immediately for Trial
          newGroupId = `group_${Date.now()}`; // Unique group ID
          isActive = true;
      }

      onRegister({
          name: regName,
          username: regUser,
          email: regEmail,
          password: regPass,
          groupId: newGroupId,
          isActive: isActive,
          createdAt: new Date().toISOString()
      });

      if (isActive) {
          setSuccessMsg('Cadastro realizado! Seu período de teste de 30 dias começou.');
      } else {
          setSuccessMsg('Cadastro enviado! Aguarde liberação do administrador.');
      }
      
      setIsRegistering(false);
      setUsername(regUser);
      setPassword('');
      setRegEmail('');
  };

  const registerBiometrics = async () => {
    if (!tempUser) return;
    try {
      const credential = await navigator.credentials.create({
        publicKey: {
          challenge: new Uint8Array([1, 2, 3, 4]),
          rp: { name: "Finance Flow Pro" },
          user: { id: new TextEncoder().encode(tempUser.id), name: tempUser.username || tempUser.name, displayName: tempUser.name },
          pubKeyCredParams: [{ alg: -7, type: "public-key" }],
          authenticatorSelection: { userVerification: "required", authenticatorAttachment: "platform" },
          timeout: 60000
        }
      }) as any;
      if (credential) {
        localStorage.setItem('finance_flow_bio_user', JSON.stringify({ username: tempUser.username, credentialId: btoa(String.fromCharCode(...new Uint8Array(credential.rawId))) }));
        onLogin(tempUser, rememberMe);
      }
    } catch (err) { onLogin(tempUser, rememberMe); }
  };

  if (showRegisterBiometric && tempUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
        <div className="w-full max-w-md animate-scale-in bg-white dark:bg-slate-900 p-10 rounded-[3rem] border-2 shadow-2xl text-center space-y-6">
            <div className="mx-auto w-24 h-24 bg-blue-50 dark:bg-blue-900/20 text-blue-600 rounded-full flex items-center justify-center border-4 border-blue-100 animate-pulse"><Fingerprint size={48} /></div>
            <h2 className="text-2xl font-black uppercase tracking-tighter">Ativar Biometria?</h2>
            <p className="text-xs font-bold text-slate-400 uppercase">Use digital ou FaceID para entrar direto no próximo acesso.</p>
            <div className="flex flex-col gap-3">
              <button onClick={registerBiometrics} className="w-full py-5 bg-blue-600 text-white rounded-3xl font-black uppercase text-xs shadow-xl flex items-center justify-center gap-3"><CheckCircle2 size={18} /> Sim, Ativar</button>
              <button onClick={() => { localStorage.setItem(`finance_flow_bio_dismissed_${tempUser.username}`, 'true'); onLogin(tempUser, rememberMe); }} className="w-full py-4 bg-slate-100 dark:bg-slate-800 text-slate-400 rounded-3xl font-black uppercase text-[10px]">Agora Não</button>
            </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative p-4 transition-colors overflow-hidden">
      {/* BACKGROUND PERSONALIZADO */}
      <div 
        className="absolute inset-0 z-0 bg-slate-50 dark:bg-slate-950"
        style={branding.loginBgUrl ? { 
            backgroundImage: `url(${getDriveDirectLink(branding.loginBgUrl)})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center'
        } : {}}
      >
        {/* Overlay escuro para legibilidade */}
        <div className="absolute inset-0 bg-white/20 dark:bg-slate-950/50 backdrop-blur-[2px]"></div>
      </div>

      <div className="w-full max-w-md animate-fade-in relative z-10">
        <div className="text-center mb-8">
            {/* LOGO DINÂMICA NO LOGIN (USA CONFIG DE BRANDING) */}
            <div className="mx-auto w-32 h-32 mb-6 flex items-center justify-center bg-white dark:bg-slate-900 rounded-full shadow-2xl animate-float border-[6px] border-slate-900 dark:border-slate-700 relative overflow-hidden group">
               <div className="absolute inset-0 bg-gradient-to-tr from-slate-100 to-white dark:from-slate-800 dark:to-slate-900 opacity-50"></div>
               
               {imgError ? (
                 <div className="flex flex-col items-center justify-center text-slate-900 dark:text-white relative z-10">
                    <ShieldCheck size={48} className="text-slate-900 dark:text-white mb-2" />
                    <span className="font-black text-[10px] uppercase">LOGO</span>
                 </div>
               ) : (
                 <img 
                    src={getDriveDirectLink(branding.loginLogoUrl)} 
                    className="w-full h-full object-cover relative z-10 drop-shadow-lg" 
                    style={{ transform: `scale(${branding.loginLogoZoom || 1.4})` }}
                    alt="Logo Plataforma" 
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                 />
               )}
            </div>
            <h1 className="text-xl font-black uppercase tracking-tighter text-slate-900 dark:text-white drop-shadow-md">{branding.loginTitle}</h1>
            <p className="text-xs font-bold text-slate-400 dark:text-slate-200 uppercase tracking-widest mt-2 drop-shadow-sm">{branding.loginSubtitle}</p>
        </div>

        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-8 sm:p-10 rounded-[3rem] border-2 dark:border-slate-800 shadow-2xl relative overflow-hidden">
            <div className="absolute top-6 right-8 z-20">
                <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-3 bg-slate-50/50 dark:bg-slate-800/50 rounded-2xl text-slate-400 hover:text-blue-500 transition-all shadow-sm">
                    {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
                </button>
            </div>

            {/* ERROR / SUCCESS MESSAGES */}
            {error && <div className="mb-4 p-3 bg-rose-50 text-rose-600 text-xs font-black uppercase text-center rounded-xl border border-rose-100 flex items-center justify-center gap-2 animate-shake"><AlertTriangle size={14} /> {error}</div>}
            {successMsg && <div className="mb-4 p-3 bg-emerald-50 text-emerald-600 text-xs font-black uppercase text-center rounded-xl border border-emerald-100 flex items-center justify-center gap-2 animate-bounce-subtle"><CheckCircle2 size={14} /> {successMsg}</div>}

            {isRegistering ? (
                // FORMULÁRIO DE CADASTRO
                <form onSubmit={handleRegisterSubmit} className="space-y-4 relative z-10 animate-fade-in">
                    <h3 className="text-center text-sm font-black uppercase text-slate-500 mb-4 tracking-widest flex items-center justify-center gap-2"><UserPlus size={16}/> Novo Cadastro</h3>
                    
                    {inviteGroupId && (
                        <div className="p-3 bg-indigo-50 dark:bg-indigo-900/30 rounded-2xl border border-indigo-100 dark:border-indigo-800 flex items-center gap-3 text-indigo-600 dark:text-indigo-400">
                            <Users size={18}/>
                            <div>
                                <p className="text-[8px] font-black uppercase tracking-widest">Convite para Grupo</p>
                                <p className="text-xs font-bold font-mono">#{inviteGroupId}</p>
                            </div>
                        </div>
                    )}

                    <div className="space-y-1">
                        <input type="text" required placeholder="Nome Completo" value={regName} onChange={e => setRegName(e.target.value)} className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl font-bold text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500" />
                    </div>
                    <div className="space-y-1">
                        <input type="email" required placeholder="E-mail" value={regEmail} onChange={e => setRegEmail(e.target.value)} className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl font-bold text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500" />
                    </div>
                    <div className="space-y-1">
                        <input type="text" required placeholder="Usuário (Login)" value={regUser} onChange={e => setRegUser(e.target.value)} className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl font-bold text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500" />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <input type="password" required placeholder="Senha" value={regPass} onChange={e => setRegPass(e.target.value)} className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl font-bold text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500" />
                        <input type="password" required placeholder="Confirmar" value={regConfirmPass} onChange={e => setRegConfirmPass(e.target.value)} className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl font-bold text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500" />
                    </div>

                    <div className="flex gap-2 pt-2">
                        <button type="submit" className="flex-1 py-4 bg-emerald-600 text-white rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-emerald-700 transition-all shadow-lg flex items-center justify-center gap-2">
                            Enviar <ArrowRight size={14}/>
                        </button>
                        <button type="button" onClick={() => setIsRegistering(false)} className="px-6 py-4 bg-slate-100 dark:bg-slate-800 text-slate-500 rounded-2xl font-black uppercase text-[10px] hover:text-rose-500">
                            Voltar
                        </button>
                    </div>
                </form>
            ) : (
                // FORMULÁRIO DE LOGIN
                <form onSubmit={handleLoginSubmit} className="space-y-6 relative z-10 animate-fade-in">
                    <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 dark:text-slate-300 uppercase tracking-widest ml-1">Usuário</label>
                        <div className="relative">
                            <User size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                            <input 
                                type="text" 
                                required 
                                value={username} 
                                onChange={(e) => setUsername(e.target.value)} 
                                className="w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 transition-all" 
                            />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 dark:text-slate-300 uppercase tracking-widest ml-1">Senha</label>
                        <div className="relative">
                            <Lock size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                            <input 
                                type={showPassword ? "text" : "password"} 
                                required 
                                value={password} 
                                onChange={(e) => setPassword(e.target.value)} 
                                className="w-full pl-12 pr-12 py-4 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 transition-all" 
                            />
                            <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300">
                                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                            </button>
                        </div>
                    </div>

                    <div className="flex items-center justify-between px-1">
                        <button type="button" onClick={() => setRememberMe(!rememberMe)} className="flex items-center gap-2 group">
                            <div className={`w-5 h-5 rounded-md border-2 transition-all flex items-center justify-center ${rememberMe ? 'bg-blue-600 border-blue-600' : 'border-slate-200 dark:border-slate-700'}`}>
                                {rememberMe && <Check size={12} className="text-white" strokeWidth={4} />}
                            </div>
                            <span className="text-[10px] font-black text-slate-400 dark:text-slate-300 uppercase tracking-widest group-hover:text-blue-500 transition-colors">Lembrar Acesso</span>
                        </button>
                    </div>
                    
                    <div className="flex gap-2">
                        <button type="submit" className="flex-1 py-5 bg-blue-600 text-white rounded-3xl font-black uppercase tracking-[0.2em] shadow-xl hover:bg-blue-700 transition-all active:scale-95">Entrar</button>
                        {isBiometricAvailable && (
                            <button type="button" onClick={handleBiometricLogin} className="p-5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-3xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-all active:scale-95 shadow-lg"><Fingerprint size={24} /></button>
                        )}
                    </div>

                    <button type="button" onClick={() => setIsRegistering(true)} className="w-full text-center text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-blue-500 mt-4">
                        Não tem conta? Cadastre-se
                    </button>
                </form>
            )}
        </div>
        <p className="text-center mt-8 text-[10px] font-black text-slate-400 dark:text-white/60 uppercase tracking-[0.2em] flex items-center justify-center gap-2"><Sparkles size={14} className="text-amber-500" /> Sistema Seguro & Criptografado</p>
      </div>
      <style>{`
        @keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
        .animate-float { animation: float 6s ease-in-out infinite; }
      `}</style>
    </div>
  );
};

export default Login;
