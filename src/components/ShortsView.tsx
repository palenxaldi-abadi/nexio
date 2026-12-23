import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Disc3,
  Eye,
  EyeOff,
  Flag,
  Flame,
  Gauge,
  Heart,
  ImagePlus,
  Link2,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Music2,
  Pause,
  Pencil,
  Play,
  Plus,
  Search,
  Send,
  Settings,
  Share2,
  SlidersHorizontal,
  Trash2,
  Upload,
  User,
  UserPlus,
  Users,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AuthUser, ShortItem, UserPreferences } from '../types/nexio';
import { formatCompactCount } from '../data/mockCatalog';
import { NexioLogoMark, ShortArtwork } from './Artworks';
import { EditShortsProfileModal, ShortsProfilePayload } from './EditShortsProfileModal';

interface ShortsViewProps {
  shorts: ShortItem[];
  activeShortId: string;
  onSelectShort: (id: string) => void;
  likedShortIds: string[];
  bookmarkedShortIds: string[];
  followedHandles: string[];
  currentUser: AuthUser | null;
  preferences: UserPreferences;
  onUpdatePreferences: (next: UserPreferences) => void;
  onToggleLike: (id: string) => void;
  onToggleBookmark: (id: string) => void;
  onToggleFollow: (handle: string) => void;
  onAddComment: (shortId: string, text: string) => void;
  onViewShort?: (shortId: string) => void;
  onShareShort: (short: ShortItem) => void;
  onUploadShort: (data: {
    caption: string;
    soundTitle: string;
    hashtags: string[];
    artwork: 'cat-cute' | 'nature-id' | 'anime-art' | 'coding-tips';
    mediaFile?: File | null;
    mediaType?: 'image' | 'video';
    coverDataUrl?: string;
    durationSec?: number;
  }) => Promise<boolean> | void;
  onEditShort?: (
    shortId: string,
    data: { caption: string; soundTitle: string; hashtags: string[] }
  ) => Promise<boolean> | void;
  onDeleteShort?: (shortId: string) => Promise<boolean> | void;
  onOpenAuth?: (mode: 'login' | 'register') => void;
  onOpenAccountSettings?: () => void;
  onOpenBuyFollowers?: () => void;
  authToken?: string | null;
  onSaveShortsProfile?: (payload: ShortsProfilePayload) => Promise<{ ok: boolean; error?: string }>;
}

const PLAYBACK_SPEEDS = [0.75, 1, 1.25, 1.5, 2] as const;

function readImageAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca gambar.'));
    reader.readAsDataURL(file);
  });
}

