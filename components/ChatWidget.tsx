
import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage } from '../types';
import { getAIResponse } from '../services/geminiService';

interface ChatWidgetProps {
  coords?: { latitude: number; longitude: number };
}

const ChatWidget: React.FC<ChatWidgetProps> = ({ coords }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'assistant', content: 'SYSTEM ACTIVE. Private concierge initialized. How can I facilitate your property acquisition today?' }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;
    const userMsg: ChatMessage = { role: 'user', content: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);
    const response = await getAIResponse(messages, input, coords);
    setMessages(prev => [...prev, { role: 'assistant', content: response }]);
    setIsLoading(false);
  };

  return (
    <div className="fixed bottom-10 right-10 z-40 flex flex-col items-end">
      {isOpen && (
        <div className="w-80 sm:w-[450px] bg-[var(--bg-base)] rounded-[2.5rem] shadow-[0_32px_128px_-12px_rgba(0,0,0,0.3)] dark:shadow-[0_32px_128px_-12px_rgba(0,0,0,0.8)] border border-[var(--border-color)] flex flex-col mb-8 overflow-hidden animate-in slide-in-from-bottom-12 duration-500">
          <div className="bg-slate-50 dark:bg-slate-900/50 p-8 flex justify-between items-center border-b border-[var(--border-color)]">
            <div className="flex items-center gap-5">
              <div className="w-12 h-12 bg-emerald-500 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
                <svg className="w-6 h-6 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
              </div>
              <div>
                <span className="block font-black text-xl tracking-tight text-[var(--text-main)] uppercase">Expert AI</span>
                <span className="block text-[9px] text-emerald-500 font-black uppercase tracking-[0.2em] flex items-center gap-2">
                  <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span> Concierge Tier
                </span>
              </div>
            </div>
            <button onClick={() => setIsOpen(false)} className="p-3 hover:bg-slate-200 dark:hover:bg-white/5 rounded-2xl transition-colors text-slate-400">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
          
          <div ref={scrollRef} className="h-[450px] overflow-y-auto p-10 space-y-8 custom-scrollbar bg-slate-50/50 dark:bg-slate-950/20">
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] px-7 py-5 rounded-[2rem] text-sm font-bold leading-relaxed ${
                  msg.role === 'user' 
                  ? 'bg-emerald-500 text-black rounded-br-none shadow-xl shadow-emerald-500/10' 
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 shadow-sm border border-[var(--border-color)] rounded-bl-none'
                }`}>
                  {msg.content}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-white dark:bg-slate-900 px-7 py-5 rounded-[2rem] rounded-bl-none border border-[var(--border-color)]">
                  <div className="flex gap-2">
                    <div className="w-2 h-2 bg-emerald-500/40 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-emerald-500/40 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                    <div className="w-2 h-2 bg-emerald-500/40 rounded-full animate-bounce [animation-delay:0.4s]"></div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="p-8 border-t border-[var(--border-color)] bg-slate-100 dark:bg-slate-950/40">
            <div className="relative flex items-center">
              <input
                type="text"
                placeholder="Ask about markets, zip codes..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                className="w-full pl-7 pr-16 py-5 bg-white dark:bg-slate-900 border border-[var(--border-color)] rounded-2xl text-sm font-bold text-[var(--text-main)] focus:outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500/30 transition-all placeholder:text-slate-400 dark:placeholder:text-slate-600"
              />
              <button 
                onClick={handleSend}
                disabled={!input.trim() || isLoading}
                className="absolute right-3 p-3 bg-emerald-500 text-black disabled:bg-slate-200 dark:disabled:bg-slate-800 rounded-xl transition-all shadow-lg shadow-emerald-500/20 active:scale-90"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
              </button>
            </div>
          </div>
        </div>
      )}

      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`w-16 h-16 rounded-2xl flex items-center justify-center shadow-2xl transition-all duration-500 hover:scale-110 active:scale-95 border border-[var(--border-color)] ${
          isOpen ? 'bg-white dark:bg-slate-900 rotate-90' : 'bg-emerald-500 shadow-emerald-500/40'
        }`}
      >
        {isOpen ? (
          <svg className="w-8 h-8 text-slate-700 dark:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12" /></svg>
        ) : (
          <svg className="w-8 h-8 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>
        )}
      </button>
    </div>
  );
};

export default ChatWidget;
