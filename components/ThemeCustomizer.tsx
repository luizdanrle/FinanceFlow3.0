
import React from 'react';
import { AppTheme, HomeLayout } from '../types';
import { Palette, Check, Sparkles, Moon, Sun, Layout, Layers, Monitor, Target, Maximize2 } from 'lucide-react';

export const THEMES: AppTheme[] = [
  { id: 'classic', name: 'Padrão Slate', primary: '#3b82f6', secondary: '#eff6ff', surface: '#0f172a', isDark: false, layout: 'modern' },
  { id: 'glass-emerald', name: 'Esmeralda Glass', primary: '#10b981', secondary: '#ecfdf5', surface: '#064e3b', isDark: false, layout: 'glass' },
  { id: 'exec-midnight', name: 'Executivo Pro', primary: '#38bdf8', secondary: '#f0f9ff', surface: '#020617', isDark: true, layout: 'executive' },
  { id: 'zen-minimal', name: 'Padrão Zen', primary: '#000000', secondary: '#f8fafc', surface: '#ffffff', isDark: false, layout: 'zen' },
  { id: 'compact-gold', name: 'Ouro Compacto', primary: '#f59e0b', secondary: '#fffbeb', surface: '#451a03', isDark: false, layout: 'compact' },
  { id: 'cyber-neon', name: 'Cyberpunk', primary: '#ff00ff', secondary: '#2d002d', surface: '#000000', isDark: true, layout: 'glass' },
  { id: 'oled-pure', name: 'OLED Puro', primary: '#ffffff', secondary: '#111111', surface: '#000000', isDark: true, layout: 'executive' },
  { id: 'rose-quartz', name: 'Rosa Quartz', primary: '#f43f5e', secondary: '#fff1f2', surface: '#4c0519', isDark: false, layout: 'modern' },
  { id: 'ocean-deep', name: 'Oceano Abissal', primary: '#0ea5e9', secondary: '#f0f9ff', surface: '#0c4a6e', isDark: true, layout: 'glass' },
  { id: 'minimal-grey', name: 'Cinza Técnico', primary: '#64748b', secondary: '#f1f5f9', surface: '#1e293b', isDark: false, layout: 'compact' },
];

interface ThemeCustomizerProps {
  currentThemeId: string;
  onSelectTheme: (themeId: string) => void;
}

const ThemeCustomizer: React.FC<ThemeCustomizerProps> = ({ currentThemeId, onSelectTheme }) => {
  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-600 text-white rounded-2xl shadow-lg">
            <Layers size={22} />
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-tighter">Estilos & Padrões</h3>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Escolha a alma visual do seu app</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {THEMES.map((theme) => {
          const isActive = currentThemeId === theme.id;
          return (
            <button
              key={theme.id}
              onClick={() => onSelectTheme(theme.id)}
              className={`group relative p-5 rounded-[2.5rem] border-2 transition-all duration-300 flex flex-col items-center gap-4 ${
                isActive 
                  ? 'border-indigo-500 bg-white dark:bg-slate-900 shadow-2xl scale-105 z-10' 
                  : 'border-slate-100 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50'
              }`}
            >
              <div className="relative w-16 h-16 rounded-[1.5rem] shadow-xl flex items-center justify-center overflow-hidden transition-transform group-hover:scale-110" style={{ backgroundColor: theme.surface }}>
                 <div className="absolute inset-0 opacity-30" style={{ background: `linear-gradient(135deg, ${theme.primary}, transparent)` }}></div>
                 <div className="w-6 h-6 rounded-full shadow-2xl z-10" style={{ backgroundColor: theme.primary }}></div>
              </div>
              
              <div className="text-center">
                <p className={`text-[10px] font-black uppercase tracking-tight ${isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500'}`}>
                  {theme.name}
                </p>
                <div className="flex items-center justify-center gap-2 mt-2">
                   <span className="text-[7px] font-black uppercase px-2 py-0.5 bg-slate-200 dark:bg-slate-800 rounded-full text-slate-500">
                     {theme.layout}
                   </span>
                   {theme.isDark ? <Moon size={10} className="text-indigo-400" /> : <Sun size={10} className="text-amber-500" />}
                </div>
              </div>

              {isActive && (
                <div className="absolute -top-2 -right-2 w-8 h-8 bg-indigo-600 text-white rounded-full flex items-center justify-center shadow-xl border-4 border-white dark:border-slate-900 animate-bounce-subtle">
                  <Check size={16} strokeWidth={4} />
                </div>
              )}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-6 bg-indigo-50 dark:bg-indigo-900/10 rounded-[2rem] border border-indigo-100 dark:border-indigo-900/30 flex items-center gap-4">
              <div className="p-3 bg-white dark:bg-slate-900 rounded-2xl shadow-sm text-indigo-600">
                <Target size={24} />
              </div>
              <div>
                <p className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">Foco no Layout</p>
                <p className="text-[11px] text-indigo-800/70 dark:text-indigo-300 font-bold leading-relaxed">
                  Alguns temas mudam a estrutura do site. O modo <b>Glass</b> adiciona transparência, enquanto o <b>Zen</b> reduz distrações.
                </p>
              </div>
          </div>
          <div className="p-6 bg-amber-50 dark:bg-amber-900/10 rounded-[2rem] border border-amber-100 dark:border-amber-900/30 flex items-center gap-4">
              <div className="p-3 bg-white dark:bg-slate-900 rounded-2xl shadow-sm text-amber-600">
                <Sparkles size={24} />
              </div>
              <div>
                <p className="text-[10px] font-black text-amber-600 uppercase tracking-widest">Vibe do Sistema</p>
                <p className="text-[11px] text-amber-800/70 dark:text-amber-300 font-bold leading-relaxed">
                  Nenhuma funcionalidade é perdida. É apenas o app se vestindo para combinar com o seu humor financeiro de hoje.
                </p>
              </div>
          </div>
      </div>
    </div>
  );
};

export default ThemeCustomizer;
