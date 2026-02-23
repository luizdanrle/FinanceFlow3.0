

import React, { useState, useRef, useEffect } from 'react';
import { Transaction, Message } from '../types';
import { generateFinancialAdvice } from '../services/geminiService';
import { Send, Sparkles, User, Bot, Loader2, MessageSquarePlus } from 'lucide-react';

interface AIAdvisorProps {
  transactions: Transaction[];
}

const SUGGESTIONS = [
    "Como economizar mais?",
    "Analise meus gastos em Alimentação",
    "Estou gastando muito em Lazer?",
    "Previsão de gastos para o próximo mês",
    "Crie um plano de orçamento"
];

const AIAdvisor: React.FC<AIAdvisorProps> = ({ transactions }) => {
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'model',
      text: "Olá! Sou seu Consultor Financeiro IA. Tenho acesso ao seu histórico de transações e orçamentos. Como posso ajudar você a atingir suas metas financeiras hoje?",
      timestamp: new Date()
    }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSend = async (text: string) => {
    if (!text.trim()) return;

    const userMessage: Message = {
      role: 'user',
      text: text,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setQuery('');
    setIsLoading(true);

    const responseText = await generateFinancialAdvice(userMessage.text, transactions);

    const botMessage: Message = {
      role: 'model',
      text: responseText,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, botMessage]);
    setIsLoading(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      handleSend(query);
  };

  return (
    <div className="h-[calc(100vh-6rem)] flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-lg border border-slate-100 dark:border-slate-800 overflow-hidden relative transition-colors mt-12">
      <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-gradient-to-r from-slate-50 to-white dark:from-slate-800 dark:to-slate-900 flex items-center justify-between transition-colors">
        <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-100 dark:bg-indigo-900/40 rounded-xl">
                <Sparkles className="text-indigo-600 dark:text-indigo-400" size={20} />
            </div>
            <div>
                <h2 className="font-bold text-slate-800 dark:text-white text-lg leading-tight">Consultor IA</h2>
                {/* Updated version string to Gemini 3 */}
                <p className="text-xs text-slate-500 dark:text-slate-400">Powered by Gemini 3</p>
            </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/50 dark:bg-slate-950/30 transition-colors">
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''} animate-fade-in-up`}>
            <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 shadow-sm ${msg.role === 'user' ? 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700' : 'bg-indigo-600 text-white'}`}>
              {msg.role === 'user' ? <User size={20} className="text-slate-600 dark:text-slate-400" /> : <Bot size={20} />}
            </div>
            
            <div className={`max-w-[80%] flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div className={`px-5 py-3.5 text-sm leading-relaxed shadow-sm ${
                msg.role === 'user' 
                    ? 'bg-slate-800 dark:bg-blue-600 text-white rounded-2xl rounded-tr-none' 
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-100 dark:border-slate-700 rounded-2xl rounded-tl-none'
                }`}>
                    {msg.text.split('\n').map((line, i) => (
                        <p key={i} className="mb-2 last:mb-0 min-h-[1.2em]">{line}</p>
                    ))}
                </div>
                <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 px-1">
                    {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex gap-4">
             <div className="w-10 h-10 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
               <Bot size={20} />
             </div>
             <div className="bg-white dark:bg-slate-800 rounded-2xl rounded-tl-none px-5 py-4 border border-slate-100 dark:border-slate-700 flex items-center gap-2 shadow-sm">
                <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                    <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                    <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                </div>
             </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {!isLoading && messages.length < 3 && (
          <div className="px-4 py-2 bg-slate-50/50 dark:bg-slate-900/50 flex gap-2 overflow-x-auto no-scrollbar transition-colors">
              {SUGGESTIONS.map((s, i) => (
                  <button 
                    key={i}
                    onClick={() => handleSend(s)}
                    className="whitespace-nowrap px-3 py-1.5 bg-white dark:bg-slate-800 border border-indigo-100 dark:border-slate-700 text-indigo-600 dark:text-indigo-400 text-xs rounded-full hover:bg-indigo-50 dark:hover:bg-slate-700 hover:border-indigo-200 transition-colors shadow-sm"
                  >
                      {s}
                  </button>
              ))}
          </div>
      )}

      <form onSubmit={handleSubmit} className="p-4 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 transition-colors">
        <div className="relative flex gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Digite sua pergunta..."
            className="flex-1 pl-4 pr-4 py-3 bg-slate-50 dark:bg-slate-800 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all text-sm"
            disabled={isLoading}
          />
          <button 
            type="submit" 
            disabled={!query.trim() || isLoading}
            className="p-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:hover:bg-indigo-600 transition-all shadow-md shadow-indigo-200 active:scale-95"
          >
            <Send size={18} />
          </button>
        </div>
      </form>
    </div>
  );
};

export default AIAdvisor;