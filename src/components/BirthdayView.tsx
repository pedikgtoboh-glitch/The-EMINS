import { useMemo, useState, type FormEvent } from 'react';
import { Bell, Edit3, Eraser, KeyRound, Lock, MessageCircle, Search, X } from 'lucide-react';
import {
  compareMembersOldestFirst,
  deduplicateMembersForBirthday,
  getPortalDisplayName,
  type FamilyMember,
  type GenerationLevel,
  type MemberStatus,
} from '../data/familyData';
import { formatGenerationLabel, t, type AppLang } from '../utils/i18n';
import { calculateAgeYears, DatePickerInput } from './DatePickerInput';

interface BirthdayViewProps {
  members: FamilyMember[];
  greetingTemplate: string;
  familyTitle?: string;
  lang?: AppLang;
  isAdmin?: boolean;
  isLocked?: boolean;
  pendingCount?: number;
  onEditBirthday?: (payload: {
    memberId: string;
    memberName: string;
    generation: GenerationLevel;
    birthDate: string;
    passedDate?: string;
    status: MemberStatus;
    submittedBy: string;
  }) => void;
  onRequestEditAccess?: (requesterName: string, reason: string) => void;
  onZoomImage?: (src: string, title?: string) => void;
}

const MONTH_LABELS_MS = [
  'Semua Bulan',
  'Januari',
  'Februari',
  'Mac',
  'April',
  'Mei',
  'Jun',
  'Julai',
  'Ogos',
  'September',
  'Oktober',
  'November',
  'Disember',
];

