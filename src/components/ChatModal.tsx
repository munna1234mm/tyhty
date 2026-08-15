import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Send, 
  Sparkles, 
  Mic, 
  Image as ImageIcon, 
  Smile, 
  Phone, 
  Video, 
  CheckCheck, 
  MoreVertical 
} from 'lucide-react';
import { User, Message } from '../types';
import { triggerHaptic, fireConfetti } from '../utils/telegram';

interface ChatModalProps {
  participant: User;
  currentUser: User;
  onClose: () => void;
  onTipStars: (amount: number, recipientName: string) => void;
}

export const ChatModal: React.FC<ChatModalProps> = ({
  participant,
  currentUser,
  onClose,
  onTipStars,
}) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'm_init_1',
      senderId: participant.id,
      receiverId: currentUser.id,
      text: `Hey Alex! How is the new Telegram Mini App coming along? 🚀`,
      timestamp: '10:45 AM',
      isRead: true,
    },
    {
      id: 'm_init_2',
      senderId: currentUser.id,
      receiverId: participant.id,
      text: 'Just finished polishing the feed, stories, and marketplace integration! Seamlessly connects with Telegram Stars.',
      timestamp: '10:47 AM',
      isRead: true,
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleSendMessage = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim()) return;

    triggerHaptic('light');

    const newMsg: Message = {
      id: `msg_${Date.now()}`,
      senderId: currentUser.id,
      receiverId: participant.id,
      text: inputText.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isRead: true,
    };

    setMessages((prev) => [...prev, newMsg]);
    setInputText('');

    // Simulate smart auto-reply
    setIsTyping(true);
    setTimeout(() => {
      setIsTyping(false);
      triggerHaptic('medium');
      const replies = [
        "That looks amazing! Love how fast and responsive the interface feels on Telegram. 🔥",
        "Just checked it out, super smooth animations! 👏",
        "Let me share this with our developer channel right now! 💎",
      ];
      const randomReply = replies[Math.floor(Math.random() * replies.length)];
      setMessages((prev) => [
        ...prev,
        {
          id: `msg_bot_${Date.now()}`,
          senderId: participant.id,
          receiverId: currentUser.id,
          text: randomReply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isRead: true,
        },
      ]);
    }, 1400);
  };

  const handleSendVoiceNote = () => {
    triggerHaptic('medium');
    const voiceMsg: Message = {
      id: `msg_voice_${Date.now()}`,
      senderId: currentUser.id,
      receiverId: participant.id,
      text: 'Voice note (0:18)',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isRead: true,
      isVoice: true,
      voiceDuration: '0:18',
    };
    setMessages((prev) => [...prev, voiceMsg]);
  };

  const handleTipStarsInChat = () => {
    triggerHaptic('heavy');
    fireConfetti();
    onTipStars(50, participant.name);

    const starMsg: Message = {
      id: `msg_star_${Date.now()}`,
      senderId: currentUser.id,
      receiverId: participant.id,
      text: '⭐ Sent 50 Telegram Stars Gift!',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isRead: true,
      starsSent: 50,
    };
    setMessages((prev) => [...prev, starMsg]);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 flex items-end sm:items-center justify-center backdrop-blur-md animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col h-[85vh] max-h-[85vh]">
        
        {/* Header */}
        <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="relative">
              <img
                src={participant.avatar}
                alt={participant.name}
                className="w-10 h-10 rounded-full object-cover border border-sky-400"
              />
              <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-slate-900" />
            </div>

            <div>
              <div className="flex items-center gap-1">
                <span className="font-bold text-sm text-white">{participant.name}</span>
                {participant.isPremium && (
                  <span className="text-sky-400 text-xs">★</span>
                )}
              </div>
              <span className="text-[10px] text-emerald-400 font-semibold block">
                Online on Telegram
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-slate-400">
            <button
              onClick={handleTipStarsInChat}
              className="p-1.5 rounded-full bg-amber-500/20 text-amber-300 border border-yellow-500/30 hover:bg-amber-500/30 transition flex items-center gap-1 px-2 text-xs font-bold"
              title="Tip 50 Stars"
            >
              <Sparkles className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400" />
              <span>50 ⭐</span>
            </button>
            <button onClick={onClose} className="p-1.5 rounded-full hover:bg-slate-800 text-slate-300">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Message Thread */}
        <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-950/50">
          {messages.map((msg) => {
            const isMe = msg.senderId === currentUser.id;

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[78%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed shadow ${
                    isMe
                      ? msg.starsSent
                        ? 'bg-gradient-to-r from-amber-600 to-yellow-600 text-white font-bold rounded-br-xs border border-yellow-400/40'
                        : 'bg-gradient-to-r from-sky-500 to-blue-600 text-white rounded-br-xs'
                      : 'bg-slate-800 border border-slate-700 text-slate-100 rounded-bl-xs'
                  }`}
                >
                  {msg.isVoice ? (
                    <div className="flex items-center gap-2 font-medium">
                      <Mic className="w-4 h-4 text-sky-200" />
                      <span>Voice Message ({msg.voiceDuration})</span>
                    </div>
                  ) : (
                    <p className="break-words whitespace-pre-wrap">{msg.text}</p>
                  )}
                </div>

                <div className="flex items-center gap-1 text-[10px] text-slate-500 mt-1 px-1">
                  <span>{msg.timestamp}</span>
                  {isMe && <CheckCheck className="w-3.5 h-3.5 text-sky-400" />}
                </div>
              </div>
            );
          })}

          {isTyping && (
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="w-2 h-2 rounded-full bg-slate-500 animate-bounce" />
              <span className="w-2 h-2 rounded-full bg-slate-500 animate-bounce delay-100" />
              <span className="w-2 h-2 rounded-full bg-slate-500 animate-bounce delay-200" />
              <span className="text-[11px] font-medium">{participant.name.split(' ')[0]} is typing...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <form onSubmit={handleSendMessage} className="p-3 bg-slate-900 border-t border-slate-800 flex items-center gap-2">
          <button
            type="button"
            onClick={handleSendVoiceNote}
            className="p-2 rounded-full bg-slate-800 text-slate-400 hover:text-sky-400 transition"
            title="Send Voice Memo"
          >
            <Mic className="w-4 h-4" />
          </button>

          <input
            type="text"
            placeholder="Type a message..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            className="flex-1 bg-slate-800 border border-slate-700 rounded-full px-4 py-2 text-xs text-slate-100 placeholder-slate-400 focus:outline-none focus:border-sky-500"
          />

          <button
            type="submit"
            disabled={!inputText.trim()}
            className={`p-2 rounded-full transition ${
              inputText.trim()
                ? 'bg-sky-500 text-white hover:bg-sky-400 shadow-md shadow-sky-500/20'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            <Send className="w-4 h-4" />
          </button>
        </form>

      </div>
    </div>
  );
};
