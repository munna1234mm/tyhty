import React, { useState } from 'react';
import { 
  MessageCircle, 
  Search, 
  Sparkles, 
  Phone, 
  Video, 
  Edit3, 
  CheckCheck, 
  Mic 
} from 'lucide-react';
import { ChatThread, User } from '../types';
import { triggerHaptic } from '../utils/telegram';

interface MessengerViewProps {
  chats: ChatThread[];
  currentUser: User;
  onOpenChat: (participant: User) => void;
}

export const MessengerView: React.FC<MessengerViewProps> = ({
  chats,
  currentUser,
  onOpenChat,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredChats = chats.filter((c) =>
    c.participant.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.lastMessage.text.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="max-w-4xl mx-auto space-y-4 pb-12">
      
      {/* Top Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between shadow-md">
        <div>
          <h2 className="text-xl font-bold text-white font-['Outfit'] flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-sky-400" />
            <span>TeleMessenger</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time chat with friends and Telegram contacts
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-semibold text-emerald-400">Connected</span>
        </div>
      </div>

      {/* Online Active Friends Horizontal Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2">
        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
          Active Now ({chats.filter(c => c.isOnline).length + 3})
        </span>

        <div className="flex gap-3 overflow-x-auto no-scrollbar pt-1">
          {/* Current User */}
          <div className="flex flex-col items-center gap-1 shrink-0 cursor-pointer">
            <div className="relative">
              <img
                src={currentUser.avatar}
                alt={currentUser.name}
                className="w-12 h-12 rounded-full object-cover border-2 border-slate-700"
              />
              <span className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-slate-900" />
            </div>
            <span className="text-[10px] text-slate-300 font-semibold line-clamp-1 max-w-[54px] text-center">
              You
            </span>
          </div>

          {/* Active Contacts */}
          {chats.map((chat) => (
            <div
              key={chat.id}
              onClick={() => {
                triggerHaptic('light');
                onOpenChat(chat.participant);
              }}
              className="flex flex-col items-center gap-1 shrink-0 cursor-pointer group"
            >
              <div className="relative">
                <img
                  src={chat.participant.avatar}
                  alt={chat.participant.name}
                  className="w-12 h-12 rounded-full object-cover border-2 border-sky-500/80 group-hover:scale-105 transition"
                />
                {chat.isOnline && (
                  <span className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-slate-900" />
                )}
              </div>
              <span className="text-[10px] text-slate-300 font-semibold line-clamp-1 max-w-[54px] text-center">
                {chat.participant.name.split(' ')[0]}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          placeholder="Search conversations..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-100 placeholder-slate-400 focus:outline-none focus:border-sky-500"
        />
      </div>

      {/* Chat Threads List */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl divide-y divide-slate-800/80 overflow-hidden shadow-md">
        {filteredChats.map((chat) => (
          <div
            key={chat.id}
            onClick={() => {
              triggerHaptic('light');
              onOpenChat(chat.participant);
            }}
            className="p-3.5 flex items-center justify-between hover:bg-slate-800/60 transition cursor-pointer group"
          >
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="relative shrink-0">
                <img
                  src={chat.participant.avatar}
                  alt={chat.participant.name}
                  className="w-12 h-12 rounded-full object-cover border border-slate-700"
                />
                {chat.isOnline && (
                  <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-slate-900" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    <span className="font-bold text-sm text-white group-hover:text-sky-400 transition truncate">
                      {chat.participant.name}
                    </span>
                    {chat.participant.isPremium && (
                      <span className="text-sky-400 text-xs">★</span>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-400 shrink-0">
                    {chat.lastMessage.timestamp}
                  </span>
                </div>

                <div className="flex items-center justify-between mt-1">
                  <p className="text-xs text-slate-300 truncate pr-2">
                    {chat.lastMessage.isVoice ? (
                      <span className="flex items-center gap-1 text-sky-400 font-medium">
                        <Mic className="w-3.5 h-3.5" /> Voice message ({chat.lastMessage.voiceDuration})
                      </span>
                    ) : chat.lastMessage.starsSent ? (
                      <span className="text-amber-300 font-bold flex items-center gap-1">
                        <Sparkles className="w-3 h-3 fill-yellow-400" /> {chat.lastMessage.text}
                      </span>
                    ) : (
                      chat.lastMessage.text
                    )}
                  </p>

                  {chat.unreadCount > 0 && (
                    <span className="w-5 h-5 rounded-full bg-sky-500 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                      {chat.unreadCount}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

    </div>
  );
};