function formatTimer(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const ShortsView: React.FC<ShortsViewProps> = ({
  shorts,
  activeShortId,
  onSelectShort,
  likedShortIds,
  bookmarkedShortIds,
  followedHandles,
  currentUser,
  preferences,
  onUpdatePreferences,
  onToggleLike,
  onToggleBookmark,
  onToggleFollow,
  onAddComment,
  onViewShort,
  onShareShort,
  onUploadShort,
  onEditShort,
  onDeleteShort,
  onOpenAuth,
  onOpenAccountSettings,
  onOpenBuyFollowers,
  authToken = null,
  onSaveShortsProfile,
}) => {
  const [feedMode, setFeedMode] = useState<'shorts' | 'trending' | 'following' | 'saved' | 'mine'>(
    'shorts'
  );
  const [isPlaying, setIsPlaying] = useState(preferences.autoPlayShorts ?? true);
  const [isMuted, setIsMuted] = useState(Boolean(preferences.defaultMutedShorts));
  const [expandedCaption, setExpandedCaption] = useState(false);
  const [commentInput, setCommentInput] = useState('');
  const [activeHashtag, setActiveHashtag] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [hiddenShortIds, setHiddenShortIds] = useState<string[]>([]);
  const [shortsAspectRatio, setShortsAspectRatio] = useState<'9:30' | '9:20' | '9:16'>(() => {
    try {
      const saved = window.localStorage.getItem('nexio_shorts_aspect');
      if (saved === '9:30' || saved === '9:20' || saved === '9:16') return saved;
    } catch {
      // ignore storage errors
    }
    return '9:30';
  });

  const handleSetAspectRatio = (ratio: '9:30' | '9:20' | '9:16') => {
    setShortsAspectRatio(ratio);
    try {
      window.localStorage.setItem('nexio_shorts_aspect', ratio);
    } catch {
      // ignore storage errors
    }
  };

  const desktopFrameClass =
    shortsAspectRatio === '9:30'
      ? 'lg:w-[300px] lg:aspect-[9/30]'
      : shortsAspectRatio === '9:20'
      ? 'lg:w-[350px] lg:aspect-[9/20]'
      : 'lg:w-[390px] lg:aspect-[9/16]';

  // Interactive modals & sheets
  const [uploadOpen, setUploadOpen] = useState(false);
  const [mobileCommentsOpen, setMobileCommentsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [myProfileOpen, setMyProfileOpen] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [myProfileTab, setMyProfileTab] = useState<'mine' | 'liked' | 'saved'>('mine');
  const [creatorProfileHandle, setCreatorProfileHandle] = useState<string | null>(null);
  const [optionsShort, setOptionsShort] = useState<ShortItem | null>(null);
  const [editTarget, setEditTarget] = useState<ShortItem | null>(null);
  const [editCaption, setEditCaption] = useState('');
  const [editSound, setEditSound] = useState('');
  const [editTags, setEditTags] = useState('');
  const [editBusy, setEditBusy] = useState(false);

  // Double-tap heart animation & player timer
  const [heartBurstId, setHeartBurstId] = useState<string | null>(null);
  const [progressSec, setProgressSec] = useState(0);
  const [localToast, setLocalToast] = useState<string | null>(null);

  // Upload form state
  const [uploadCaption, setUploadCaption] = useState('');
  const [uploadSound, setUploadSound] = useState('Original Sound - NEXIO');
  const [uploadTags, setUploadTags] = useState('#NEXIO #Shorts #FYP');
  const [uploadArt, setUploadArt] = useState<'anime-art' | 'cat-cute' | 'nature-id' | 'coding-tips'>(
    'coding-tips'
  );
  const [uploadMediaFile, setUploadMediaFile] = useState<File | null>(null);
  const [uploadMediaType, setUploadMediaType] = useState<'video' | 'image' | null>(null);
  const [uploadPreviewUrl, setUploadPreviewUrl] = useState<string | null>(null);
  const [uploadDetectedDuration, setUploadDetectedDuration] = useState<number | null>(null);
  const [uploadingShort, setUploadingShort] = useState(false);

  const [videoDurations, setVideoDurations] = useState<Record<string, number>>({});
  const [landscapeMediaIds, setLandscapeMediaIds] = useState<Record<string, boolean>>({});
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});

  const feedRef = useRef<HTMLDivElement | null>(null);

  const autoAdvance = preferences.autoAdvanceShorts ?? true;
  const playbackSpeed = preferences.shortsSpeed ?? 1;
  const cleanMode = Boolean(preferences.shortsCleanMode);
  const dataSaver = Boolean(preferences.dataSaver);

  const myHandle = useMemo(() => {
    if (!currentUser) return '@Kreator_NEXIO';
    const base = currentUser.handle || currentUser.name;
    const clean = base.replace(/^@+/, '').replace(/[^a-zA-Z0-9_]/g, '').slice(0, 24) || 'Kreator';
    return `@${clean}`;
  }, [currentUser]);

  const showShortNotice = (msg: string) => {
    setLocalToast(msg);
    window.setTimeout(() => {
      setLocalToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const myUploadedShorts = useMemo(() => {
    if (currentUser) {
      return shorts.filter(
        (s) => s.authorId === currentUser.id || s.handle.toLowerCase() === myHandle.toLowerCase()
      );
    }
    return shorts.filter((s) => s.handle === '@Kreator_NEXIO');
  }, [shorts, currentUser, myHandle]);

  const visibleShorts = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return shorts.filter((s) => {
      if (hiddenShortIds.includes(s.id)) return false;
      if (feedMode === 'trending' && !s.isTrending) return false;
      if (feedMode === 'following' && !followedHandles.includes(s.handle)) return false;
      if (feedMode === 'saved' && !bookmarkedShortIds.includes(s.id)) return false;
      if (feedMode === 'mine') {
        const isMine = currentUser
          ? s.authorId === currentUser.id || s.handle.toLowerCase() === myHandle.toLowerCase()
          : s.handle === '@Kreator_NEXIO';
        if (!isMine) return false;
      }
      if (activeHashtag && !s.hashtags.includes(activeHashtag)) return false;
      if (q) {
        const hay = `${s.caption} ${s.handle} ${s.creatorName} ${s.soundTitle} ${s.hashtags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    shorts,
    hiddenShortIds,
    feedMode,
    followedHandles,
    bookmarkedShortIds,
    currentUser,
    myHandle,
    activeHashtag,
    searchText,
  ]);

  const isCustomEmpty =
    visibleShorts.length === 0 &&
    (feedMode === 'following' ||
      feedMode === 'saved' ||
      feedMode === 'mine' ||
      activeHashtag !== null ||
      searchText.trim().length > 0);
  const listToUse = visibleShorts.length > 0 ? visibleShorts : isCustomEmpty ? [] : shorts;
  const activeIndex = Math.max(
    0,
    listToUse.findIndex((s) => s.id === activeShortId)
  );
  const activeShort = listToUse[activeIndex] ?? listToUse[0];

  const initialScrolledRef = useRef(false);

  // Align feed scroll position to activeShortId on mount
  useEffect(() => {
    if (initialScrolledRef.current) return;
    const el = feedRef.current;
    if (!el || el.clientHeight === 0) return;
    if (activeIndex > 0) {
      el.scrollTop = activeIndex * el.clientHeight;
    }
    initialScrolledRef.current = true;
  }, [activeIndex]);

  const isVideoShort = (item: ShortItem) =>
    Boolean(item.mediaUrl && (item.mediaType === 'video' || /\.(mp4|webm|mov|m4v|ogv|3gp)(\?|$)/i.test(item.mediaUrl)));
  const isPhotoShort = (item: ShortItem) =>
    Boolean(item.mediaUrl && !isVideoShort(item));

  // Sync HTML5 <video> playback with active Short, play/pause, mute, and speed
  useEffect(() => {
    Object.entries(videoRefs.current).forEach(([id, vid]) => {
      if (!vid) return;
      if (id === activeShort?.id) {
        vid.muted = isMuted;
        vid.playbackRate = playbackSpeed;
        if (isPlaying) {
          vid.play().catch(() => {
            // Autoplay with audio may be blocked by browser policy; keep silent fallback ready
          });
        } else {
          vid.pause();
        }
      } else {
        vid.pause();
        if (vid.currentTime > 0) {
          try {
            vid.currentTime = 0;
          } catch {
            // Ignore seek before metadata loaded
          }
        }
      }
    });
  }, [activeShort?.id, isPlaying, isMuted, playbackSpeed, listToUse.length]);

  // Reset playback timer whenever active video changes
  useEffect(() => {
    setProgressSec(0);
    setExpandedCaption(false);
  }, [activeShort?.id]);

  // Progress timer ONLY for starter animated artwork Shorts (real videos use native onTimeUpdate; photos have no forced timer)
  useEffect(() => {
    if (!activeShort || !isPlaying) return;
    if (isVideoShort(activeShort) || isPhotoShort(activeShort)) return;
    const duration = Math.max(5, activeShort.durationSec || 20);
    const tickMs = 200;
    const timer = window.setInterval(() => {
      setProgressSec((prev) => {
        const next = prev + (tickMs / 1000) * playbackSpeed;
        if (next >= duration) {
          return duration;
        }
        return next;
      });
    }, tickMs);
    return () => window.clearInterval(timer);
  }, [activeShort, isPlaying, playbackSpeed]);

  // Increment real views count whenever a Short becomes actively watched
  const viewedIdsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!activeShort || !onViewShort) return;
    if (viewedIdsRef.current.has(activeShort.id)) return;
    const timer = window.setTimeout(() => {
      if (!viewedIdsRef.current.has(activeShort.id)) {
        viewedIdsRef.current.add(activeShort.id);
        onViewShort(activeShort.id);
      }
    }, 800);
    return () => window.clearTimeout(timer);
  }, [activeShort?.id, onViewShort]);

  // Handle starter artwork completion & auto-advance safely outside render/state updater
  useEffect(() => {
    if (!activeShort || !isPlaying) return;
    if (isVideoShort(activeShort) || isPhotoShort(activeShort)) return;
    const duration = Math.max(5, activeShort.durationSec || 20);
    if (progressSec < duration) return;

    setProgressSec(0);
    if (autoAdvance && activeIndex < listToUse.length - 1) {
      const nextItem = listToUse[activeIndex + 1];
      if (nextItem) {
        const el = feedRef.current;
        if (el) {
          el.scrollTo({ top: (activeIndex + 1) * el.clientHeight, behavior: 'smooth' });
        }
        onSelectShort(nextItem.id);
      }
    }
  }, [progressSec, activeShort, isPlaying, autoAdvance, activeIndex, listToUse, onSelectShort]);

  const likedShortsList = useMemo(
    () => shorts.filter((s) => likedShortIds.includes(s.id)),
    [shorts, likedShortIds]
  );

  const savedShortsList = useMemo(
    () => shorts.filter((s) => bookmarkedShortIds.includes(s.id)),
    [shorts, bookmarkedShortIds]
  );

  const creatorShortsList = useMemo(() => {
    if (!creatorProfileHandle) return [];
    return shorts.filter((s) => s.handle === creatorProfileHandle);
  }, [shorts, creatorProfileHandle]);

  const handleFeedScroll = () => {
    const el = feedRef.current;
    if (!el || el.clientHeight === 0 || !activeShort) return;
    const idx = Math.round(el.scrollTop / el.clientHeight);
    const target = listToUse[idx];
    if (target && target.id !== activeShort.id) {
      onSelectShort(target.id);
    }
  };

  const scrollToShortIndex = (idx: number) => {
    if (listToUse.length === 0) return;
    const bounded = Math.max(0, Math.min(listToUse.length - 1, idx));
    const el = feedRef.current;
    if (el) {
      el.scrollTo({ top: bounded * el.clientHeight, behavior: 'smooth' });
    }
    onSelectShort(listToUse[bounded].id);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (uploadOpen || settingsOpen || myProfileOpen || creatorProfileHandle || optionsShort || editTarget) {
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        scrollToShortIndex(activeIndex + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        scrollToShortIndex(activeIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const jumpToShortFromModal = (
    short: ShortItem,
    targetMode: 'shorts' | 'mine' | 'saved' = 'shorts'
  ) => {
    setFeedMode(targetMode);
    setActiveHashtag(null);
    setSearchText('');
    setCreatorProfileHandle(null);
    setMyProfileOpen(false);
    onSelectShort(short.id);
    setIsPlaying(true);
    const targetList =
      targetMode === 'mine'
        ? myUploadedShorts
        : targetMode === 'saved'
        ? savedShortsList
        : shorts;
    window.setTimeout(() => {
      const idx = targetList.findIndex((s) => s.id === short.id);
      const el = feedRef.current;
      if (el && idx >= 0) {
        el.scrollTo({ top: idx * el.clientHeight, behavior: 'auto' });
      }
    }, 60);
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onOpenAuth?.('login');
      return;
    }
    if (!commentInput.trim() || !activeShort) return;
    onAddComment(activeShort.id, commentInput.trim());
    setCommentInput('');
  };

  const clearUploadMedia = () => {
    if (uploadPreviewUrl && uploadPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(uploadPreviewUrl);
    }
    setUploadMediaFile(null);
    setUploadMediaType(null);
    setUploadPreviewUrl(null);
    setUploadDetectedDuration(null);
  };

  const handleMediaPick = (file: File | null, forcedKind?: 'video' | 'image') => {
    if (!file) return;
    const isVid = forcedKind === 'video' || file.type.startsWith('video/');
    const isImg = forcedKind === 'image' || file.type.startsWith('image/');
    if (!isVid && !isImg) {
      showShortNotice('Pilih file video (MP4/WEBM/MOV) atau foto (JPG/PNG/WEBP/GIF).');
      return;
    }
    if (isVid && file.size > 50 * 1024 * 1024) {
      showShortNotice('Ukuran video maksimal 50 MB.');
      return;
    }
    if (isImg && file.size > 10 * 1024 * 1024) {
      showShortNotice('Ukuran foto maksimal 10 MB.');
      return;
    }
    if (uploadPreviewUrl && uploadPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(uploadPreviewUrl);
    }
    const blobUrl = URL.createObjectURL(file);
    setUploadMediaFile(file);
    setUploadMediaType(isVid ? 'video' : 'image');
    setUploadPreviewUrl(blobUrl);
    setUploadDetectedDuration(null);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadCaption.trim() || uploadingShort) return;
    const parsedTags = uploadTags
      .split(/\s+/)
      .filter(Boolean)
      .map((t) => (t.startsWith('#') ? t : `#${t}`));
    setUploadingShort(true);
    try {
      const ok = await onUploadShort({
        caption: uploadCaption.trim(),
        soundTitle:
          uploadSound.trim() ||
          (uploadMediaType === 'image' ? 'Postingan Foto - NEXIO' : 'Original Sound - NEXIO'),
        hashtags: parsedTags.length > 0 ? parsedTags : ['#NEXIO', '#Shorts'],
        artwork: uploadArt,
        mediaFile: uploadMediaFile,
        mediaType: uploadMediaType ?? undefined,
        durationSec:
          uploadMediaType === 'video'
            ? uploadDetectedDuration ?? undefined
            : uploadMediaType === 'image'
            ? 0
            : undefined,
      });
      if (ok !== false) {
        setUploadCaption('');
        clearUploadMedia();
        setUploadOpen(false);
        setFeedMode('shorts');
        setActiveHashtag(null);
        setSearchText('');
        window.setTimeout(() => {
          if (feedRef.current) feedRef.current.scrollTo({ top: 0, behavior: 'smooth' });
        }, 60);
      }
    } finally {
      setUploadingShort(false);
    }
  };

  const openEditShortModal = (item: ShortItem) => {
    setEditTarget(item);
    setEditCaption(item.caption);
    setEditSound(item.soundTitle);
    setEditTags(item.hashtags.join(' '));
    setOptionsShort(null);
  };

  const handleSaveEditShort = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget || !onEditShort || !editCaption.trim() || editBusy) return;
    const parsedTags = editTags
      .split(/\s+/)
      .filter(Boolean)
      .map((t) => (t.startsWith('#') ? t : `#${t}`));
    setEditBusy(true);
    try {
      await onEditShort(editTarget.id, {
        caption: editCaption.trim(),
        soundTitle: editSound.trim() || 'Original Sound - NEXIO',
        hashtags: parsedTags.length > 0 ? parsedTags : ['#NEXIO', '#Shorts'],
      });
      setEditTarget(null);
    } finally {
      setEditBusy(false);
    }
  };

  const handleDoubleTapVideo = (item: ShortItem) => {
    if (!likedShortIds.includes(item.id)) {
      onToggleLike(item.id);
    }
    setHeartBurstId(item.id);
    window.setTimeout(() => {
      setHeartBurstId((prev) => (prev === item.id ? null : prev));
    }, 650);
  };

  const updatePref = (patch: Partial<UserPreferences>) => {
    onUpdatePreferences({
      ...preferences,
      ...patch,
    });
  };

  const isOwnShort = (item: ShortItem) =>
    Boolean(currentUser && item.authorId && item.authorId === currentUser.id);

  const hasMobileExtraBar = Boolean(
    searchOpen || activeHashtag || searchText.trim() || dataSaver || cleanMode || feedMode === 'mine'
  );

  return (
    <div className="relative w-full h-full lg:h-auto lg:rounded-3xl bg-[#0B0C0E] text-white p-0 lg:p-6 lg:space-y-5 lg:border lg:border-white/[0.08] overflow-hidden lg:overflow-visible">
      {/* MOBILE FLOATING OVERLAY HEADER — Calm, unobstructed YouTube Shorts style */}
      <div className="lg:hidden absolute top-0 left-0 right-0 z-30 pt-2.5 px-3.5 pb-8 bg-gradient-to-b from-black/80 via-black/40 to-transparent pointer-events-none">
        <div className="pointer-events-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <NexioLogoMark className="w-6 h-6 shrink-0" />
            <span className="font-display font-bold text-base tracking-tight text-white whitespace-nowrap">
              Shorts
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((s) => !s)}
              aria-label="Cari Shorts"
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                searchOpen || searchText.trim()
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-white/95 hover:bg-white/15'
              }`}
            >
              <Search className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setMyProfileOpen(true)}
              aria-label="Profil Shorts Saya"
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                feedMode === 'mine'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-white/95 hover:bg-white/15'
              }`}
            >
              <User className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              aria-label="Upload Shorts"
              className="w-9 h-9 ml-0.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 flex items-center justify-center transition-colors shadow-md"
            >
              <Plus className="w-5 h-5 stroke-[2.5]" />
            </button>
          </div>
        </div>

        {/* Clean underline feed tabs — zero chunky pills */}
        <nav
          aria-label="Filter feed Shorts"
          className="pointer-events-auto flex items-center gap-5 mt-1 overflow-x-auto no-scrollbar"
        >
          {(
            [
              { id: 'shorts', label: 'Untuk Kamu' },
              { id: 'trending', label: 'Trending' },
              { id: 'following', label: 'Mengikuti' },
              { id: 'saved', label: 'Disimpan' },
            ] as const
          ).map(({ id, label }) => {
            const active = feedMode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setFeedMode(id);
                  if (id === 'shorts') setActiveHashtag(null);
                }}
                className={`relative py-1.5 text-[13px] whitespace-nowrap shrink-0 transition-colors ${
                  active ? 'font-bold text-white' : 'font-medium text-white/65 hover:text-white'
                }`}
              >
                {label}
                {active && (
                  <span className="absolute left-0 right-0 bottom-0 h-[2px] rounded-full bg-amber-400" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Optional Floating Search Bar on Mobile */}
        {searchOpen && (
          <div className="pointer-events-auto relative mt-2">
            <Search className="w-4 h-4 text-slate-300 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Cari kreator, musik, atau #tagar..."
              className="w-full h-10 pl-10 pr-10 rounded-full bg-black/80 backdrop-blur-md border border-white/20 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            {searchText && (
              <button
                type="button"
                onClick={() => setSearchText('')}
                aria-label="Hapus pencarian"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        {(feedMode === 'mine' || activeHashtag || searchText.trim() || dataSaver) && !searchOpen && (
          <div className="pointer-events-auto flex items-center gap-3 mt-1.5 text-xs text-white/90">
            {feedMode === 'mine' && (
              <div className="inline-flex items-center gap-2 bg-black/55 backdrop-blur-md px-3 py-1 rounded-full">
                <span className="font-semibold text-amber-300 tabular-nums">
                  Video Saya · {myUploadedShorts.length}
                </span>
                <button
                  type="button"
                  onClick={() => setMyProfileOpen(true)}
                  className="font-semibold text-white underline underline-offset-2"
                >
                  Profil
                </button>
                <button
                  type="button"
                  onClick={() => setFeedMode('shorts')}
                  aria-label="Keluar dari Video Saya"
                  className="text-white/75 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            {activeHashtag && (
              <button
                type="button"
                onClick={() => setActiveHashtag(null)}
                className="inline-flex items-center gap-1 bg-black/55 backdrop-blur-md px-2.5 py-1 rounded-full font-semibold text-amber-300"
              >
                {activeHashtag}
                <X className="w-3 h-3" />
              </button>
            )}
            {searchText.trim() && (
              <button
                type="button"
                onClick={() => setSearchText('')}
                className="inline-flex items-center gap-1 bg-black/55 backdrop-blur-md px-2.5 py-1 rounded-full text-white"
              >
                &ldquo;{searchText.trim()}&rdquo;
                <X className="w-3 h-3" />
              </button>
            )}
            {dataSaver && (
              <span className="text-[11px] font-medium text-emerald-300 drop-shadow">
                Hemat Data
              </span>
            )}
          </div>
        )}
      </div>

      {/* DESKTOP TOP BAR — Clean hairline tabs + quiet tools + 1 primary CTA */}
      <div className="hidden lg:flex items-center justify-between gap-6 border-b border-white/[0.08] pb-3">
        <nav aria-label="Filter feed Shorts" className="flex items-center gap-6 min-w-0">
          {(
            [
              { id: 'shorts', label: 'Untuk Kamu' },
              { id: 'trending', label: 'Trending' },
              { id: 'following', label: 'Mengikuti' },
              { id: 'saved', label: 'Disimpan' },
            ] as const
          ).map(({ id, label }) => {
            const active = feedMode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setFeedMode(id);
                  if (id === 'shorts') setActiveHashtag(null);
                }}
                className={`relative pb-2 -mb-[13px] text-sm whitespace-nowrap shrink-0 transition-colors ${
                  active ? 'font-bold text-white' : 'font-medium text-slate-400 hover:text-white'
                }`}
              >
                {label}
                {active && (
                  <span className="absolute left-0 right-0 bottom-0 h-[2px] rounded-full bg-amber-400" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen((s) => !s)}
            aria-label="Cari Shorts"
            className={`h-9 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              searchOpen || searchText.trim()
                ? 'bg-amber-400/15 text-amber-300'
                : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
            }`}
          >
            <Search className="w-4 h-4" />
            Cari
          </button>
          <button
            type="button"
            onClick={() => setMyProfileOpen(true)}
            className={`h-9 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              feedMode === 'mine'
                ? 'bg-amber-400/15 text-amber-300'
                : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
            }`}
          >
            <User className="w-4 h-4" />
            Profil Saya
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Pengaturan pemutar"
            className="w-9 h-9 rounded-lg text-slate-300 hover:text-white hover:bg-white/[0.06] flex items-center justify-center transition-colors shrink-0"
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="h-9 px-4 ml-1 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            Upload
          </button>
        </div>
      </div>

      {/* Desktop Expandable Search Input */}
      {searchOpen && (
        <div className="hidden lg:block">
          <div className="relative max-w-xl">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Cari kreator @handle, caption, musik, atau #tagar..."
              className="w-full h-10 pl-10 pr-10 rounded-full bg-white/[0.06] border border-white/10 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400/70"
            />
            {searchText && (
              <button
                type="button"
                onClick={() => setSearchText('')}
                aria-label="Hapus pencarian"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Desktop Active Filter Metadata Line (unboxed, clean separators) */}
      {(feedMode === 'mine' || activeHashtag || searchText.trim() || dataSaver || cleanMode) && (
        <div className="hidden lg:flex items-center justify-between gap-4 text-xs text-slate-300">
          <div className="flex flex-wrap items-center gap-2.5">
            {feedMode === 'mine' && (
              <span className="font-semibold text-amber-300 tabular-nums">
                Video Saya · {myUploadedShorts.length} konten
              </span>
            )}
            {feedMode === 'mine' && (
              <button
                type="button"
                onClick={() => setMyProfileOpen(true)}
                className="text-slate-300 hover:text-white underline underline-offset-2"
              >
                Buka Profil
              </button>
            )}
            {activeHashtag && (
              <span className="font-semibold text-amber-300">{activeHashtag}</span>
            )}
            {searchText.trim() && (
              <span>Pencarian: &ldquo;{searchText.trim()}&rdquo;</span>
            )}
            {dataSaver && <span className="text-emerald-300">Hemat Data aktif</span>}
            {cleanMode && (
              <button
                type="button"
                onClick={() => updatePref({ shortsCleanMode: false })}
                className="text-sky-300 hover:text-sky-200 underline underline-offset-2"
              >
                Mode Bersih · Tampilkan teks
              </button>
            )}
          </div>

          {(feedMode === 'mine' || activeHashtag || searchText.trim()) && (
            <button
              type="button"
              onClick={() => {
                setFeedMode('shorts');
                setActiveHashtag(null);
                setSearchText('');
              }}
              className="text-amber-400 hover:text-amber-300 font-semibold whitespace-nowrap shrink-0"
            >
              {feedMode === 'mine' && !activeHashtag && !searchText.trim()
                ? 'Semua Shorts'
                : 'Reset Filter'}
            </button>
          )}
        </div>
      )}

      <div className="w-full h-full lg:grid lg:grid-cols-12 lg:gap-7 lg:items-start">
        {/* Vertical Swipe Up/Down Video Feed (Full-screen 1-video focus on Android, swipe up/down) */}
        <div className="w-full h-full lg:col-span-5 flex items-center justify-center gap-3 relative">
          <div
            ref={feedRef}
            onScroll={handleFeedScroll}
            className={`w-full h-full ${desktopFrameClass} overflow-y-scroll snap-y snap-mandatory overscroll-y-contain touch-pan-y no-scrollbar lg:rounded-2xl bg-black lg:shadow-[0_24px_70px_-20px_rgba(0,0,0,0.85)]`}
          >
            {listToUse.length === 0 ? (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-3">
                <div className="w-14 h-14 rounded-full bg-amber-400/15 text-amber-400 flex items-center justify-center">
                  {feedMode === 'mine' ? (
                    <Video className="w-6 h-6" />
                  ) : feedMode === 'saved' ? (
                    <Bookmark className="w-6 h-6" />
                  ) : searchText.trim() || activeHashtag ? (
                    <Search className="w-6 h-6" />
                  ) : (
                    <Users className="w-6 h-6" />
                  )}
                </div>
                <p className="font-display font-bold text-base text-white">
                  {feedMode === 'mine'
                    ? 'Belum ada video atau foto yang kamu upload'
                    : feedMode === 'saved'
                    ? 'Belum ada video yang disimpan'
                    : searchText.trim() || activeHashtag
                    ? 'Video Shorts tidak ditemukan'
                    : 'Belum ada kreator yang diikuti'}
                </p>
                <p className="text-xs text-slate-400 max-w-xs">
                  {feedMode === 'mine'
                    ? 'Upload video atau foto pertamamu agar muncul di Profil Shorts Saya dan bisa diputar secara berurutan.'
                    : feedMode === 'saved'
                    ? 'Tekan ikon Simpan di video Shorts untuk menontonnya kembali di sini.'
                    : searchText.trim() || activeHashtag
                    ? 'Coba kata kunci atau tagar lain untuk melihat video Shorts.'
                    : 'Ikuti kreator favoritmu di feed Shorts agar videonya muncul di sini.'}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {feedMode === 'mine' && (
                    <button
                      type="button"
                      onClick={() => setUploadOpen(true)}
                      className="h-9 px-4 rounded-full bg-amber-400 text-slate-950 font-bold text-xs inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                      Upload Shorts Pertama
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setFeedMode('shorts');
                      setActiveHashtag(null);
                      setSearchText('');
                    }}
                    className={`h-9 px-4 rounded-full font-bold text-xs ${
                      feedMode === 'mine'
                        ? 'bg-white/10 text-white border border-white/15'
                        : 'bg-amber-400 text-slate-950'
                    }`}
                  >
                    Jelajahi Semua Shorts
                  </button>
                </div>
              </div>
            ) : (
              listToUse.map((item, itemIdx) => {
                const isLiked = likedShortIds.includes(item.id);
                const isBookmarked = bookmarkedShortIds.includes(item.id);
                const isFollowed = followedHandles.includes(item.handle);
                const isCurrent = activeShort?.id === item.id;
                const isVideo = isVideoShort(item);
                const isPhoto = isPhotoShort(item);
                const isLandscape = Boolean(landscapeMediaIds[item.id]);
                const duration = isPhoto
                  ? 0
                  : videoDurations[item.id] || item.durationSec || 20;
                const pct =
                  isCurrent && duration > 0 ? Math.min(100, (progressSec / duration) * 100) : 0;

                return (
                  <div
                    key={item.id}
                    className="relative w-full h-full snap-start snap-always shrink-0 overflow-hidden bg-slate-950"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (!isPhoto) setIsPlaying((p) => !p);
                      }}
                      onDoubleClick={() => handleDoubleTapVideo(item)}
                      aria-label={isPhoto ? 'Foto Shorts' : isPlaying ? 'Jeda video' : 'Putar video'}
                      className="absolute inset-0 w-full h-full"
                    >
                      {isVideo && item.mediaUrl ? (
                        <video
                          ref={(el) => {
                            videoRefs.current[item.id] = el;
                          }}
                          src={item.mediaUrl}
                          playsInline
                          preload="metadata"
                          loop={!autoAdvance || itemIdx === listToUse.length - 1}
                          muted={isMuted}
                          onLoadedMetadata={(e) => {
                            const v = e.currentTarget;
                            if (Number.isFinite(v.duration) && v.duration > 0) {
                              setVideoDurations((prev) =>
                                prev[item.id] === v.duration ? prev : { ...prev, [item.id]: v.duration }
                              );
                            }
                            if (v.videoWidth > 0 && v.videoHeight > 0) {
                              const land = v.videoWidth > v.videoHeight * 1.1;
                              setLandscapeMediaIds((prev) =>
                                prev[item.id] === land ? prev : { ...prev, [item.id]: land }
                              );
                            }
                          }}
                          onTimeUpdate={(e) => {
                            if (isCurrent) {
                              setProgressSec(e.currentTarget.currentTime);
                            }
                          }}
                          onEnded={() => {
                            if (!isCurrent) return;
                            if (autoAdvance && itemIdx < listToUse.length - 1) {
                              const nextItem = listToUse[itemIdx + 1];
                              if (nextItem) {
                                const el = feedRef.current;
                                if (el) {
                                  el.scrollTo({
                                    top: (itemIdx + 1) * el.clientHeight,
                                    behavior: 'smooth',
                                  });
                                }
                                onSelectShort(nextItem.id);
                              }
                            } else {
                              setProgressSec(0);
                            }
                          }}
                          className={`w-full h-full ${isLandscape ? 'object-contain bg-black' : 'object-cover'}`}
                        />
                      ) : isPhoto && item.mediaUrl ? (
                        <>
                          <img
                            src={item.mediaUrl}
                            alt=""
                            aria-hidden="true"
                            className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-35 scale-110"
                          />
                          <img
                            src={item.mediaUrl}
                            alt={item.caption}
                            className={`relative w-full h-full ${isLandscape ? 'object-contain' : 'object-cover'}`}
                            onLoad={(e) => {
                              const img = e.currentTarget;
                              if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                                const land = img.naturalWidth > img.naturalHeight * 1.15;
                                setLandscapeMediaIds((prev) =>
                                  prev[item.id] === land ? prev : { ...prev, [item.id]: land }
                                );
                              }
                            }}
                          />
                        </>
                      ) : (
                        <ShortArtwork variant={item.artwork} />
                      )}
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/25" />
                    </button>

                    {/* Double-tap heart burst animation */}
                    {heartBurstId === item.id && (
                      <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
                        <Heart className="w-24 h-24 fill-red-500 text-red-500 animate-ping opacity-90 drop-shadow-2xl" />
                      </div>
                    )}

                    {/* Top Minimal Controls — keeps top of video completely unobstructed */}
                    <div
                      className={`absolute right-3 flex items-center gap-1.5 z-10 lg:top-3 ${
                        hasMobileExtraBar ? 'top-[116px]' : 'top-[86px]'
                      }`}
                    >
                      {playbackSpeed !== 1 && (
                        <button
                          type="button"
                          onClick={() => setSettingsOpen(true)}
                          className="h-8 px-2.5 rounded-full bg-amber-400 text-slate-950 text-[11px] font-bold tabular-nums shadow"
                        >
                          {playbackSpeed}x
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setIsMuted((m) => !m)}
                        aria-label={isMuted ? 'Nyalakan suara' : 'Bisukan suara'}
                        className="w-9 h-9 rounded-full bg-black/40 backdrop-blur-sm text-white flex items-center justify-center hover:bg-black/65 transition-colors"
                      >
                        {isMuted ? (
                          <VolumeX className="w-4 h-4 text-red-300" />
                        ) : (
                          <Volume2 className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setOptionsShort(item)}
                        aria-label="Opsi video & pengaturan"
                        className="w-9 h-9 rounded-full bg-black/40 backdrop-blur-sm text-white flex items-center justify-center hover:bg-black/65 transition-colors"
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Center Pause Badge */}
                    {!isPlaying && (
                      <button
                        type="button"
                        onClick={() => setIsPlaying(true)}
                        aria-label="Putar Shorts"
                        className="absolute inset-0 flex items-center justify-center z-10"
                      >
                        <span className="w-16 h-16 rounded-full bg-black/55 backdrop-blur-sm border border-white/20 text-white flex items-center justify-center shadow-xl transition-transform hover:scale-105">
                          <Play className="w-7 h-7 fill-white ml-1" />
                        </span>
                      </button>
                    )}

                    {/* Right Vertical Action Rail — Clean 44px touch targets, consistent strokes */}
                    {!cleanMode && (
                      <div className="absolute right-2 bottom-6 z-10 flex flex-col items-center gap-3">
                        <div
                          title={`${(item.viewsCount ?? 0).toLocaleString('id-ID')} ditonton`}
                          className="min-w-[44px] flex flex-col items-center justify-center gap-0.5 text-white/95"
                        >
                          <Eye className="w-6 h-6 stroke-[1.9] drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]" />
                          <span className="text-[11px] font-semibold tabular-nums drop-shadow">
                            {item.viewsLabel}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => onToggleLike(item.id)}
                          aria-label={isLiked ? 'Batal suka' : 'Suka video'}
                          className="min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-white group"
                        >
                          <Heart
                            className={`w-7 h-7 drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)] transition-transform duration-150 group-active:scale-125 ${
                              isLiked
                                ? 'fill-red-500 text-red-500'
                                : 'text-white stroke-[1.9]'
                            }`}
                          />
                          <span className="text-[11px] font-semibold tabular-nums drop-shadow">
                            {formatCompactCount(Math.max(0, item.likes))}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setMobileCommentsOpen(true)}
                          aria-label="Buka komentar"
                          className="min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-white group"
                        >
                          <MessageCircle className="w-7 h-7 stroke-[1.9] drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)] group-active:scale-110 transition-transform" />
                          <span className="text-[11px] font-semibold tabular-nums drop-shadow">
                            {item.comments.length}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleBookmark(item.id)}
                          aria-label={isBookmarked ? 'Hapus simpanan' : 'Simpan video'}
                          className="min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-white group"
                        >
                          <Bookmark
                            className={`w-6 h-6 drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)] transition-transform group-active:scale-110 ${
                              isBookmarked
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-white stroke-[1.9]'
                            }`}
                          />
                          <span className="text-[11px] font-semibold tabular-nums drop-shadow">
                            {formatCompactCount(item.bookmarks + (isBookmarked ? 1 : 0))}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onShareShort(item)}
                          aria-label="Bagikan video"
                          className="min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-white group"
                        >
                          <Share2 className="w-6 h-6 stroke-[1.9] drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)] group-active:scale-110 transition-transform" />
                          <span className="text-[11px] font-semibold tabular-nums drop-shadow">
                            {item.shares}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setSettingsOpen(true)}
                          aria-label="Pengaturan audio & pemutar"
                          className="mt-1 w-9 h-9 rounded-full bg-black/55 border border-white/25 flex items-center justify-center hover:bg-black/75 transition-colors"
                        >
                          <Disc3
                            className={`w-4 h-4 text-white ${
                              isPlaying && !dataSaver ? 'animate-spin' : ''
                            }`}
                          />
                        </button>
                      </div>
                    )}

                    {/* Bottom Single Creator Row + Caption + Music + Unboxed Hashtags */}
                    {cleanMode ? (
                      <div className="absolute left-3.5 bottom-5 z-10">
                        <button
                          type="button"
                          onClick={() => updatePref({ shortsCleanMode: false })}
                          className="h-9 px-3.5 rounded-full bg-black/60 backdrop-blur-sm border border-white/20 text-xs font-semibold text-white inline-flex items-center gap-1.5"
                        >
                          <Eye className="w-3.5 h-3.5 text-amber-400" />
                          Tampilkan Teks
                        </button>
                      </div>
                    ) : (
                      <div className="absolute left-3.5 right-16 bottom-5 z-10 space-y-2 text-white">
                        {/* Single clean creator row (Avatar + @handle + Verified + Ikuti) */}
                        <div className="flex items-center gap-2 min-w-0">
                          <button
                            type="button"
                            onClick={() => setCreatorProfileHandle(item.handle)}
                            aria-label={`Buka profil ${item.creatorName}`}
                            className="w-9 h-9 rounded-full bg-black/80 border border-white/25 overflow-hidden flex items-center justify-center shrink-0 hover:border-amber-400 transition-colors"
                          >
                            {item.creatorAvatarUrl ? (
                              <img
                                src={item.creatorAvatarUrl}
                                alt={item.creatorName}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <NexioLogoMark className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setCreatorProfileHandle(item.handle)}
                            className="flex items-center gap-1 min-w-0 text-left hover:text-amber-300 transition-colors"
                          >
                            <span className="font-display font-bold text-sm truncate drop-shadow">
                              {item.handle}
                            </span>
                            {item.verified && (
                              <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 fill-amber-400/20 shrink-0" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleFollow(item.handle)}
                            className={`h-7 px-3 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors ${
                              isFollowed
                                ? 'bg-white/15 text-white hover:bg-white/25'
                                : 'bg-white text-slate-950 hover:bg-amber-300'
                            }`}
                          >
                            {isFollowed ? 'Mengikuti' : 'Ikuti'}
                          </button>
                        </div>

                        <div className="text-[13px] leading-snug text-white/95 drop-shadow">
                          <span className={expandedCaption ? '' : 'line-clamp-2'}>
                            {item.caption}
                          </span>
                          {item.caption.length > 72 && (
                            <button
                              type="button"
                              onClick={() => setExpandedCaption((e) => !e)}
                              className="text-white/70 font-semibold ml-1 hover:text-white"
                            >
                              {expandedCaption ? 'Tutup' : 'Selengkapnya'}
                            </button>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-3 text-[11px] text-white/75">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Music2 className="w-3 h-3 shrink-0" />
                            <span className="truncate">{item.soundTitle}</span>
                          </div>
                          <span className="tabular-nums shrink-0 text-white/65">
                            {isPhoto
                              ? 'Foto'
                              : `${isCurrent ? formatTimer(progressSec) : '00:00'} / ${formatTimer(duration)}`}
                          </span>
                        </div>

                        {item.hashtags.length > 0 && (
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px]">
                            {item.hashtags.map((tag) => (
                              <button
                                key={tag}
                                type="button"
                                onClick={() =>
                                  setActiveHashtag((prev) => (prev === tag ? null : tag))
                                }
                                className={`font-semibold whitespace-nowrap transition-colors ${
                                  activeHashtag === tag
                                    ? 'text-amber-400 underline underline-offset-2'
                                    : 'text-white/80 hover:text-amber-300'
                                }`}
                              >
                                {tag}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Interactive Bottom Progress / Seek Bar */}
                    {!isPhoto && duration > 0 && (
                      <div
                        onClick={(e) => {
                          const rect = e.currentTarget.getBoundingClientRect();
                          const ratio = Math.max(
                            0,
                            Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))
                          );
                          const targetTime = ratio * duration;
                          setProgressSec(targetTime);
                          if (isVideo && videoRefs.current[item.id]) {
                            videoRefs.current[item.id]!.currentTime = targetTime;
                          }
                        }}
                        title="Klik untuk lompat durasi"
                        className="absolute bottom-0 left-0 right-0 h-3 z-20 cursor-pointer flex items-end bg-transparent group"
                      >
                        <div className="w-full h-[3px] group-hover:h-1.5 bg-white/25 transition-all">
                          <div
                            className="h-full bg-amber-400 transition-[width] duration-150"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop Vertical Up-Down Step Buttons (cleanly beside the frame) */}
          <div className="hidden lg:flex flex-col gap-2 shrink-0">
            <button
              type="button"
              disabled={activeIndex === 0 || listToUse.length === 0}
              onClick={() => scrollToShortIndex(activeIndex - 1)}
              aria-label="Video sebelumnya"
              className="w-10 h-10 rounded-full bg-white/[0.06] text-white flex items-center justify-center disabled:opacity-25 hover:bg-amber-400 hover:text-slate-950 transition-colors"
            >
              <ChevronUp className="w-5 h-5" />
            </button>
            <button
              type="button"
              disabled={activeIndex >= listToUse.length - 1 || listToUse.length === 0}
              onClick={() => scrollToShortIndex(activeIndex + 1)}
              aria-label="Video berikutnya"
              className="w-10 h-10 rounded-full bg-white/[0.06] text-white flex items-center justify-center disabled:opacity-25 hover:bg-amber-400 hover:text-slate-950 transition-colors"
            >
              <ChevronDown className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Desktop Right Side: Single-Elevation Playlist & Comments */}
        <div className="hidden lg:block lg:col-span-7 rounded-2xl bg-[#12141A] divide-y divide-white/[0.08] overflow-hidden">
          <div className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-baseline gap-2.5 min-w-0">
                <h2 className="font-display font-bold text-base text-white truncate">
                  {feedMode === 'mine'
                    ? 'Video Saya'
                    : activeHashtag
                    ? `Shorts ${activeHashtag}`
                    : 'Daftar Shorts'}
                </h2>
                <span className="text-xs text-slate-400 tabular-nums shrink-0">
                  {listToUse.length} konten
                </span>
              </div>
              <div className="flex items-center gap-4 shrink-0">
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="text-xs font-medium text-slate-400 hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  Pemutar
                </button>
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  className="text-xs font-semibold text-amber-400 hover:text-amber-300 inline-flex items-center gap-1 whitespace-nowrap"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {isPlaying ? 'Jeda' : 'Putar'}
                </button>
              </div>
            </div>

            {listToUse.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                Belum ada konten Shorts pada filter ini.
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-3 max-h-[360px] overflow-y-auto p-1 pr-1.5">
                {listToUse.map((item, idx) => {
                  const selected = activeShort && item.id === activeShort.id;
                  const isPic = isPhotoShort(item);
                  const dur = isPic ? 0 : videoDurations[item.id] || item.durationSec || 0;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        scrollToShortIndex(idx);
                        setIsPlaying(true);
                      }}
                      className={`rounded-xl overflow-hidden text-left transition-all group ${
                        selected ? 'ring-2 ring-amber-400 ring-offset-2 ring-offset-[#12141A]' : 'opacity-85 hover:opacity-100'
                      }`}
                    >
                      <div className="aspect-[9/14] relative bg-slate-900">
                        {item.mediaUrl && isVideoShort(item) ? (
                          <video
                            src={item.mediaUrl}
                            muted
                            playsInline
                            preload="metadata"
                            className="w-full h-full object-cover"
                          />
                        ) : item.mediaUrl ? (
                          <img
                            src={item.mediaUrl}
                            alt={item.caption}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ShortArtwork variant={item.artwork} />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
                        <span className="absolute top-1.5 right-1.5 text-[10px] font-semibold text-white/90 tabular-nums drop-shadow">
                          {isPic ? 'Foto' : dur > 0 ? formatTimer(dur) : ''}
                        </span>
                        <div className="absolute bottom-2 left-2 right-2 text-white">
                          <p className="text-[11px] font-semibold text-amber-300 truncate">
                            {item.handle}
                          </p>
                          <p className="text-[11px] text-white/90 line-clamp-1">{item.caption}</p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {activeShort && (
            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-baseline gap-2">
                  <h2 className="font-display font-bold text-base text-white">Komentar</h2>
                  <span className="text-xs text-slate-400 tabular-nums">
                    {activeShort.comments.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setCreatorProfileHandle(activeShort.handle)}
                  className="text-xs text-amber-400 hover:text-amber-300 font-semibold"
                >
                  Profil {activeShort.handle}
                </button>
              </div>

              {currentUser ? (
                <form onSubmit={handleCommentSubmit} className="flex gap-2">
                  <input
                    type="text"
                    value={commentInput}
                    onChange={(e) => setCommentInput(e.target.value)}
                    placeholder="Tulis komentar..."
                    className="flex-1 h-10 px-4 rounded-full bg-white/[0.06] border border-white/10 text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400/70"
                  />
                  <button
                    type="submit"
                    className="px-4 h-10 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Kirim
                  </button>
                </form>
              ) : (
                <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3 flex items-center justify-between gap-3">
                  <p className="text-xs text-slate-300 leading-snug">
                    Hanya pemilik akun yang dapat berkomentar.
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenAuth?.('login')}
                    className="h-8 px-3.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs whitespace-nowrap shrink-0"
                  >
                    Masuk
                  </button>
                </div>
              )}

              <div className="divide-y divide-white/[0.06] max-h-60 overflow-y-auto pr-1">
                {activeShort.comments.length === 0 ? (
                  <p className="py-5 text-xs text-slate-400 text-center">
                    Belum ada komentar. Hanya pengguna yang punya akun yang dapat berkomentar.
                  </p>
                ) : (
                  activeShort.comments.map((c) => (
                    <div key={c.id} className="py-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-amber-300">@{c.author}</span>
                        <span className="text-slate-500">{c.timeAgo}</span>
                      </div>
                      <p className="text-sm text-slate-200 mt-1 leading-relaxed">{c.text}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Comment Bottom Sheet */}
      {mobileCommentsOpen && activeShort && (
        <div
          onClick={() => setMobileCommentsOpen(false)}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end lg:hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full bg-[#12141A] text-white rounded-t-3xl border-t border-white/10 px-4 pt-2 pb-4 max-h-[75vh] flex flex-col space-y-3"
          >
            <div className="w-10 h-1 rounded-full bg-white/20 mx-auto" />
            <div className="flex items-center justify-between pb-1 border-b border-white/[0.08]">
              <div className="flex items-baseline gap-2">
                <h3 className="font-display font-bold text-base">Komentar</h3>
                <span className="text-xs text-slate-400 tabular-nums">
                  {activeShort.comments.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileCommentsOpen(false)}
                aria-label="Tutup komentar"
                className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-white/[0.06]">
              {activeShort.comments.length === 0 ? (
                <p className="py-8 text-xs text-slate-400 text-center">
                  Belum ada komentar. Hanya pemilik akun yang dapat berkomentar.
                </p>
              ) : (
                activeShort.comments.map((c) => (
                  <div key={c.id} className="py-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-amber-300">@{c.author}</span>
                      <span className="text-slate-500">{c.timeAgo}</span>
                    </div>
                    <p className="text-sm text-slate-200 mt-1 leading-snug">{c.text}</p>
                  </div>
                ))
              )}
            </div>

            {currentUser ? (
              <form
                onSubmit={handleCommentSubmit}
                className="flex gap-2 pt-2.5 border-t border-white/[0.08]"
              >
                <input
                  type="text"
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  placeholder="Tulis komentar..."
                  className="flex-1 h-10 px-4 rounded-full bg-white/[0.07] border border-white/10 text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400/70"
                />
                <button
                  type="submit"
                  className="px-4 h-10 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs shrink-0"
                >
                  Kirim
                </button>
              </form>
            ) : (
              <div className="pt-2.5 border-t border-white/[0.08] flex items-center justify-between gap-3">
                <p className="text-xs text-slate-300 leading-snug">
                  Masuk akun terlebih dahulu untuk menulis komentar.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setMobileCommentsOpen(false);
                    onOpenAuth?.('login');
                  }}
                  className="h-9 px-4 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs shrink-0"
                >
                  Masuk / Daftar
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Video Player Options Bottom Sheet (...) */}
      {optionsShort && (
        <div
          onClick={() => setOptionsShort(null)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-[#12141A] text-white rounded-t-3xl sm:rounded-2xl border border-white/10 px-4 pt-2 pb-4 sm:p-5"
          >
            <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-2 sm:hidden" />
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
              <p className="font-display font-bold text-sm truncate">Opsi · {optionsShort.handle}</p>
              <button
                type="button"
                onClick={() => setOptionsShort(null)}
                aria-label="Tutup opsi"
                className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="divide-y divide-white/[0.06] mt-1">
              <button
                type="button"
                onClick={() => {
                  setCreatorProfileHandle(optionsShort.handle);
                  setOptionsShort(null);
                }}
                className="w-full h-12 px-2 hover:bg-white/[0.05] rounded-lg text-sm font-medium flex items-center gap-3 text-left transition-colors"
              >
                <User className="w-4 h-4 text-slate-300 shrink-0" />
                <span>Lihat Profil {optionsShort.handle}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onToggleBookmark(optionsShort.id);
                  setOptionsShort(null);
                }}
                className="w-full h-12 px-2 hover:bg-white/[0.05] rounded-lg text-sm font-medium flex items-center gap-3 text-left transition-colors"
              >
                <Bookmark className="w-4 h-4 text-slate-300 shrink-0" />
                <span>
                  {bookmarkedShortIds.includes(optionsShort.id)
                    ? 'Hapus dari Disimpan'
                    : 'Simpan ke Favorit'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onShareShort(optionsShort);
                  setOptionsShort(null);
                }}
                className="w-full h-12 px-2 hover:bg-white/[0.05] rounded-lg text-sm font-medium flex items-center gap-3 text-left transition-colors"
              >
                <Share2 className="w-4 h-4 text-slate-300 shrink-0" />
                <span>Salin Tautan &amp; Bagikan</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  updatePref({ shortsCleanMode: !cleanMode });
                  setOptionsShort(null);
                }}
                className="w-full h-12 px-2 hover:bg-white/[0.05] rounded-lg text-sm font-medium flex items-center gap-3 text-left transition-colors"
              >
                {cleanMode ? (
                  <Eye className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <EyeOff className="w-4 h-4 text-slate-300 shrink-0" />
                )}
                <span>{cleanMode ? 'Tampilkan Teks & Tombol' : 'Mode Bersih (Fokus Video)'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setOptionsShort(null);
                  setSettingsOpen(true);
                }}
                className="w-full h-12 px-2 hover:bg-white/[0.05] rounded-lg text-sm font-medium flex items-center gap-3 text-left transition-colors"
              >
                <Settings className="w-4 h-4 text-slate-300 shrink-0" />
                <span>Pengaturan Pemutar</span>
              </button>

              {isOwnShort(optionsShort) && onEditShort && (
                <button
                  type="button"
                  onClick={() => openEditShortModal(optionsShort)}
                  className="w-full h-12 px-2 hover:bg-amber-400/10 rounded-lg text-sm font-semibold text-amber-300 flex items-center gap-3 text-left transition-colors"
                >
                  <Pencil className="w-4 h-4 shrink-0" />
                  <span>Edit Caption &amp; Tagar</span>
                </button>
              )}

              {isOwnShort(optionsShort) && onDeleteShort ? (
                <button
                  type="button"
                  onClick={async () => {
                    const targetId = optionsShort.id;
                    setOptionsShort(null);
                    await onDeleteShort(targetId);
                  }}
                  className="w-full h-12 px-2 hover:bg-red-500/10 rounded-lg text-sm font-semibold text-red-400 flex items-center gap-3 text-left transition-colors"
                >
                  <Trash2 className="w-4 h-4 shrink-0" />
                  <span>Hapus Konten Saya</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setHiddenShortIds((prev) => [...prev, optionsShort.id]);
                    setOptionsShort(null);
                    showShortNotice('Video disembunyikan & laporan dikirim ke tim moderasi.');
                  }}
                  className="w-full h-12 px-2 hover:bg-red-500/10 rounded-lg text-sm font-medium text-red-400 flex items-center gap-3 text-left transition-colors"
                >
                  <Flag className="w-4 h-4 shrink-0" />
                  <span>Tidak Tertarik / Laporkan</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* My Shorts Profile Screen (Full-screen fit for Android phones, single smooth scroll) */}
      {myProfileOpen && (
        <div className="fixed inset-0 z-50 bg-[#0B0C0E] sm:bg-black/75 sm:backdrop-blur-sm flex items-stretch sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full h-[100dvh] sm:h-auto sm:max-h-[88vh] sm:max-w-lg rounded-none sm:rounded-3xl bg-[#0F1116] text-white border-0 sm:border sm:border-white/15 flex flex-col overflow-hidden">
            {/* Sticky Android App Bar */}
            <header className="shrink-0 h-13 px-3 sm:px-4 bg-[#0F1116]/95 border-b border-white/10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setMyProfileOpen(false)}
                  aria-label="Kembali ke Shorts"
                  className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center shrink-0"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="min-w-0">
                  <h3 className="font-display font-bold text-sm sm:text-base truncate leading-tight">
                    Profil Shorts Saya
                  </h3>
                  <p className="text-[11px] text-amber-400 font-semibold truncate leading-tight">
                    {myHandle}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setMyProfileOpen(false);
                    setUploadOpen(true);
                  }}
                  aria-label="Upload Shorts"
                  className="w-9 h-9 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMyProfileOpen(false);
                    setSettingsOpen(true);
                  }}
                  aria-label="Pengaturan Shorts"
                  className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/15 text-white flex items-center justify-center"
                >
                  <Settings className="w-4 h-4" />
                </button>
              </div>
            </header>

            {/* Single Smooth Scrollable Body (Profile Header + Sticky Tabs + Video Grid) */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain">
              {/* Compact Android-Sized Profile Info */}
              <div className="px-4 sm:px-5 pt-4 pb-3 space-y-4">
                <div className="flex items-start gap-3.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (currentUser && onSaveShortsProfile) {
                        setEditProfileOpen(true);
                      } else if (currentUser) {
                        setMyProfileOpen(false);
                        onOpenAccountSettings?.();
                      }
                    }}
                    aria-label="Ubah foto profil"
                    className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-full overflow-hidden ring-2 ring-amber-400/50 bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 font-extrabold text-2xl flex items-center justify-center shrink-0 hover:ring-amber-300 transition-all"
                  >
                    {currentUser?.avatarUrl ? (
                      <img
                        src={currentUser.avatarUrl}
                        alt={currentUser.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span>{currentUser ? currentUser.name.charAt(0).toUpperCase() : 'K'}</span>
                    )}
                  </button>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <p className="font-display font-bold text-base text-white truncate">
                        {currentUser ? currentUser.name : 'Kreator NEXIO'}
                      </p>
                      {currentUser && (
                        <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-slate-300 line-clamp-2 leading-snug">
                      {currentUser?.bio || 'Bagikan video & foto Shorts kreatif dan raih poin creator.'}
                    </p>
                    {(currentUser?.creatorCategory || currentUser?.location || currentUser?.websiteUrl) && (
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-400 pt-0.5">
                        {currentUser?.creatorCategory && (
                          <span className="text-amber-300/90 font-medium">
                            {currentUser.creatorCategory}
                          </span>
                        )}
                        {currentUser?.creatorCategory && currentUser?.location && (
                          <span aria-hidden="true">·</span>
                        )}
                        {currentUser?.location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 shrink-0" />
                            {currentUser.location}
                          </span>
                        )}
                        {currentUser?.websiteUrl &&
                          (currentUser.websiteUrl.startsWith('https://') ||
                            currentUser.websiteUrl.startsWith('http://')) && (
                            <>
                              {(currentUser?.creatorCategory || currentUser?.location) && (
                                <span aria-hidden="true">·</span>
                              )}
                              <a
                                href={currentUser.websiteUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-300 underline-offset-2 hover:underline max-w-[180px] truncate"
                              >
                                <Link2 className="w-3 h-3 shrink-0" />
                                <span className="truncate">
                                  {currentUser.websiteUrl.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                                </span>
                              </a>
                            </>
                          )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Borderless hairline-divided 4-column Stats Strip */}
                <div className="grid grid-cols-4 divide-x divide-white/10 py-1 text-center">
                  <div className="px-1">
                    <p className="font-display font-bold text-base text-amber-400 tabular-nums">
                      {formatCompactCount(currentUser?.monetization?.followersCount ?? 0)}
                    </p>
                    <p className="text-[11px] text-slate-400">Pengikut</p>
                  </div>
                  <div className="px-1">
                    <p className="font-display font-bold text-base text-white tabular-nums">
                      {myUploadedShorts.length}
                    </p>
                    <p className="text-[11px] text-slate-400">Konten</p>
                  </div>
                  <div className="px-1">
                    <p className="font-display font-bold text-base text-white tabular-nums">
                      {followedHandles.length}
                    </p>
                    <p className="text-[11px] text-slate-400">Mengikuti</p>
                  </div>
                  <div className="px-1">
                    <p className="font-display font-bold text-base text-white tabular-nums">
                      {formatCompactCount(
                        myUploadedShorts.reduce((s, item) => s + item.likes, 0)
                      )}
                    </p>
                    <p className="text-[11px] text-slate-400">Suka</p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMyProfileOpen(false);
                      setUploadOpen(true);
                    }}
                    className="h-10 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                    Upload
                  </button>
                  {currentUser ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (onSaveShortsProfile) {
                          setEditProfileOpen(true);
                        } else {
                          setMyProfileOpen(false);
                          onOpenAccountSettings?.();
                        }
                      }}
                      className="h-10 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit Profil
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setMyProfileOpen(false);
                        onOpenAuth?.('login');
                      }}
                      className="h-10 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5"
                    >
                      Masuk / Daftar
                    </button>
                  )}
                </div>

                {onOpenBuyFollowers && (
                  <button
                    type="button"
                    onClick={() => {
                      setMyProfileOpen(false);
                      onOpenBuyFollowers();
                    }}
                    className="w-full py-2 text-center text-xs font-semibold text-amber-300 hover:text-amber-200 inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <UserPlus className="w-3.5 h-3.5 shrink-0" />
                    Beli Pengikut (hanya pengikut, bukan viewer)
                  </button>
                )}
              </div>

              {/* Sticky Underline Sub-Tabs */}
              <div className="sticky top-0 z-20 bg-[#0F1116]/95 backdrop-blur-md border-b border-white/10 grid grid-cols-3">
                {(
                  [
                    { id: 'mine', label: `Video (${myUploadedShorts.length})` },
                    { id: 'liked', label: `Disukai (${likedShortsList.length})` },
                    { id: 'saved', label: `Disimpan (${savedShortsList.length})` },
                  ] as const
                ).map((tab) => {
                  const active = myProfileTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setMyProfileTab(tab.id)}
                      className={`relative h-11 text-xs transition-colors ${
                        active ? 'text-white font-bold' : 'text-slate-400 font-medium hover:text-white'
                      }`}
                    >
                      {tab.label}
                      {active && (
                        <span className="absolute bottom-0 left-6 right-6 h-[2px] rounded-full bg-amber-400" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Scrollable Grid Content */}
              <div className="p-1.5 sm:p-3 pb-10">
                {myProfileTab === 'mine' &&
                  (myUploadedShorts.length === 0 ? (
                    <div className="py-12 px-4 text-center text-xs text-slate-400 space-y-3">
                      <p>Kamu belum mengupload video atau foto Shorts.</p>
                      <button
                        type="button"
                        onClick={() => {
                          setMyProfileOpen(false);
                          setUploadOpen(true);
                        }}
                        className="h-9 px-4 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs"
                      >
                        Upload Shorts Pertama (+50 Poin)
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="px-1 flex items-center justify-between gap-2">
                        <p className="text-[11px] text-slate-400">
                          Ketuk video untuk menonton &amp; gulir semua kontenmu
                        </p>
                        <button
                          type="button"
                          onClick={() => jumpToShortFromModal(myUploadedShorts[0], 'mine')}
                          className="h-7 px-2.5 rounded-full bg-amber-400/15 border border-amber-400/35 text-amber-300 text-[10px] font-bold inline-flex items-center gap-1 shrink-0"
                        >
                          <Play className="w-3 h-3 fill-amber-300" />
                          Putar Semua
                        </button>
                      </div>

                      {/* 3-Column Scrollable Grid (Android YouTube Shorts / TikTok style) */}
                      <div className="grid grid-cols-3 gap-1 sm:gap-2">
                        {myUploadedShorts.map((item) => {
                          const isVid = isVideoShort(item);
                          const isPic = isPhotoShort(item);
                          return (
                            <div
                              key={item.id}
                              className="aspect-[9/14] relative rounded-lg sm:rounded-xl overflow-hidden bg-slate-900 border border-white/10 group"
                            >
                              <button
                                type="button"
                                onClick={() => jumpToShortFromModal(item, 'mine')}
                                className="absolute inset-0 w-full h-full text-left"
                                aria-label={`Putar ${item.caption}`}
                              >
                                {item.mediaUrl && isVid ? (
                                  <video
                                    src={item.mediaUrl}
                                    muted
                                    playsInline
                                    preload="metadata"
                                    className="w-full h-full object-cover"
                                  />
                                ) : item.mediaUrl ? (
                                  <img
                                    src={item.mediaUrl}
                                    alt={item.caption}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <ShortArtwork variant={item.artwork} />
                                )}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/25" />
                              </button>

                              {/* Top-left media badge */}
                              <span className="pointer-events-none absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/65 text-[9px] font-bold text-white tabular-nums">
                                {isPic
                                  ? 'Foto'
                                  : videoDurations[item.id] || item.durationSec
                                  ? formatTimer(videoDurations[item.id] || item.durationSec || 0)
                                  : 'Video'}
                              </span>

                              {/* Top-right Edit/Delete actions for own shorts */}
                              {isOwnShort(item) && (onEditShort || onDeleteShort) && (
                                <div className="absolute top-1 right-1 flex items-center gap-1 z-10">
                                  {onEditShort && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setMyProfileOpen(false);
                                        openEditShortModal(item);
                                      }}
                                      aria-label="Edit konten"
                                      className="w-6 h-6 rounded-full bg-black/70 hover:bg-amber-400 hover:text-slate-950 text-amber-300 flex items-center justify-center"
                                    >
                                      <Pencil className="w-3 h-3" />
                                    </button>
                                  )}
                                  {onDeleteShort && (
                                    <button
                                      type="button"
                                      onClick={() => onDeleteShort(item.id)}
                                      aria-label="Hapus konten"
                                      className="w-6 h-6 rounded-full bg-black/70 hover:bg-red-500 text-red-300 hover:text-white flex items-center justify-center"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                              )}

                              {/* Bottom views & caption */}
                              <div className="pointer-events-none absolute bottom-1.5 left-1.5 right-1.5">
                                <p className="text-[10px] font-bold text-white line-clamp-1 leading-tight">
                                  {item.caption}
                                </p>
                                <p className="text-[9px] text-amber-300 tabular-nums mt-0.5 flex items-center gap-1">
                                  <Play className="w-2.5 h-2.5 fill-amber-300 shrink-0" />
                                  {item.viewsLabel} · {formatCompactCount(item.likes)} suka
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}

                {(myProfileTab === 'liked' || myProfileTab === 'saved') &&
                  (() => {
                    const arr = myProfileTab === 'liked' ? likedShortsList : savedShortsList;
                    const mode = myProfileTab === 'saved' ? 'saved' : 'shorts';
                    if (arr.length === 0) {
                      return (
                        <div className="py-12 text-center text-xs text-slate-400">
                          {myProfileTab === 'liked'
                            ? 'Belum ada video Shorts yang disukai.'
                            : 'Belum ada video Shorts yang disimpan.'}
                        </div>
                      );
                    }
                    return (
                      <div className="grid grid-cols-3 gap-1 sm:gap-2">
                        {arr.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => jumpToShortFromModal(item, mode)}
                            className="aspect-[9/14] relative rounded-lg sm:rounded-xl overflow-hidden border border-white/10 bg-slate-900 text-left"
                          >
                            {item.mediaUrl && isVideoShort(item) ? (
                              <video
                                src={item.mediaUrl}
                                muted
                                playsInline
                                preload="metadata"
                                className="w-full h-full object-cover"
                              />
                            ) : item.mediaUrl ? (
                              <img
                                src={item.mediaUrl}
                                alt={item.caption}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <ShortArtwork variant={item.artwork} />
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
                            <div className="absolute bottom-1.5 left-1.5 right-1.5">
                              <p className="text-[10px] font-bold text-amber-300 truncate">
                                {item.handle}
                              </p>
                              <p className="text-[10px] text-white line-clamp-1">{item.caption}</p>
                            </div>
                          </button>
                        ))}
                      </div>
                    );
                  })()}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Creator Profile Modal (Klik profil kreator lain di video) */}
      {creatorProfileHandle && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#16181F] text-white border border-white/15 p-4 sm:p-5 max-h-[88vh] flex flex-col space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base">Profil Kreator</h3>
              <button
                type="button"
                onClick={() => setCreatorProfileHandle(null)}
                className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {(() => {
              const first = creatorShortsList[0];
              const isFollowed = followedHandles.includes(creatorProfileHandle);
              const totalLikes = creatorShortsList.reduce((sum, s) => sum + s.likes, 0);
              return (
                <>
                  <div className="rounded-2xl bg-black/40 border border-white/10 p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-full bg-black border-2 border-amber-400 overflow-hidden flex items-center justify-center shrink-0">
                        {first?.creatorAvatarUrl ? (
                          <img
                            src={first.creatorAvatarUrl}
                            alt={first.creatorName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <NexioLogoMark className="w-6 h-6" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <p className="font-display font-bold text-sm text-white truncate">
                            {first?.creatorName || creatorProfileHandle.replace('@', '')}
                          </p>
                          {first?.verified && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          )}
                        </div>
                        <p className="text-xs text-amber-400 font-semibold">
                          {creatorProfileHandle}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                          {creatorShortsList.length} video · {formatCompactCount(totalLikes)} suka
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleFollow(creatorProfileHandle)}
                      className={`h-9 px-3.5 rounded-xl font-bold text-xs shrink-0 transition-colors ${
                        isFollowed
                          ? 'bg-white/10 border border-white/20 text-white'
                          : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                      }`}
                    >
                      {isFollowed ? 'Mengikuti' : 'Ikuti'}
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto grid grid-cols-3 gap-2">
                    {creatorShortsList.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => jumpToShortFromModal(item)}
                        className="aspect-[9/13] relative rounded-xl overflow-hidden border border-white/10 bg-slate-900 text-left"
                      >
                        {item.mediaUrl && isVideoShort(item) ? (
                          <video
                            src={item.mediaUrl}
                            muted
                            playsInline
                            preload="metadata"
                            className="w-full h-full object-cover"
                          />
                        ) : item.mediaUrl ? (
                          <img
                            src={item.mediaUrl}
                            alt={item.caption}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ShortArtwork variant={item.artwork} />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
                        <div className="absolute bottom-1.5 left-1.5 right-1.5">
                          <p className="text-[10px] font-bold text-white line-clamp-2">
                            {item.caption}
                          </p>
                          <p className="text-[9px] text-amber-300 mt-0.5 tabular-nums">
                            ▶ {item.viewsLabel}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Shorts Settings Modal (Pengaturan Shorts) */}
      {settingsOpen && (
        <div
          onClick={() => setSettingsOpen(false)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-3xl sm:rounded-2xl bg-[#12141A] text-white border border-white/10 px-5 pt-2 pb-5 sm:p-5 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="w-10 h-1 rounded-full bg-white/20 mx-auto sm:hidden" />
            <div className="flex items-center justify-between pb-2 border-b border-white/[0.08]">
              <h3 className="font-display font-bold text-base">Pengaturan Pemutar</h3>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label="Tutup pengaturan"
                className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="divide-y divide-white/[0.07] text-xs">
              {(
                [
                  {
                    key: 'autoPlayShorts' as const,
                    label: 'Putar otomatis saat dibuka',
                    desc: 'Langsung memutar video saat tab Shorts dibuka.',
                    checked: Boolean(preferences.autoPlayShorts),
                    onChange: (val: boolean) => {
                      updatePref({ autoPlayShorts: val });
                      setIsPlaying(val);
                    },
                  },
                  {
                    key: 'autoAdvanceShorts' as const,
                    label: 'Lanjut otomatis ke berikutnya',
                    desc: 'Gulir otomatis saat durasi video selesai.',
                    checked: autoAdvance,
                    onChange: (val: boolean) => updatePref({ autoAdvanceShorts: val }),
                  },
                  {
                    key: 'defaultMutedShorts' as const,
                    label: 'Mulai tanpa suara',
                    desc: 'Bisukan pemutar secara default.',
                    checked: Boolean(preferences.defaultMutedShorts),
                    onChange: (val: boolean) => {
                      updatePref({ defaultMutedShorts: val });
                      setIsMuted(val);
                    },
                  },
                  {
                    key: 'dataSaver' as const,
                    label: 'Mode hemat data',
                    desc: 'Kurangi animasi ekstra untuk hemat kuota & baterai.',
                    checked: dataSaver,
                    onChange: (val: boolean) => updatePref({ dataSaver: val }),
                  },
                  {
                    key: 'shortsCleanMode' as const,
                    label: 'Mode bersih (fokus video)',
                    desc: 'Sembunyikan teks, tagar, dan tombol samping.',
                    checked: cleanMode,
                    onChange: (val: boolean) => updatePref({ shortsCleanMode: val }),
                  },
                ] as const
              ).map((item) => (
                <div
                  key={item.key}
                  className="py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-white">{item.label}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{item.desc}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={item.checked}
                    onClick={() => item.onChange(!item.checked)}
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                      item.checked ? 'bg-amber-400' : 'bg-white/15'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                        item.checked ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              ))}

              {/* Playback Speed Selector */}
              <div className="pt-4 pb-1 space-y-2.5">
                <div className="flex items-center gap-1.5 text-sm font-semibold text-white">
                  <Gauge className="w-4 h-4 text-amber-400" />
                  Kecepatan pemutaran
                </div>
                <div className="grid grid-cols-5 gap-1.5 p-1 rounded-xl bg-white/[0.05]">
                  {PLAYBACK_SPEEDS.map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => updatePref({ shortsSpeed: spd })}
                      className={`h-8 rounded-lg text-xs font-bold tabular-nums transition-colors ${
                        playbackSpeed === spd
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>
              </div>

              {/* Aspect Ratio Selector */}
              <div className="pt-4 pb-1 space-y-2">
                <div className="flex items-center justify-between text-sm font-semibold text-white">
                  <span>Ukuran layar video (desktop)</span>
                  <span className="text-xs font-medium text-amber-400 tabular-nums">
                    {shortsAspectRatio}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Di HP Android otomatis menyesuaikan layar penuh.
                </p>
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-white/[0.05]">
                  {(['9:30', '9:20', '9:16'] as const).map((ratio) => (
                    <button
                      key={ratio}
                      type="button"
                      onClick={() => handleSetAspectRatio(ratio)}
                      className={`h-8 rounded-lg text-xs font-bold tabular-nums transition-colors ${
                        shortsAspectRatio === ratio
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {ratio}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              {onOpenAccountSettings && (
                <button
                  type="button"
                  onClick={() => {
                    setSettingsOpen(false);
                    onOpenAccountSettings();
                  }}
                  className="h-10 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white"
                >
                  Pengaturan Akun
                </button>
              )}
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className={`h-10 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold ${
                  onOpenAccountSettings ? '' : 'col-span-2'
                }`}
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Own Short Modal */}
      {editTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEditShort}
            className="w-full max-w-md rounded-2xl bg-[#16181F] text-white border border-white/15 p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base flex items-center gap-2">
                <Pencil className="w-4 h-4 text-amber-400" />
                Edit Video Shorts Saya
              </h3>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">Caption</label>
              <textarea
                rows={3}
                required
                minLength={2}
                value={editCaption}
                onChange={(e) => setEditCaption(e.target.value)}
                className="w-full p-3 rounded-xl bg-white/10 border border-white/15 text-white text-xs focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">Audio / Sound</label>
              <input
                type="text"
                value={editSound}
                onChange={(e) => setEditSound(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-white/10 border border-white/15 text-white text-xs focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">Hashtag</label>
              <input
                type="text"
                value={editTags}
                onChange={(e) => setEditTags(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-white/10 border border-white/15 text-white text-xs focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="h-10 rounded-xl border border-white/15 text-xs font-semibold text-slate-200 hover:bg-white/5"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={editBusy}
                className="h-10 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-bold text-xs"
              >
                {editBusy ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Upload Short Modal (Video & Foto — Durasi Otomatis Tanpa Batas) */}
      {uploadOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#16181F] text-white border border-white/15 w-full max-w-md rounded-2xl p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Upload className="w-5 h-5 text-amber-400" />
                <h3 className="font-display font-bold text-lg">Upload Video / Foto Shorts</h3>
              </div>
              <button
                type="button"
                onClick={() => setUploadOpen(false)}
                aria-label="Tutup upload"
                className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-3">
              {/* Video & Photo Picker */}
              <div className="rounded-xl bg-black/40 border border-white/10 p-3 space-y-2.5">
                <span className="text-xs font-semibold text-slate-200 block">
                  Pilih Media (Video atau Foto)
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <label className="h-10 px-3 rounded-xl bg-amber-400/15 border border-amber-400/40 text-amber-300 hover:bg-amber-400/25 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer">
                    <Video className="w-4 h-4 shrink-0" />
                    Upload Video
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime,video/x-m4v,video/*"
                      onChange={(e) => {
                        handleMediaPick(e.target.files?.[0] ?? null, 'video');
                        e.currentTarget.value = '';
                      }}
                      className="hidden"
                    />
                  </label>
                  <label className="h-10 px-3 rounded-xl bg-sky-500/15 border border-sky-400/40 text-sky-300 hover:bg-sky-500/25 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer">
                    <ImagePlus className="w-4 h-4 shrink-0" />
                    Upload Foto
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={(e) => {
                        handleMediaPick(e.target.files?.[0] ?? null, 'image');
                        e.currentTarget.value = '';
                      }}
                      className="hidden"
                    />
                  </label>
                </div>

                {uploadPreviewUrl && uploadMediaType === 'video' && (
                  <div className="space-y-2">
                    <video
                      src={uploadPreviewUrl}
                      controls
                      playsInline
                      onLoadedMetadata={(e) => {
                        const d = e.currentTarget.duration;
                        if (Number.isFinite(d) && d > 0) {
                          setUploadDetectedDuration(Math.round(d));
                        }
                      }}
                      className="w-full max-h-56 rounded-xl bg-black border border-white/15 object-contain"
                    />
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-emerald-400 font-semibold tabular-nums">
                        {uploadDetectedDuration
                          ? `Durasi otomatis: ${formatTimer(uploadDetectedDuration)} (sesuai video)`
                          : 'Membaca durasi asli video...'}
                      </span>
                      <button
                        type="button"
                        onClick={clearUploadMedia}
                        className="text-red-300 hover:underline font-semibold shrink-0"
                      >
                        Hapus Video
                      </button>
                    </div>
                  </div>
                )}

                {uploadPreviewUrl && uploadMediaType === 'image' && (
                  <div className="space-y-2">
                    <img
                      src={uploadPreviewUrl}
                      alt="Preview Foto Shorts"
                      className="w-full max-h-56 rounded-xl bg-black border border-white/15 object-contain"
                    />
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-sky-300 font-semibold">
                        Foto menyesuaikan otomatis (tanpa batas durasi)
                      </span>
                      <button
                        type="button"
                        onClick={clearUploadMedia}
                        className="text-red-300 hover:underline font-semibold shrink-0"
                      >
                        Hapus Foto
                      </button>
                    </div>
                  </div>
                )}

                {!uploadPreviewUrl && (
                  <p className="text-[11px] text-slate-400 leading-snug">
                    Video mengikuti durasi asli (maks. 50 MB). Foto tampil otomatis tanpa batas
                    durasi (maks. 10 MB).
                  </p>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Caption Shorts
                </label>
                <textarea
                  rows={3}
                  required
                  value={uploadCaption}
                  onChange={(e) => setUploadCaption(e.target.value)}
                  placeholder="Tulis deskripsi singkat video atau foto Shorts kamu..."
                  className="w-full p-3 rounded-xl bg-white/10 border border-white/15 text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>

              {!uploadPreviewUrl && (
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">
                    Tema Visual (jika tanpa video/foto)
                  </label>
                  <select
                    value={uploadArt}
                    onChange={(e) =>
                      setUploadArt(
                        e.target.value as 'anime-art' | 'cat-cute' | 'nature-id' | 'coding-tips'
                      )
                    }
                    className="w-full h-10 px-3 rounded-xl bg-[#0B0C0E] border border-white/15 text-white text-xs focus:outline-none focus:ring-2 focus:ring-amber-400"
                  >
                    <option value="coding-tips">Tutorial & Tech</option>
                    <option value="anime-art">Kreator Anime</option>
                    <option value="nature-id">Alam Nusantara</option>
                    <option value="cat-cute">Hiburan Lucu</option>
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">
                    Audio / Sound
                  </label>
                  <input
                    type="text"
                    value={uploadSound}
                    onChange={(e) => setUploadSound(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-white/10 border border-white/15 text-white text-xs focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Hashtag</label>
                  <input
                    type="text"
                    value={uploadTags}
                    onChange={(e) => setUploadTags(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-white/10 border border-white/15 text-white text-xs focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={uploadingShort}
                className="w-full h-11 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-bold text-sm transition-colors"
              >
                {uploadingShort ? 'Mengunggah Shorts...' : 'Publikasikan Shorts (+50 Poin)'}
              </button>
            </form>
          </div>
        </div>
      )}

      {localToast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 bg-slate-950/95 border border-amber-400/40 text-white px-4 py-2 rounded-full text-xs font-semibold shadow-2xl whitespace-nowrap">
          {localToast}
        </div>
      )}
      {onSaveShortsProfile && (
        <EditShortsProfileModal
          open={editProfileOpen}
          user={currentUser}
          authToken={authToken}
          onClose={() => setEditProfileOpen(false)}
          onSave={onSaveShortsProfile}
        />
      )}
    </div>
  );
};
