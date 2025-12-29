import React, { useState, useRef, useEffect } from 'react';
import { Send, Sparkles, RefreshCw, Moon, Sun, Menu, Trash2, Plus, X, MessageSquare, History } from 'lucide-react';
import { generateResponse, generateVision } from './services/geminiService.ts';
import { Message, PersonaMode, ChatSession } from './types.ts';
import { THEMES } from './constants.ts';
import ChatMessage from './components/ChatMessage.tsx';

const App: React.FC = () => {
  const [mode, setMode] = useState<PersonaMode>('sadhu');
  const [input, setInput] = useState('');
  
  // Chat State
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  
  const [isLoading, setIsLoading] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const theme = THEMES[mode];

  // Load sessions from local storage on mount
  useEffect(() => {
    const savedSessions = localStorage.getItem('mystic_baba_sessions');
    if (savedSessions) {
      try {
        setSessions(JSON.parse(savedSessions));
      } catch (e) {
        console.error("Failed to load history", e);
      }
    }
  }, []);

  // Save sessions to local storage whenever they change
  useEffect(() => {
    localStorage.setItem('mystic_baba_sessions', JSON.stringify(sessions));
  }, [sessions]);

  // Sync current messages to the session history
  useEffect(() => {
    // Only save if there are user messages (ignore empty or just greeting)
    const hasUserMessage = messages.some(m => m.role === 'user');
    
    if (!hasUserMessage) return;

    if (currentSessionId) {
      // Update existing session
      setSessions(prev => prev.map(s => {
        if (s.id === currentSessionId) {
           // Update title based on first user message if it's generic
           let title = s.title;
           if (title === 'New Chat' || title === 'নতুন আলাপ') {
             const firstUserMsg = messages.find(m => m.role === 'user');
             if (firstUserMsg) {
               title = firstUserMsg.text.slice(0, 30) + (firstUserMsg.text.length > 30 ? '...' : '');
             }
           }
           return { ...s, messages, title, timestamp: Date.now() };
        }
        return s;
      }));
    } else {
      // Create new session automatically if we started chatting without an ID
      const newId = Date.now().toString();
      const firstUserMsg = messages.find(m => m.role === 'user');
      const title = firstUserMsg 
        ? firstUserMsg.text.slice(0, 30) + (firstUserMsg.text.length > 30 ? '...' : '')
        : (mode === 'sadhu' ? 'নতুন আলাপ (সাধু)' : 'নতুন আলাপ (ফকির)');

      const newSession: ChatSession = {
        id: newId,
        mode,
        title,
        messages,
        timestamp: Date.now()
      };
      
      setSessions(prev => [newSession, ...prev]);
      setCurrentSessionId(newId);
    }
  }, [messages]); // Dependency on messages ensures we sync latest state

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Initial greeting logic
  useEffect(() => {
    if (messages.length === 0) {
      const initialText = mode === 'sadhu' 
        ? "হরি ওম বাবা। আমি হিমালয়ের এই নির্জন গুহায় তোমার অপেক্ষায় ছিলাম। তোমার মনের ভার আমাকে দাও।"
        : "সালাম দোস্ত। এই ফকিরের ডেরায় তোমাকে স্বাগতম। বল, তোমার দিল কি চায়?";
      
      setMessages([{
        id: 'init',
        role: 'model',
        text: initialText,
        timestamp: Date.now()
      }]);
    }
  }, [mode, messages.length]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const responseText = await generateResponse(messages, input, mode);
      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: responseText,
        timestamp: Date.now()
      };
      setMessages(prev => [...prev, aiMsg]);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVisionRequest = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: `আমাকে এর একটি দৃশ্য দেখান: ${input}`,
      timestamp: Date.now()
    };
    
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const placeholderId = (Date.now() + 1).toString();
      const responseImage = await generateVision(input, mode);
      
      const aiMsg: Message = {
        id: placeholderId,
        role: 'model',
        text: "দেখো বৎস, মহাবিশ্ব কি দেখায়...",
        image: responseImage,
        isVision: true,
        timestamp: Date.now()
      };
      setMessages(prev => [...prev, aiMsg]);

    } catch (err) {
      const errorMsg: Message = {
        id: Date.now().toString(),
        role: 'model',
        text: "কুয়াশা বড্ড বেশি। আমি এখন পরিষ্কার দেখতে পাচ্ছি না। পরে চেষ্টা করো।",
        timestamp: Date.now()
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const startNewChat = () => {
    setCurrentSessionId(null);
    setMessages([]); // Will trigger useEffect to add greeting
    setIsSidebarOpen(false);
  };

  const loadSession = (session: ChatSession) => {
    setCurrentSessionId(session.id);
    setMode(session.mode); // Restore the persona of that chat
    setMessages(session.messages);
    setIsSidebarOpen(false);
  };

  const deleteSession = (e: React.MouseEvent, sessionId: string) => {
    e.stopPropagation(); // Prevent loading the chat when clicking delete
    setSessions(prev => prev.filter(s => s.id !== sessionId));
    if (currentSessionId === sessionId) {
      startNewChat();
    }
  };

  const handleModeSwitch = (newMode: PersonaMode) => {
    if (mode === newMode) return;
    
    // If we have an active conversation, keep it in history and start fresh
    // The previous session is already saved via useEffect
    setMode(newMode);
    setCurrentSessionId(null);
    setMessages([]); 
  };

  return (
    <div className={`min-h-screen w-full transition-colors duration-700 bg-gradient-to-b ${theme.gradient} flex flex-col font-sans overflow-hidden`}>
      
      {/* Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 backdrop-blur-sm transition-opacity"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar Drawer */}
      <div className={`
        fixed top-0 left-0 h-full w-72 bg-white z-50 shadow-2xl transform transition-transform duration-300 ease-in-out flex flex-col
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className={`p-4 border-b flex items-center justify-between ${theme.secondary}`}>
          <h2 className={`font-mystic font-bold text-lg ${theme.accent}`}>পূর্ববর্তী আলাপ</h2>
          <button onClick={() => setIsSidebarOpen(false)} className="p-1 rounded-full hover:bg-black/10 transition-colors">
            <X size={20} className={theme.accent} />
          </button>
        </div>
        
        <div className="p-4">
          <button 
            onClick={startNewChat}
            className={`w-full py-3 px-4 rounded-xl flex items-center justify-center gap-2 font-bold text-white shadow-md transition-all active:scale-95 ${theme.button}`}
          >
            <Plus size={18} /> নতুন আলাপ
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {sessions.length === 0 ? (
            <div className="text-center text-slate-400 mt-10 text-sm">
              <History size={32} className="mx-auto mb-2 opacity-50" />
              <p>কোনো ইতিহাস নেই</p>
            </div>
          ) : (
            sessions.map(session => (
              <div 
                key={session.id}
                onClick={() => loadSession(session)}
                className={`
                  group p-3 rounded-xl border cursor-pointer transition-all duration-200 relative
                  ${currentSessionId === session.id 
                    ? `bg-slate-50 border-${session.mode === 'sadhu' ? 'orange' : 'emerald'}-300 ring-1 ring-${session.mode === 'sadhu' ? 'orange' : 'emerald'}-200` 
                    : 'bg-white border-slate-100 hover:border-slate-300 hover:shadow-sm'
                  }
                `}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs">{session.mode === 'sadhu' ? '🧘‍♂️' : '🤲'}</span>
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                      {new Date(session.timestamp).toLocaleDateString()}
                    </span>
                  </div>
                  <button 
                    onClick={(e) => deleteSession(e, session.id)}
                    className="opacity-0 group-hover:opacity-100 p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-all"
                    title="Delete Chat"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <h3 className="text-sm font-medium text-slate-700 line-clamp-2 leading-relaxed">
                  {session.title}
                </h3>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Header */}
      <header className={`
        fixed top-0 w-full z-20 backdrop-blur-md bg-white/30 border-b ${theme.border}
        flex items-center justify-between px-4 py-3 shadow-sm transition-all duration-500
      `}>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setIsSidebarOpen(true)}
            className={`p-2 rounded-full bg-white/50 hover:bg-white transition-colors text-slate-700 shadow-sm`}
          >
            <Menu size={20} />
          </button>
          
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-2xl ${theme.primary} text-white shadow-md animate-float`}>
              {theme.avatar}
            </div>
            <div className="hidden md:block">
              <h1 className={`text-xl font-mystic font-bold ${theme.accent} leading-none`}>{theme.title}</h1>
              <p className={`text-xs ${theme.accent} opacity-70 font-medium`}>{theme.subtitle}</p>
            </div>
          </div>
        </div>

        {/* Mode Toggle */}
        <div className="flex bg-white/50 rounded-full p-1 border border-slate-200 shadow-inner">
          <button
            onClick={() => handleModeSwitch('sadhu')}
            className={`
              px-3 py-1.5 rounded-full text-xs font-bold transition-all duration-300 flex items-center gap-1
              ${mode === 'sadhu' ? 'bg-orange-600 text-white shadow-md' : 'text-slate-500 hover:text-orange-600'}
            `}
          >
            <Sun size={12} /> সাধু
          </button>
          <button
            onClick={() => handleModeSwitch('fakir')}
            className={`
              px-3 py-1.5 rounded-full text-xs font-bold transition-all duration-300 flex items-center gap-1
              ${mode === 'fakir' ? 'bg-emerald-700 text-white shadow-md' : 'text-slate-500 hover:text-emerald-700'}
            `}
          >
            <Moon size={12} /> ফকির
          </button>
        </div>
      </header>

      {/* Main Chat Area */}
      <main className="flex-1 w-full max-w-4xl mx-auto pt-24 pb-32 px-4 overflow-y-auto scrollbar-hide">
        <div className="space-y-2">
          {messages.map((msg, idx) => (
            <ChatMessage 
              key={msg.id} 
              message={msg} 
              mode={mode} 
              isLatest={idx === messages.length - 1} 
            />
          ))}
          {isLoading && (
            <div className="flex justify-start w-full mb-6">
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full ${theme.secondary} flex items-center justify-center animate-pulse`}>
                  {theme.avatar}
                </div>
                <div className={`${theme.accent} text-sm font-medium italic opacity-70`}>
                  {mode === 'sadhu' ? 'ধ্যান করছি...' : 'অদৃশ্যের সাথে কথা বলছি...'}
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </main>

      {/* Input Area */}
      <div className="fixed bottom-0 w-full z-20 px-4 pb-6 pt-4 bg-gradient-to-t from-white via-white/90 to-transparent">
        <div className="max-w-4xl mx-auto">
          <div className={`
            relative flex items-center gap-2 p-2 rounded-2xl bg-white shadow-xl border border-slate-100
            focus-within:ring-2 focus-within:ring-offset-2 ${mode === 'sadhu' ? 'focus-within:ring-orange-200' : 'focus-within:ring-emerald-200'}
            transition-all duration-300
          `}>
            
            {/* Action Menu (Vision) */}
            <button
              onClick={handleVisionRequest}
              disabled={isLoading || !input.trim()}
              className={`
                p-3 rounded-xl transition-colors duration-200 flex-shrink-0
                ${mode === 'sadhu' ? 'text-orange-500 hover:bg-orange-50' : 'text-emerald-600 hover:bg-emerald-50'}
                disabled:opacity-50 disabled:cursor-not-allowed group relative
              `}
              title="Request a Mystical Vision (Image)"
            >
              <Sparkles size={20} />
              <span className="absolute bottom-full mb-2 left-0 w-max px-2 py-1 bg-slate-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                অলৌকিক দৃশ্য দেখুন
              </span>
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
              placeholder={mode === 'sadhu' ? "গুরুজিকে প্রশ্ন করুন..." : "ফকির বাবাকে আপনার মনের কথা বলুন..."}
              className="flex-1 bg-transparent border-none focus:ring-0 text-slate-700 placeholder:text-slate-400 font-medium py-3 px-2"
              disabled={isLoading}
            />

            <button
              onClick={handleSend}
              disabled={isLoading || !input.trim()}
              className={`
                p-3 rounded-xl shadow-md transition-all duration-200 transform active:scale-95 flex-shrink-0 text-white
                ${theme.button}
                disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none
              `}
            >
              {isLoading ? <RefreshCw size={20} className="animate-spin" /> : <Send size={20} />}
            </button>
          </div>
          
          <div className="text-center mt-3">
             <p className="text-[10px] text-slate-400 font-medium">
               শুধুমাত্র বিনোদন এবং আধ্যাত্মিক ভাবনার জন্য।
             </p>
          </div>
        </div>
      </div>

    </div>
  );
};

export default App;