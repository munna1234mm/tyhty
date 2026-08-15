import React, { useState, useRef } from 'react';
import { 
  Heart, 
  MessageSquare, 
  Share2, 
  Sparkles, 
  Volume2, 
  VolumeX, 
  Play, 
  Pause, 
  Music2, 
  Plus, 
  Check,
  UploadCloud
} from 'lucide-react';
import { Reel, User } from '../types';
import { triggerHaptic, fireConfetti, shareToTelegram } from '../utils/telegram';

interface ReelsViewProps {
  reels: Reel[];
  currentUser: User;
  onOpenComments: (reelId: string) => void;
  onTipStars: (amount: number, recipientName: string) => void;
  onOpenVideoStorage?: () => void;
}

export const ReelsView: React.FC<ReelsViewProps> = ({
  reels,
  currentUser,
  onOpenComments,
  onTipStars,
  onOpenVideoStorage,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [isPlaying, setIsPlaying] = useState(true);
  const [likedReels, setLikedReels] = useState<{ [id: string]: boolean }>({
    reel_1: true,
  });
  const [followingCreators, setFollowingCreators] = useState<{ [id: string]: boolean }>({});

  const currentReel = reels[currentIndex];
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
        setIsPlaying(false);
      } else {
        videoRef.current.play();
        setIsPlaying(true);
      }
    }
  };

  const toggleLike = (reelId: string) => {
    const nextState = !likedReels[reelId];
    setLikedReels({ ...likedReels, [reelId]: nextState });
    triggerHaptic('medium');
    if (nextState) {
      fireConfetti();
    }
  };

  const toggleFollow = (creatorId: string) => {
    triggerHaptic('success');
    setFollowingCreators({
      ...followingCreators,
      [creatorId]: !followingCreators[creatorId],
    });
  };

  const handleShareReel = (reel: Reel) => {
    triggerHaptic('medium');
    shareToTelegram(
      window.location.href,
      `Watch this Reel by ${reel.author.name} on TeleBook:\n"${reel.caption}"`
    );
  };

  return (
    <div className="w-full max-w-lg mx-auto h-[calc(100vh-120px)] relative bg-black sm:rounded-3xl overflow-hidden shadow-2xl border border-slate-800 flex flex-col">
      
      {/* Video Container */}
      <div className="relative w-full h-full flex items-center justify-center bg-slate-950 select-none">
        
        <video
          ref={videoRef}
          src={currentReel.videoUrl}
          poster={currentReel.thumbnailUrl}
          autoPlay
          loop
          muted={isMuted}
          playsInline
          className="w-full h-full object-cover"
          onClick={togglePlay}
        />

        {/* Gradient overlays */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/80 pointer-events-none" />

        {/* Play/Pause indicator overlay */}
        {!isPlaying && (
          <div 
            onClick={togglePlay}
            className="absolute inset-0 flex items-center justify-center bg-black/30 cursor-pointer"
          >
            <div className="w-16 h-16 rounded-full bg-black/60 backdrop-blur-md flex items-center justify-center text-white">
              <Play className="w-8 h-8 fill-white ml-1" />
            </div>
          </div>
        )}

        {/* Top Controls: Sound, Upload & Reel selector */}
        <div className="absolute top-3 inset-x-3 flex items-center justify-between z-20">
          <div className="flex items-center gap-1.5 bg-black/40 backdrop-blur-md px-3 py-1 rounded-full border border-white/10 text-white text-xs font-bold">
            <span>Reels</span>
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
          </div>

          <div className="flex items-center gap-2">
            {onOpenVideoStorage && (
              <button
                onClick={() => {
                  triggerHaptic('medium');
                  onOpenVideoStorage();
                }}
                className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500 hover:bg-sky-400 text-white text-xs font-bold shadow-lg transition"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>Upload Reel</span>
              </button>
            )}

            <button
              onClick={() => {
                triggerHaptic('light');
                setIsMuted(!isMuted);
              }}
              className="p-2 rounded-full bg-black/40 backdrop-blur-md text-white border border-white/10 hover:bg-black/60"
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Right Action Sidebar */}
        <div className="absolute right-3 bottom-14 z-20 flex flex-col items-center gap-4 text-white">
          
          {/* Creator Avatar with Follow Button */}
          <div className="relative mb-1">
            <img
              src={currentReel.author.avatar}
              alt={currentReel.author.name}
              className="w-11 h-11 rounded-full object-cover border-2 border-sky-400 shadow-lg"
            />
            <button
              onClick={() => toggleFollow(currentReel.author.id)}
              className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shadow ${
                followingCreators[currentReel.author.id]
                  ? 'bg-emerald-500 text-white'
                  : 'bg-rose-500 text-white hover:scale-110'
              }`}
            >
              {followingCreators[currentReel.author.id] ? <Check className="w-3 h-3 stroke-[3]" /> : <Plus className="w-3 h-3 stroke-[3]" />}
            </button>
          </div>

          {/* Like */}
          <button
            onClick={() => toggleLike(currentReel.id)}
            className="flex flex-col items-center group"
          >
            <div className={`p-2.5 rounded-full backdrop-blur-md transition ${
              likedReels[currentReel.id]
                ? 'bg-rose-500 text-white scale-110'
                : 'bg-black/40 text-white hover:bg-black/60'
            }`}>
              <Heart className={`w-6 h-6 ${likedReels[currentReel.id] ? 'fill-white' : ''}`} />
            </div>
            <span className="text-[11px] font-bold drop-shadow mt-1">
              {(currentReel.likesCount + (likedReels[currentReel.id] ? 1 : 0)).toLocaleString()}
            </span>
          </button>

          {/* Comments */}
          <button
            onClick={() => {
              triggerHaptic('light');
              onOpenComments(currentReel.id);
            }}
            className="flex flex-col items-center group"
          >
            <div className="p-2.5 rounded-full bg-black/40 backdrop-blur-md hover:bg-black/60 text-white">
              <MessageSquare className="w-6 h-6" />
            </div>
            <span className="text-[11px] font-bold drop-shadow mt-1">
              {currentReel.commentsCount}
            </span>
          </button>

          {/* Tip Stars */}
          <button
            onClick={() => {
              triggerHaptic('heavy');
              onTipStars(50, currentReel.author.name);
            }}
            className="flex flex-col items-center group"
          >
            <div className="p-2.5 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-400 text-white shadow-lg animate-pulse">
              <Sparkles className="w-6 h-6 fill-yellow-200" />
            </div>
            <span className="text-[11px] font-bold text-yellow-300 drop-shadow mt-1">
              Tip Stars
            </span>
          </button>

          {/* Share */}
          <button
            onClick={() => handleShareReel(currentReel)}
            className="flex flex-col items-center group"
          >
            <div className="p-2.5 rounded-full bg-black/40 backdrop-blur-md hover:bg-black/60 text-white">
              <Share2 className="w-6 h-6" />
            </div>
            <span className="text-[11px] font-bold drop-shadow mt-1">
              {currentReel.sharesCount}
            </span>
          </button>

          {/* Spinning Music Disc */}
          <div className="w-9 h-9 rounded-full bg-slate-800 border-2 border-slate-600 flex items-center justify-center animate-spin duration-3000 mt-2">
            <Music2 className="w-4 h-4 text-sky-400" />
          </div>

        </div>

        {/* Bottom Details (Author, Caption, Music) */}
        <div className="absolute bottom-3 left-3 right-16 z-20 text-white space-y-2">
          
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm drop-shadow">{currentReel.author.name}</span>
            {currentReel.author.isPremium && (
              <span className="text-sky-400 text-xs">★</span>
            )}
            <button
              onClick={() => toggleFollow(currentReel.author.id)}
              className="text-xs font-semibold px-2 py-0.5 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-sm"
            >
              {followingCreators[currentReel.author.id] ? 'Following' : 'Follow'}
            </button>
          </div>

          <p className="text-xs text-slate-100 line-clamp-2 leading-relaxed drop-shadow">
            {currentReel.caption}
          </p>

          <div className="flex items-center gap-1.5 text-[11px] text-slate-300 font-medium">
            <Music2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <div className="overflow-hidden whitespace-nowrap">
              <span className="inline-block animate-marquee">{currentReel.audioName}</span>
            </div>
          </div>

        </div>

      </div>

      {/* Reel switcher bottom dots/buttons */}
      <div className="bg-slate-900 border-t border-slate-800 p-2 flex items-center justify-between text-xs text-slate-400 px-4">
        <button
          onClick={() => {
            if (currentIndex > 0) {
              setCurrentIndex(currentIndex - 1);
              triggerHaptic('light');
            }
          }}
          disabled={currentIndex === 0}
          className="disabled:opacity-30 hover:text-white font-bold"
        >
          ▲ Prev Reel
        </button>

        <span className="font-mono text-[11px]">
          {currentIndex + 1} / {reels.length}
        </span>

        <button
          onClick={() => {
            if (currentIndex < reels.length - 1) {
              setCurrentIndex(currentIndex + 1);
              triggerHaptic('light');
            }
          }}
          disabled={currentIndex === reels.length - 1}
          className="disabled:opacity-30 hover:text-white font-bold"
        >
          Next Reel ▼
        </button>
      </div>

    </div>
  );
};
