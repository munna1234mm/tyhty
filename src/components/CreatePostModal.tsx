import React, { useState } from 'react';
import { 
  X, 
  Image as ImageIcon, 
  Smile, 
  BarChart2, 
  Globe, 
  Users, 
  Lock, 
  Sparkles, 
  Plus, 
  Trash2, 
  MapPin, 
  Tag 
} from 'lucide-react';
import { User, Post, Poll } from '../types';
import { triggerHaptic, fireConfetti } from '../utils/telegram';

interface CreatePostModalProps {
  currentUser: User;
  onClose: () => void;
  onSubmitPost: (newPost: Partial<Post>) => void;
}

export const CreatePostModal: React.FC<CreatePostModalProps> = ({
  currentUser,
  onClose,
  onSubmitPost,
}) => {
  const [content, setContent] = useState('');
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [showImageInput, setShowImageInput] = useState(false);
  const [feeling, setFeeling] = useState<string>('');
  const [showFeelings, setShowFeelings] = useState(false);
  const [privacy, setPrivacy] = useState<'public' | 'friends' | 'telegram_contacts'>('public');
  const [location, setLocation] = useState('');
  const [showLocationInput, setShowLocationInput] = useState(false);
  
  // Poll state
  const [showPoll, setShowPoll] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);

  const sampleFeelings = [
    { emoji: '🚀', name: 'excited' },
    { emoji: '💡', name: 'inspired' },
    { emoji: '🌴', name: 'traveling' },
    { emoji: '☕', name: 'relaxing' },
    { emoji: '💻', name: 'coding' },
    { emoji: '🔥', name: 'motivated' },
    { emoji: '✨', name: 'blessed' },
  ];

  const presetPhotos = [
    'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&auto=format&fit=crop&q=80',
  ];

  const handleAddOption = () => {
    if (pollOptions.length < 5) {
      setPollOptions([...pollOptions, '']);
    }
  };

  const handleRemoveOption = (index: number) => {
    if (pollOptions.length > 2) {
      setPollOptions(pollOptions.filter((_, i) => i !== index));
    }
  };

  const handleOptionChange = (text: string, index: number) => {
    const updated = [...pollOptions];
    updated[index] = text;
    setPollOptions(updated);
  };

  const handleAddImage = (url: string) => {
    if (url && !selectedImages.includes(url)) {
      setSelectedImages([...selectedImages, url]);
      setImageUrlInput('');
      setShowImageInput(false);
      triggerHaptic('light');
    }
  };

  const handleRemoveImage = (index: number) => {
    setSelectedImages(selectedImages.filter((_, i) => i !== index));
    triggerHaptic('light');
  };

  const handleAIAssist = () => {
    triggerHaptic('medium');
    const aiIdeas = [
      "Excited to announce our new Telegram Mini App built on TON! 🚀 Smooth UI, instant wallets, and viral referral loops. What features should we build next?",
      "Working on modern WebApp UX inside Telegram. Here are 3 lessons learned building for 900M+ global users... 💡✨",
      "Sunset views after a long sprint of development. Balance is key! 🌅☕ How is your weekend shaping up?",
    ];
    const randomIdea = aiIdeas[Math.floor(Math.random() * aiIdeas.length)];
    setContent(randomIdea);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() && selectedImages.length === 0 && !showPoll) return;

    let pollData: Poll | undefined = undefined;
    if (showPoll && pollQuestion.trim()) {
      const validOptions = pollOptions.filter((opt) => opt.trim().length > 0);
      if (validOptions.length >= 2) {
        pollData = {
          question: pollQuestion,
          options: validOptions.map((text, idx) => ({
            id: `opt_${Date.now()}_${idx}`,
            text,
            votes: 0,
            votedUserIds: [],
          })),
          totalVotes: 0,
        };
      }
    }

    const newPost: Partial<Post> = {
      author: currentUser,
      content,
      images: selectedImages.length > 0 ? selectedImages : undefined,
      feeling: feeling || undefined,
      location: location || undefined,
      privacy,
      poll: pollData,
      timestamp: 'Just now',
      likesCount: 0,
      reactionsSummary: {},
      commentsCount: 0,
      sharesCount: 0,
      starsDonated: 0,
    };

    triggerHaptic('success');
    fireConfetti();
    onSubmitPost(newPost);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-base font-bold text-white font-['Outfit']">Create Post</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 overflow-y-auto space-y-3.5 flex-1">
          
          {/* User Meta & Privacy */}
          <div className="flex items-center gap-3">
            <img
              src={currentUser.avatar}
              alt={currentUser.name}
              className="w-10 h-10 rounded-full object-cover border border-sky-400"
            />
            <div>
              <div className="flex items-center gap-1.5 font-bold text-sm text-white">
                <span>{currentUser.name}</span>
                {feeling && (
                  <span className="font-normal text-xs text-slate-300">
                    is feeling <span className="text-sky-400 font-semibold">{feeling}</span>
                  </span>
                )}
              </div>
              
              {/* Privacy Selector */}
              <div className="flex items-center gap-1 mt-0.5">
                <select
                  value={privacy}
                  onChange={(e) => setPrivacy(e.target.value as any)}
                  className="bg-slate-800 text-[11px] text-slate-300 rounded-full px-2 py-0.5 border border-slate-700 focus:outline-none focus:border-sky-500 cursor-pointer"
                >
                  <option value="public">🌍 Public (Telegram)</option>
                  <option value="friends">👥 Mutual Friends</option>
                  <option value="telegram_contacts">🔒 TG Contacts Only</option>
                </select>
              </div>
            </div>
          </div>

          {/* Post Text Area */}
          <div className="relative">
            <textarea
              rows={4}
              placeholder="What's on your mind?"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full bg-transparent text-slate-100 placeholder-slate-500 text-base focus:outline-none resize-none border-none p-0"
              autoFocus
            />

            {/* AI Magic Helper */}
            <button
              type="button"
              onClick={handleAIAssist}
              className="absolute right-0 bottom-0 text-[11px] font-bold text-sky-400 bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/30 px-2 py-1 rounded-full flex items-center gap-1 transition"
              title="Generate post idea with AI"
            >
              <Sparkles className="w-3 h-3" />
              <span>AI Inspire</span>
            </button>
          </div>

          {/* Attached Images Preview */}
          {selectedImages.length > 0 && (
            <div className="grid grid-cols-2 gap-2 pt-2">
              {selectedImages.map((img, i) => (
                <div key={i} className="relative rounded-xl overflow-hidden group h-32 bg-slate-800">
                  <img src={img} alt="attached" className="w-full h-full object-cover" />
                  <button
                    onClick={() => handleRemoveImage(i)}
                    className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/60 text-white hover:bg-rose-600 transition"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Image URL Input Drawer */}
          {showImageInput && (
            <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                <span>Add Image URL or Pick Sample</span>
                <button onClick={() => setShowImageInput(false)} className="text-slate-400 hover:text-white">
                  Cancel
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  type="url"
                  placeholder="https://images.unsplash.com/..."
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
                />
                <button
                  type="button"
                  onClick={() => handleAddImage(imageUrlInput)}
                  className="px-3 py-1.5 bg-sky-500 text-white text-xs font-bold rounded-lg hover:bg-sky-400 transition"
                >
                  Add
                </button>
              </div>
              
              {/* Presets */}
              <div className="flex gap-2 pt-1 overflow-x-auto no-scrollbar">
                {presetPhotos.map((preset, idx) => (
                  <img
                    key={idx}
                    src={preset}
                    alt="preset"
                    onClick={() => handleAddImage(preset)}
                    className="w-12 h-12 object-cover rounded-lg cursor-pointer hover:scale-105 border border-slate-700 transition shrink-0"
                  />
                ))}
              </div>
            </div>
          )}

          {/* Poll Builder Drawer */}
          {showPoll && (
            <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                <span className="flex items-center gap-1.5">
                  <BarChart2 className="w-4 h-4 text-sky-400" />
                  Interactive Telegram Poll
                </span>
                <button onClick={() => setShowPoll(false)} className="text-slate-400 hover:text-rose-400">
                  Remove Poll
                </button>
              </div>
              <input
                type="text"
                placeholder="Ask a question..."
                value={pollQuestion}
                onChange={(e) => setPollQuestion(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 font-semibold"
              />
              <div className="space-y-1.5">
                {pollOptions.map((opt, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder={`Option ${i + 1}`}
                      value={opt}
                      onChange={(e) => handleOptionChange(e.target.value, i)}
                      className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
                    />
                    {pollOptions.length > 2 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveOption(i)}
                        className="text-slate-400 hover:text-rose-400 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {pollOptions.length < 5 && (
                <button
                  type="button"
                  onClick={handleAddOption}
                  className="text-xs text-sky-400 font-bold flex items-center gap-1 hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Option
                </button>
              )}
            </div>
          )}

          {/* Location input */}
          {showLocationInput && (
            <div className="flex items-center gap-2 p-2 bg-slate-800 rounded-xl border border-slate-700">
              <MapPin className="w-4 h-4 text-rose-400" />
              <input
                type="text"
                placeholder="Where are you? (e.g. Dubai Marina, Tokyo, London)"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
              />
              <button onClick={() => setShowLocationInput(false)} className="text-slate-400 hover:text-white">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Feelings Drawer */}
          {showFeelings && (
            <div className="p-2.5 bg-slate-800 rounded-xl border border-slate-700 space-y-1.5">
              <span className="text-xs font-semibold text-slate-300">How are you feeling?</span>
              <div className="flex flex-wrap gap-1.5">
                {sampleFeelings.map((f) => (
                  <button
                    key={f.name}
                    type="button"
                    onClick={() => {
                      setFeeling(f.name);
                      setShowFeelings(false);
                      triggerHaptic('light');
                    }}
                    className={`px-2.5 py-1 rounded-full text-xs font-medium border flex items-center gap-1 transition ${
                      feeling === f.name
                        ? 'bg-sky-500 text-white border-sky-400'
                        : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                    }`}
                  >
                    <span>{f.emoji}</span>
                    <span className="capitalize">{f.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Add-to-post action bar */}
          <div className="p-2.5 rounded-xl border border-slate-800 bg-slate-800/40 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-300">Add to your post</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setShowImageInput(true);
                  triggerHaptic('selection');
                }}
                className="p-2 rounded-full hover:bg-slate-700 text-emerald-400 transition"
                title="Photo / Media"
              >
                <ImageIcon className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowFeelings(!showFeelings);
                  triggerHaptic('selection');
                }}
                className="p-2 rounded-full hover:bg-slate-700 text-amber-400 transition"
                title="Feeling / Activity"
              >
                <Smile className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowPoll(!showPoll);
                  triggerHaptic('selection');
                }}
                className="p-2 rounded-full hover:bg-slate-700 text-sky-400 transition"
                title="Poll"
              >
                <BarChart2 className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowLocationInput(!showLocationInput);
                  triggerHaptic('selection');
                }}
                className="p-2 rounded-full hover:bg-slate-700 text-rose-400 transition"
                title="Location / Check in"
              >
                <MapPin className="w-5 h-5" />
              </button>
            </div>
          </div>

        </div>

        {/* Modal Footer / Submit Button */}
        <div className="p-4 border-t border-slate-800 bg-slate-900">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!content.trim() && selectedImages.length === 0 && !showPoll}
            className={`w-full py-2.5 rounded-xl font-bold text-sm transition-all shadow-md ${
              content.trim() || selectedImages.length > 0 || showPoll
                ? 'bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 text-white hover:brightness-110'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            Post to TeleBook
          </button>
        </div>

      </div>
    </div>
  );
};
