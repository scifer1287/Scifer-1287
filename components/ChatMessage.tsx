import React from 'react';
import { Message, PersonaMode } from '../types.ts';
import { THEMES } from '../constants.ts';
import TypewriterText from './TypewriterText.tsx';
import { User, Sparkles } from 'lucide-react';

interface ChatMessageProps {
  message: Message;
  mode: PersonaMode;
  isLatest: boolean;
}

const ChatMessage: React.FC<ChatMessageProps> = ({ message, mode, isLatest }) => {
  const isUser = message.role === 'user';
  const theme = THEMES[mode];

  return (
    <div className={`flex w-full mb-6 ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`flex max-w-[85%] md:max-w-[70%] ${isUser ? 'flex-row-reverse' : 'flex-row'} items-start gap-3`}>
        
        {/* Avatar */}
        <div className={`
          flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center shadow-lg
          ${isUser ? 'bg-slate-700 text-white' : `${theme.primary} text-white`}
        `}>
          {isUser ? <User size={18} /> : <span className="text-xl">{theme.avatar}</span>}
        </div>

        {/* Message Bubble */}
        <div className={`
          relative p-4 rounded-2xl shadow-md text-sm md:text-base leading-relaxed
          ${isUser 
            ? 'bg-white text-slate-800 rounded-tr-none border border-slate-100' 
            : `${theme.secondary} ${theme.accent} rounded-tl-none border ${theme.border} font-medium`
          }
        `}>
          {message.image ? (
            <div className="space-y-3">
              <div className="relative overflow-hidden rounded-lg border-4 border-double border-opacity-50 border-current shadow-inner bg-black/5">
                <img 
                  src={message.image} 
                  alt="Mystical Vision" 
                  className="w-full h-auto object-cover animate-in fade-in duration-1000"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent pointer-events-none"></div>
              </div>
              <p className="italic text-center text-xs opacity-80">
                "শূন্য থেকে ভেসে আসা দৃশ্য..."
              </p>
            </div>
          ) : (
             isUser || !isLatest ? (
              <span className="whitespace-pre-wrap">{message.text}</span>
            ) : (
              <TypewriterText text={message.text} speed={15} />
            )
          )}
          
          {/* Timestamp or decorative footer */}
          <div className="mt-2 flex justify-end opacity-50 text-[10px] uppercase tracking-widest font-bold">
            {isUser ? 'আপনি' : mode === 'sadhu' ? 'গুরুর বাণী' : 'সুফি কালাম'}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatMessage;