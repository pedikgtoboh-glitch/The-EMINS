import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Bell,
  Camera,
  Eraser,
  FileImage,
  Filter,
  GitBranch,
  Heart,
  KeyRound,
  Lock,
  MapPin,
  MessageCircle,
  RefreshCw,
  Trash2,
  UserPlus,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  buildHierarchyDirectoryData,
  compareHierarchyStrings,
  compareMembersOldestFirst,
  getPortalDisplayName,
  normalizeParentKey,
  resolveCompleteMemberFamily,
  sortMembersBySiblingOrder,
  type FamilyMember,
  type FamilyUnit,
  type Founder,
  type GenerationLevel,
  type GuestbookEntry,
  type MemberFamilyPayload,
} from '../data/familyData';
import { getGenerationVisualColors } from '../utils/flowchartExport';
import { AVATAR_MAX_DIM, AVATAR_QUALITY, compressImageToDataUrl } from '../utils/imageHelper';
import { formatGenerationLabel, t, type AppLang } from '../utils/i18n';
import { FlowchartPreviewModal } from './FlowchartPreviewModal';
import { MemberFamilyModal } from './MemberFamilyModal';

interface FamilyTreeViewProps {
  founders: Founder[];
  members: FamilyMember[];
  familyUnits: FamilyUnit[];
  guestbook: GuestbookEntry[];
  directoryUnlocked: boolean;
  familyTitle?: string;
  lang?: AppLang;
  isAdmin?: boolean;
  isLocked?: boolean;
  allowThirdGenAddFamily?: boolean;
  pendingCount?: number;
  pendingIds?: Set<string>;
  onRefresh?: () => void;
  onNotify?: (msg: string, type?: 'success' | 'error') => void;
  onAddGuestbook: (entry: {
    targetType: 'Profil';
    targetId: string;
    targetName: string;
    author: string;
    message: string;
  }) => void;
  onSaveMemberFamily: (payload: MemberFamilyPayload) => void;
  onUpdateMemberPhoto?: (memberId: string, photoUrl: string, submittedBy?: string) => void;
  onDeleteMember?: (id: string) => void;
  onRequestEditAccess?: (requesterName: string, reason: string) => void;
  onZoomImage?: (src: string, title?: string) => void;
}

type SelectedPerson =
  | { kind: 'founder'; data: Founder }
  | { kind: 'member'; data: FamilyMember };

