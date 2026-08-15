import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  UploadCloud, 
  Film, 
  Check, 
  Trash2, 
  Play, 
  Copy, 
  Sparkles, 
  HardDrive, 
  Layers, 
  FileVideo, 
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  Zap,
  Globe
} from 'lucide-react';
import { User, Reel, Story, Post } from '../types';
import { triggerHaptic, fireConfetti } from '../utils/telegram';
import { 
  connectGoogleDrive, 
  uploadVideoToGoogleDrive, 
  listGoogleDriveVideos, 
  deleteGoogleDriveVideo, 
  isDriveConnected, 
  disconnectDrive,
  GoogleDriveVideo 
} from '../utils/googleDrive';

export interface StoredVideoItem {
  id: string;
  title: string;
  url: string;
  fileName: string;
  size: number;
  mimeType: string;
  uploadedAt: string;
  authorId: string;
  storageProvider: 'gdrive' | 'gcs' | 'local_cdn';
  bucket?: string;
  webViewLink?: string;
}

interface VideoStorageModalProps {
  currentUser: User;
  onClose: () => void;
  onAddReel: (reel: Reel) => void;
  onAddStory: (story: Story) => void;
  onAddPost: (post: Partial<Post>) => void;
}

export const VideoStorageModal: React.FC<VideoStorageModalProps> = ({
  currentUser,
  onClose,
  onAddReel,
  onAddStory,
  onAddPost,
}) => {
  const [selectedStorageService, setSelectedStorageService] = useState<'gdrive' | 'gcs'>('gdrive');
  const [driveConnected, setDriveConnected] = useState<boolean>(isDriveConnected());
  const [connectingDrive, setConnectingDrive] = useState<boolean>(false);
  const [driveVideos, setDriveVideos] = useState<GoogleDriveVideo[]>([]);
  const [gcsVideos, setGcsVideos] = useState<StoredVideoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [gcsStats, setGcsStats] = useState<{ count: number; totalMB: string; bucket: string; storageProvider: string }>({
    count: 0,
    totalMB: '0 MB',
    bucket: 'telebook-user-videos',
    storageProvider: 'Google Cloud Storage',
  });

  // Upload form state
  const [uploadTab, setUploadTab] = useState<'upload' | 'library'>('upload');
  const [videoTitle, setVideoTitle] = useState('');
  const [videoCaption, setVideoCaption] = useState('');
  const [publishTarget, setPublishTarget] = useState<'reels' | 'stories' | 'post'>('reels');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const presetSampleVideos = [
    {
      name: 'Bali Waves 4K (Reel Sample)',
      url: 'https://assets.mixkit.co/videos/preview/mixkit-waves-in-the-water-1164-large.mp4',
    },
    {
      name: 'Cyberpunk Tokyo Night Traffic',
      url: 'https://assets.mixkit.co/videos/preview/mixkit-aerial-view-of-city-traffic-at-night-42861-large.mp4',
    },
    {
      name: 'Developer WebApp Sprint Demo',
      url: 'https://assets.mixkit.co/videos/preview/mixkit-hands-of-a-man-working-on-a-computer-1606-large.mp4',
    },
  ];

  const fetchVideos = async () => {
    try {
      setLoading(true);
      // Fetch GCS videos
      const res = await fetch('/api/videos');
      if (res.ok) {
        const data = await res.json();
        setGcsVideos(data.videos || []);
        if (data.stats) setGcsStats(data.stats);
      }

      // Fetch Google Drive videos if connected
      if (isDriveConnected()) {
        const dFiles = await listGoogleDriveVideos();
        setDriveVideos(dFiles);
      }
    } catch (err) {
      console.warn('Fetch videos note:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVideos();
  }, []);

  const handleConnectDrive = async () => {
    setConnectingDrive(true);
    setUploadError(null);
    triggerHaptic('medium');

    try {
      await connectGoogleDrive();
      setDriveConnected(true);
      fireConfetti();
      triggerHaptic('success');
      // Fetch user's drive files
      const dFiles = await listGoogleDriveVideos();
      setDriveVideos(dFiles);
    } catch (err: any) {
      console.error('Drive connection failed:', err);
      setUploadError(err.message || 'Google Drive connection error');
      triggerHaptic('warning');
    } finally {
      setConnectingDrive(false);
    }
  };

  const handleDisconnectDrive = () => {
    triggerHaptic('light');
    disconnectDrive();
    setDriveConnected(false);
    setDriveVideos([]);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      if (!videoTitle) {
        setVideoTitle(file.name.replace(/\.[^/.]+$/, ''));
      }
      triggerHaptic('light');
    }
  };

  const handleSelectPreset = (preset: { name: string; url: string }) => {
    setSelectedFile(null);
    setPreviewUrl(preset.url);
    setVideoTitle(preset.name);
    triggerHaptic('light');
  };

  const handleUploadAndPublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!previewUrl) return;

    setUploading(true);
    setUploadError(null);
    setUploadProgress(15);
    triggerHaptic('medium');

    try {
      let uploadedVideoUrl = previewUrl;

      if (selectedStorageService === 'gdrive') {
        // Upload to Google Drive API
        if (selectedFile) {
          const driveFile = await uploadVideoToGoogleDrive(
            selectedFile,
            `${videoTitle || 'telebook_video'}.mp4`,
            (percent) => setUploadProgress(percent)
          );
          uploadedVideoUrl = driveFile.streamUrl;
        } else {
          // Preset video: fetch blob then upload to Drive
          setUploadProgress(30);
          const blobRes = await fetch(previewUrl);
          const blob = await blobRes.blob();
          const driveFile = await uploadVideoToGoogleDrive(
            blob,
            `${videoTitle || 'sample_video'}.mp4`,
            (percent) => setUploadProgress(percent)
          );
          uploadedVideoUrl = driveFile.streamUrl;
        }
      } else {
        // Upload to Google Cloud Storage
        if (selectedFile) {
          const formData = new FormData();
          formData.append('video', selectedFile);
          formData.append('title', videoTitle || 'User Video');
          formData.append('authorId', currentUser.id);

          setUploadProgress(45);
          const res = await fetch('/api/upload/video', {
            method: 'POST',
            body: formData,
          });
          setUploadProgress(85);

          if (res.ok) {
            const data = await res.json();
            if (data.video?.url) {
              uploadedVideoUrl = data.video.url;
            }
          }
        } else {
          const res = await fetch('/api/upload/video', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              videoUrl: previewUrl,
              title: videoTitle || 'User Video',
              authorId: currentUser.id,
            }),
          });
          setUploadProgress(85);
        }
      }

      setUploadProgress(100);
      fireConfetti();
      triggerHaptic('success');

      // Publish to selected target
      if (publishTarget === 'reels') {
        const newReel: Reel = {
          id: `reel_${Date.now()}`,
          author: currentUser,
          videoUrl: uploadedVideoUrl,
          thumbnailUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80',
          caption: videoCaption || videoTitle || 'New Video Reel',
          audioName: `Original Audio - ${currentUser.name}`,
          likesCount: 1,
          commentsCount: 0,
          sharesCount: 0,
          isLiked: true,
        };
        onAddReel(newReel);
      } else if (publishTarget === 'stories') {
        const newStory: Story = {
          id: `story_${Date.now()}`,
          userId: currentUser.id,
          userName: currentUser.name,
          userAvatar: currentUser.avatar,
          isPremium: currentUser.isPremium,
          mediaUrl: uploadedVideoUrl,
          mediaType: 'video',
          caption: videoCaption || videoTitle,
          timestamp: 'Just now',
          likesCount: 0,
        };
        onAddStory(newStory);
      } else {
        onAddPost({
          content: `${videoTitle ? `🎬 **${videoTitle}**\n` : ''}${videoCaption}`,
          videoUrl: uploadedVideoUrl,
        });
      }

      // Refresh storage library
      await fetchVideos();

      setTimeout(() => {
        setUploading(false);
        onClose();
      }, 900);
    } catch (err: any) {
      console.error('Upload failed:', err);
      setUploadError(err.message || 'Video upload failed. Please try again.');
      setUploading(false);
      triggerHaptic('warning');
    }
  };

  const handleDeleteVideo = async (videoId: string, isDrive: boolean) => {
    triggerHaptic('medium');
    try {
      if (isDrive) {
        await deleteGoogleDriveVideo(videoId);
        setDriveVideos(driveVideos.filter((v) => v.id !== videoId));
      } else {
        await fetch(`/api/videos/${videoId}`, { method: 'DELETE' });
        setGcsVideos(gcsVideos.filter((v) => v.id !== videoId));
      }
    } catch {
      // ignore
    }
  };

  const handleCopyVideoUrl = (url: string, id: string) => {
    navigator.clipboard?.writeText(url);
    setCopiedId(id);
    triggerHaptic('success');
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-3 backdrop-blur-md animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-sky-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
              <UploadCloud className="w-5 h-5 text-sky-400" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white font-['Outfit'] flex items-center gap-1.5">
                <span>Video Storage & Cloud Hub</span>
                <span className="text-[10px] uppercase font-bold px-2 py-0.5 bg-gradient-to-r from-emerald-500/20 to-sky-500/20 text-emerald-400 rounded-full border border-emerald-500/30">
                  Drive & GCS
                </span>
              </h2>
              <span className="text-[11px] text-slate-400">
                Store user video reels and stories in Google Drive or GCS
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Storage Service Selector Bar */}
        <div className="bg-slate-950 px-5 py-3 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                triggerHaptic('selection');
                setSelectedStorageService('gdrive');
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                selectedStorageService === 'gdrive'
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <span>📁 Google Drive</span>
              {driveConnected && <span className="w-2 h-2 rounded-full bg-emerald-400" />}
            </button>

            <button
              onClick={() => {
                triggerHaptic('selection');
                setSelectedStorageService('gcs');
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                selectedStorageService === 'gcs'
                  ? 'bg-gradient-to-r from-sky-600 to-blue-600 text-white shadow'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <span>☁️ Cloud Storage</span>
            </button>
          </div>

          {/* Drive Connection Status */}
          {selectedStorageService === 'gdrive' && (
            <div>
              {driveConnected ? (
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> Drive Connected
                  </span>
                  <button
                    onClick={handleDisconnectDrive}
                    className="text-[10px] text-slate-400 hover:text-rose-400 underline"
                  >
                    Disconnect
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleConnectDrive}
                  disabled={connectingDrive}
                  className="px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1 shadow transition"
                >
                  {connectingDrive ? (
                    <RefreshCw className="w-3 h-3 animate-spin" />
                  ) : (
                    <Zap className="w-3 h-3 fill-slate-950" />
                  )}
                  <span>Connect Google Drive</span>
                </button>
              )}
            </div>
          )}

          {selectedStorageService === 'gcs' && (
            <div className="text-[11px] text-slate-400">
              Bucket: <strong className="text-slate-200">{gcsStats.bucket}</strong>
            </div>
          )}
        </div>

        {/* Tab Selector */}
        <div className="flex px-5 pt-3 gap-2 border-b border-slate-800">
          <button
            onClick={() => {
              triggerHaptic('selection');
              setUploadTab('upload');
            }}
            className={`pb-2.5 text-xs font-bold transition flex items-center gap-1.5 border-b-2 ${
              uploadTab === 'upload'
                ? 'text-sky-400 border-sky-400'
                : 'text-slate-400 border-transparent hover:text-slate-200'
            }`}
          >
            <UploadCloud className="w-4 h-4" />
            <span>Upload Video</span>
          </button>

          <button
            onClick={() => {
              triggerHaptic('selection');
              setUploadTab('library');
              fetchVideos();
            }}
            className={`pb-2.5 text-xs font-bold transition flex items-center gap-1.5 border-b-2 ${
              uploadTab === 'library'
                ? 'text-sky-400 border-sky-400'
                : 'text-slate-400 border-transparent hover:text-slate-200'
            }`}
          >
            <Film className="w-4 h-4" />
            <span>
              {selectedStorageService === 'gdrive'
                ? `Drive Videos (${driveVideos.length})`
                : `Stored Videos (${gcsVideos.length})`}
            </span>
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          
          {uploadError && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-300 flex items-start gap-2">
              <span className="font-bold">⚠️</span>
              <span>{uploadError}</span>
            </div>
          )}

          {uploadTab === 'upload' ? (
            <form onSubmit={handleUploadAndPublish} className="space-y-3.5">
              
              {/* Google Drive Connect Prompt if not connected */}
              {selectedStorageService === 'gdrive' && !driveConnected && (
                <div className="p-4 bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-transparent border border-emerald-500/30 rounded-2xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                      <Globe className="w-4 h-4 text-emerald-400" />
                      Google Drive API Storage
                    </span>
                    <button
                      type="button"
                      onClick={handleConnectDrive}
                      disabled={connectingDrive}
                      className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow"
                    >
                      {connectingDrive ? 'Connecting...' : 'Authorize Google Drive'}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    Authorize Google Drive to upload video reels directly into your private "TeleBook Videos" folder with shareable streaming links.
                  </p>
                </div>
              )}

              {/* File Dropzone / Video Preview */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Select Video File or Preset Sample
                </label>

                {previewUrl ? (
                  <div className="relative rounded-2xl overflow-hidden bg-black border border-slate-700 h-52 flex items-center justify-center group">
                    <video
                      src={previewUrl}
                      controls
                      className="w-full h-full object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewUrl(null);
                        setSelectedFile(null);
                      }}
                      className="absolute top-2 right-2 p-1.5 rounded-full bg-black/70 text-white hover:bg-rose-600 transition"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-slate-700 hover:border-sky-500 rounded-2xl p-6 text-center cursor-pointer bg-slate-800/40 hover:bg-slate-800/80 transition flex flex-col items-center justify-center gap-2"
                  >
                    <div className="w-12 h-12 rounded-full bg-sky-500/10 text-sky-400 flex items-center justify-center">
                      <FileVideo className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-white block">
                        Click to browse or drop MP4 / WebM video
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {selectedStorageService === 'gdrive'
                          ? 'Saves directly to your Google Drive'
                          : 'Supports up to 100 MB per video'}
                      </span>
                    </div>
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>

              {/* Preset Sample Quick Pickers */}
              {!previewUrl && (
                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold text-slate-400">
                    Or select sample video:
                  </span>
                  <div className="grid grid-cols-1 gap-1.5">
                    {presetSampleVideos.map((sample, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSelectPreset(sample)}
                        className="w-full text-left p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 flex items-center justify-between"
                      >
                        <span className="truncate">{sample.name}</span>
                        <Play className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Title & Caption */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Video Title</label>
                <input
                  type="text"
                  placeholder="e.g. Sunset in Bali 🌅"
                  value={videoTitle}
                  onChange={(e) => setVideoTitle(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Caption / Hashtags</label>
                <textarea
                  rows={2}
                  placeholder="#travel #crypto #tma #telegram"
                  value={videoCaption}
                  onChange={(e) => setVideoCaption(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500 resize-none"
                />
              </div>

              {/* Target Destination */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Publish To</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'reels' as const, label: '🎬 Reels', desc: 'Vertical Feed' },
                    { id: 'stories' as const, label: '⏱️ Stories', desc: '24h Expiry' },
                    { id: 'post' as const, label: '📝 Feed Post', desc: 'Home Timeline' },
                  ].map((target) => (
                    <button
                      key={target.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic('selection');
                        setPublishTarget(target.id);
                      }}
                      className={`p-2.5 rounded-xl border text-left transition ${
                        publishTarget === target.id
                          ? 'border-sky-500 bg-sky-500/10 text-white'
                          : 'border-slate-700 bg-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <span className="text-xs font-bold block">{target.label}</span>
                      <span className="text-[10px] text-slate-400">{target.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Upload Progress */}
              {uploading && (
                <div className="space-y-1.5 pt-2">
                  <div className="flex justify-between text-xs text-sky-400 font-semibold">
                    <span>
                      {selectedStorageService === 'gdrive'
                        ? 'Uploading to Google Drive...'
                        : 'Streaming to Cloud Storage...'}
                    </span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-400 to-sky-500 transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={!previewUrl || uploading}
                className={`w-full py-3 rounded-2xl font-bold text-sm transition-all shadow-lg flex items-center justify-center gap-2 ${
                  previewUrl && !uploading
                    ? selectedStorageService === 'gdrive'
                      ? 'bg-gradient-to-r from-emerald-500 via-teal-600 to-cyan-600 text-white hover:brightness-110'
                      : 'bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 text-white hover:brightness-110'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                <UploadCloud className="w-4 h-4" />
                <span>
                  {selectedStorageService === 'gdrive'
                    ? 'Upload to Google Drive & Publish'
                    : 'Upload to Cloud Storage & Publish'}
                </span>
              </button>

            </form>
          ) : (
            <div className="space-y-3">
              {loading ? (
                <div className="py-8 text-center text-slate-400">
                  <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-sky-400" />
                  <span className="text-xs">Loading stored videos...</span>
                </div>
              ) : selectedStorageService === 'gdrive' ? (
                driveVideos.length === 0 ? (
                  <div className="py-8 text-center text-slate-400">
                    <FileVideo className="w-8 h-8 mx-auto mb-2 text-slate-600" />
                    <p className="text-sm font-semibold text-slate-300">No Google Drive videos found</p>
                    <p className="text-xs text-slate-500 mt-1">
                      {driveConnected
                        ? 'Upload a video to create your first Google Drive reel!'
                        : 'Connect Google Drive above to see your stored videos.'}
                    </p>
                  </div>
                ) : (
                  driveVideos.map((vid) => (
                    <div
                      key={vid.id}
                      className="p-3 bg-slate-800/80 border border-slate-700 rounded-2xl flex items-center justify-between gap-3"
                    >
                      <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-black shrink-0">
                        {vid.thumbnailLink ? (
                          <img src={vid.thumbnailLink} alt={vid.name} className="w-full h-full object-cover" />
                        ) : (
                          <video src={vid.streamUrl} className="w-full h-full object-cover" />
                        )}
                        <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                          <Play className="w-4 h-4 text-white fill-white" />
                        </div>
                      </div>

                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs font-bold text-white truncate">{vid.name}</h4>
                        <div className="flex items-center gap-2 text-[10px] text-emerald-400 font-semibold mt-0.5">
                          <span>{vid.size ? `${(vid.size / (1024 * 1024)).toFixed(1)} MB` : 'Google Drive'}</span>
                          <span>•</span>
                          <span className="text-teal-300">DRIVE FILE</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {vid.webViewLink && (
                          <a
                            href={vid.webViewLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-200 text-xs transition"
                            title="Open in Google Drive"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => handleCopyVideoUrl(vid.streamUrl, vid.id)}
                          className="p-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-200 text-xs transition"
                          title="Copy Direct Video Link"
                        >
                          {copiedId === vid.id ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteVideo(vid.id, true)}
                          className="p-2 rounded-xl bg-slate-700 hover:bg-rose-600 text-slate-400 hover:text-white transition"
                          title="Delete from Google Drive"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )
              ) : gcsVideos.length === 0 ? (
                <div className="py-8 text-center text-slate-400">
                  <FileVideo className="w-8 h-8 mx-auto mb-2 text-slate-600" />
                  <p className="text-sm font-semibold text-slate-300">No stored videos yet</p>
                  <p className="text-xs text-slate-500 mt-1">Upload your first video to your cloud bucket.</p>
                </div>
              ) : (
                gcsVideos.map((vid) => (
                  <div
                    key={vid.id}
                    className="p-3 bg-slate-800/80 border border-slate-700 rounded-2xl flex items-center justify-between gap-3"
                  >
                    <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-black shrink-0">
                      <video src={vid.url} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                        <Play className="w-4 h-4 text-white fill-white" />
                      </div>
                    </div>

                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs font-bold text-white truncate">{vid.title}</h4>
                      <span className="text-[10px] text-slate-400 block truncate">{vid.fileName}</span>
                      <div className="flex items-center gap-2 text-[10px] text-emerald-400 font-semibold mt-0.5">
                        <span>{(vid.size / (1024 * 1024)).toFixed(1)} MB</span>
                        <span>•</span>
                        <span className="text-slate-400 uppercase">{vid.storageProvider}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopyVideoUrl(vid.url, vid.id)}
                        className="p-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-200 text-xs transition"
                        title="Copy Video Cloud Link"
                      >
                        {copiedId === vid.id ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteVideo(vid.id, false)}
                        className="p-2 rounded-xl bg-slate-700 hover:bg-rose-600 text-slate-400 hover:text-white transition"
                        title="Delete from Storage"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
