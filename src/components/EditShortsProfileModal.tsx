import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  Link2,
  Loader2,
  MapPin,
  Trash2,
} from 'lucide-react';
import { AuthUser } from '../types/nexio';

export const CREATOR_CATEGORIES = [
  'Edukasi',
  'Hiburan',
  'Gaming',
  'Teknologi',
  'Kuliner',
  'Lifestyle',
  'Bisnis',
  'Seni & Desain',
  'Musik',
  'Olahraga',
  'Lainnya',
] as const;

export interface ShortsProfilePayload {
  name: string;
  handle: string;
  bio: string;
  avatarUrl: string;
  creatorCategory: string;
  websiteUrl: string;
  location: string;
}

interface EditShortsProfileModalProps {
  open: boolean;
  user: AuthUser | null;
  authToken: string | null;
  onClose: () => void;
  onSave: (payload: ShortsProfilePayload) => Promise<{ ok: boolean; error?: string }>;
}

export const EditShortsProfileModal: React.FC<EditShortsProfileModalProps> = ({
  open,
  user,
  authToken,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [category, setCategory] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [location, setLocation] = useState('');

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open || !user) return;
    setName(user.name || '');
    const initialHandle =
      user.handle ||
      user.name.replace(/[^a-zA-Z0-9_]/g, '').slice(0, 24);
    setHandle(initialHandle);
    setBio(user.bio || '');
    setAvatarUrl(user.avatarUrl || '');
    setCategory(user.creatorCategory || '');
    setWebsiteUrl(user.websiteUrl || '');
    setLocation(user.location || '');
    setErrorMsg(null);
  }, [open, user]);

  if (!open || !user) return null;

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type.toLowerCase())) {
      setErrorMsg('Format foto harus JPG, PNG, WEBP, atau GIF.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Ukuran foto profil maksimal 5 MB.');
      return;
    }
    if (!authToken) {
      setErrorMsg('Silakan masuk terlebih dahulu untuk mengganti foto.');
      return;
    }

    setErrorMsg(null);
    setUploadingPhoto(true);
    try {
      const res = await fetch('/api/account/avatar', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${authToken}`,
          'Content-Type': file.type || 'image/jpeg',
        },
        body: file,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(json.error || 'Gagal mengunggah foto profil.');
        return;
      }
      if (typeof json.avatarUrl === 'string' && json.avatarUrl) {
        setAvatarUrl(json.avatarUrl);
      }
    } catch {
      setErrorMsg('Koneksi gagal saat mengunggah foto.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setErrorMsg('Nama tampilan minimal 2 karakter.');
      return;
    }
    const cleanHandle = handle.trim().replace(/^@+/, '').replace(/[^a-zA-Z0-9_]/g, '').slice(0, 24);
    if (cleanHandle.length > 0 && cleanHandle.length < 3) {
      setErrorMsg('Username (@handle) minimal 3 karakter huruf, angka, atau garis bawah.');
      return;
    }

    setSaving(true);
    try {
      const res = await onSave({
        name: trimmedName,
        handle: cleanHandle,
        bio: bio.trim(),
        avatarUrl,
        creatorCategory: category,
        websiteUrl: websiteUrl.trim(),
        location: location.trim(),
      });
      if (!res.ok) {
        setErrorMsg(res.error || 'Gagal menyimpan perubahan profil.');
        return;
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const cleanPreviewHandle =
    handle.trim().replace(/^@+/, '').replace(/[^a-zA-Z0-9_]/g, '').slice(0, 24) || 'Kreator';

  return (
    <div className="fixed inset-0 z-[60] bg-[#0B0C0E] sm:bg-black/80 sm:backdrop-blur-sm flex items-stretch sm:items-center justify-center p-0 sm:p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full h-[100dvh] sm:h-auto sm:max-h-[90vh] sm:max-w-md rounded-none sm:rounded-3xl bg-[#0F1116] text-white border-0 sm:border sm:border-white/15 flex flex-col overflow-hidden"
      >
        {/* Sticky App Bar */}
        <header className="shrink-0 h-14 px-3 sm:px-4 bg-[#0F1116]/95 border-b border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="Batal edit profil"
              className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center shrink-0 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h3 className="font-display font-bold text-sm sm:text-base truncate">
              Edit Profil Shorts
            </h3>
          </div>

          <button
            type="submit"
            disabled={saving || uploadingPhoto}
            className="h-9 px-4 rounded-full bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 shrink-0 transition-colors"
          >
            {saving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
            )}
            <span>{saving ? 'Menyimpan...' : 'Simpan'}</span>
          </button>
        </header>

        {/* Scrollable Form Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain p-5 space-y-5">
          {errorMsg && (
            <div className="rounded-xl bg-rose-500/15 border border-rose-500/35 px-3.5 py-2.5 text-xs text-rose-200">
              {errorMsg}
            </div>
          )}

          {/* Profile Photo Picker */}
          <div className="flex flex-col items-center gap-3 pb-2 border-b border-white/10">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handlePhotoChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingPhoto}
              aria-label="Ganti foto profil"
              className="relative group w-24 h-24 rounded-full overflow-hidden ring-2 ring-amber-400/50 bg-gradient-to-br from-amber-300 to-amber-500 flex items-center justify-center shrink-0"
            >
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt="Preview foto profil"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-display font-extrabold text-3xl text-slate-950">
                  {(name || user.name || 'K').charAt(0).toUpperCase()}
                </span>
              )}
              <span className="absolute inset-0 bg-black/45 flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                {uploadingPhoto ? (
                  <Loader2 className="w-6 h-6 text-white animate-spin" />
                ) : (
                  <Camera className="w-6 h-6 text-white" />
                )}
              </span>
            </button>

            <div className="flex items-center gap-4 text-xs">
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => fileInputRef.current?.click()}
                className="font-semibold text-amber-400 hover:text-amber-300 transition-colors"
              >
                {uploadingPhoto ? 'Mengunggah foto...' : 'Ganti Foto'}
              </button>
              {avatarUrl && !uploadingPhoto && (
                <button
                  type="button"
                  onClick={() => setAvatarUrl('')}
                  className="font-medium text-rose-400 hover:text-rose-300 inline-flex items-center gap-1 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Hapus Foto
                </button>
              )}
            </div>
            <p className="text-[11px] text-slate-500">JPG, PNG, WEBP, atau GIF · Maks. 5 MB</p>
          </div>

          {/* Display Name */}
          <div className="space-y-1.5">
            <label htmlFor="sp-name" className="block text-xs font-semibold text-slate-300">
              Nama Tampilan
            </label>
            <input
              id="sp-name"
              type="text"
              required
              minLength={2}
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama channel atau nama kamu"
              className="w-full h-11 px-3.5 rounded-xl bg-white/[0.06] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>

          {/* Handle / Username */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="sp-handle" className="font-semibold text-slate-300">
                Username (@handle)
              </label>
              <span className="text-amber-400 font-medium text-[11px]">
                @{cleanPreviewHandle}
              </span>
            </div>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-semibold text-sm">
                @
              </span>
              <input
                id="sp-handle"
                type="text"
                maxLength={24}
                value={handle}
                onChange={(e) =>
                  setHandle(e.target.value.replace(/^@+/, '').replace(/[^a-zA-Z0-9_]/g, ''))
                }
                placeholder="namakreator"
                className="w-full h-11 pl-8 pr-3.5 rounded-xl bg-white/[0.06] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
            <p className="text-[11px] text-slate-500">
              Hanya huruf, angka, dan garis bawah (_). Dipakai di semua video Shorts kamu.
            </p>
          </div>

          {/* Bio */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="sp-bio" className="font-semibold text-slate-300">
                Bio Channel
              </label>
              <span className="text-[11px] text-slate-500 tabular-nums">{bio.length}/160</span>
            </div>
            <textarea
              id="sp-bio"
              rows={3}
              maxLength={160}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Ceritakan singkat tentang konten Shorts kamu..."
              className="w-full p-3.5 rounded-xl bg-white/[0.06] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400 resize-none"
            />
          </div>

          {/* Creator Category */}
          <div className="space-y-1.5">
            <label htmlFor="sp-cat" className="block text-xs font-semibold text-slate-300">
              Kategori Kreator
            </label>
            <select
              id="sp-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#161922] border border-white/10 text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
            >
              <option value="">Pilih kategori (opsional)</option>
              {CREATOR_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Website / Social Link */}
          <div className="space-y-1.5">
            <label htmlFor="sp-link" className="block text-xs font-semibold text-slate-300">
              Tautan Website / Sosial Media
            </label>
            <div className="relative">
              <Link2 className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="sp-link"
                type="text"
                maxLength={160}
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://instagram.com/kamu"
                className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-white/[0.06] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
          </div>

          {/* Location */}
          <div className="space-y-1.5 pb-4">
            <label htmlFor="sp-loc" className="block text-xs font-semibold text-slate-300">
              Kota / Lokasi
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="sp-loc"
                type="text"
                maxLength={40}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Contoh: Jakarta, Indonesia"
                className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-white/[0.06] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