export function FamilyTreeView({
  founders,
  members,
  familyUnits,
  guestbook,
  directoryUnlocked,
  familyTitle,
  lang = 'ms',
  isAdmin = false,
  isLocked = false,
  allowThirdGenAddFamily = true,
  pendingCount = 0,
  pendingIds,
  onRefresh,
  onNotify,
  onAddGuestbook,
  onSaveMemberFamily,
  onUpdateMemberPhoto,
  onDeleteMember,
  onRequestEditAccess,
  onZoomImage,
}: FamilyTreeViewProps) {
  const [zoom, setZoom] = useState(1);
  const [selectedGen, setSelectedGen] = useState<'Semua' | GenerationLevel>('Semua');
  const [selectedBranch, setSelectedBranch] = useState<string>('Semua');
  const [selectedSmallFamily, setSelectedSmallFamily] = useState<string>('Semua');
  const [selectedSiblingGroup, setSelectedSiblingGroup] = useState<string>('Semua');
  const [showFlowchartModal, setShowFlowchartModal] = useState(false);
  const [flowchartFocusId, setFlowchartFocusId] = useState<string>('founders');

  const openFlowchartFor = (focusId = 'founders') => {
    setFlowchartFocusId(focusId || 'founders');
    setShowFlowchartModal(true);
  };

  const [drillStack, setDrillStack] = useState<SelectedPerson[]>([]);
  const [familyModalMember, setFamilyModalMember] = useState<FamilyMember | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [prayerAuthor, setPrayerAuthor] = useState('');
  const [prayerMessage, setPrayerMessage] = useState('');

  // Request edit access modal
  const [showRequestAccess, setShowRequestAccess] = useState(false);
  const [reqName, setReqName] = useState('');
  const [reqReason, setReqReason] = useState('');

  const canEdit = isAdmin || !isLocked;

  const hierarchyData = useMemo(
    () => buildHierarchyDirectoryData(founders, members, familyUnits),
    [founders, members, familyUnits]
  );
  const { memberNoMap } = hierarchyData;

  const openPersonProfile = (person: SelectedPerson) => {
    setDrillStack((prev) => {
      if (prev.length > 0 && prev[prev.length - 1].data.id === person.data.id) {
        return prev;
      }
      return [...prev, person];
    });
  };

  const goBackPerson = () => {
    setDrillStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : []));
  };

  const closePersonProfile = () => {
    setDrillStack([]);
  };

  const selectedPerson = drillStack.length > 0 ? drillStack[drillStack.length - 1] : null;

  const activeSelectedPerson = useMemo<SelectedPerson | null>(() => {
    if (!selectedPerson) return null;
    if (selectedPerson.kind === 'founder') {
      const freshFounder = founders.find((f) => f.id === selectedPerson.data.id);
      return { kind: 'founder', data: freshFounder || selectedPerson.data };
    }
    const freshMember = members.find((m) => m.id === selectedPerson.data.id);
    return { kind: 'member', data: freshMember || selectedPerson.data };
  }, [selectedPerson, founders, members]);

  const sortByHierarchy = (list: FamilyMember[]) => {
    return [...list].sort((a, b) => {
      const noA = memberNoMap[a.id];
      const noB = memberNoMap[b.id];
      if (noA && noB) {
        const cmp = compareHierarchyStrings(noA, noB);
        if (cmp !== 0) return cmp;
      } else if (noA) return -1;
      else if (noB) return 1;
      const ordA = typeof a.siblingOrder === 'number' && a.siblingOrder > 0 ? a.siblingOrder : 999999;
      const ordB = typeof b.siblingOrder === 'number' && b.siblingOrder > 0 ? b.siblingOrder : 999999;
      if (ordA !== ordB) return ordA - ordB;
      return compareMembersOldestFirst(a, b);
    });
  };

  const gen1 = useMemo(
    () => sortByHierarchy(members.filter((m) => m.generation === '1st Gen')),
    [members, memberNoMap]
  );

  const visibleGen1 = useMemo(() => {
    if (selectedBranch === 'Semua') return gen1;
    return gen1.filter((m) => m.id === selectedBranch);
  }, [gen1, selectedBranch]);

  const childrenMap = useMemo(() => {
    const map = new Map<string, FamilyMember[]>();
    const memberByNameLower = new Map<string, string>();
    members.forEach((m) => {
      memberByNameLower.set(m.name.trim().toLowerCase(), m.id);
    });

    members.forEach((m) => {
      if (!m.parentId) return;
      const raw = m.parentId.trim();
      const normalized = normalizeParentKey(raw);
      const resolvedId =
        members.some((p) => p.id === raw)
          ? raw
          : members.some((p) => p.id === normalized)
            ? normalized
            : memberByNameLower.get(raw.toLowerCase()) || normalized;

      const list = map.get(resolvedId) || [];
      list.push(m);
      map.set(resolvedId, list);
    });

    map.forEach((list, key) => {
      map.set(key, sortByHierarchy(list));
    });
    return map;
  }, [members, memberNoMap]);

  // Options for Keluarga Kecil Ahli filter
  const smallFamilyOptions = useMemo(() => {
    const opts: { id: string; label: string; headMember?: FamilyMember; unit?: FamilyUnit }[] = [];
    const seenMemberIds = new Set<string>();

    // From members who have a spouse or children
    sortMembersBySiblingOrder(members).forEach((m) => {
      const kids = childrenMap.get(m.id) || [];
      const matchedUnit = familyUnits.find(
        (u) =>
          u.id === `fam-${m.id}` ||
          u.husbandName.trim().toLowerCase() === m.name.trim().toLowerCase() ||
          u.wifeName.trim().toLowerCase() === m.name.trim().toLowerCase()
      );
      if (m.spouse || kids.length > 0 || matchedUnit) {
        seenMemberIds.add(m.id);
        const no = memberNoMap[m.id] ? `${memberNoMap[m.id]} ` : '';
        opts.push({
          id: `mem:${m.id}`,
          label: `${no}${m.name}${m.spouse ? ` & ${m.spouse}` : ''} (${kids.length} anak)`,
          headMember: m,
          unit: matchedUnit,
        });
      }
    });

    // Any familyUnits not linked directly to a member
    familyUnits.forEach((u) => {
      const linked = Array.from(seenMemberIds).some((mid) => u.id === `fam-${mid}`);
      if (!linked) {
        opts.push({
          id: `unit:${u.id}`,
          label: `${u.familyName} (${u.children.length} anak)`,
          unit: u,
        });
      }
    });

    return opts;
  }, [members, familyUnits, childrenMap, memberNoMap]);

  // Options for Adik-Beradik (Sibling groups sorted by hierarchy)
  const siblingGroupOptions = useMemo(() => {
    const opts: { id: string; label: string; siblings: FamilyMember[] }[] = [];
    if (gen1.length > 0) {
      opts.push({
        id: 'founders',
        label: `Adik-Beradik 1st Gen (${gen1.length} orang)`,
        siblings: gen1,
      });
    }
    sortMembersBySiblingOrder(members).forEach((m) => {
      const kids = childrenMap.get(m.id) || [];
      if (kids.length > 0) {
        const no = memberNoMap[m.id] ? `${memberNoMap[m.id]} ` : '';
        opts.push({
          id: m.id,
          label: `Anak ${no}${m.name} (${kids.length} beradik)`,
          siblings: kids,
        });
      }
    });
    return opts;
  }, [gen1, members, childrenMap, memberNoMap]);

  const activeSmallFamily = useMemo(() => {
    if (selectedSmallFamily === 'Semua') return null;
    return smallFamilyOptions.find((o) => o.id === selectedSmallFamily) || null;
  }, [selectedSmallFamily, smallFamilyOptions]);

  const activeSiblingGroup = useMemo(() => {
    if (selectedSiblingGroup === 'Semua') return null;
    return siblingGroupOptions.find((o) => o.id === selectedSiblingGroup) || null;
  }, [selectedSiblingGroup, siblingGroupOptions]);

  const filteredByGenerationList = useMemo(() => {
    if (selectedGen === 'Semua') return [];
    const list = members.filter((m) => {
      if (m.generation !== selectedGen) return false;
      if (selectedBranch !== 'Semua') {
        const no = memberNoMap[m.id] || '';
        const branchNo = memberNoMap[selectedBranch] || '';
        if (branchNo && no && !no.startsWith(`${branchNo}.`) && m.id !== selectedBranch) {
          return false;
        }
      }
      return true;
    });
    return sortByHierarchy(list);
  }, [selectedGen, selectedBranch, members, memberNoMap]);

  const isFilteredListMode =
    selectedGen !== 'Semua' || activeSmallFamily !== null || activeSiblingGroup !== null;

  const personComments = useMemo(() => {
    if (!activeSelectedPerson) return [];
    const targetId = activeSelectedPerson.data.id;
    return guestbook.filter((g) => g.targetId === targetId);
  }, [guestbook, activeSelectedPerson]);

  const handlePhotoUpload = (member: FamilyMember, file?: File | null) => {
    if (!file || !onUpdateMemberPhoto) return;
    if (!canEdit) {
      onNotify?.('Bahagian Salasilah dikunci oleh Admin. Sila mohon akses edit.', 'error');
      return;
    }
    compressImageToDataUrl(file, AVATAR_MAX_DIM, AVATAR_QUALITY, (dataUrl) => {
      onUpdateMemberPhoto(member.id, dataUrl, 'Ahli Salasilah');
    });
  };

  const handleSubmitPrayer = (e: FormEvent) => {
    e.preventDefault();
    if (!activeSelectedPerson || !prayerMessage.trim()) return;
    onAddGuestbook({
      targetType: 'Profil',
      targetId: activeSelectedPerson.data.id,
      targetName: activeSelectedPerson.data.name || 'Kepala Keluarga',
      author: prayerAuthor.trim() || 'Ahli Keluarga',
      message: prayerMessage.trim(),
    });
    onNotify?.('Ucapan & doa berjaya dihantar.');
    setPrayerAuthor('');
    setPrayerMessage('');
  };

  const handleClearFilters = () => {
    setZoom(1);
    setSelectedGen('Semua');
    setSelectedBranch('Semua');
    setSelectedSmallFamily('Semua');
    setSelectedSiblingGroup('Semua');
  };

  const canAddFamilyFor = (member: FamilyMember) => {
    if (!canEdit) return false;
    if (member.generation === '3rd Gen' && !allowThirdGenAddFamily) return false;
    return true;
  };

  const handleSubmitAccessRequest = (e: FormEvent) => {
    e.preventDefault();
    if (!reqName.trim()) {
      onNotify?.('Sila masukkan nama anda.', 'error');
      return;
    }
    onRequestEditAccess?.(reqName.trim(), reqReason.trim() || 'Mohon akses kemas kini salasilah & gambar');
    setReqName('');
    setReqReason('');
    setShowRequestAccess(false);
  };

  const renderMemberCard = (m: FamilyMember, badgeLabel?: string) => {
    const no = memberNoMap[m.id];
    const kids = childrenMap.get(m.id) || [];
    const passed = m.status === 'Telah Pergi' || Boolean(m.passedDate);
    const colors = getGenerationVisualColors(m.generation);
    const isPendingPreview = pendingIds?.has(m.id);
    return (
      <div
        key={m.id}
        className={`rounded-2xl border p-4 space-y-3 transition ${
          passed ? 'bg-slate-50 border-slate-200' : `${colors.cardBg} ${colors.cardBorder}`
        }`}
      >
        <div className="flex items-start justify-between gap-2.5">
          <button
            type="button"
            onClick={() => openPersonProfile({ kind: 'member', data: m })}
            className="flex items-center gap-3 min-w-0 text-left flex-1 cursor-pointer"
          >
            {m.photoUrl ? (
              <img
                src={m.photoUrl}
                alt={m.name}
                referrerPolicy="no-referrer"
                className={`w-12 h-12 rounded-2xl object-cover object-top border shrink-0 ${colors.cardBorder}`}
              />
            ) : (
              <div
                className={`w-12 h-12 rounded-2xl bg-white border ${colors.cardBorder} ${colors.badgeText} font-bold text-xs flex items-center justify-center shrink-0`}
              >
                {m.name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                {no && (
                  <span
                    className={`px-1.5 py-0.5 rounded ${colors.badgeBg} ${colors.badgeText} text-[10px] font-bold tabular-nums`}
                  >
                    No. {no}
                  </span>
                )}
                <span className={`text-[11px] font-semibold ${colors.badgeText}`}>
                  {badgeLabel || m.generation}
                </span>
                {isPendingPreview && (
                  <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold">
                    Sementara · Menunggu Admin
                  </span>
                )}
              </div>
              <div className="font-editorial font-bold text-base text-[#1E293B] truncate mt-0.5">
                {m.name}
              </div>
              <div className="text-[11px] text-slate-500 tabular-nums truncate">
                Lahir: {m.birthDate || '-'}
                {m.passedDate ? ` · Meninggal: ${m.passedDate}` : ''}
              </div>
            </div>
          </button>

          <span
            className={`text-[10px] font-semibold px-2 py-0.5 rounded-md shrink-0 ${
              passed ? 'bg-slate-200 text-slate-600' : `${colors.badgeBg} ${colors.badgeText}`
            }`}
          >
            {passed ? 'Telah Pergi' : 'Hidup'}
          </span>
        </div>

        {(m.spouse || kids.length > 0 || m.location) && (
          <div className="text-xs text-slate-600 bg-white/80 rounded-xl px-3 py-2 border border-white space-y-0.5">
            {m.spouse && (
              <div>
                Pasangan: <strong className="text-[#1E293B]">{m.spouse}</strong>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
              <span>{kids.length} anak</span>
              <span>· {m.maritalStatus || (m.spouse ? 'Berkahwin' : 'Bujang')}</span>
              {m.location && <span>· {m.location}</span>}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          {onUpdateMemberPhoto && canEdit ? (
            <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FDF0F5] border border-[#F9C6DC] text-[#BE185D] text-[11px] font-semibold cursor-pointer hover:bg-[#FCE2EE]">
              <Camera className="w-3 h-3" />
              <span>{m.photoUrl ? 'Tukar Foto' : 'Muat Naik Foto'}</span>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  handlePhotoUpload(m, e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </label>
          ) : (
            <span />
          )}

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => openFlowchartFor(m.id)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#E8F4FC] border border-[#CBE6F7] text-[#0284C7] text-[10px] font-semibold hover:bg-[#D5ECFA] cursor-pointer"
            >
              <GitBranch className="w-3 h-3" />
              <span>Carta Alir</span>
            </button>
            {canAddFamilyFor(m) && (
              <button
                type="button"
                onClick={() => setFamilyModalMember(m)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E8F4FC] border border-[#CBE6F7] text-[#0284C7] text-[11px] font-semibold hover:bg-[#D5ECFA] cursor-pointer"
              >
                <UserPlus className="w-3 h-3" />
                <span>+ Pasangan &amp; Anak</span>
              </button>
            )}
            {canEdit && onDeleteMember && (
              <button
                type="button"
                onClick={() => {
                  if (confirmDeleteId === m.id) {
                    setConfirmDeleteId(null);
                    onDeleteMember(m.id);
                  } else {
                    setConfirmDeleteId(m.id);
                    setTimeout(() => setConfirmDeleteId((cur) => (cur === m.id ? null : cur)), 4000);
                  }
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FDF0F5] border border-[#F9C6DC] text-[#BE185D] text-[11px] font-semibold hover:bg-[#FCE2EE] cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>{confirmDeleteId === m.id ? 'Sahkan?' : 'Padam'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <section aria-label="Pokok Keluarga Interaktif" className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="font-script text-2xl text-[#DB2777]">
            {lang === 'en' ? 'Visual Lineage' : 'Salasilah Visual'}
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#1E293B]">
            {t(lang, 'treeTitle')}
          </h1>
          <p className="text-sm text-slate-600 mt-1">{t(lang, 'treeSubtitle')}</p>
        </div>

        {/* Zoom, Depth, Refresh & Flowchart Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (onRefresh) onRefresh();
              else onNotify?.('Paparan Salasilah disegarkan mengikut susunan hierarki terkini.');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#CBE6F7] text-xs font-semibold text-[#0284C7] hover:bg-[#E8F4FC] cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{lang === 'en' ? 'Refresh' : 'Refresh'}</span>
          </button>

          <button
            type="button"
            onClick={() => openFlowchartFor('founders')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#0369A1] cursor-pointer shadow-sm"
          >
            <FileImage className="w-3.5 h-3.5" />
            <span>
              {lang === 'en'
                ? 'Generate Flowchart (PNG / PDF)'
                : 'Jana Carta Alir Keluarga (Gambar & PDF)'}
            </span>
          </button>

          <div className="flex items-center gap-1 bg-white border border-[#CBE6F7] rounded-xl px-2 py-1">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.1).toFixed(2))))}
              aria-label="Zum keluar"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 hover:bg-[#E8F4FC] cursor-pointer"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-xs font-semibold tabular-nums px-1.5 text-[#1E293B]">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.4, Number((z + 0.1).toFixed(2))))}
              aria-label="Zum masuk"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 hover:bg-[#E8F4FC] cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleClearFilters}
              aria-label="Clear dan set semula"
              className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg text-xs font-semibold text-[#BE185D] bg-[#FDF0F5] hover:bg-[#FCE2EE] cursor-pointer"
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>
        </div>
      </div>

      {/* Legend Warna Mengikut Generasi */}
      <div className="flex flex-wrap items-center gap-2 bg-white rounded-2xl border border-[#CBE6F7] px-4 py-2.5 text-[11px] font-semibold">
        <span className="text-slate-500 mr-1">Warna Generasi:</span>
        {(['Pengasas', '1st Gen', '2nd Gen', '3rd Gen'] as const).map((g) => {
          const c = getGenerationVisualColors(g);
          return (
            <span
              key={g}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border ${c.cardBg} ${c.cardBorder} ${c.badgeText}`}
            >
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: c.strokeHex }} />
              <span>{g}</span>
            </span>
          );
        })}
      </div>

      {/* Lock Banner / Family Pending Banner */}
      {isLocked && !isAdmin && (
        <div className="bg-[#FDF0F5] border border-[#F9C6DC] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Lock className="w-5 h-5 text-[#BE185D] shrink-0 mt-0.5" />
            <div className="text-xs space-y-0.5">
              <div className="font-bold text-[#1E293B]">
                Kemaskini &amp; Penambahan Salasilah Dikunci Buat Sementara oleh Admin
              </div>
              <p className="text-slate-600">
                Paparan salasilah boleh dilayari seperti biasa. Sekiranya perlu mengemas kini foto atau ahli keluarga, sila mohon akses daripada Admin.
              </p>
            </div>
          </div>
          {onRequestEditAccess && (
            <button
              type="button"
              onClick={() => setShowRequestAccess(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#BE185D] text-white text-xs font-semibold hover:bg-[#9D174D] cursor-pointer shrink-0"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Mohon Akses Edit</span>
            </button>
          )}
        </div>
      )}

      {!isAdmin && pendingCount > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 flex items-center gap-3 text-xs">
          <Bell className="w-4 h-4 text-amber-700 shrink-0" />
          <span className="text-[#1E293B]">
            Terdapat <strong className="text-amber-800">{pendingCount} perubahan</strong> dipaparkan secara <strong>sementara</strong> sehingga Admin meluluskannya.
          </span>
        </div>
      )}

      {/* Tapisan Salasilah: Generasi, Cabang, Keluarga Kecil Ahli & Adik-Beradik */}
      <div className="bg-white rounded-2xl border border-[#CBE6F7] p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#1E293B]">
            <Filter className="w-4 h-4 text-[#0284C7]" />
            <span>Tapisan Salasilah Keluarga</span>
          </div>
          {!allowThirdGenAddFamily && (
            <span className="text-[11px] font-medium text-slate-500">
              Butang + Keluarga untuk 3rd Gen ditutup oleh Admin
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* 1. Tapisan Generasi */}
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-slate-600">
              Ikut Generasi
            </label>
            <select
              aria-label="Tapis generasi"
              value={selectedGen}
              onChange={(e) => {
                setSelectedGen(e.target.value as 'Semua' | GenerationLevel);
                setSelectedSmallFamily('Semua');
                setSelectedSiblingGroup('Semua');
              }}
              className="w-full px-3 py-2 rounded-xl bg-[#F7FBFE] border border-[#CBE6F7] text-xs font-medium text-[#1E293B] min-h-[40px]"
            >
              <option value="Semua">{t(lang, 'filterAllGen')}</option>
              <option value="1st Gen">
                {formatGenerationLabel('1st Gen', lang)} ({gen1.length} {t(lang, 'peopleUnit')})
              </option>
              <option value="2nd Gen">
                {formatGenerationLabel('2nd Gen', lang)} (
                {members.filter((m) => m.generation === '2nd Gen').length} {t(lang, 'peopleUnit')})
              </option>
              <option value="3rd Gen">
                {formatGenerationLabel('3rd Gen', lang)} (
                {members.filter((m) => m.generation === '3rd Gen').length} {t(lang, 'peopleUnit')})
              </option>
            </select>
          </div>

          {/* 2. Tapisan Cabang 1st Gen */}
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-slate-600">
              Cabang Keluarga 1st Gen
            </label>
            <select
              aria-label="Tapis cabang 1st Gen"
              value={selectedBranch}
              onChange={(e) => setSelectedBranch(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#F7FBFE] border border-[#CBE6F7] text-xs font-medium text-[#1E293B] min-h-[40px]"
            >
              <option value="Semua">Semua Cabang ({gen1.length} cabang)</option>
              {gen1.map((g, i) => (
                <option key={g.id} value={g.id}>
                  {memberNoMap[g.id] || `1.${i + 1}`} · {g.name}
                </option>
              ))}
            </select>
          </div>

          {/* 3. Tapisan Keluarga Kecil Ahli */}
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-slate-600">
              Keluarga Kecil Ahli
            </label>
            <select
              aria-label="Tapis keluarga kecil ahli"
              value={selectedSmallFamily}
              onChange={(e) => {
                setSelectedSmallFamily(e.target.value);
                setSelectedSiblingGroup('Semua');
                setSelectedGen('Semua');
              }}
              className="w-full px-3 py-2 rounded-xl bg-[#F7FBFE] border border-[#CBE6F7] text-xs font-medium text-[#1E293B] min-h-[40px]"
            >
              <option value="Semua">Semua Keluarga Kecil ({smallFamilyOptions.length})</option>
              {smallFamilyOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* 4. Tapisan Adik-Beradik */}
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-slate-600">
              Susunan Adik-Beradik
            </label>
            <select
              aria-label="Tapis adik beradik"
              value={selectedSiblingGroup}
              onChange={(e) => {
                setSelectedSiblingGroup(e.target.value);
                setSelectedSmallFamily('Semua');
                setSelectedGen('Semua');
              }}
              className="w-full px-3 py-2 rounded-xl bg-[#F7FBFE] border border-[#CBE6F7] text-xs font-medium text-[#1E293B] min-h-[40px]"
            >
              <option value="Semua">Semua Kumpulan Adik-Beradik</option>
              {siblingGroupOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Mode Paparan Bertapis (Keluarga Kecil / Adik-Beradik / Generasi Tertentu) */}
      {activeSmallFamily && (
        <div className="bg-white rounded-3xl border border-[#CBE6F7] p-6 space-y-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8F4FC] pb-4">
            <div>
              <span className="text-xs font-semibold text-[#0284C7]">Keluarga Kecil Ahli</span>
              <h2 className="font-editorial text-2xl font-bold text-[#1E293B]">
                {activeSmallFamily.unit?.familyName || activeSmallFamily.headMember?.name}
              </h2>
              <p className="text-xs text-slate-500">
                Pasangan &amp; susunan anak mengikut urutan adik-beradik.
              </p>
            </div>
            {activeSmallFamily.headMember && canAddFamilyFor(activeSmallFamily.headMember) && (
              <button
                type="button"
                onClick={() => setFamilyModalMember(activeSmallFamily.headMember!)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0284C7] text-white text-xs font-semibold cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Edit Pasangan &amp; Anak</span>
              </button>
            )}
          </div>

          {/* Ketua Keluarga Kecil & Pasangan */}
          {activeSmallFamily.headMember ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {renderMemberCard(activeSmallFamily.headMember, 'Ketua Unit')}
              <div className="rounded-2xl border border-[#F9C6DC] bg-[#FDF0F5]/60 p-4 flex items-center gap-3">
                {activeSmallFamily.unit?.wifePhotoUrl || activeSmallFamily.unit?.husbandPhotoUrl ? (
                  <img
                    src={
                      activeSmallFamily.unit.wifeName.trim().toLowerCase() ===
                      activeSmallFamily.headMember.name.trim().toLowerCase()
                        ? activeSmallFamily.unit.husbandPhotoUrl
                        : activeSmallFamily.unit.wifePhotoUrl
                    }
                    alt={activeSmallFamily.headMember.spouse || 'Pasangan'}
                    className="w-12 h-12 rounded-2xl object-cover border border-[#F9C6DC] shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-2xl bg-white border border-[#F9C6DC] text-[#BE185D] font-bold text-xs flex items-center justify-center shrink-0">
                    {(activeSmallFamily.headMember.spouse || 'PS').slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-[#BE185D]">Pasangan</div>
                  <div className="font-editorial font-bold text-base text-[#1E293B] truncate">
                    {activeSmallFamily.headMember.spouse || 'Belum diisi'}
                  </div>
                  {(activeSmallFamily.headMember.spouseBirthDate ||
                    activeSmallFamily.headMember.spousePassedDate) && (
                    <div className="text-[11px] text-slate-500 tabular-nums">
                      Lahir: {activeSmallFamily.headMember.spouseBirthDate || '-'}
                      {activeSmallFamily.headMember.spousePassedDate
                        ? ` · Meninggal: ${activeSmallFamily.headMember.spousePassedDate}`
                        : ''}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : activeSmallFamily.unit ? (
            <div className="p-4 rounded-2xl bg-[#F7FBFE] border border-[#CBE6F7] text-xs space-y-1">
              <div className="font-bold text-sm text-[#1E293B]">
                {activeSmallFamily.unit.husbandName} &amp; {activeSmallFamily.unit.wifeName}
              </div>
              <div className="text-slate-500">{activeSmallFamily.unit.location}</div>
            </div>
          ) : null}

          {/* Senarai Anak Mengikut Urutan */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold text-slate-600 uppercase tracking-wide">
              Senarai Anak-Anak (Mengikut Urutan)
            </h3>
            {activeSmallFamily.headMember &&
            (childrenMap.get(activeSmallFamily.headMember.id) || []).length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {(childrenMap.get(activeSmallFamily.headMember.id) || []).map((child, idx) =>
                  renderMemberCard(child, `Anak ke-${idx + 1} · ${child.generation}`)
                )}
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-[#F7FBFE] border border-dashed border-[#CBE6F7] text-xs text-slate-500">
                Belum ada anak direkodkan dalam unit keluarga ini.
              </div>
            )}
          </div>
        </div>
      )}

      {activeSiblingGroup && (
        <div className="bg-white rounded-3xl border border-[#B7E4C0] p-6 space-y-4 shadow-sm">
          <div className="border-b border-[#ECF8EE] pb-3">
            <span className="text-xs font-semibold text-[#15803D]">Susunan Adik-Beradik</span>
            <h2 className="font-editorial text-2xl font-bold text-[#1E293B]">
              {activeSiblingGroup.label}
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeSiblingGroup.siblings.map((sib, idx) =>
              renderMemberCard(sib, `Anak ke-${idx + 1} · ${sib.generation}`)
            )}
          </div>
        </div>
      )}

      {selectedGen !== 'Semua' && !activeSmallFamily && !activeSiblingGroup && (
        <div className="bg-white rounded-3xl border border-[#CBE6F7] p-6 space-y-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8F4FC] pb-3">
            <div>
              <span className="text-xs font-semibold text-[#0284C7]">Tapisan Generasi</span>
              <h2 className="font-editorial text-2xl font-bold text-[#1E293B]">
                Senarai Ahli {selectedGen} ({filteredByGenerationList.length} orang)
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setSelectedGen('Semua')}
              className="text-xs font-semibold text-[#0284C7] hover:underline cursor-pointer"
            >
              Kembali ke Pokok Penuh &rarr;
            </button>
          </div>
          {filteredByGenerationList.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              Tiada ahli keluarga ditemui untuk tapisan generasi ini.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredByGenerationList.map((m) => renderMemberCard(m))}
            </div>
          )}
        </div>
      )}

      {/* Interactive Zoomable Tree Canvas (Paparan Penuh) */}
      {!isFilteredListMode && (
        <div className="bg-white rounded-3xl border border-[#CBE6F7] shadow-sm overflow-x-auto p-6 sm:p-8">
          <div
            className="origin-top-left transition-transform duration-150 min-w-[780px]"
            style={{ transform: `scale(${zoom})`, width: `${100 / zoom}%` }}
          >
            {/* Root: Pengasas */}
            <div className="flex flex-col items-center">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0284C7] mb-3">
                <GitBranch className="w-4 h-4" />
                <span>No. 1 · Pengasas Utama {getPortalDisplayName(familyTitle || '')}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl w-full">
                {founders.map((f) => {
                  const fColors = getGenerationVisualColors('Pengasas');
                  return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => openPersonProfile({ kind: 'founder', data: f })}
                    className={`${fColors.cardBg} hover:opacity-95 border ${fColors.cardBorder} rounded-2xl p-4 text-left transition cursor-pointer shadow-sm flex items-center gap-3`}
                  >
                    {f.photoUrl ? (
                      <img
                        src={f.photoUrl}
                        alt={f.name}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-2xl object-cover object-top border border-[#F9C6DC] shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-2xl bg-white border border-[#F9C6DC] text-[#BE185D] font-bold text-xs flex items-center justify-center shrink-0">
                        {(f.name || 'KK').slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="font-editorial font-bold text-lg text-[#1E293B] truncate">
                        {f.name || f.role || 'Kepala Keluarga (Belum Diisi)'}
                      </div>
                      <div className="text-xs text-slate-600 mt-1 tabular-nums">
                        {f.birthDate || f.passedDate || f.location
                          ? `Lahir: ${f.birthDate || '-'} · Meninggal: ${f.passedDate || '-'}${f.location ? ` · ${f.location}` : ''}`
                          : 'Sila kemas kini butiran di halaman Admin'}
                      </div>
                    </div>
                  </button>
                );
                })}
              </div>

              {/* Vertical Connector */}
              <div className="w-px h-8 bg-[#CBE6F7]" />
              <div className="w-3/4 h-px bg-[#CBE6F7]" />
            </div>

            {/* 1st Gen Branches Only: Papar Suami & Isteri; Klik Nama Keluarga untuk Lihat Semua Anak & Cucu */}
            <div className="mt-4 mb-2 text-center text-xs font-semibold text-[#0369A1]">
              {lang === 'en'
                ? 'Click any 1st Generation family card below to view full Husband & Wife details, all children & grandchildren with photos.'
                : 'Paparan Adik-Beradik Generasi Pertama (Suami & Isteri) — Klik mana-mana nama keluarga untuk melihat keseluruhan anak & cucu berserta gambar.'}
            </div>

            {visibleGen1.length === 0 && (
              <div className="mt-6 p-8 rounded-2xl border border-dashed border-[#CBE6F7] bg-[#F7FBFE] text-center text-xs text-slate-500">
                Belum ada ahli Generasi 1 direkodkan. Sila tambah ahli keluarga di halaman Admin atau Direktori untuk membina pokok salasilah.
              </div>
            )}
            <div
              className={`mt-5 grid gap-5 ${
                visibleGen1.length === 1
                  ? 'grid-cols-1 max-w-2xl mx-auto'
                  : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'
              }`}
            >
              {visibleGen1.map((g1) => {
                const g2Children = childrenMap.get(g1.id) || [];
                const g3Total = g2Children.reduce(
                  (acc, g2) => acc + (childrenMap.get(g2.id) || []).length,
                  0
                );
                const g1Passed = g1.status === 'Telah Pergi' || Boolean(g1.passedDate);
                const g1No = memberNoMap[g1.id] || '';
                const g1Colors = getGenerationVisualColors('1st Gen');
                const resolvedCouple = resolveCompleteMemberFamily(
                  { memberId: g1.id, name: g1.name },
                  founders,
                  members,
                  familyUnits
                );
                const spName = resolvedCouple?.spouseName || g1.spouse || '';
                const spPhoto = resolvedCouple?.spousePhotoUrl;
                const spBirth = resolvedCouple?.spouseBirthDate || g1.spouseBirthDate || '';
                const spPassed = resolvedCouple?.spousePassedDate || g1.spousePassedDate || '';

                return (
                  <div
                    key={g1.id}
                    className={`rounded-2xl border p-4 space-y-3 transition shadow-sm ${
                      g1Passed
                        ? 'bg-slate-50 border-slate-200 hover:border-slate-300'
                        : `${g1Colors.cardBg} ${g1Colors.cardBorder}`
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => openPersonProfile({ kind: 'member', data: g1 })}
                      className="w-full text-left space-y-3 cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2 py-0.5 rounded-lg bg-white/90 border border-[#86EFAC] text-[11px] font-bold text-[#15803D] tabular-nums">
                          {g1No ? `No. ${g1No} · ` : ''}1st Gen · {g1.branch}
                          {pendingIds?.has(g1.id) ? ' · Sementara' : ''}
                        </span>
                        <span
                          className={`text-[11px] font-semibold shrink-0 ${
                            g1Passed ? 'text-slate-400' : 'text-[#15803D]'
                          }`}
                        >
                          {g1Passed ? 'Telah Pergi' : g1.status}
                        </span>
                      </div>

                      {/* Suami & Isteri Side-by-Side */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div className="rounded-xl bg-white/95 border border-[#86EFAC] p-2.5 flex items-center gap-2.5 min-w-0">
                          {g1.photoUrl ? (
                            <img
                              src={g1.photoUrl}
                              alt={g1.name}
                              referrerPolicy="no-referrer"
                              className="w-11 h-11 rounded-full object-cover object-top border border-[#B7E4C0] shrink-0"
                            />
                          ) : (
                            <div className="w-11 h-11 rounded-full bg-[#ECF8EE] border border-[#B7E4C0] text-[#15803D] font-bold text-xs flex items-center justify-center shrink-0">
                              {g1.name.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="text-[9px] font-bold uppercase text-[#15803D]">
                              {resolvedCouple?.isHeadWife ? 'Isteri (Ahli)' : 'Suami / Ahli'}
                            </div>
                            <div className="font-editorial font-bold text-sm text-[#1E293B] truncate">
                              {g1.name}
                            </div>
                            <div className="text-[10px] text-slate-500 tabular-nums truncate">
                              {g1.birthDate || '-'}
                              {g1.passedDate ? ` · ${g1.passedDate}` : ''}
                            </div>
                          </div>
                        </div>

                        <div className="rounded-xl bg-[#FDF0F5]/90 border border-[#F9C6DC] p-2.5 flex items-center gap-2.5 min-w-0">
                          {spPhoto ? (
                            <img
                              src={spPhoto}
                              alt={spName || 'Pasangan'}
                              referrerPolicy="no-referrer"
                              className="w-11 h-11 rounded-full object-cover object-top border border-[#F9C6DC] shrink-0"
                            />
                          ) : (
                            <div className="w-11 h-11 rounded-full bg-white border border-[#F9C6DC] text-[#BE185D] font-bold text-xs flex items-center justify-center shrink-0">
                              {(spName || 'PS').slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="text-[9px] font-bold uppercase text-[#BE185D]">
                              {resolvedCouple?.isHeadWife ? 'Suami' : 'Isteri / Pasangan'}
                            </div>
                            <div className="font-editorial font-bold text-sm text-[#1E293B] truncate">
                              {spName || 'Belum diisi'}
                            </div>
                            <div className="text-[10px] text-slate-500 tabular-nums truncate">
                              {spBirth || '-'}
                              {spPassed ? ` · ${spPassed}` : ''}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 bg-white/80 rounded-xl px-3 py-2 border border-white">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#1E293B]">
                          <Users className="w-3.5 h-3.5 text-[#0284C7]" />
                          {g2Children.length} Anak (Gen 2) · {g3Total} Cucu (Gen 3)
                        </span>
                        <span className="text-[11px] font-bold text-[#0284C7] hover:underline">
                          Klik Lihat Keluarga &rarr;
                        </span>
                      </div>
                    </button>

                    <div className="pt-1 flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5">
                        {onUpdateMemberPhoto && canEdit && (
                          <label className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/95 border border-[#F9C6DC] text-[10px] font-semibold text-[#BE185D] hover:bg-white cursor-pointer">
                            <Camera className="w-3 h-3" />
                            <span>Foto</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="sr-only"
                              onChange={(e) => {
                                handlePhotoUpload(g1, e.target.files?.[0]);
                                e.target.value = '';
                              }}
                            />
                          </label>
                        )}
                        <button
                          type="button"
                          onClick={() => openFlowchartFor(g1.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/95 border border-[#CBE6F7] text-[10px] font-semibold text-[#0284C7] hover:bg-[#E8F4FC] cursor-pointer"
                        >
                          <GitBranch className="w-3 h-3" />
                          <span>Carta Alir</span>
                        </button>
                      </div>
                      {canAddFamilyFor(g1) && (
                        <button
                          type="button"
                          onClick={() => setFamilyModalMember(g1)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/95 border border-[#B7E4C0] text-[10px] font-semibold text-[#15803D] hover:bg-white cursor-pointer"
                        >
                          <UserPlus className="w-3 h-3" />
                          <span>+ Pasangan &amp; Anak</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Kad Profil Mini Modal (Paparan Suami & Isteri Bersebelahan + Senarai Anak di Bawah) */}
      {activeSelectedPerson && (() => {
        const isFounder = activeSelectedPerson.kind === 'founder';
        const selMember = !isFounder ? activeSelectedPerson.data : null;
        const resolved = resolveCompleteMemberFamily(
          isFounder
            ? { name: activeSelectedPerson.data.name }
            : { memberId: activeSelectedPerson.data.id, name: activeSelectedPerson.data.name },
          founders,
          members,
          familyUnits
        );
        const selSpouseName = resolved?.spouseName || (selMember ? selMember.spouse || '' : '');
        const isSelWife = resolved?.isHeadWife ?? false;
        const spousePhoto = resolved?.spousePhotoUrl;
        const spouseBirth = resolved?.spouseBirthDate || selMember?.spouseBirthDate || '-';
        const resolvedChildren = resolved?.children || [];
        const selKids: FamilyMember[] = resolvedChildren.map((c) => {
          const existingM = members.find(
            (m) => m.id === c.id || m.name.trim().toLowerCase() === c.name.trim().toLowerCase()
          );
          if (existingM) return existingM;
          return {
            id: c.id,
            name: c.name,
            generation: c.generation,
            status: c.status,
            maritalStatus: c.maritalStatus || 'Bujang',
            birthDate: c.birthDate,
            passedDate: c.passedDate,
            siblingOrder: c.siblingOrder,
            parentId: selMember?.id || 'founders',
            branch: selMember?.branch || 'Keluarga',
            location: c.location || selMember?.location || '',
            phone: c.phone,
            photoUrl: c.photoUrl,
          };
        });

        return (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Kad Profil Mini"
          onClick={closePersonProfile}
        >
          <div
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[88vh] overflow-y-auto p-6 shadow-2xl border border-[#CBE6F7] space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Bar with Back Button + Clickable Generation Breadcrumbs */}
            {drillStack.length > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E8F4FC]">
                <button
                  type="button"
                  onClick={goBackPerson}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E8F4FC] border border-[#CBE6F7] text-xs font-bold text-[#0284C7] hover:bg-[#D5ECFA] cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{lang === 'en' ? 'Back' : 'Back / Kembali'}</span>
                </button>
                <div className="flex flex-wrap items-center gap-1 text-[11px] text-slate-500">
                  {drillStack.map((item, idx) => (
                    <span key={`${item.data.id}-${idx}`} className="inline-flex items-center gap-1">
                      {idx > 0 && <span>/</span>}
                      <button
                        type="button"
                        onClick={() => setDrillStack((prev) => prev.slice(0, idx + 1))}
                        className={`px-1.5 py-0.5 rounded cursor-pointer ${
                          idx === drillStack.length - 1
                            ? 'bg-[#0284C7] text-white font-bold'
                            : 'hover:bg-[#E8F4FC] text-[#0284C7] font-semibold'
                        }`}
                      >
                        {item.data.name.split(' ')[0]}
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                {activeSelectedPerson.data.photoUrl ? (
                  <button
                    type="button"
                    onClick={() =>
                      onZoomImage?.(
                        activeSelectedPerson.data.photoUrl!,
                        activeSelectedPerson.data.name
                      )
                    }
                    title={t(lang, 'zoomHint')}
                    className="w-16 h-16 rounded-2xl overflow-hidden border border-[#CBE6F7] shrink-0 shadow-sm cursor-zoom-in"
                  >
                    <img
                      src={activeSelectedPerson.data.photoUrl}
                      alt={activeSelectedPerson.data.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top"
                    />
                  </button>
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-[#E8F4FC] border border-[#CBE6F7] flex items-center justify-center font-editorial font-bold text-lg text-[#0284C7] shrink-0">
                    {activeSelectedPerson.data.name.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#0284C7]">
                    {activeSelectedPerson.kind === 'founder'
                      ? `No. 1 · ${activeSelectedPerson.data.role}`
                      : `${memberNoMap[activeSelectedPerson.data.id] ? `No. ${memberNoMap[activeSelectedPerson.data.id]} · ` : ''}${activeSelectedPerson.data.generation} · ${activeSelectedPerson.data.branch}`}
                  </p>
                  <h3 className="font-editorial text-2xl font-bold text-[#1E293B] mt-0.5">
                    {activeSelectedPerson.data.name}
                  </h3>
                  {activeSelectedPerson.kind === 'member' && onUpdateMemberPhoto && canEdit && (
                    <label className="inline-flex items-center gap-1 mt-1.5 px-2.5 py-1 rounded-lg bg-[#FDF0F5] border border-[#F9C6DC] text-[#BE185D] text-[11px] font-semibold cursor-pointer hover:bg-[#FCE2EE]">
                      <Camera className="w-3 h-3" />
                      <span>
                        {activeSelectedPerson.data.photoUrl ? 'Tukar Foto Profil' : 'Muat Naik Foto'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) => {
                          handlePhotoUpload(activeSelectedPerson.data, e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={closePersonProfile}
                aria-label="Tutup profil"
                className="w-9 h-9 rounded-full border border-[#CBE6F7] flex items-center justify-center text-slate-500 hover:bg-[#E8F4FC] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Paparan Suami & Isteri Bersebelahan (Jika Ada Pasangan) */}
            {(selSpouseName || resolved?.matchedUnit || (isFounder && resolved?.spouseName)) && (
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-2xl bg-[#F4FAFE] border border-[#CBE6F7] flex items-center gap-2.5 min-w-0">
                  {activeSelectedPerson.data.photoUrl ? (
                    <button
                      type="button"
                      onClick={() =>
                        onZoomImage?.(activeSelectedPerson.data.photoUrl!, activeSelectedPerson.data.name)
                      }
                      className="w-10 h-10 rounded-full overflow-hidden border border-[#CBE6F7] shrink-0 cursor-zoom-in"
                    >
                      <img
                        src={activeSelectedPerson.data.photoUrl}
                        alt={activeSelectedPerson.data.name}
                        className="w-full h-full object-cover object-top"
                      />
                    </button>
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-white border border-[#CBE6F7] text-[#0284C7] text-xs font-bold flex items-center justify-center shrink-0">
                      {activeSelectedPerson.data.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold text-[#0284C7] uppercase">
                      {isSelWife ? 'Isteri' : 'Suami / Ahli'}
                    </div>
                    <div className="font-bold text-xs text-[#1E293B] truncate">
                      {activeSelectedPerson.data.name}
                    </div>
                    <div className="text-[10px] text-slate-500 tabular-nums truncate">
                      {activeSelectedPerson.data.birthDate || '-'}
                    </div>
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FDF0F5]/80 border border-[#F9C6DC] flex items-center gap-2.5 min-w-0">
                  {spousePhoto ? (
                    <button
                      type="button"
                      onClick={() => onZoomImage?.(spousePhoto, selSpouseName || 'Pasangan')}
                      className="w-10 h-10 rounded-full overflow-hidden border border-[#F9C6DC] shrink-0 cursor-zoom-in"
                    >
                      <img
                        src={spousePhoto}
                        alt={selSpouseName || 'Pasangan'}
                        className="w-full h-full object-cover object-top"
                      />
                    </button>
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-white border border-[#F9C6DC] text-[#BE185D] text-xs font-bold flex items-center justify-center shrink-0">
                      {(selSpouseName || 'PS').slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold text-[#BE185D] uppercase">
                      {isSelWife ? 'Suami' : 'Isteri / Pasangan'}
                    </div>
                    {resolved?.spouseMember ? (
                      <button
                        type="button"
                        onClick={() => openPersonProfile({ kind: 'member', data: resolved.spouseMember! })}
                        className="font-bold text-xs text-[#1E293B] hover:text-[#BE185D] hover:underline truncate block max-w-full text-left cursor-pointer"
                      >
                        {selSpouseName}
                      </button>
                    ) : (
                      <div className="font-bold text-xs text-[#1E293B] truncate">
                        {selSpouseName || 'Belum diisi'}
                      </div>
                    )}
                    <div className="text-[10px] text-slate-500 tabular-nums truncate">
                      {spouseBirth}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="bg-[#F7FBFE] rounded-2xl p-4 border border-[#CBE6F7] space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Status</span>
                <span
                  className={`font-semibold ${
                    activeSelectedPerson.kind === 'founder'
                      ? activeSelectedPerson.data.passedDate
                        ? 'text-slate-500'
                        : 'text-[#15803D]'
                      : activeSelectedPerson.data.status === 'Telah Pergi' ||
                          activeSelectedPerson.data.passedDate
                        ? 'text-slate-500'
                        : 'text-[#15803D]'
                  }`}
                >
                  {activeSelectedPerson.kind === 'founder'
                    ? activeSelectedPerson.data.passedDate
                      ? 'Telah Pergi'
                      : 'Hidup'
                    : activeSelectedPerson.data.passedDate
                      ? 'Telah Pergi'
                      : activeSelectedPerson.data.status}
                </span>
              </div>
              {selMember && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">{t(lang, 'maritalStatusLabel')}</span>
                  <span className="font-semibold text-[#0284C7]">
                    {selMember.maritalStatus || (selMember.spouse ? 'Berkahwin' : 'Bujang')}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between tabular-nums">
                <span className="text-slate-500">Tarikh Lahir</span>
                <span className="font-medium text-[#1E293B]">
                  {activeSelectedPerson.data.birthDate || '-'}
                </span>
              </div>
              {(activeSelectedPerson.kind === 'founder' ||
                activeSelectedPerson.data.passedDate) && (
                <div className="flex items-center justify-between tabular-nums">
                  <span className="text-slate-500">Tarikh Meninggal</span>
                  <span className="font-medium text-[#1E293B]">
                    {activeSelectedPerson.data.passedDate || '-'}
                  </span>
                </div>
              )}
              {(activeSelectedPerson.kind === 'member' || selKids.length > 0) && (
                <div className="flex items-center justify-between tabular-nums">
                  <span className="text-slate-500">Bilangan Anak</span>
                  <span className="font-medium text-[#1E293B] inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-[#15803D]" />
                    {selKids.length} orang
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Lokasi Terkini</span>
                <span className="font-medium text-[#1E293B] inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#DB2777]" />
                  {activeSelectedPerson.data.location || '-'}
                </span>
              </div>
            </div>

            {/* Senarai Semua Ahli Keluarga & Anak-Anak (+ Foto Profil & Cucu) */}
            {selKids.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold text-[#1E293B]">
                  Senarai Semua Anak &amp; Keluarga ({selKids.length} orang)
                </div>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {selKids.map((child, idx) => {
                    const childColors = getGenerationVisualColors(child.generation);
                    const grandKids = childrenMap.get(child.id) || [];
                    return (
                      <div
                        key={child.id}
                        className={`rounded-2xl border p-2.5 space-y-2 ${childColors.cardBg} ${childColors.cardBorder}`}
                      >
                        <button
                          type="button"
                          onClick={() => openPersonProfile({ kind: 'member', data: child })}
                          className="w-full flex items-center justify-between gap-2.5 text-xs text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {child.photoUrl ? (
                              <img
                                src={child.photoUrl}
                                alt={child.name}
                                referrerPolicy="no-referrer"
                                className="w-9 h-9 rounded-full object-cover object-top border border-white shrink-0"
                              />
                            ) : (
                              <div className="w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center font-bold text-[10px] text-[#0284C7] shrink-0">
                                {child.name.slice(0, 2).toUpperCase()}
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="font-semibold text-[#1E293B] truncate">
                                {memberNoMap[child.id] ? `[${memberNoMap[child.id]}] ` : `#${idx + 1} `}
                                {child.name}
                              </div>
                              <div className="text-[10px] text-slate-600 truncate">
                                {child.generation}
                                {child.spouse ? ` · Pasangan: ${child.spouse}` : ''}
                                {grandKids.length > 0 ? ` · ${grandKids.length} anak` : ''}
                              </div>
                            </div>
                          </div>
                          <span className="text-[10px] text-slate-500 shrink-0 tabular-nums">
                            {child.birthDate || '-'}
                          </span>
                        </button>

                        {grandKids.length > 0 && (
                          <div className="pl-3 border-l border-dashed border-white/80 space-y-1">
                            {grandKids.map((gk) => (
                              <button
                                key={gk.id}
                                type="button"
                                onClick={() => openPersonProfile({ kind: 'member', data: gk })}
                                className="w-full px-2 py-1 rounded-xl bg-white/90 hover:bg-white border border-slate-200 flex items-center justify-between gap-2 text-[11px] text-left cursor-pointer"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  {gk.photoUrl ? (
                                    <img
                                      src={gk.photoUrl}
                                      alt={gk.name}
                                      className="w-5 h-5 rounded-full object-cover object-top shrink-0"
                                    />
                                  ) : (
                                    <div className="w-5 h-5 rounded-full bg-[#F5F3FF] text-[#6D28D9] text-[8px] font-bold flex items-center justify-center shrink-0">
                                      {gk.name.slice(0, 2).toUpperCase()}
                                    </div>
                                  )}
                                  <span className="truncate font-medium text-[#1E293B]">
                                    {memberNoMap[gk.id] ? `${memberNoMap[gk.id]} · ` : ''}
                                    {gk.name}
                                  </span>
                                </div>
                                <span className="text-[9px] text-[#6D28D9] font-semibold shrink-0">
                                  {gk.generation}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => openFlowchartFor(selMember ? selMember.id : 'founders')}
                className="px-3.5 py-2.5 rounded-xl bg-[#E8F4FC] border border-[#CBE6F7] text-[#0284C7] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#D5ECFA] cursor-pointer"
              >
                <GitBranch className="w-3.5 h-3.5" />
                <span>{lang === 'en' ? 'Family Flowchart' : 'Jana Carta Alir Keluarga Ini'}</span>
              </button>
              {activeSelectedPerson.kind === 'member' && canAddFamilyFor(activeSelectedPerson.data) && (
                <button
                  type="button"
                  onClick={() => setFamilyModalMember(activeSelectedPerson.data)}
                  className="flex-1 py-2.5 rounded-xl bg-[#0284C7] text-white text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#0369A1] transition cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Tambah / Kemas Kini Pasangan &amp; Anak-Anak</span>
                </button>
              )}
              {selMember && canEdit && onDeleteMember && (
                <button
                  type="button"
                  onClick={() => {
                    if (confirmDeleteId === selMember.id) {
                      setConfirmDeleteId(null);
                      closePersonProfile();
                      onDeleteMember(selMember.id);
                    } else {
                      setConfirmDeleteId(selMember.id);
                      setTimeout(() => setConfirmDeleteId((cur) => (cur === selMember.id ? null : cur)), 4000);
                    }
                  }}
                  className="px-3.5 py-2.5 rounded-xl bg-[#FDF0F5] border border-[#F9C6DC] text-[#BE185D] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{confirmDeleteId === selMember.id ? 'Sahkan Padam?' : 'Padam Ahli'}</span>
                </button>
              )}
            </div>

            {activeSelectedPerson.kind === 'member' &&
              activeSelectedPerson.data.status === 'Hidup' &&
              !activeSelectedPerson.data.passedDate && (
                (() => {
                  const waDigits = (activeSelectedPerson.data.phone || '').replace(/[^0-9]/g, '');
                  const waMsg = encodeURIComponent(
                    `Selamat Hari Lahir / Salam sejahtera ${activeSelectedPerson.data.name}!`
                  );
                  const waHref = waDigits
                    ? `https://wa.me/${waDigits}?text=${waMsg}`
                    : `https://wa.me/?text=${waMsg}`;
                  return (
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2.5 rounded-xl bg-[#15803D] text-white text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#166534] transition"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>
                        {lang === 'en' ? 'Send WhatsApp Greeting' : 'Ucapan WhatsApp'}
                      </span>
                    </a>
                  );
                })()
              )}

            {/* Ruangan Ucapan & Doa Profil */}
            <div className="space-y-3 pt-2 border-t border-[#CBE6F7]">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#1E293B]">
                <Heart className="w-4 h-4 text-[#DB2777]" />
                <span>Ruangan Ucapan &amp; Doa</span>
              </div>

              {personComments.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Belum ada ucapan lagi. Jadilah yang pertama meninggalkan doa atau kenangan.
                </p>
              ) : (
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {personComments.map((c) => (
                    <div
                      key={c.id}
                      className="p-3 rounded-xl bg-[#FDF0F5] border border-[#F9C6DC] text-xs space-y-1"
                    >
                      <div className="font-semibold text-[#1E293B]">
                        {c.author} · <span className="font-normal text-slate-400">{c.createdAt}</span>
                      </div>
                      <p className="text-slate-600">{c.message}</p>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={handleSubmitPrayer} className="space-y-2">
                <input
                  type="text"
                  list="portal-member-names"
                  value={prayerAuthor}
                  onChange={(e) => setPrayerAuthor(e.target.value)}
                  placeholder="Nama anda"
                  className="w-full px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs"
                />
                <textarea
                  rows={2}
                  required
                  value={prayerMessage}
                  onChange={(e) => setPrayerMessage(e.target.value)}
                  placeholder="Tulis ucapan tahniah atau doa..."
                  className="w-full px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#0369A1] transition cursor-pointer"
                  >
                    Hantar Ucapan / Doa
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPrayerAuthor('');
                      setPrayerMessage('');
                    }}
                    className="px-3.5 py-2 rounded-xl border border-[#F9C6DC] bg-[#FDF0F5] text-xs font-semibold text-[#BE185D] cursor-pointer"
                  >
                    {t(lang, 'clear')}
                  </button>
                  <button
                    type="button"
                    onClick={closePersonProfile}
                    className="ml-auto px-3.5 py-2 rounded-xl border border-[#CBE6F7] text-xs font-semibold text-slate-600 hover:bg-[#F8FBFE] cursor-pointer"
                  >
                    {t(lang, 'close')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
        );
      })()}

      {/* Modal Mohon Akses Edit Salasilah */}
      {showRequestAccess && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Mohon Akses Edit Salasilah"
        >
          <form
            onSubmit={handleSubmitAccessRequest}
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#F9C6DC] space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-editorial text-xl font-bold text-[#1E293B]">
                Mohon Akses Edit Salasilah
              </h3>
              <button
                type="button"
                onClick={() => setShowRequestAccess(false)}
                className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Permohonan ini akan dihantar kepada Admin untuk membuka kunci bahagian Salasilah.
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Nama Anda
              </label>
              <input
                type="text"
                list="portal-member-names"
                required
                value={reqName}
                onChange={(e) => setReqName(e.target.value)}
                placeholder="Cth: Aron Abel"
                className="w-full px-3.5 py-2 rounded-xl border border-[#CBE6F7] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Tujuan / Catatan
              </label>
              <textarea
                rows={3}
                value={reqReason}
                onChange={(e) => setReqReason(e.target.value)}
                placeholder="Cth: Perlu kemas kini foto profil dan anak-anak..."
                className="w-full px-3.5 py-2 rounded-xl border border-[#CBE6F7] text-sm"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowRequestAccess(false)}
                className="px-4 py-2.5 rounded-xl border border-[#CBE6F7] text-xs font-semibold text-slate-600 cursor-pointer"
              >
                {t(lang, 'close')}
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-[#BE185D] text-white text-xs font-semibold hover:bg-[#9D174D] cursor-pointer"
              >
                {lang === 'en' ? 'Send Request to Admin' : 'Hantar Permohonan ke Admin'}
              </button>
            </div>
          </form>
        </div>
      )}

      <MemberFamilyModal
        member={familyModalMember}
        allMembers={members}
        familyUnits={familyUnits}
        lang={lang}
        onClose={() => setFamilyModalMember(null)}
        onSave={onSaveMemberFamily}
      />

      <FlowchartPreviewModal
        open={showFlowchartModal}
        onClose={() => setShowFlowchartModal(false)}
        founders={founders}
        members={members}
        familyUnits={familyUnits}
        portalTitle={getPortalDisplayName(familyTitle || '')}
        focusMemberId={flowchartFocusId}
        lang={lang}
        onNotify={onNotify}
      />
    </section>
  );
}
