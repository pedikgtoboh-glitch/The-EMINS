import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Calendar,
  Camera,
  CheckCircle2,
  Eye,
  Film,
  Heart,
  Image as ImageIcon,
  MapPin,
  Mic,
  Plus,
  Receipt,
  Square,
  Star,
  Upload,
  Wallet,
  X,
} from 'lucide-react';
import {
  DEFAULT_MEMOIR_TABS,
  DEFAULT_TABUNG_CATEGORIES,
  type GuestbookEntry,
  type MemoirEntry,
  type RsvpEntry,
  type ScheduledBanner,
  type TabungTransaction,
} from '../data/familyData';
import { t, type AppLang } from '../utils/i18n';
import { compressImageToDataUrl } from '../utils/imageHelper';

interface MemoirViewProps {
  memoirs: MemoirEntry[];
  memoirTabs?: string[];
  lang?: AppLang;
  isAdminOrMod: boolean;
  onSubmitMemoir: (entry: Omit<MemoirEntry, 'id' | 'date' | 'featured' | 'moderationStatus'>) => void;
  onNotify?: (msg: string, type?: 'success' | 'error') => void;
  onZoomImage?: (src: string, title?: string) => void;
}

export function MemoirGalleryView({
  memoirs,
  memoirTabs = DEFAULT_MEMOIR_TABS,
  lang = 'ms',
  isAdminOrMod,
  onSubmitMemoir,
  onNotify,
  onZoomImage,
}: MemoirViewProps) {
  const tabs = memoirTabs.length > 0 ? memoirTabs : DEFAULT_MEMOIR_TABS;
  const [groupFilter, setGroupFilter] = useState<string>('Semua');
  const [typeFilter, setTypeFilter] = useState<'Semua' | 'Foto' | 'Video' | 'Audio'>('Semua');
  const [showAdd, setShowAdd] = useState(false);

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [subject, setSubject] = useState('');
  const [year, setYear] = useState('2026');
  const [eventGroup, setEventGroup] = useState<string>(tabs[0]);
  const [mediaType, setMediaType] = useState<MemoirEntry['mediaType']>('Foto');
  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaError, setMediaError] = useState('');
  const [story, setStory] = useState('');
  const [submittedNotice, setSubmittedNotice] = useState('');

  // 10s Audio Recorder state
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!tabs.includes(eventGroup)) {
      setEventGroup(tabs[0]);
    }
  }, [tabs, eventGroup]);

  useEffect(() => {
    return () => {
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const stopVoiceRecording = () => {
    if (recordTimerRef.current) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const startVoiceRecording = async () => {
    setMediaError('');
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      const msg =
        lang === 'en'
          ? 'Microphone recording is not supported in this browser. Please upload an audio file instead.'
          : 'Rakaman mikrofon tidak disokong pada pelayar ini. Sila muat naik fail audio.';
      setMediaError(msg);
      onNotify?.(msg, 'error');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onload = () => {
          setMediaUrl(String(reader.result || ''));
          setMediaType('Audio');
          onNotify?.(
            lang === 'en' ? 'Voice recording saved.' : 'Rakaman suara berjaya disimpan.'
          );
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setRecordSeconds(0);
      recordTimerRef.current = window.setInterval(() => {
        setRecordSeconds((prev) => {
          if (prev + 1 >= 10) {
            stopVoiceRecording();
            return 10;
          }
          return prev + 1;
        });
      }, 1000);
    } catch {
      const msg =
        lang === 'en'
          ? 'Microphone permission denied. Please upload an audio file instead.'
          : 'Izin mikrofon ditolak. Sila muat naik fail audio.';
      setMediaError(msg);
      onNotify?.(msg, 'error');
    }
  };

  const handleUploadMediaFile = (file: File, targetType: MemoirEntry['mediaType']) => {
    setMediaError('');
    if (targetType === 'Foto') {
      compressImageToDataUrl(file, 1400, 0.92, (url) => {
        setMediaUrl(url);
        setMediaType('Foto');
      });
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      const msg = t(lang, 'fileTooLargeErr');
      setMediaError(msg);
      onNotify?.(msg, 'error');
      return;
    }
    if (targetType === 'Video') {
      const tempUrl = URL.createObjectURL(file);
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.onloadedmetadata = () => {
        URL.revokeObjectURL(tempUrl);
        if (video.duration > 10.5) {
          const msg = t(lang, 'videoTooLongErr');
          setMediaError(msg);
          onNotify?.(msg, 'error');
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          setMediaUrl(String(reader.result || ''));
          setMediaType('Video');
        };
        reader.readAsDataURL(file);
      };
      video.onerror = () => {
        URL.revokeObjectURL(tempUrl);
        const msg =
          lang === 'en' ? 'Unable to read video duration.' : 'Gagal membaca tempoh video.';
        setMediaError(msg);
      };
      video.src = tempUrl;
      return;
    }

    // Audio
    const reader = new FileReader();
    reader.onload = () => {
      setMediaUrl(String(reader.result || ''));
      setMediaType('Audio');
    };
    reader.readAsDataURL(file);
  };

  const approved = useMemo(
    () => memoirs.filter((m) => m.moderationStatus === 'Approved'),
    [memoirs]
  );

  const featured = useMemo(() => approved.filter((m) => m.featured), [approved]);

  const filtered = useMemo(() => {
    return approved
      .filter((m) => groupFilter === 'Semua' || m.eventGroup === groupFilter)
      .filter((m) => typeFilter === 'Semua' || m.mediaType === typeFilter)
      .sort((a, b) => Number(b.year) - Number(a.year));
  }, [approved, groupFilter, typeFilter]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !story.trim()) return;
    onSubmitMemoir({
      title: title.trim(),
      author: author.trim() || 'Ahli Keluarga',
      year: year.trim() || '2026',
      eventGroup,
      mediaType,
      mediaUrl: mediaUrl.trim() || undefined,
      subject: subject.trim() || 'Keluarga',
      story: story.trim(),
    });
    setTitle('');
    setAuthor('');
    setSubject('');
    setMediaUrl('');
    setMediaError('');
    setStory('');
    setShowAdd(false);
    const msg = isAdminOrMod
      ? lang === 'en'
        ? 'Memoir published directly to the gallery.'
        : 'Memoir berjaya diterbitkan terus ke galeri.'
      : lang === 'en'
        ? 'Thank you! Memoir submitted for Admin moderation.'
        : 'Terima kasih! Memoir telah dihantar ke senarai semakan moderator Admin.';
    setSubmittedNotice(msg);
    onNotify?.(msg);
    setTimeout(() => setSubmittedNotice(''), 4000);
  };

  return (
    <section aria-label="Galeri Memoir dan Kapsul Masa" className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="font-script text-2xl text-[#DB2777]">{t(lang, 'memoirEyebrow')}</p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#1E293B]">
            {t(lang, 'memoirTitle')}
          </h1>
          <p className="text-sm text-slate-600 mt-1">{t(lang, 'memoirSubtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setGroupFilter('Semua');
              setTypeFilter('Semua');
              onNotify?.(
                lang === 'en' ? 'Memoir filters cleared.' : 'Tapisan galeri memoir dibersihkan.'
              );
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#FDF0F5] border border-[#F9C6DC] text-[#BE185D] text-xs font-semibold hover:bg-[#FCE2EE] transition cursor-pointer"
          >
            <span>{lang === 'en' ? 'Clear Filters' : 'Clear Tapisan'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#15803D] text-white text-xs font-semibold hover:bg-[#166534] transition cursor-pointer min-h-[42px]"
          >
            <Plus className="w-4 h-4" />
            <span>{t(lang, 'addMemoirBtn')}</span>
          </button>
        </div>
      </div>

      {submittedNotice && (
        <div className="p-4 rounded-2xl bg-[#ECF8EE] border border-[#A7E6B7] text-xs font-semibold text-[#15803D]">
          {submittedNotice}
        </div>
      )}

      {/* Featured Albums */}
      {featured.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#15803D] uppercase tracking-wider">
            <Star className="w-4 h-4 text-[#DB2777]" />
            <span>Album &amp; Rakaman Unggulan</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {featured.map((item) => (
              <article
                key={item.id}
                className="bg-white rounded-3xl border border-[#CBE6F7] overflow-hidden shadow-sm flex flex-col sm:flex-row"
              >
                {item.mediaUrl && item.mediaType === 'Foto' ? (
                  <button
                    type="button"
                    onClick={() => onZoomImage?.(item.mediaUrl!, item.title)}
                    title={t(lang, 'zoomHint')}
                    className="w-full sm:w-44 h-48 sm:h-auto shrink-0 block cursor-zoom-in overflow-hidden"
                  >
                    <img
                      src={item.mediaUrl}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover hover:scale-[1.02] transition"
                    />
                  </button>
                ) : item.mediaUrl && item.mediaType === 'Video' ? (
                  <video
                    src={item.mediaUrl}
                    controls
                    playsInline
                    className="w-full sm:w-52 h-48 sm:h-auto object-cover bg-black shrink-0"
                  />
                ) : item.mediaUrl && item.mediaType === 'Audio' ? (
                  <div className="w-full sm:w-52 bg-[#FDF0F5] flex flex-col items-center justify-center p-3 text-[#BE185D] shrink-0 gap-2">
                    <Mic className="w-6 h-6" />
                    <audio src={item.mediaUrl} controls className="w-full h-8" />
                  </div>
                ) : (
                  <div className="w-full sm:w-44 h-36 sm:h-auto bg-[#FDF0F5] flex flex-col items-center justify-center p-4 text-[#BE185D] shrink-0">
                    {item.mediaType === 'Audio' ? (
                      <Mic className="w-7 h-7 mb-1.5" />
                    ) : item.mediaType === 'Video' ? (
                      <Film className="w-7 h-7 mb-1.5" />
                    ) : (
                      <Camera className="w-7 h-7 mb-1.5" />
                    )}
                    <span className="text-xs font-semibold">{item.mediaType}</span>
                  </div>
                )}

                <div className="p-5 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-xs text-[#0284C7] font-semibold">
                      {item.eventGroup} · {item.year}
                    </div>
                    <h2 className="font-editorial text-xl font-bold text-[#1E293B] mt-1">
                      {item.title}
                    </h2>
                    <p className="text-xs text-slate-600 mt-2 leading-relaxed">{item.story}</p>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Oleh {item.author} · Subjek: {item.subject}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* Timeline & Media Type Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {['Semua', ...tabs].map((grp) => (
            <button
              key={grp}
              type="button"
              onClick={() => setGroupFilter(grp)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                groupFilter === grp
                  ? 'bg-[#0284C7] text-white'
                  : 'bg-white border border-[#CBE6F7] text-slate-600'
              }`}
            >
              {grp === 'Semua' ? t(lang, 'allGroups') : grp}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 p-1 bg-white border border-[#CBE6F7] rounded-xl self-start">
          {(['Semua', 'Foto', 'Video', 'Audio'] as const).map((tp) => (
            <button
              key={tp}
              type="button"
              onClick={() => setTypeFilter(tp)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                typeFilter === tp ? 'bg-[#15803D] text-white' : 'text-slate-600'
              }`}
            >
              {tp === 'Semua' ? t(lang, 'allTypes') : tp}
            </button>
          ))}
        </div>
      </div>

      {/* Timeline Archive Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filtered.map((item) => (
          <article
            key={item.id}
            className="bg-white rounded-3xl border border-[#CBE6F7] p-6 space-y-3 shadow-sm"
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#0284C7]">
                {item.year} · {item.eventGroup}
              </span>
              <span className="text-[#15803D] font-medium inline-flex items-center gap-1">
                {item.mediaType === 'Audio' && <Mic className="w-3.5 h-3.5" />}
                {item.mediaType === 'Video' && <Film className="w-3.5 h-3.5" />}
                {item.mediaType === 'Foto' && <Camera className="w-3.5 h-3.5" />}
                {item.mediaType}
              </span>
            </div>

            {item.mediaUrl && item.mediaType === 'Foto' && (
              <button
                type="button"
                onClick={() => onZoomImage?.(item.mediaUrl!, item.title)}
                title={t(lang, 'zoomHint')}
                className="w-full h-48 rounded-2xl border border-[#CBE6F7] overflow-hidden block cursor-zoom-in"
              >
                <img
                  src={item.mediaUrl}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover hover:scale-[1.02] transition"
                />
              </button>
            )}

            {item.mediaUrl && item.mediaType === 'Video' && (
              <video
                src={item.mediaUrl}
                controls
                playsInline
                className="w-full max-h-60 rounded-2xl border border-[#CBE6F7] bg-black"
              />
            )}

            {item.mediaUrl && item.mediaType === 'Audio' && (
              <div className="p-3 rounded-2xl bg-[#FDF0F5] border border-[#F9C6DC] flex items-center gap-3">
                <Mic className="w-4 h-4 text-[#BE185D] shrink-0" />
                <audio src={item.mediaUrl} controls className="w-full h-9" />
              </div>
            )}

            <h3 className="font-editorial text-xl font-bold text-[#1E293B]">{item.title}</h3>
            <p className="text-sm text-slate-600 leading-relaxed">{item.story}</p>

            <div className="pt-3 border-t border-[#E8F4FC] flex items-center justify-between text-xs text-slate-500">
              <span>{lang === 'en' ? 'Author:' : 'Penulis:'} {item.author}</span>
              <span className="tabular-nums">{item.date}</span>
            </div>
          </article>
        ))}
      </div>

      {/* Upload Memoir Modal */}
      {showAdd && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Muat Naik Memoir"
        >
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-[#CBE6F7] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-editorial text-xl font-bold text-[#1E293B]">
                {lang === 'en' ? 'Memoir & Time Capsule Archive' : 'Arkib Memoir & Kapsul Masa'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  stopVoiceRecording();
                  setShowAdd(false);
                }}
                aria-label={t(lang, 'close')}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-[#CBE6F7] text-xs font-semibold text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>{t(lang, 'close')}</span>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={lang === 'en' ? 'Title of memory or recording' : 'Tajuk kenangan atau rakaman'}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  list="portal-member-names"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder={t(lang, 'yourNamePlaceholder')}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-sm"
                />
                <input
                  type="text"
                  list="portal-member-names"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder={lang === 'en' ? 'Person / subject' : 'Tokoh / subjek cerita'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-sm"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <select
                  value={eventGroup}
                  onChange={(e) => setEventGroup(e.target.value)}
                  className="col-span-2 px-3 py-2.5 rounded-xl border border-[#CBE6F7] text-xs bg-white"
                >
                  {tabs.map((tabName) => (
                    <option key={tabName} value={tabName}>
                      {tabName}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  placeholder={lang === 'en' ? 'Year' : 'Tahun'}
                  className="px-3 py-2.5 rounded-xl border border-[#CBE6F7] text-xs tabular-nums"
                />
              </div>

              <div className="p-3 rounded-2xl bg-[#F7FBFE] border border-[#CBE6F7] space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={mediaType}
                    onChange={(e) => setMediaType(e.target.value as MemoirEntry['mediaType'])}
                    className="px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs bg-white font-semibold"
                  >
                    <option value="Foto">Foto</option>
                    <option value="Audio">{lang === 'en' ? 'Voice / Audio' : 'Rakaman Suara'}</option>
                    <option value="Video">{lang === 'en' ? 'Short Video (Max 10s)' : 'Video Pendek (Maks 10s)'}</option>
                  </select>

                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0284C7] text-white text-xs font-semibold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{t(lang, 'uploadFotoBtn')}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadMediaFile(file, 'Foto');
                      }}
                    />
                  </label>

                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#DB2777] text-white text-xs font-semibold cursor-pointer">
                    <Mic className="w-3.5 h-3.5" />
                    <span>{t(lang, 'uploadAudioBtn')}</span>
                    <input
                      type="file"
                      accept="audio/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadMediaFile(file, 'Audio');
                      }}
                    />
                  </label>

                  {!isRecording ? (
                    <button
                      type="button"
                      onClick={startVoiceRecording}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FDF0F5] border border-[#F9C6DC] text-[#BE185D] text-xs font-semibold cursor-pointer"
                    >
                      <Mic className="w-3.5 h-3.5" />
                      <span>{t(lang, 'recordAudio10s')}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={stopVoiceRecording}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold cursor-pointer animate-pulse"
                    >
                      <Square className="w-3.5 h-3.5" />
                      <span>
                        {t(lang, 'stopRecording')} ({recordSeconds}s/10s)
                      </span>
                    </button>
                  )}

                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#15803D] text-white text-xs font-semibold cursor-pointer">
                    <Film className="w-3.5 h-3.5" />
                    <span>{t(lang, 'uploadVideo10s')}</span>
                    <input
                      type="file"
                      accept="video/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadMediaFile(file, 'Video');
                      }}
                    />
                  </label>
                </div>

                {mediaError && (
                  <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                    {mediaError}
                  </div>
                )}

                <input
                  type="text"
                  value={mediaUrl}
                  onChange={(e) => setMediaUrl(e.target.value)}
                  placeholder={
                    lang === 'en'
                      ? 'Or paste Google Drive / media link (optional)'
                      : 'Atau tampal pautan Google Drive / media (pilihan)'
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-[#CBE6F7] text-xs bg-white"
                />

                {mediaUrl && mediaType === 'Foto' && (
                  <img
                    src={mediaUrl}
                    alt="Pratonton"
                    className="w-full h-36 object-cover rounded-xl border border-[#CBE6F7]"
                  />
                )}
                {mediaUrl && mediaType === 'Audio' && (
                  <audio src={mediaUrl} controls className="w-full h-9" />
                )}
                {mediaUrl && mediaType === 'Video' && (
                  <video src={mediaUrl} controls playsInline className="w-full max-h-44 rounded-xl bg-black" />
                )}
              </div>

              <textarea
                rows={4}
                required
                value={story}
                onChange={(e) => setStory(e.target.value)}
                placeholder={
                  lang === 'en'
                    ? 'Tell the story behind this photo, voice note, or clip...'
                    : 'Ceritakan kisah di sebalik gambar/rakaman ini...'
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-sm"
              />
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setTitle('');
                    setAuthor('');
                    setSubject('');
                    setMediaUrl('');
                    setMediaError('');
                    setStory('');
                  }}
                  className="px-4 py-2.5 rounded-xl border border-[#F9C6DC] bg-[#FDF0F5] text-xs font-semibold text-[#BE185D] cursor-pointer"
                >
                  {t(lang, 'clear')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopVoiceRecording();
                    setShowAdd(false);
                  }}
                  className="flex-1 py-2.5 rounded-xl border border-[#CBE6F7] text-sm text-slate-600 cursor-pointer font-semibold"
                >
                  {t(lang, 'close')}
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#15803D] text-white text-sm font-semibold cursor-pointer"
                >
                  {lang === 'en' ? 'Submit Memoir' : 'Hantar Memoir'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

interface EventsTabungViewProps {
  banners: ScheduledBanner[];
  rsvps: RsvpEntry[];
  tabung: TabungTransaction[];
  tabungCategories?: string[];
  guestbook: GuestbookEntry[];
  lang?: AppLang;
  isAdminOrMod: boolean;
  onSubmitRsvp: (entry: Omit<RsvpEntry, 'id' | 'submittedAt'>) => void;
  onAddGuestbook: (entry: {
    targetType: 'Acara';
    targetId: string;
    targetName: string;
    author: string;
    message: string;
  }) => void;
  onAddTabung: (tx: Omit<TabungTransaction, 'id'>) => void;
  onUpdateTabungReceipt: (id: string, receiptUrl: string) => void;
  onUpdateBannerImage: (id: string, imageUrl: string) => void;
  onNotify?: (msg: string, type?: 'success' | 'error') => void;
  onZoomImage?: (src: string, title?: string) => void;
}

export function EventsTabungView({
  banners,
  rsvps,
  tabung,
  tabungCategories = DEFAULT_TABUNG_CATEGORIES,
  guestbook,
  lang = 'ms',
  isAdminOrMod,
  onSubmitRsvp,
  onAddGuestbook,
  onAddTabung,
  onUpdateTabungReceipt,
  onUpdateBannerImage,
  onNotify,
  onZoomImage,
}: EventsTabungViewProps) {
  const activeTabungCategories =
    tabungCategories && tabungCategories.length > 0
      ? tabungCategories
      : DEFAULT_TABUNG_CATEGORIES;

  const [selectedEventId, setSelectedEventId] = useState(banners[0]?.id || 'evt-gathering-2026');
  const [familyName, setFamilyName] = useState('');
  const [branch, setBranch] = useState('Anak ke-1');
  const [attending, setAttending] = useState<'Hadir' | 'Tidak Hadir'>('Hadir');
  const [guestCount, setGuestCount] = useState(4);
  const [notes, setNotes] = useState('');
  const [rsvpDone, setRsvpDone] = useState(false);

  const [tabungCat, setTabungCat] = useState<string>('Semua');
  const [wishAuthor, setWishAuthor] = useState('');
  const [wishMsg, setWishMsg] = useState('');

  // Tabung Masuk/Keluar + Resit form & Lightbox preview
  const [showTxForm, setShowTxForm] = useState(false);
  const [txType, setTxType] = useState<'Masuk' | 'Keluar'>('Masuk');
  const [txCat, setTxCat] = useState<string>(activeTabungCategories[0]);
  const [txDesc, setTxDesc] = useState('');
  const [txMember, setTxMember] = useState('');
  const [txAmt, setTxAmt] = useState('');
  const [txReceiptUrl, setTxReceiptUrl] = useState('');
  const [txSuccess, setTxSuccess] = useState(false);
  const [previewImage, setPreviewImage] = useState<{ url: string; title: string } | null>(null);

  useEffect(() => {
    if (!activeTabungCategories.includes(txCat)) {
      setTxCat(activeTabungCategories[0]);
    }
  }, [activeTabungCategories, txCat]);

  const handleOpenPreview = (url: string, title: string) => {
    if (onZoomImage) {
      onZoomImage(url, title);
    } else {
      setPreviewImage({ url, title });
    }
  };

  const totalAttendingGuests = useMemo(
    () =>
      rsvps
        .filter((r) => r.attending === 'Hadir')
        .reduce((sum, r) => sum + r.guestCount, 0),
    [rsvps]
  );

  const tabungSummary = useMemo(() => {
    let masuk = 0;
    let keluar = 0;
    tabung.forEach((t) => {
      if (t.type === 'Masuk') masuk += t.amount;
      else keluar += t.amount;
    });
    return { masuk, keluar, baki: masuk - keluar };
  }, [tabung]);

  const filteredTabung = useMemo(() => {
    if (tabungCat === 'Semua') return tabung;
    return tabung.filter((t) => t.category === tabungCat);
  }, [tabung, tabungCat]);

  const eventWishes = useMemo(
    () => guestbook.filter((g) => g.targetType === 'Acara'),
    [guestbook]
  );

  const handleRsvpSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!familyName.trim()) return;
    onSubmitRsvp({
      eventId: selectedEventId,
      familyName: familyName.trim(),
      branch,
      attending,
      guestCount: attending === 'Hadir' ? Math.max(1, guestCount) : 0,
      notes: notes.trim(),
    });
    setFamilyName('');
    setNotes('');
    setRsvpDone(true);
    onNotify?.('RSVP kehadiran anda berjaya direkodkan.');
    setTimeout(() => setRsvpDone(false), 3000);
  };

  const handleWishSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!wishMsg.trim()) return;
    const activeEvent = banners.find((b) => b.id === selectedEventId) || banners[0];
    onAddGuestbook({
      targetType: 'Acara',
      targetId: activeEvent?.id || 'evt-gathering-2026',
      targetName: activeEvent?.title || 'Acara Keluarga',
      author: wishAuthor.trim() || 'Ahli Keluarga',
      message: wishMsg.trim(),
    });
    onNotify?.('Ucapan & doa acara berjaya dikirim.');
    setWishAuthor('');
    setWishMsg('');
  };

  return (
    <section aria-label="Acara, RSVP dan Tabung Keluarga" className="space-y-10">
      <div>
        <p className="font-script text-2xl text-[#0284C7]">Perjumpaan &amp; Kebajikan</p>
        <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#1E293B]">
          Acara, RSVP &amp; <span className="italic text-[#DB2777]">Tabung Keluarga</span>
        </h1>
      </div>

      {/* RSVP + Upcoming Events */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-editorial text-2xl font-bold text-[#1E293B]">
            Kalendar Acara Keluarga
          </h2>
          {banners.length === 0 && (
            <div className="bg-white rounded-3xl border border-dashed border-[#CBE6F7] p-8 text-center text-xs text-slate-500">
              Belum ada acara keluarga dijadualkan. Sila tambah acara melalui Panel Admin.
            </div>
          )}
          {banners.map((b) => (
            <div
              key={b.id}
              className="bg-white rounded-3xl border border-[#CBE6F7] p-6 space-y-3 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#0284C7]">{b.category}</span>
                <span className="text-slate-400 tabular-nums">
                  {b.startDate} – {b.endDate}
                </span>
              </div>
              {b.imageUrl && (
                <button
                  type="button"
                  onClick={() => handleOpenPreview(b.imageUrl!, b.title)}
                  title={t(lang, 'zoomHint')}
                  className="w-full h-44 rounded-2xl overflow-hidden border border-[#CBE6F7] block cursor-zoom-in hover:opacity-95 transition"
                >
                  <img
                    src={b.imageUrl}
                    alt={b.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              )}
              <h3 className="font-editorial text-xl font-bold text-[#1E293B]">{b.title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{b.message}</p>
              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
                <div className="flex flex-wrap gap-4">
                  {b.time && (
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#15803D]" />
                      {b.time}
                    </span>
                  )}
                  {b.venue && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#DB2777]" />
                      {b.venue}
                    </span>
                  )}
                </div>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E8F4FC] text-[#0284C7] text-[11px] font-semibold hover:bg-[#D5ECFA] cursor-pointer">
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>{b.imageUrl ? 'Tukar Gambar Acara' : 'Muat Naik Gambar / Poster'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      compressImageToDataUrl(file, 1400, 0.92, (url) => {
                        onUpdateBannerImage(b.id, url);
                      });
                    }}
                  />
                </label>
              </div>
            </div>
          ))}

          {/* RSVP Attendance List */}
          <div className="bg-white rounded-3xl border border-[#B7E4C0] p-6 space-y-3 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="font-editorial text-lg font-bold text-[#1E293B]">
                Rekap Kehadiran Keluarga
              </h3>
              <span className="text-xs font-semibold text-[#15803D] tabular-nums">
                {totalAttendingGuests} tetamu dijangka hadir
              </span>
            </div>
            <div className="divide-y divide-[#E8F4FC]">
              {rsvps.map((r) => (
                <div key={r.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-semibold text-[#1E293B]">
                      {r.familyName} <span className="font-normal text-slate-500">({r.branch})</span>
                    </div>
                    {r.notes && <div className="text-slate-500 mt-0.5">{r.notes}</div>}
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <span
                      className={`font-semibold ${
                        r.attending === 'Hadir' ? 'text-[#15803D]' : 'text-slate-400'
                      }`}
                    >
                      {r.attending} {r.attending === 'Hadir' ? `(${r.guestCount} org)` : ''}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RSVP Form + Event Guestbook */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-3xl border border-[#CBE6F7] p-6 space-y-4 shadow-sm">
            <h2 className="font-editorial text-xl font-bold text-[#1E293B]">
              Pengesahan Kehadiran (RSVP)
            </h2>
            {rsvpDone && (
              <div className="p-3 rounded-xl bg-[#ECF8EE] border border-[#B7E4C0] text-xs font-semibold text-[#15803D] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>RSVP anda berjaya direkodkan!</span>
              </div>
            )}
            <form onSubmit={handleRsvpSubmit} className="space-y-3">
              <select
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-xs bg-white"
              >
                {banners.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title}
                  </option>
                ))}
              </select>
              <input
                type="text"
                list="portal-member-names"
                required
                value={familyName}
                onChange={(e) => setFamilyName(e.target.value)}
                placeholder="Nama wakil / keluarga (cth: Keluarga Benedict)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  className="px-3 py-2.5 rounded-xl border border-[#CBE6F7] text-xs bg-white"
                >
                  {Array.from({ length: 15 }, (_, i) => `Anak ke-${i + 1}`).map((b, idx) => (
                    <option key={b} value={b}>
                      {lang === 'en' ? `${t('en', 'childNoPrefix')}${idx + 1}` : b}
                    </option>
                  ))}
                </select>
                <select
                  value={attending}
                  onChange={(e) => setAttending(e.target.value as 'Hadir' | 'Tidak Hadir')}
                  className="px-3 py-2.5 rounded-xl border border-[#CBE6F7] text-xs bg-white"
                >
                  <option value="Hadir">Hadir</option>
                  <option value="Tidak Hadir">Tidak Hadir</option>
                </select>
              </div>
              {attending === 'Hadir' && (
                <div>
                  <label className="block text-xs text-slate-600 mb-1">
                    Bilangan ahli keluarga ikut serta
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={guestCount}
                    onChange={(e) => setGuestCount(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#CBE6F7] text-sm tabular-nums"
                  />
                </div>
              )}
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Catatan hidangan / keperluan khas (pilihan)"
                className="w-full px-3.5 py-2 rounded-xl border border-[#CBE6F7] text-sm"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#15803D] text-white text-sm font-semibold hover:bg-[#166534] transition cursor-pointer"
                >
                  Hantar RSVP
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFamilyName('');
                    setNotes('');
                    setGuestCount(4);
                    setAttending('Hadir');
                  }}
                  className="px-4 py-2.5 rounded-xl border border-[#F9C6DC] bg-[#FDF0F5] text-xs font-semibold text-[#BE185D] cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </form>
          </div>

          <div className="bg-white rounded-3xl border border-[#F9C6DC] p-6 space-y-4 shadow-sm">
            <div className="flex items-center gap-2 font-editorial text-lg font-bold text-[#1E293B]">
              <Heart className="w-4 h-4 text-[#DB2777]" />
              <span>Ucapan &amp; Doa Acara</span>
            </div>
            <div className="space-y-2.5 max-h-44 overflow-y-auto">
              {eventWishes.map((w) => (
                <div
                  key={w.id}
                  className="p-3 rounded-xl bg-[#FDF0F5] border border-[#F9C6DC] text-xs space-y-1"
                >
                  <div className="font-semibold text-[#1E293B]">
                    {w.author} · <span className="font-normal text-slate-400">{w.createdAt}</span>
                  </div>
                  <p className="text-slate-600">{w.message}</p>
                </div>
              ))}
            </div>
            <form onSubmit={handleWishSubmit} className="space-y-2">
              <input
                type="text"
                list="portal-member-names"
                value={wishAuthor}
                onChange={(e) => setWishAuthor(e.target.value)}
                placeholder="Nama anda"
                className="w-full px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs"
              />
              <textarea
                rows={2}
                required
                value={wishMsg}
                onChange={(e) => setWishMsg(e.target.value)}
                placeholder="Tulis ucapan untuk majlis keluarga..."
                className="w-full px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs"
              />
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#0284C7] text-white text-xs font-semibold cursor-pointer"
                >
                  Kirim Ucapan
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWishAuthor('');
                    setWishMsg('');
                  }}
                  className="px-3.5 py-2 rounded-xl border border-[#F9C6DC] bg-[#FDF0F5] text-xs font-semibold text-[#BE185D] cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Tabung & Sumbangan Keluarga (Telus + Resit Bukti Masuk & Keluar) */}
      <div className="bg-white rounded-3xl border border-[#CBE6F7] p-6 sm:p-8 space-y-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#ECF8EE] text-[#15803D] flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-editorial text-2xl font-bold text-[#1E293B]">
                Rekod Kutipan &amp; Tabung Keluarga
              </h2>
              <p className="text-xs text-slate-600">
                Laporan telus bagi majlis keluarga, yuran tahunan &amp; khairat berserta gambar/resit bukti duit masuk dan keluar.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1.5">
              {['Semua', ...activeTabungCategories].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setTabungCat(c)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
                    tabungCat === c
                      ? 'bg-[#0284C7] text-white'
                      : 'bg-[#F7FBFE] border border-[#CBE6F7] text-slate-600'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowTxForm((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#15803D] text-white text-xs font-semibold hover:bg-[#166534] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Rekod Masuk / Keluar &amp; Resit</span>
            </button>
          </div>
        </div>

        {txSuccess && (
          <div className="p-3.5 rounded-2xl bg-[#ECF8EE] border border-[#A7E6B7] text-xs font-semibold text-[#15803D] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              {isAdminOrMod
                ? 'Transaksi tabung & resit bukti berjaya direkodkan dan disahkan.'
                : 'Transaksi & resit bukti telah direkodkan (Menunggu pengesahan Bendahara/Admin).'}
            </span>
          </div>
        )}

        {showTxForm && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const amt = Number(txAmt);
              if (!txDesc.trim() || !amt) return;
              onAddTabung({
                date: new Date().toLocaleDateString('en-GB'),
                type: txType,
                category: txCat,
                description: txDesc.trim(),
                memberName: txMember.trim() || 'Ahli Keluarga',
                amount: amt,
                transferStatus: isAdminOrMod ? 'Disahkan' : 'Menunggu',
                receiptUrl: txReceiptUrl.trim() || undefined,
              });
              onNotify?.('Rekod tabung & bukti resit berjaya disimpan.');
              setTxDesc('');
              setTxMember('');
              setTxAmt('');
              setTxReceiptUrl('');
              setShowTxForm(false);
              setTxSuccess(true);
              setTimeout(() => setTxSuccess(false), 3500);
            }}
            className="p-5 rounded-2xl bg-[#F7FBFE] border border-[#CBE6F7] space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-[#1E293B] flex items-center gap-1.5">
                <Receipt className="w-4 h-4 text-[#0284C7]" />
                <span>Tambah Rekod Duit Masuk / Keluar &amp; Muat Naik Resit Bukti</span>
              </div>
              <button
                type="button"
                onClick={() => setShowTxForm(false)}
                className="text-xs text-slate-500 hover:underline cursor-pointer"
              >
                Tutup
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              <select
                value={txType}
                onChange={(e) => setTxType(e.target.value as 'Masuk' | 'Keluar')}
                className="px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs bg-white font-semibold"
              >
                <option value="Masuk">Duit Masuk (+)</option>
                <option value="Keluar">Duit Keluar (-)</option>
              </select>
              <select
                value={txCat}
                onChange={(e) => setTxCat(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs bg-white"
              >
                {activeTabungCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={txDesc}
                onChange={(e) => setTxDesc(e.target.value)}
                placeholder="Keterangan (cth: Resit katering / sumbangan)"
                className="lg:col-span-2 px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs bg-white"
              />
              <input
                type="number"
                required
                min="1"
                step="0.01"
                value={txAmt}
                onChange={(e) => setTxAmt(e.target.value)}
                placeholder="Jumlah (RM)"
                className="px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs bg-white tabular-nums"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-center">
              <input
                type="text"
                list="portal-member-names"
                value={txMember}
                onChange={(e) => setTxMember(e.target.value)}
                placeholder="Nama ahli penyumbang / pembekal"
                className="px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs bg-white"
              />
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0284C7] text-white text-xs font-semibold cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Gambar / Resit</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      compressImageToDataUrl(file, 1400, 0.92, (url) => setTxReceiptUrl(url));
                    }}
                  />
                </label>
                <input
                  type="text"
                  value={txReceiptUrl}
                  onChange={(e) => setTxReceiptUrl(e.target.value)}
                  placeholder="Atau tampal URL resit"
                  className="flex-1 min-w-[140px] px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs bg-white font-code"
                />
                {txReceiptUrl && (
                  <button
                    type="button"
                    onClick={() => handleOpenPreview(txReceiptUrl, 'Pratonton Resit Bukti')}
                    className="px-2.5 py-2 rounded-xl bg-white border border-[#CBE6F7] text-[#0284C7] text-xs font-semibold cursor-pointer"
                  >
                    Lihat
                  </button>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setTxDesc('');
                  setTxMember('');
                  setTxAmt('');
                  setTxReceiptUrl('');
                }}
                className="px-3.5 py-2 rounded-xl bg-[#FDF0F5] text-[#BE185D] text-xs font-semibold cursor-pointer"
              >
                Clear
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#15803D] text-white text-xs font-semibold cursor-pointer"
              >
                Simpan Rekod &amp; Bukti Resit
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-[#ECF8EE] border border-[#B7E4C0]">
            <div className="text-xs text-slate-600">Jumlah Kutipan Masuk</div>
            <div className="font-editorial text-2xl font-bold text-[#15803D] tabular-nums mt-1">
              RM {tabungSummary.masuk.toLocaleString('ms-MY', { minimumFractionDigits: 2 })}
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-[#FDF0F5] border border-[#F9C6DC]">
            <div className="text-xs text-slate-600">Jumlah Perbelanjaan</div>
            <div className="font-editorial text-2xl font-bold text-[#BE185D] tabular-nums mt-1">
              RM {tabungSummary.keluar.toLocaleString('ms-MY', { minimumFractionDigits: 2 })}
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-[#E8F4FC] border border-[#CBE6F7]">
            <div className="text-xs text-slate-600">Baki Tabung Semasa</div>
            <div className="font-editorial text-2xl font-bold text-[#0284C7] tabular-nums mt-1">
              RM {tabungSummary.baki.toLocaleString('ms-MY', { minimumFractionDigits: 2 })}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#CBE6F7] text-slate-500">
                <th className="py-3 pr-4 font-semibold">Tarikh</th>
                <th className="py-3 pr-4 font-semibold">Kategori</th>
                <th className="py-3 pr-4 font-semibold">Keterangan</th>
                <th className="py-3 pr-4 font-semibold">Ahli / Pihak</th>
                <th className="py-3 pr-4 font-semibold">Status</th>
                <th className="py-3 pr-4 font-semibold">Bukti / Resit</th>
                <th className="py-3 text-right font-semibold">Jumlah (RM)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8F4FC]">
              {filteredTabung.map((t) => (
                <tr key={t.id}>
                  <td className="py-3 pr-4 tabular-nums text-slate-500">{t.date}</td>
                  <td className="py-3 pr-4 font-medium text-[#1E293B]">{t.category}</td>
                  <td className="py-3 pr-4 text-slate-700">{t.description}</td>
                  <td className="py-3 pr-4 text-slate-600">{t.memberName}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`font-semibold ${
                        t.transferStatus === 'Disahkan' ? 'text-[#15803D]' : 'text-[#DB2777]'
                      }`}
                    >
                      {t.transferStatus}
                    </span>
                  </td>
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-1.5">
                      {t.receiptUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            handleOpenPreview(
                              t.receiptUrl!,
                              `Bukti Resit (${t.type}): ${t.description}`
                            )
                          }
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#E8F4FC] text-[#0284C7] font-semibold hover:bg-[#D5ECFA] cursor-pointer"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Lihat Resit</span>
                        </button>
                      )}
                      <label className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FDF0F5] text-[#BE185D] font-semibold hover:bg-[#FCE2EE] cursor-pointer">
                        <Upload className="w-3 h-3" />
                        <span>{t.receiptUrl ? 'Tukar' : 'Upload Resit'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            compressImageToDataUrl(file, 1400, 0.92, (url) => {
                              onUpdateTabungReceipt(t.id, url);
                            });
                          }}
                        />
                      </label>
                    </div>
                  </td>
                  <td
                    className={`py-3 text-right font-bold tabular-nums ${
                      t.type === 'Masuk' ? 'text-[#15803D]' : 'text-[#BE185D]'
                    }`}
                  >
                    {t.type === 'Masuk' ? '+' : '-'}
                    {t.amount.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Lightbox Pratonton Gambar Acara & Resit Tabung */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-xl w-full p-4 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-editorial font-bold text-lg text-[#1E293B] truncate">
                {previewImage.title}
              </h3>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>{t(lang, 'close')}</span>
              </button>
            </div>
            <img
              src={previewImage.url}
              alt={previewImage.title}
              referrerPolicy="no-referrer"
              className="w-full max-h-[70vh] object-contain rounded-2xl bg-slate-50"
            />
          </div>
        </div>
      )}
    </section>
  );
}