const MONTH_LABELS_EN = [
  'All Months',
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const SHORT_MONTHS_MS = [
  '',
  'Jan',
  'Feb',
  'Mac',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Ogo',
  'Sep',
  'Okt',
  'Nov',
  'Dis',
];

const SHORT_MONTHS_EN = [
  '',
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function parseDate(ddmmyyyy: string): { day: number; month: number; year: number } {
  const parts = ddmmyyyy.split('/').map((x) => parseInt(x, 10));
  return {
    day: Number.isFinite(parts[0]) ? parts[0] : 1,
    month: Number.isFinite(parts[1]) ? parts[1] : 1,
    year: Number.isFinite(parts[2]) ? parts[2] : 1990,
  };
}

function getDaysUntilBirthday(birthDate: string): number {
  const { day, month } = parseDate(birthDate);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let next = new Date(now.getFullYear(), month - 1, day);
  if (next < today) {
    next = new Date(now.getFullYear() + 1, month - 1, day);
  }
  return Math.round((next.getTime() - today.getTime()) / (1000 * 3600 * 24));
}

export function BirthdayView({
  members,
  greetingTemplate,
  familyTitle = '',
  lang = 'ms',
  isAdmin = false,
  isLocked = false,
  pendingCount = 0,
  onEditBirthday,
  onRequestEditAccess,
  onZoomImage,
}: BirthdayViewProps) {
  const MONTH_LABELS = lang === 'en' ? MONTH_LABELS_EN : MONTH_LABELS_MS;
  const SHORT_MONTHS = lang === 'en' ? SHORT_MONTHS_EN : SHORT_MONTHS_MS;
  const [genFilter, setGenFilter] = useState<'Semua' | GenerationLevel>('Semua');
  const [yearFilter, setYearFilter] = useState<string>('Semua');
  const [monthFilter, setMonthFilter] = useState<number>(0); // 0 = Semua
  const [branchFilter, setBranchFilter] = useState<string>('Semua');
  const [familyNameQuery, setFamilyNameQuery] = useState<string>('');
  const [sortMode, setSortMode] = useState<'upcoming' | 'oldest'>('upcoming');

  const [editingMember, setEditingMember] = useState<FamilyMember | null>(null);
  const [editBirthDate, setEditBirthDate] = useState('');
  const [editPassedDate, setEditPassedDate] = useState('');
  const [editSubmittedBy, setEditSubmittedBy] = useState('');
  const [submittedNotice, setSubmittedNotice] = useState('');

  const [showRequestModal, setShowRequestModal] = useState(false);
  const [reqName, setReqName] = useState('');
  const [reqReason, setReqReason] = useState('');

  const canEditDirectlyOrSubmit = isAdmin || !isLocked;

  const livingMembers = useMemo(
    () =>
      deduplicateMembersForBirthday(
        members.filter((m) => m.status === 'Hidup' && !(m.passedDate || '').trim())
      ),
    [members]
  );

  const availableYears = useMemo(() => {
    const set = new Set<string>();
    livingMembers.forEach((m) => {
      const yr = parseDate(m.birthDate).year;
      if (yr > 1900) set.add(String(yr));
    });
    return Array.from(set).sort((a, b) => Number(b) - Number(a));
  }, [livingMembers]);

  const availableBranches = useMemo(() => {
    const set = new Set<string>();
    livingMembers.forEach((m) => {
      if (m.branch) set.add(m.branch);
    });
    return Array.from(set).sort();
  }, [livingMembers]);

  const filteredBirthdays = useMemo(() => {
    const q = familyNameQuery.trim().toLowerCase();
    return livingMembers
      .filter((m) => {
        const { month, year } = parseDate(m.birthDate);
        const matchGen = genFilter === 'Semua' || m.generation === genFilter;
        const matchYear = yearFilter === 'Semua' || String(year) === yearFilter;
        const matchMonth = monthFilter === 0 || month === monthFilter;
        const matchBranch = branchFilter === 'Semua' || m.branch === branchFilter;
        const matchName =
          !q ||
          m.name.toLowerCase().includes(q) ||
          m.branch.toLowerCase().includes(q);
        return matchGen && matchYear && matchMonth && matchBranch && matchName;
      })
      .map((m) => ({
        member: m,
        daysLeft: getDaysUntilBirthday(m.birthDate),
        parts: parseDate(m.birthDate),
      }))
      .sort((a, b) => {
        if (sortMode === 'oldest') {
          return compareMembersOldestFirst(a.member, b.member);
        }
        if (a.daysLeft !== b.daysLeft) return a.daysLeft - b.daysLeft;
        return compareMembersOldestFirst(a.member, b.member);
      });
  }, [livingMembers, genFilter, yearFilter, monthFilter, branchFilter, familyNameQuery, sortMode]);

  const anniversaryList = useMemo(
    () => livingMembers.filter((m) => Boolean(m.anniversaryDate)),
    [livingMembers]
  );

  const handleClearFilters = () => {
    setGenFilter('Semua');
    setYearFilter('Semua');
    setMonthFilter(0);
    setBranchFilter('Semua');
    setFamilyNameQuery('');
  };

  const openEditModal = (m: FamilyMember) => {
    setEditingMember(m);
    setEditBirthDate(m.birthDate || '');
    setEditPassedDate(m.passedDate || '');
    setEditSubmittedBy('');
  };

  const handleSaveBirthday = (e: FormEvent) => {
    e.preventDefault();
    if (!editingMember || !onEditBirthday) return;
    onEditBirthday({
      memberId: editingMember.id,
      memberName: editingMember.name,
      generation: editingMember.generation,
      birthDate: editBirthDate.trim() || editingMember.birthDate,
      passedDate: editPassedDate.trim(),
      status: editPassedDate.trim() ? 'Telah Pergi' : 'Hidup',
      submittedBy: isAdmin ? 'Admin' : editSubmittedBy.trim() || 'Ahli Keluarga',
    });
    setSubmittedNotice(
      isAdmin
        ? `Tarikh lahir ${editingMember.name} telah dikemaskini terus oleh Admin.`
        : `Permohonan kemas kini tarikh ${editingMember.name} telah dihantar untuk kelulusan Admin sebelum dipaparkan.`
    );
    setEditingMember(null);
  };

  const handleSubmitRequestAccess = (e: FormEvent) => {
    e.preventDefault();
    if (!reqName.trim() || !onRequestEditAccess) return;
    onRequestEditAccess(reqName.trim(), reqReason.trim() || 'Mohon akses edit bahagian Birthday');
    setSubmittedNotice(
      `Permohonan akses edit oleh ${reqName.trim()} telah dihantar kepada Admin. Sila tunggu kelulusan.`
    );
    setReqName('');
    setReqReason('');
    setShowRequestModal(false);
  };

  return (
    <section aria-label="Senarai Hari Jadi Keluarga" className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="font-script text-2xl text-[#DB2777]">{t(lang, 'birthdayEyebrow')}</p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#1E293B]">
            {t(lang, 'birthdayTitle')} · {getPortalDisplayName(familyTitle)}
          </h1>
          <p className="text-sm text-slate-600 mt-1 tabular-nums">
            {lang === 'en'
              ? `Showing ${filteredBirthdays.length} of ${livingMembers.length} living members (duplicates merged).`
              : `Menunjukkan ${filteredBirthdays.length} daripada ${livingMembers.length} ahli yang masih hidup (nama bertindih digabungkan).`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isLocked && !isAdmin && onRequestEditAccess && (
            <button
              type="button"
              onClick={() => setShowRequestModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#E8F4FC] border border-[#0284C7]/40 text-[#0369A1] text-xs font-semibold hover:bg-[#D5ECFA] transition cursor-pointer min-h-[40px]"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'Request Edit Access' : 'Mohon Akses Edit'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleClearFilters}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FDF0F5] border border-[#F9C6DC] text-[#BE185D] text-xs font-semibold hover:bg-[#FCE2EE] transition cursor-pointer self-start md:self-auto min-h-[40px]"
          >
            <Eraser className="w-3.5 h-3.5" />
            <span>{lang === 'en' ? 'Clear Filters' : 'Clear Tapisan'}</span>
          </button>
        </div>
      </div>

      {isLocked && !isAdmin && (
        <div className="rounded-2xl bg-[#FDF0F5] border border-[#F9C6DC] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#BE185D]">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 shrink-0" />
            <span>
              Fungsi edit bahagian <strong>Birthday</strong> sedang dikunci oleh Admin buat sementara waktu.
            </span>
          </div>
          {onRequestEditAccess && (
            <button
              type="button"
              onClick={() => setShowRequestModal(true)}
              className="px-3 py-1.5 rounded-lg bg-[#BE185D] text-white font-semibold cursor-pointer"
            >
              Mohon Akses Edit
            </button>
          )}
        </div>
      )}

      {(pendingCount > 0 || submittedNotice) && (
        <div className="rounded-2xl bg-[#E8F4FC] border border-[#A5D4F3] px-4 py-3 flex items-start gap-2.5 text-xs text-[#0369A1]">
          <Bell className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            {submittedNotice && <p className="font-semibold">{submittedNotice}</p>}
            {pendingCount > 0 && (
              <p>
                Terdapat <strong>{pendingCount}</strong> kemas kini/permohonan ahli keluarga sedang menunggu kelulusan Admin sebelum dipaparkan secara rasmi.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Multi-Criteria Filter Panel */}
      <div className="bg-white rounded-3xl border border-[#CBE6F7] shadow-sm p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 mr-1">
              {lang === 'en' ? 'Generation:' : 'Generasi:'}
            </span>
            {(['Semua', '1st Gen', '2nd Gen', '3rd Gen'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGenFilter(g)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  genFilter === g
                    ? 'bg-[#0284C7] text-white shadow-sm'
                    : 'bg-[#E8F4FC] text-[#0369A1] hover:bg-[#D5ECFA]'
                }`}
              >
                {g === 'Semua' ? t(lang, 'filterAllGen') : formatGenerationLabel(g, lang)}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F8FBFE] border border-[#CBE6F7]">
            <button
              type="button"
              onClick={() => setSortMode('upcoming')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                sortMode === 'upcoming' ? 'bg-[#15803D] text-white' : 'text-slate-600'
              }`}
            >
              {lang === 'en' ? 'Upcoming First' : 'Terdekat'}
            </button>
            <button
              type="button"
              onClick={() => setSortMode('oldest')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                sortMode === 'oldest' ? 'bg-[#0284C7] text-white' : 'text-slate-600'
              }`}
            >
              {lang === 'en' ? 'Oldest First' : 'Umur (Paling Tua Atas)'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Tapis Mengikut Tahun Lahir
            </label>
            <select
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-[#F7FBFE] border border-[#CBE6F7] text-xs font-medium text-slate-800"
            >
              <option value="Semua">Semua Tahun</option>
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  Tahun {yr}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Tapis Mengikut Bulan
            </label>
            <select
              value={monthFilter}
              onChange={(e) => setMonthFilter(Number(e.target.value))}
              className="w-full px-3 py-2.5 rounded-xl bg-[#F4FBF6] border border-[#BEE8C8] text-xs font-medium text-slate-800"
            >
              {MONTH_LABELS.map((label, idx) => (
                <option key={label} value={idx}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Tapis Mengikut Cabang Keluarga
            </label>
            <select
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-[#FDF4F8] border border-[#F7CBE0] text-xs font-medium text-slate-800"
            >
              <option value="Semua">Semua Cabang Keluarga</option>
              {availableBranches.map((br) => (
                <option key={br} value={br}>
                  {br}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Cari Nama Ahli / Keluarga
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                list="portal-member-names"
                value={familyNameQuery}
                onChange={(e) => setFamilyNameQuery(e.target.value)}
                placeholder="Taip nama..."
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white border border-[#CBE6F7] text-xs"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Birthday Cards */}
      {filteredBirthdays.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#CBE6F7] p-10 text-center space-y-3">
          <p className="text-sm text-slate-500">
            Tiada ahli keluarga ditemui untuk tapisan ini.
          </p>
          <button
            type="button"
            onClick={handleClearFilters}
            className="px-4 py-2 rounded-xl bg-[#0284C7] text-white text-xs font-semibold cursor-pointer"
          >
            Set Semula Tapisan
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredBirthdays.map(({ member, daysLeft, parts }) => {
            const age = calculateAgeYears(member.birthDate, member.passedDate) ?? Math.max(0, new Date().getFullYear() - parts.year);
            const greetingMsg = encodeURIComponent(
              greetingTemplate.replace('{NAMA}', member.name)
            );
            const isToday = daysLeft === 0;
            const isSoon = daysLeft <= 7;
            const waDigits = (member.phone || '').replace(/[^0-9]/g, '');
            const waHref = waDigits
              ? `https://wa.me/${waDigits}?text=${greetingMsg}`
              : `https://wa.me/?text=${greetingMsg}`;

            return (
              <div
                key={member.id}
                className={`rounded-3xl p-5 border flex flex-col justify-between gap-4 transition ${
                  isToday
                    ? 'bg-[#FDF0F5] border-[#F472B6]'
                    : isSoon
                      ? 'bg-[#ECF8EE] border-[#86EFAC]'
                      : 'bg-white border-[#CBE6F7]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    {member.photoUrl && (
                      <button
                        type="button"
                        onClick={() => onZoomImage?.(member.photoUrl!, member.name)}
                        title={t(lang, 'zoomHint')}
                        className="w-11 h-11 rounded-full overflow-hidden border border-[#CBE6F7] shrink-0 cursor-zoom-in"
                      >
                        <img
                          src={member.photoUrl}
                          alt={member.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-top"
                        />
                      </button>
                    )}
                    <div className="min-w-0">
                      <div
                        className={`text-xs font-bold tabular-nums ${
                          isToday
                            ? 'text-[#BE185D]'
                            : isSoon
                              ? 'text-[#15803D]'
                              : 'text-[#0284C7]'
                        }`}
                      >
                        {isToday ? t(lang, 'todayBirthday') : `${daysLeft} ${t(lang, 'daysLeft')}`}
                      </div>
                      <h3 className="font-editorial font-bold text-lg text-[#1E293B] mt-0.5 truncate">
                        {member.name}
                      </h3>
                      <p className="text-xs text-slate-600 mt-1 tabular-nums">
                        {formatGenerationLabel(member.generation, lang)} · {member.branch || 'Keluarga'} · {lang === 'en' ? `Age ${age}` : `Umur ${age} tahun`}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-editorial font-bold text-xl text-[#15803D] tabular-nums">
                      {String(parts.day).padStart(2, '0')} {SHORT_MONTHS[parts.month]}
                    </div>
                    <div className="text-[11px] text-slate-500 tabular-nums">{parts.year}</div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={
                      waDigits
                        ? 'Hantar ucapan WhatsApp terus'
                        : 'Hantar ucapan WhatsApp (pilih kenalan)'
                    }
                    className="flex-1 py-2.5 rounded-xl bg-[#ECF8EE] border border-[#A7E6B7] text-[#15803D] text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#DCF4E1] transition"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>{lang === 'en' ? 'WhatsApp Greeting' : 'Ucapan WhatsApp'}</span>
                  </a>

                  {onEditBirthday && (
                    <button
                      type="button"
                      disabled={!canEditDirectlyOrSubmit}
                      onClick={() => openEditModal(member)}
                      title={
                        canEditDirectlyOrSubmit
                          ? 'Edit tarikh lahir / meninggal'
                          : 'Bahagian Birthday dikunci oleh Admin'
                      }
                      className={`px-3 py-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 shrink-0 ${
                        canEditDirectlyOrSubmit
                          ? 'bg-[#E8F4FC] border-[#A5D4F3] text-[#0284C7] hover:bg-[#D5ECFA] cursor-pointer'
                          : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Wedding Anniversaries */}
      {anniversaryList.length > 0 && (
        <div className="bg-white rounded-3xl border border-[#F7CBE0] p-6 space-y-4">
          <h2 className="font-editorial text-xl font-bold text-[#1E293B]">
            Ulang Tahun Perkahwinan Keluarga
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {anniversaryList.map((m) => (
              <div
                key={`anniv-${m.id}`}
                className="p-4 rounded-2xl bg-[#FDF4F8] border border-[#F9D6E6]"
              >
                <div className="font-semibold text-sm text-[#1E293B]">
                  {m.name} &amp; {m.spouse}
                </div>
                <div className="text-xs text-[#BE185D] font-semibold mt-1 tabular-nums">
                  Tarikh Perkahwinan: {m.anniversaryDate}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal Edit Tarikh Birthday */}
      {editingMember && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveBirthday}
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#CBE6F7] space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-editorial text-xl font-bold text-[#1E293B]">
                  {lang === 'en' ? 'Edit Date' : 'Edit Tarikh'} — {editingMember.name}
                </h3>
                <p className="text-xs text-slate-500">
                  {isAdmin
                    ? lang === 'en'
                      ? 'Admin mode: changes are updated immediately.'
                      : 'Mod Admin: perubahan terus dikemaskini.'
                    : lang === 'en'
                      ? 'Changes require Admin approval before publishing.'
                      : 'Perubahan perlu kelulusan Admin sebelum dipaparkan.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>{t(lang, 'close')}</span>
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {t(lang, 'birthDateLabel')}
              </label>
              <DatePickerInput
                value={editBirthDate}
                onChange={setEditBirthDate}
                placeholder={t(lang, 'birthDateLabel')}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {t(lang, 'deathDateLabel')}
              </label>
              <DatePickerInput
                value={editPassedDate}
                onChange={setEditPassedDate}
                placeholder={t(lang, 'deathDateLabel')}
              />
            </div>

            {!isAdmin && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {lang === 'en' ? 'Sender Name (Family Member)' : 'Nama Pengirim (Ahli Keluarga)'}
                </label>
                <input
                  type="text"
                  list="portal-member-names"
                  required
                  value={editSubmittedBy}
                  onChange={(e) => setEditSubmittedBy(e.target.value)}
                  placeholder={t(lang, 'senderPlaceholder')}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-xs"
                />
              </div>
            )}

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="flex-1 py-2.5 rounded-xl border border-[#CBE6F7] text-xs font-semibold text-slate-600 cursor-pointer"
              >
                {t(lang, 'close')}
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-[#0284C7] text-white text-xs font-semibold cursor-pointer"
              >
                {isAdmin ? t(lang, 'save') : lang === 'en' ? 'Submit for Approval' : 'Hantar Untuk Kelulusan'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Mohon Akses Edit */}
      {showRequestModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSubmitRequestAccess}
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#F9C6DC] space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-editorial text-xl font-bold text-[#1E293B]">
                  {lang === 'en' ? 'Request Birthday Edit Access' : 'Mohon Akses Edit Birthday'}
                </h3>
                <p className="text-xs text-slate-500">
                  {lang === 'en'
                    ? 'Admin will receive your request to temporarily unlock editing.'
                    : 'Admin akan menerima permohonan anda untuk membuka kunci sementara.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowRequestModal(false)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>{t(lang, 'close')}</span>
              </button>
            </div>
            <input
              type="text"
              list="portal-member-names"
              required
              value={reqName}
              onChange={(e) => setReqName(e.target.value)}
              placeholder={lang === 'en' ? 'Your full name' : 'Nama penuh anda'}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-xs"
            />
            <textarea
              rows={3}
              value={reqReason}
              onChange={(e) => setReqReason(e.target.value)}
              placeholder={
                lang === 'en'
                  ? 'Describe details to correct (e.g. Incorrect birth date)'
                  : 'Nyatakan maklumat yang ingin dibetulkan (cth: Tarikh lahir tidak tepat)'
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-xs"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowRequestModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-[#CBE6F7] text-xs font-semibold text-slate-600 cursor-pointer"
              >
                {t(lang, 'close')}
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-[#BE185D] text-white text-xs font-semibold cursor-pointer"
              >
                {lang === 'en' ? 'Send Request' : 'Hantar Permohonan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}

