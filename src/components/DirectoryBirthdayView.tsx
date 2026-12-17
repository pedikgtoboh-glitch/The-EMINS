import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Bell,
  Camera,
  CheckCircle2,
  Download,
  Edit3,
  Eraser,
  ExternalLink,
  FileImage,
  FileSpreadsheet,
  Heart,
  Image as ImageIcon,
  KeyRound,
  Lock,
  MapPin,
  MessageCircle,
  Navigation,
  Plus,
  RefreshCw,
  Search,
  Table2,
  Trash2,
  Unlock,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  buildCsvTemplateFromMembers,
  buildHierarchyDirectoryData,
  buildHierarchyExcelXml,
  buildParentFamilyChoices,
  compareHierarchyStrings,
  compareMembersOldestFirst,
  computeAutoHierarchyNo,
  getPortalDisplayName,
  resolveCompleteMemberFamily,
  type FamilyMember,
  type FamilyUnit,
  type FamilyUnitChild,
  type Founder,
  type GenerationLevel,
  type MaritalStatus,
  type MemberFamilyPayload,
  type MemberStatus,
  type PendingMemberUpdate,
} from '../data/familyData';
import {
  getGenerationVisualColors,
  parseFamilyImportFile,
  type FamilyImportRow,
} from '../utils/flowchartExport';
import { AVATAR_MAX_DIM, AVATAR_QUALITY, compressImageToDataUrl } from '../utils/imageHelper';
import { formatGenerationLabel, t, type AppLang } from '../utils/i18n';
import { calculateAgeYears, DatePickerInput } from './DatePickerInput';
import { FlowchartPreviewModal } from './FlowchartPreviewModal';
import { MemberFamilyModal } from './MemberFamilyModal';

interface DirectoryViewProps {
  founders?: Founder[];
  members: FamilyMember[];
  familyUnits: FamilyUnit[];
  directoryUnlocked: boolean;
  familyTitle?: string;
  googleSheetUrl?: string;
  lang?: AppLang;
  isAdmin?: boolean;
  isLocked?: boolean;
  allowThirdGenAddFamily?: boolean;
  pendingCount?: number;
  pendingIds?: Set<string>;
  onRefresh?: () => void;
  onImportTemplateRows?: (rows: FamilyImportRow[], sourceLabel: string) => void;
  onUnlockDirectory: (pin: string) => Promise<{ ok: boolean; error?: string }>;
  onSubmitPendingUpdate: (update: Omit<PendingMemberUpdate, 'id' | 'submittedAt' | 'status'>) => void;
  onSaveEditedMember?: (
    memberId: string,
    patch: Partial<FamilyMember>,
    submittedBy?: string
  ) => void;
  onDeleteMember?: (memberId: string) => void;
  onSaveFamilyUnit: (unit: Omit<FamilyUnit, 'id'>, existingId?: string) => void;
  onDeleteFamilyUnit: (id: string) => void;
  onAddMemberToFamilyUnit: (unitId: string, child: Omit<FamilyUnitChild, 'id'>) => void;
  onDeleteChildFromFamilyUnit: (unitId: string, childId: string) => void;
  onUpdateMemberPhoto: (memberId: string, photoUrl: string, submittedBy?: string) => void;
  onSaveMemberFamily: (payload: MemberFamilyPayload) => void;
  onRequestEditAccess?: (requesterName: string, reason: string) => void;
  onZoomImage?: (url: string, title?: string) => void;
  onNotify?: (msg: string, type?: 'success' | 'error') => void;
}

function maskPhone(phone?: string): string {
  if (!phone) return 'Tiada rekod';
  if (phone.length < 6) return '••••••';
  return `${phone.slice(0, 5)}••••${phone.slice(-2)}`;
}

function getFamilyPhotoProgress(unit: FamilyUnit) {
  const hasHusband = Boolean(unit.husbandName && unit.husbandName !== '-');
  const hasWife = Boolean(unit.wifeName && unit.wifeName !== '-');
  const totalSlots = 1 + (hasHusband ? 1 : 0) + (hasWife ? 1 : 0) + unit.children.length;

  let uploadedSlots = 0;
  if (unit.familyPhotoUrl) uploadedSlots += 1;
  if (hasHusband && unit.husbandPhotoUrl) uploadedSlots += 1;
  if (hasWife && unit.wifePhotoUrl) uploadedSlots += 1;
  unit.children.forEach((c) => {
    if (c.photoUrl) uploadedSlots += 1;
  });

  const pct = totalSlots > 0 ? Math.round((uploadedSlots / totalSlots) * 100) : 0;
  return { uploadedSlots, totalSlots, pct };
}

function AvatarThumb({
  url,
  name,
  size = 'md',
  onPreview,
}: {
  url?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg';
  onPreview?: () => void;
}) {
  const dims =
    size === 'sm' ? 'w-7 h-7 text-[10px]' : size === 'lg' ? 'w-12 h-12 text-sm' : 'w-9 h-9 text-xs';
  const initials = (name || '?')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] || '')
    .join('')
    .toUpperCase();

  if (url) {
    return (
      <button
        type="button"
        onClick={onPreview}
        title={`Lihat foto ${name}`}
        className={`${dims} rounded-full overflow-hidden border border-[#CBE6F7] shrink-0 bg-white cursor-pointer hover:opacity-90 transition`}
      >
        <img
          src={url}
          alt={name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-top"
        />
      </button>
    );
  }
  return (
    <div
      className={`${dims} rounded-full bg-[#E8F4FC] border border-[#CBE6F7] text-[#0284C7] font-bold flex items-center justify-center shrink-0`}
    >
      {initials || '?'}
    </div>
  );
}

export function DirectoryView({
  founders = [],
  members,
  familyUnits,
  directoryUnlocked,
  familyTitle,
  googleSheetUrl,
  lang = 'ms',
  isAdmin = false,
  isLocked = false,
  allowThirdGenAddFamily = true,
  pendingCount = 0,
  pendingIds,
  onRefresh,
  onImportTemplateRows,
  onUnlockDirectory,
  onSubmitPendingUpdate,
  onSaveEditedMember,
  onDeleteMember,
  onSaveFamilyUnit,
  onDeleteFamilyUnit,
  onAddMemberToFamilyUnit,
  onDeleteChildFromFamilyUnit,
  onUpdateMemberPhoto,
  onSaveMemberFamily,
  onRequestEditAccess,
  onZoomImage,
  onNotify,
}: DirectoryViewProps) {
  const [viewMode, setViewMode] = useState<'hierarchy' | 'families' | 'individuals'>('hierarchy');
  const [dirSortMode, setDirSortMode] = useState<'hierarchy' | 'oldest'>('hierarchy');
  const [search, setSearch] = useState('');
  const [genFilter, setGenFilter] = useState<'Semua' | GenerationLevel>('Semua');
  const [locationFilter, setLocationFilter] = useState<string>('Semua');
  const [progressFilter, setProgressFilter] = useState<'Semua' | 'Siap' | 'Belum'>('Semua');
  const [showFlowchartModal, setShowFlowchartModal] = useState(false);
  const [flowchartFocusId, setFlowchartFocusId] = useState<string>('founders');
  const openFlowchartFor = (focusId = 'founders') => {
    setFlowchartFocusId(focusId || 'founders');
    setShowFlowchartModal(true);
  };
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [unlocking, setUnlocking] = useState(false);

  const canEditDirectory = isAdmin || !isLocked;

  // Family approval notification message
  const [familyNotice, setFamilyNotice] = useState('');

  // Lightbox preview for any profile / family group photo
  const [previewImage, setPreviewImage] = useState<{ url: string; title: string } | null>(null);
  const openPreview = (url: string, title: string) => {
    if (onZoomImage) {
      onZoomImage(url, title);
    } else {
      setPreviewImage({ url, title });
    }
  };
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const triggerInlineDelete = (key: string, action: () => void) => {
    if (confirmDeleteId === key) {
      setConfirmDeleteId(null);
      action();
    } else {
      setConfirmDeleteId(key);
      setTimeout(() => {
        setConfirmDeleteId((cur) => (cur === key ? null : cur));
      }, 4000);
    }
  };

  const [familyModalMember, setFamilyModalMember] = useState<FamilyMember | null>(null);
  const [selectedUnitForMembers, setSelectedUnitForMembers] = useState<FamilyUnit | null>(null);

  const headFamilyLabel = useMemo(() => {
    if (familyTitle && familyTitle.trim()) return getPortalDisplayName(familyTitle);
    const father = founders.find((f) => f.role.toLowerCase().includes('suami'))?.name;
    return father || (lang === 'en' ? 'Head of Family' : 'Kepala Keluarga');
  }, [familyTitle, founders, lang]);

  // Edit Member Modal (Edit & Save ahli direktori dengan kelulusan Admin)
  const [editingMember, setEditingMember] = useState<FamilyMember | null>(null);
  const [emName, setEmName] = useState('');
  const [emGen, setEmGen] = useState<GenerationLevel>('1st Gen');
  const [emParentId, setEmParentId] = useState('');
  const [emSiblingOrder, setEmSiblingOrder] = useState<number>(1);
  const [emCustomHierNo, setEmCustomHierNo] = useState('');
  const [emStatus, setEmStatus] = useState<MemberStatus>('Hidup');
  const [emMaritalStatus, setEmMaritalStatus] = useState<MaritalStatus>('Bujang');
  const [emBirthDate, setEmBirthDate] = useState('');
  const [emPassedDate, setEmPassedDate] = useState('');
  const [emSpouse, setEmSpouse] = useState('');
  const [emSpouseBirthDate, setEmSpouseBirthDate] = useState('');
  const [emSpousePassedDate, setEmSpousePassedDate] = useState('');
  const [emLocation, setEmLocation] = useState('');
  const [emPhone, setEmPhone] = useState('');
  const [emPhotoUrl, setEmPhotoUrl] = useState('');
  const [emSubmittedBy, setEmSubmittedBy] = useState('');
  const [emFamilySearch, setEmFamilySearch] = useState('');

  // Request Edit Access Modal when locked
  const [showRequestAccessModal, setShowRequestAccessModal] = useState(false);
  const [reqAccessName, setReqAccessName] = useState('');
  const [reqAccessReason, setReqAccessReason] = useState('');

  // Add / Edit Keluarga Besar Modal
  const [showFamilyModal, setShowFamilyModal] = useState(false);
  const [editingUnitId, setEditingUnitId] = useState<string | null>(null);
  const [famTitle, setFamTitle] = useState('');
  const [famHusband, setFamHusband] = useState('');
  const [famWife, setFamWife] = useState('');
  const [famHusbandBirth, setFamHusbandBirth] = useState('');
  const [famHusbandPassed, setFamHusbandPassed] = useState('');
  const [famWifeBirth, setFamWifeBirth] = useState('');
  const [famWifePassed, setFamWifePassed] = useState('');
  const [famGen, setFamGen] = useState<GenerationLevel>('1st Gen');
  const [famParentId, setFamParentId] = useState<string>('founders');
  const [famCustomHierNo, setFamCustomHierNo] = useState<string>('');
  const [famSiblingOrder, setFamSiblingOrder] = useState<number>(1);
  const [famDirectChildRole, setFamDirectChildRole] = useState<'husband' | 'wife'>('husband');
  const [famBranch, setFamBranch] = useState('');
  const [famLocation, setFamLocation] = useState('Kota Kinabalu');
  const [famPhone, setFamPhone] = useState('');
  const [famGroupPhoto, setFamGroupPhoto] = useState('');
  const [famHusbandPhoto, setFamHusbandPhoto] = useState('');
  const [famWifePhoto, setFamWifePhoto] = useState('');
  const [famChildren, setFamChildren] = useState<FamilyUnitChild[]>([]);

  // Quick Add Ahli Keluarga inside an existing Keluarga Besar
  const [targetUnitForChild, setTargetUnitForChild] = useState<FamilyUnit | null>(null);
  const [childName, setChildName] = useState('');
  const [childGen, setChildGen] = useState<GenerationLevel>('2nd Gen');
  const [childSiblingOrder, setChildSiblingOrder] = useState<number>(1);
  const [childBirth, setChildBirth] = useState('');
  const [childPassed, setChildPassed] = useState('');
  const [childStatus, setChildStatus] = useState<MemberStatus>('Hidup');
  const [childMaritalStatus, setChildMaritalStatus] = useState<MaritalStatus>('Bujang');
  const [childPhone, setChildPhone] = useState('');
  const [childPhoto, setChildPhoto] = useState('');

  // Self-Service Update Modal
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [updateType, setUpdateType] = useState<PendingMemberUpdate['type']>('Foto Profil');
  const [memberName, setMemberName] = useState('');
  const [generation, setGeneration] = useState<GenerationLevel>('3rd Gen');
  const [siblingOrder, setSiblingOrder] = useState<number>(1);
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('Kota Kinabalu');
  const [address, setAddress] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [passedDate, setPassedDate] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [submittedBy, setSubmittedBy] = useState('');
  const [updateSuccess, setUpdateSuccess] = useState(false);

  // Hierarki Keluarga (1, 1.1, 1.1.1, 1.1.1.1) + Rumusan Alive/Departed + Umur Generasi 1/2/3
  const hierarchyData = useMemo(
    () => buildHierarchyDirectoryData(founders, members, familyUnits),
    [founders, members, familyUnits]
  );

  const parentFamilyChoices = useMemo(
    () => buildParentFamilyChoices(founders, members, familyUnits, hierarchyData.memberNoMap),
    [founders, members, familyUnits, hierarchyData.memberNoMap]
  );

  const famHierPreview = useMemo(() => {
    if (famCustomHierNo.trim()) return famCustomHierNo.trim();
    return computeAutoHierarchyNo(
      members,
      hierarchyData.memberNoMap,
      famGen,
      famGen === '1st Gen' ? 'founders' : famParentId,
      famSiblingOrder
    );
  }, [famCustomHierNo, members, hierarchyData.memberNoMap, famGen, famParentId, famSiblingOrder]);

  const locationMatchedMembers = useMemo(() => {
    if (locationFilter === 'Semua') return [];
    return members
      .filter((m) => (m.location || 'Tidak Dinyatakan') === locationFilter)
      .sort((a, b) => {
        const noA = hierarchyData.memberNoMap[a.id];
        const noB = hierarchyData.memberNoMap[b.id];
        if (noA && noB) {
          const cmp = compareHierarchyStrings(noA, noB);
          if (cmp !== 0) return cmp;
        } else if (noA) return -1;
        else if (noB) return 1;
        return compareMembersOldestFirst(a, b);
      });
  }, [members, locationFilter, hierarchyData.memberNoMap]);

  const filteredHierarchyRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return hierarchyData.rows.filter((row) => {
      const matchGen =
        genFilter === 'Semua' ||
        row.kind === 'founder' ||
        row.generationLabel === genFilter;
      const matchLoc =
        locationFilter === 'Semua' ||
        row.kind === 'founder' ||
        row.member?.location === locationFilter;
      const matchQ =
        !q ||
        row.hierarchyNo.toLowerCase().includes(q) ||
        row.name.toLowerCase().includes(q) ||
        row.spouseName.toLowerCase().includes(q);
      return matchGen && matchLoc && matchQ;
    });
  }, [hierarchyData.rows, genFilter, locationFilter, search]);

  // Rumusan Peratusan Muat Naik Gambar Keluarga (Disusun mengikut Generasi 1 -> 2 -> 3 & urutan anak)
  const photoSummary = useMemo(() => {
    const genRank = (g: GenerationLevel) => (g === '1st Gen' ? 1 : g === '2nd Gen' ? 2 : 3);
    const items = [...familyUnits]
      .sort((a, b) => {
        const diff = genRank(a.generation) - genRank(b.generation);
        if (diff !== 0) return diff;
        const ordA = a.siblingOrder ?? 999;
        const ordB = b.siblingOrder ?? 999;
        if (ordA !== ordB) return ordA - ordB;
        return a.familyName.localeCompare(b.familyName);
      })
      .map((unit) => ({
        unit,
        ...getFamilyPhotoProgress(unit),
      }));
    const totalFamilies = items.length;
    const completedFamilies = items.filter((i) => i.pct === 100).length;
    const partialFamilies = items.filter((i) => i.pct > 0 && i.pct < 100).length;
    const notStartedFamilies = items.filter((i) => i.pct === 0).length;
    const totalSlots = items.reduce((sum, i) => sum + i.totalSlots, 0);
    const totalUploaded = items.reduce((sum, i) => sum + i.uploadedSlots, 0);
    const overallPct = totalSlots > 0 ? Math.round((totalUploaded / totalSlots) * 100) : 0;

    const byGen = (['1st Gen', '2nd Gen', '3rd Gen'] as const).map((gen) => {
      const genItems = items.filter((i) => i.unit.generation === gen);
      const slots = genItems.reduce((s, i) => s + i.totalSlots, 0);
      const uploaded = genItems.reduce((s, i) => s + i.uploadedSlots, 0);
      const pct = slots > 0 ? Math.round((uploaded / slots) * 100) : 0;
      const done = genItems.filter((i) => i.pct === 100).length;
      return { gen, count: genItems.length, done, uploaded, slots, pct };
    });

    return {
      items,
      totalFamilies,
      completedFamilies,
      partialFamilies,
      notStartedFamilies,
      totalSlots,
      totalUploaded,
      overallPct,
      byGen,
    };
  }, [familyUnits]);

  const locationStats = useMemo(() => {
    const counts = new Map<string, number>();
    members
      .filter((m) => m.status === 'Hidup' && !(m.passedDate || '').trim())
      .forEach((m) => {
        const loc = m.location || 'Tidak Dinyatakan';
        counts.set(loc, (counts.get(loc) || 0) + 1);
      });
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [members]);

  const filteredDirectory = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members
      .filter((m) => {
        const matchGen = genFilter === 'Semua' || m.generation === genFilter;
        const matchLoc = locationFilter === 'Semua' || m.location === locationFilter;
        const no = hierarchyData.memberNoMap[m.id] || '';
        const matchQ =
          !q ||
          no.toLowerCase().includes(q) ||
          m.name.toLowerCase().includes(q) ||
          (m.spouse || '').toLowerCase().includes(q) ||
          m.branch.toLowerCase().includes(q) ||
          m.location.toLowerCase().includes(q);
        return matchGen && matchLoc && matchQ;
      })
      .sort((a, b) => {
        if (dirSortMode === 'oldest') {
          return compareMembersOldestFirst(a, b);
        }
        const noA = hierarchyData.memberNoMap[a.id];
        const noB = hierarchyData.memberNoMap[b.id];
        if (noA && noB) {
          const cmp = compareHierarchyStrings(noA, noB);
          if (cmp !== 0) return cmp;
        } else if (noA) return -1;
        else if (noB) return 1;
        return compareMembersOldestFirst(a, b);
      });
  }, [members, genFilter, locationFilter, search, hierarchyData.memberNoMap, dirSortMode]);

  const filteredFamilies = useMemo(() => {
    const q = search.trim().toLowerCase();
    const genRank = (g: GenerationLevel) => (g === '1st Gen' ? 1 : g === '2nd Gen' ? 2 : 3);
    const unitHierNo = (u: FamilyUnit) => {
      const matched = members.find(
        (m) =>
          u.id === `fam-${m.id}` ||
          m.name.trim().toLowerCase() === u.husbandName.trim().toLowerCase() ||
          m.name.trim().toLowerCase() === u.wifeName.trim().toLowerCase()
      );
      if (matched && hierarchyData.memberNoMap[matched.id]) {
        return hierarchyData.memberNoMap[matched.id];
      }
      return `${genRank(u.generation) * 100}.${u.siblingOrder ?? 999}`;
    };

    return familyUnits
      .filter((u) => {
        const matchGen = genFilter === 'Semua' || u.generation === genFilter;
        const matchLoc = locationFilter === 'Semua' || u.location === locationFilter;
        const prog = getFamilyPhotoProgress(u);
        const matchProg =
          progressFilter === 'Semua' ||
          (progressFilter === 'Siap' && prog.pct === 100) ||
          (progressFilter === 'Belum' && prog.pct < 100);
        const childrenText = u.children.map((c) => c.name).join(' ').toLowerCase();
        const matchQ =
          !q ||
          u.familyName.toLowerCase().includes(q) ||
          u.husbandName.toLowerCase().includes(q) ||
          u.wifeName.toLowerCase().includes(q) ||
          u.branch.toLowerCase().includes(q) ||
          u.location.toLowerCase().includes(q) ||
          childrenText.includes(q);
        return matchGen && matchLoc && matchProg && matchQ;
      })
      .sort((a, b) => compareHierarchyStrings(unitHierNo(a), unitHierNo(b)));
  }, [familyUnits, members, hierarchyData.memberNoMap, genFilter, locationFilter, progressFilter, search]);

  const handlePinSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPinError('');
    setUnlocking(true);
    const res = await onUnlockDirectory(pinInput);
    setUnlocking(false);
    if (!res.ok) {
      setPinError(res.error || 'PIN tidak sah.');
    } else {
      setPinInput('');
    }
  };

  const handleClearFilters = () => {
    setSearch('');
    setGenFilter('Semua');
    setLocationFilter('Semua');
    setProgressFilter('Semua');
    onNotify?.('Tapisan direktori telah dibersihkan.');
  };

  const openMemberFamilyModal = (target: { memberId?: string; name?: string }) => {
    const resolved = resolveCompleteMemberFamily(target, founders, members, familyUnits);
    if (!resolved) return;
    if (resolved.matchedUnit) {
      setSelectedUnitForMembers({
        ...resolved.matchedUnit,
        children: resolved.children.length > 0 ? resolved.children : resolved.matchedUnit.children,
      });
      return;
    }
    const husbandName = resolved.isHeadWife
      ? resolved.spouseName || '-'
      : resolved.headName;
    const wifeName = resolved.isHeadWife
      ? resolved.headName
      : resolved.spouseName || '-';
    setSelectedUnitForMembers({
      id: resolved.headMember ? `fam-${resolved.headMember.id}` : `fam-view-${Date.now()}`,
      familyName: `Keluarga ${resolved.headName}${resolved.spouseName ? ` & ${resolved.spouseName}` : ''}`,
      husbandName,
      wifeName,
      husbandBirthDate: resolved.isHeadWife ? resolved.spouseBirthDate : resolved.headBirthDate,
      husbandPassedDate: resolved.isHeadWife ? resolved.spousePassedDate : resolved.headPassedDate,
      wifeBirthDate: resolved.isHeadWife ? resolved.headBirthDate : resolved.spouseBirthDate,
      wifePassedDate: resolved.isHeadWife ? resolved.headPassedDate : resolved.spousePassedDate,
      husbandPhotoUrl: resolved.isHeadWife ? resolved.spousePhotoUrl : resolved.headPhotoUrl,
      wifePhotoUrl: resolved.isHeadWife ? resolved.headPhotoUrl : resolved.spousePhotoUrl,
      familyPhotoUrl: resolved.familyPhotoUrl,
      generation: resolved.generation,
      branch: resolved.branch,
      siblingOrder: resolved.headMember?.siblingOrder,
      directChildRole: resolved.isHeadWife ? 'wife' : 'husband',
      location: resolved.location,
      phone: resolved.phone,
      children: resolved.children,
    });
  };

  const openEditMemberModal = (m: FamilyMember) => {
    if (!canEditDirectory) {
      setShowRequestAccessModal(true);
      return;
    }
    setEditingMember(m);
    setEmName(m.name);
    setEmGen(m.generation);
    setEmParentId(m.parentId || 'founders');
    const matchedParent = parentFamilyChoices.find((c) => c.id === (m.parentId || 'founders'));
    setEmFamilySearch(matchedParent ? matchedParent.label : '');
    setEmSiblingOrder(m.siblingOrder ?? 1);
    setEmCustomHierNo(m.customHierarchyNo || '');
    setEmStatus(m.status);
    setEmMaritalStatus(m.maritalStatus || (m.spouse ? 'Berkahwin' : 'Bujang'));
    setEmBirthDate(m.birthDate || '');
    setEmPassedDate(m.passedDate || '');
    setEmSpouse(m.spouse || '');
    setEmSpouseBirthDate(m.spouseBirthDate || '');
    setEmSpousePassedDate(m.spousePassedDate || '');
    setEmLocation(m.location || 'Kota Kinabalu');
    setEmPhone(m.phone || '');
    setEmPhotoUrl(m.photoUrl || '');
    setEmSubmittedBy('');
  };

  const handleSaveEditedMemberForm = (e: FormEvent) => {
    e.preventDefault();
    if (!editingMember || !emName.trim()) return;
    const computedStatus: MemberStatus = emPassedDate.trim() ? 'Telah Pergi' : emStatus;
    const ord = Math.max(1, Math.min(15, Number(emSiblingOrder) || 1));
    const computedMarital: MaritalStatus = emSpouse.trim() ? 'Berkahwin' : emMaritalStatus;
    const patch: Partial<FamilyMember> = {
      name: emName.trim(),
      generation: emGen,
      parentId: emParentId || 'founders',
      siblingOrder: ord,
      customHierarchyNo: emCustomHierNo.trim() || undefined,
      branch: `Anak ke-${ord}`,
      status: computedStatus,
      maritalStatus: computedMarital,
      birthDate: emBirthDate.trim(),
      passedDate: emPassedDate.trim(),
      spouse: emSpouse.trim(),
      spouseBirthDate: emSpouseBirthDate.trim(),
      spousePassedDate: emSpousePassedDate.trim(),
      location: emLocation.trim() || 'Kota Kinabalu',
      phone: emPhone.trim(),
      photoUrl: emPhotoUrl.trim() || undefined,
    };

    if (onSaveEditedMember) {
      onSaveEditedMember(editingMember.id, patch, isAdmin ? 'Admin' : emSubmittedBy.trim() || 'Ahli Keluarga');
    } else {
      onSubmitPendingUpdate({
        type: 'Edit Ahli Direktori',
        memberId: editingMember.id,
        memberName: patch.name || editingMember.name,
        generation: emGen,
        parentId: patch.parentId,
        customHierarchyNo: patch.customHierarchyNo,
        birthDate: patch.birthDate,
        passedDate: patch.passedDate,
        spouse: patch.spouse,
        spouseBirthDate: patch.spouseBirthDate,
        spousePassedDate: patch.spousePassedDate,
        siblingOrder: patch.siblingOrder,
        branch: patch.branch,
        memberStatus: computedStatus,
        maritalStatus: computedMarital,
        location: patch.location,
        phone: patch.phone,
        photoUrl: patch.photoUrl,
        submittedBy: isAdmin ? 'Admin' : emSubmittedBy.trim() || 'Ahli Keluarga',
      });
    }

    setFamilyNotice(
      isAdmin
        ? `Maklumat ${patch.name} berjaya disimpan terus oleh Admin.`
        : `Cadangan edit bagi ${patch.name} telah dihantar. Perubahan akan disiarkan selepas mendapat kelulusan Admin.`
    );
    onNotify?.(
      isAdmin
        ? 'Maklumat ahli direktori telah disimpan.'
        : 'Edit dihantar untuk kelulusan Admin. Notifikasi dihantar.'
    );
    setEditingMember(null);
  };

  const handleRequestAccessSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!reqAccessName.trim() || !onRequestEditAccess) return;
    onRequestEditAccess(
      reqAccessName.trim(),
      reqAccessReason.trim() || 'Mohon kebenaran edit & tambah dalam Direktori Keluarga'
    );
    setFamilyNotice(
      `Permohonan akses edit oleh ${reqAccessName.trim()} telah dihantar kepada Admin.`
    );
    setReqAccessName('');
    setReqAccessReason('');
    setShowRequestAccessModal(false);
  };

  const openAddFamilyModal = (presetGen: GenerationLevel = '1st Gen') => {
    if (!canEditDirectory) {
      setShowRequestAccessModal(true);
      return;
    }
    setEditingUnitId(null);
    setFamTitle('');
    setFamHusband('');
    setFamWife('');
    setFamHusbandBirth('');
    setFamHusbandPassed('');
    setFamWifeBirth('');
    setFamWifePassed('');
    setFamGen(presetGen);
    const defaultParent =
      presetGen === '1st Gen'
        ? 'founders'
        : parentFamilyChoices.find((p) =>
            presetGen === '2nd Gen' ? p.generation === '1st Gen' : p.generation === '2nd Gen'
          )?.id || 'founders';
    setFamParentId(defaultParent);
    setFamCustomHierNo('');
    setFamSiblingOrder(1);
    setFamDirectChildRole('husband');
    setFamBranch('Anak ke-1');
    setFamLocation('Kota Kinabalu');
    setFamPhone('');
    setFamGroupPhoto('');
    setFamHusbandPhoto('');
    setFamWifePhoto('');
    setFamChildren([
      {
        id: `tmp-${Date.now()}`,
        name: '',
        generation: presetGen === '1st Gen' ? '2nd Gen' : '3rd Gen',
        birthDate: '',
        passedDate: '',
        siblingOrder: 1,
        status: 'Hidup',
        maritalStatus: 'Bujang',
        photoUrl: '',
      },
    ]);
    setShowFamilyModal(true);
  };

  const openEditFamilyModal = (unit: FamilyUnit) => {
    if (!canEditDirectory) {
      setShowRequestAccessModal(true);
      return;
    }
    setEditingUnitId(unit.id);
    setFamTitle(unit.familyName);
    setFamHusband(unit.husbandName);
    setFamWife(unit.wifeName);
    setFamHusbandBirth(unit.husbandBirthDate || '');
    setFamHusbandPassed(unit.husbandPassedDate || '');
    setFamWifeBirth(unit.wifeBirthDate || '');
    setFamWifePassed(unit.wifePassedDate || '');
    setFamGen(unit.generation);
    setFamParentId(unit.parentId || 'founders');
    setFamCustomHierNo(unit.customHierarchyNo || '');
    setFamSiblingOrder(unit.siblingOrder ?? 1);
    setFamDirectChildRole(unit.directChildRole || 'husband');
    setFamBranch(unit.branch);
    setFamLocation(unit.location);
    setFamPhone(unit.phone || '');
    setFamGroupPhoto(unit.familyPhotoUrl || '');
    setFamHusbandPhoto(unit.husbandPhotoUrl || '');
    setFamWifePhoto(unit.wifePhotoUrl || '');
    setFamChildren(
      unit.children.map((c, idx) => ({
        ...c,
        siblingOrder: c.siblingOrder ?? idx + 1,
        maritalStatus: c.maritalStatus || 'Bujang',
      }))
    );
    setShowFamilyModal(true);
  };

  const handleFamilyFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!famHusband.trim() && !famWife.trim()) return;
    const cleanChildren = famChildren
      .filter((c) => c.name.trim() !== '')
      .map((c, idx) => ({
        ...c,
        id: c.id || `child-${Date.now()}-${idx}`,
        name: c.name.trim(),
        birthDate: c.birthDate.trim() || '',
        passedDate: c.passedDate?.trim() || '',
        siblingOrder: c.siblingOrder ?? idx + 1,
        status: c.passedDate?.trim() ? ('Telah Pergi' as const) : c.status,
        maritalStatus: c.maritalStatus || 'Bujang',
        location: c.location || famLocation.trim() || 'Kota Kinabalu',
        photoUrl: c.photoUrl?.trim() || undefined,
      }))
      .sort((a, b) => (a.siblingOrder ?? 99) - (b.siblingOrder ?? 99));

    const autoTitle =
      famTitle.trim() ||
      `Keluarga ${famHusband.trim() || famWife.trim()}${famHusband.trim() && famWife.trim() ? ` & ${famWife.trim()}` : ''}`;

    const resolvedBranch =
      famBranch.trim() || `Anak ke-${famSiblingOrder} (${famHierPreview})`;

    onSaveFamilyUnit(
      {
        familyName: autoTitle,
        husbandName: famHusband.trim() || '-',
        wifeName: famWife.trim() || '-',
        husbandBirthDate: famHusbandBirth.trim(),
        husbandPassedDate: famHusbandPassed.trim(),
        wifeBirthDate: famWifeBirth.trim(),
        wifePassedDate: famWifePassed.trim(),
        generation: famGen,
        parentId: famGen === '1st Gen' ? 'founders' : famParentId || 'founders',
        siblingOrder: famSiblingOrder,
        customHierarchyNo: famCustomHierNo.trim() || undefined,
        directChildRole: famGen === '1st Gen' ? famDirectChildRole : undefined,
        branch: resolvedBranch,
        location: famLocation.trim() || 'Kota Kinabalu',
        phone: famPhone.trim() || undefined,
        familyPhotoUrl: famGroupPhoto.trim() || undefined,
        husbandPhotoUrl: famHusbandPhoto.trim() || undefined,
        wifePhotoUrl: famWifePhoto.trim() || undefined,
        children: cleanChildren,
      },
      editingUnitId || undefined
    );
    if (!isAdmin) {
      setFamilyNotice(`Maklumat ${autoTitle} disimpan / menunggu semakan Admin.`);
    }
    setShowFamilyModal(false);
  };

  const handleAddChildSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!targetUnitForChild || !childName.trim()) return;
    onAddMemberToFamilyUnit(targetUnitForChild.id, {
      name: childName.trim(),
      generation: childGen,
      birthDate: childBirth.trim() || '',
      passedDate: childPassed.trim(),
      siblingOrder: childSiblingOrder || targetUnitForChild.children.length + 1,
      status: childPassed.trim() ? 'Telah Pergi' : childStatus,
      maritalStatus: childMaritalStatus,
      phone: childPhone.trim() || undefined,
      location: targetUnitForChild.location,
      photoUrl: childPhoto.trim() || undefined,
    });
    setChildName('');
    setChildBirth('');
    setChildPassed('');
    setChildPhone('');
    setChildPhoto('');
    setChildMaritalStatus('Bujang');
    setTargetUnitForChild(null);
  };

  const handleClearUpdateForm = () => {
    setMemberName('');
    setSiblingOrder(1);
    setPhone('');
    setAddress('');
    setBirthDate('');
    setPassedDate('');
    setPhotoUrl('');
    setSubmittedBy('');
  };

  const handleUpdateFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!memberName.trim()) return;
    onSubmitPendingUpdate({
      type: updateType,
      memberName: memberName.trim(),
      generation,
      siblingOrder,
      branch: `Anak ke-${siblingOrder}`,
      phone: phone.trim() || undefined,
      location: location.trim() || undefined,
      address: address.trim() || undefined,
      birthDate: birthDate.trim() || undefined,
      passedDate: passedDate.trim() || undefined,
      memberStatus: passedDate.trim() ? 'Telah Pergi' : 'Hidup',
      photoUrl: photoUrl.trim() || undefined,
      submittedBy: submittedBy.trim() || memberName.trim(),
    });
    setUpdateSuccess(true);
    setFamilyNotice(
      `Permohonan kemas kini untuk ${memberName.trim()} telah dihantar dan sedang menunggu kelulusan Admin.`
    );
    onNotify?.('Permohonan kemas kini berjaya dihantar ke senarai kelulusan Admin.');
    handleClearUpdateForm();
    setTimeout(() => {
      setUpdateSuccess(false);
      setShowUpdateModal(false);
    }, 1400);
  };

  const handleDownloadDirectoryExcelTemplate = () => {
    const xml = buildHierarchyExcelXml(founders, members, familyUnits);
    const blob = new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `template-direktori-keluarga-${new Date().toISOString().slice(0, 10)}.xls`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify?.('Template Excel (.xls) direktori & hierarki keluarga berjaya dimuat turun.');
  };

  const handleDownloadDirectoryCsvTemplate = () => {
    const csv = buildCsvTemplateFromMembers(founders, members, familyUnits);
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `template-ahli-keluarga-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify?.('Template CSV ahli keluarga berjaya dimuat turun.');
  };

  const handleUploadTemplateFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    if (!canEditDirectory) {
      setShowRequestAccessModal(true);
      return;
    }
    try {
      const parsed = await parseFamilyImportFile(file);
      if (parsed.length === 0) {
        onNotify?.(
          'Tiada baris ahli yang sah ditemui. Pastikan guna Template Excel (.xls/.xlsx) atau Template Tambah Ahli Keluarga (.csv) portal ini.',
          'error'
        );
        return;
      }
      if (onImportTemplateRows) {
        onImportTemplateRows(parsed, file.name);
        if (!isAdmin) {
          setFamilyNotice(
            `Senarai "${file.name}" (${parsed.length} ahli) telah dimasukkan ke paparan sementara direktori & menunggu kelulusan Admin.`
          );
        }
      }
    } catch {
      onNotify?.(
        'Gagal membaca fail muat naik. Sila pastikan format .xlsx, .xls atau .csv yang sah.',
        'error'
      );
    }
  };

  const maxLocCount = locationStats[0]?.[1] || 1;


  return (
    <section aria-label="Direktori Hubungan dan Lokasi" className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="font-script text-2xl text-[#DB2777]">{t(lang, 'directoryEyebrow')}</p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#1E293B]">
            {t(lang, 'directoryTitle')}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (onRefresh) onRefresh();
              else onNotify?.('Direktori & susunan hierarki disegarkan.');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-white border border-[#CBE6F7] text-[#0284C7] text-xs font-semibold hover:bg-[#E8F4FC] transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => openFlowchartFor('founders')}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#0369A1] transition cursor-pointer"
          >
            <FileImage className="w-3.5 h-3.5" />
            <span>Jana Carta Alir (Gambar/PDF)</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadDirectoryExcelTemplate}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#ECF8EE] border border-[#B7E4C0] text-[#15803D] text-xs font-semibold hover:bg-[#DCF4E1] transition cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Download Template (.xls)</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadDirectoryCsvTemplate}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-white border border-[#B7E4C0] text-[#15803D] text-xs font-semibold hover:bg-[#ECF8EE] transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Template Tambah Ahli Keluarga</span>
          </button>
          {onImportTemplateRows && (
            <label
              className={`inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs font-semibold transition ${
                canEditDirectory
                  ? 'bg-[#F5F3FF] border-[#DDD6FE] text-[#6D28D9] hover:bg-[#EDE9FE] cursor-pointer'
                  : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Muat Naik Ahli Keluarga</span>
              <input
                type="file"
                accept=".xlsx,.xls,.csv,.xml,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
                disabled={!canEditDirectory}
                className="sr-only"
                onChange={handleUploadTemplateFile}
              />
            </label>
          )}
          {googleSheetUrl && googleSheetUrl.trim() && (
            <a
              href={googleSheetUrl.trim()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#ECF8EE] border border-[#15803D]/30 text-[#15803D] text-xs font-semibold hover:bg-[#DCF4E1] transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Buka Google Sheet</span>
            </a>
          )}
          {isLocked && !isAdmin && onRequestEditAccess && (
            <button
              type="button"
              onClick={() => setShowRequestAccessModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#FDF0F5] border border-[#F9C6DC] text-[#BE185D] text-xs font-semibold hover:bg-[#FCE2EE] transition cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Mohon Akses Edit</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleClearFilters}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#FDF0F5] border border-[#F9C6DC] text-[#BE185D] text-xs font-semibold hover:bg-[#FCE2EE] transition cursor-pointer"
          >
            <Eraser className="w-3.5 h-3.5" />
            <span>Clear Tapisan</span>
          </button>
          <button
            type="button"
            disabled={!canEditDirectory}
            onClick={() => openAddFamilyModal('1st Gen')}
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold transition ${
              canEditDirectory
                ? 'bg-[#0284C7] text-white hover:bg-[#0369A1] cursor-pointer'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>Add Keluarga Besar (Gen 1/2/3)</span>
          </button>
          <button
            type="button"
            disabled={!canEditDirectory}
            onClick={() => setShowUpdateModal(true)}
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold transition ${
              canEditDirectory
                ? 'bg-[#15803D] text-white hover:bg-[#166534] cursor-pointer'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>Mohon Kemas Kini</span>
          </button>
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

      {/* Admin Edit Lock Banner */}
      {isLocked && !isAdmin && (
        <div className="rounded-2xl bg-[#FDF0F5] border border-[#F9C6DC] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#BE185D]">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 shrink-0" />
            <span>
              Fungsi tambah &amp; edit di <strong>Direktori Keluarga</strong> sedang dikunci sementara oleh Admin.
            </span>
          </div>
          {onRequestEditAccess && (
            <button
              type="button"
              onClick={() => setShowRequestAccessModal(true)}
              className="px-3.5 py-1.5 rounded-lg bg-[#BE185D] text-white font-semibold cursor-pointer"
            >
              Mohon Akses Edit
            </button>
          )}
        </div>
      )}

      {/* Family Approval Notification Banner */}
      {(pendingCount > 0 || familyNotice) && (
        <div className="rounded-2xl bg-[#E8F4FC] border border-[#A5D4F3] px-4 py-3 flex items-start gap-2.5 text-xs text-[#0369A1]">
          <Bell className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            {familyNotice && <p className="font-semibold">{familyNotice}</p>}
            {pendingCount > 0 && (
              <p>
                Pemberitahuan Keluarga: Terdapat <strong>{pendingCount}</strong> suntingan atau permohonan sedang menunggu kelulusan Admin sebelum disiarkan secara rasmi.
              </p>
            )}
          </div>
        </div>
      )}

      {/* PIN Unlock Banner */}
      {!directoryUnlocked ? (
        <div className="bg-white rounded-3xl border border-[#CBE6F7] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E8F4FC] text-[#0284C7] flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-semibold text-sm text-[#1E293B]">
                Buku Alamat Digital Dilindungi PIN Keluarga
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Nombor telefon dan alamat penuh disembunyikan atas faktor privasi. Masukkan PIN keluarga atau log masuk Admin untuk membuka pautan WhatsApp, Google Maps &amp; Waze.
              </p>
              {pinError && <p className="text-xs text-red-600 mt-1">{pinError}</p>}
            </div>
          </div>

          <form onSubmit={handlePinSubmit} className="flex items-center gap-2 shrink-0">
            <input
              type="password"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Masukkan PIN"
              className="px-3.5 py-2 rounded-xl border border-[#CBE6F7] text-xs w-36 bg-[#F7FBFE]"
            />
            <button
              type="submit"
              disabled={unlocking}
              className="px-4 py-2 rounded-xl bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#0369A1] transition cursor-pointer"
            >
              {unlocking ? 'Menyemak...' : 'Buka Akses'}
            </button>
          </form>
        </div>
      ) : (
        <div className="bg-[#ECF8EE] border border-[#A7E6B7] rounded-2xl px-5 py-3 flex items-center gap-2.5 text-xs font-medium text-[#15803D]">
          <Unlock className="w-4 h-4 shrink-0" />
          <span>Akses Direktori Keluarga dibuka. Pautan WhatsApp, Google Maps &amp; Waze kini aktif.</span>
        </div>
      )}

      {/* Rumusan Perkembangan Muat Naik Gambar Keluarga */}
      <div className="bg-white rounded-3xl border border-[#CBE6F7] p-6 space-y-5 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0284C7]">
              <Camera className="w-4 h-4" />
              <span>Rumusan Perkembangan Muat Naik Gambar Keluarga</span>
            </div>
            <h2 className="font-editorial text-2xl font-bold text-[#1E293B] mt-0.5">
              Kemajuan Gambar Profil &amp; Keluarga Besar ({photoSummary.overallPct}%)
            </h2>
            <p className="text-xs text-slate-500">
              Setiap keluarga boleh memuat naik gambar keluarga besar (Gen 1, 2 &amp; 3) serta gambar profil suami, isteri dan setiap anak dalam kualiti HD jelas.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 shrink-0 text-center">
            <div className="px-3.5 py-2.5 rounded-2xl bg-[#ECF8EE] border border-[#B7E4C0] tabular-nums">
              <div className="text-[11px] font-semibold text-[#15803D]">Siap 100%</div>
              <div className="text-xl font-bold text-[#15803D]">{photoSummary.completedFamilies}</div>
            </div>
            <div className="px-3.5 py-2.5 rounded-2xl bg-[#E8F4FC] border border-[#CBE6F7] tabular-nums">
              <div className="text-[11px] font-semibold text-[#0284C7]">Dalam Proses</div>
              <div className="text-xl font-bold text-[#0284C7]">{photoSummary.partialFamilies}</div>
            </div>
            <div className="px-3.5 py-2.5 rounded-2xl bg-[#FDF0F5] border border-[#F9C6DC] tabular-nums">
              <div className="text-[11px] font-semibold text-[#BE185D]">Belum Mula</div>
              <div className="text-xl font-bold text-[#BE185D]">{photoSummary.notStartedFamilies}</div>
            </div>
          </div>
        </div>

        {/* Overall Progress Bar + Gen 1, 2, 3 Breakdown */}
        <div className="space-y-3">
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-semibold text-slate-600 tabular-nums">
              <span>
                Jumlah Keseluruhan Gambar Dimuat Naik: {photoSummary.totalUploaded} / {photoSummary.totalSlots} slot
              </span>
              <span className="text-[#15803D]">{photoSummary.overallPct}% Selesai</span>
            </div>
            <div className="h-3 w-full rounded-full bg-[#E8F4FC] overflow-hidden border border-[#CBE6F7]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#0284C7] via-[#15803D] to-[#DB2777] transition-all duration-300"
                style={{ width: `${photoSummary.overallPct}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {photoSummary.byGen.map((g, idx) => {
              const cardStyle =
                idx === 0
                  ? 'bg-[#E8F4FC]/70 border-[#CBE6F7] text-[#0284C7]'
                  : idx === 1
                    ? 'bg-[#ECF8EE]/70 border-[#B7E4C0] text-[#15803D]'
                    : 'bg-[#FDF0F5]/70 border-[#F9C6DC] text-[#DB2777]';
              return (
                <div key={g.gen} className={`p-3.5 rounded-2xl border ${cardStyle}`}>
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>Keluarga {g.gen} ({g.count})</span>
                    <span className="tabular-nums">{g.pct}%</span>
                  </div>
                  <div className="text-[11px] text-slate-600 mt-1 tabular-nums">
                    {g.done}/{g.count} keluarga siap 100% · {g.uploaded}/{g.slots} gambar
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-white/80 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-current transition-all"
                      style={{ width: `${g.pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Senarai Peratusan Setiap Keluarga */}
        <div className="pt-3 border-t border-slate-100 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold text-[#1E293B]">
                {t(lang, 'familyProgressTitle')}
              </span>
              <p className="text-[11px] text-slate-500">{t(lang, 'clickFamilyHint')}</p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-[#F7FBFE] border border-[#CBE6F7] rounded-xl text-[11px] font-semibold">
              {(
                [
                  { id: 'Semua', label: `${t(lang, 'allGroups')} (${photoSummary.totalFamilies})` },
                  { id: 'Siap', label: `100% (${photoSummary.completedFamilies})` },
                  {
                    id: 'Belum',
                    label: `${lang === 'en' ? 'Incomplete' : 'Belum Siap'} (${photoSummary.partialFamilies + photoSummary.notStartedFamilies})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setProgressFilter(tab.id);
                    setViewMode('families');
                  }}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer transition ${
                    progressFilter === tab.id
                      ? 'bg-[#0284C7] text-white'
                      : 'text-slate-600 hover:text-[#1E293B]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-64 overflow-y-auto pr-1">
            {photoSummary.items.map(({ unit, uploadedSlots, totalSlots, pct }) => (
              <div
                key={unit.id}
                className="p-3 rounded-2xl border border-[#DCEEF9] bg-[#F9FCFE] hover:border-[#0284C7] transition space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedUnitForMembers(unit)}
                    className="text-xs font-bold text-[#0284C7] hover:underline truncate text-left cursor-pointer"
                    title={t(lang, 'clickFamilyHint')}
                  >
                    {unit.familyName}
                  </button>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 tabular-nums ${
                      pct === 100
                        ? 'bg-[#ECF8EE] text-[#15803D]'
                        : pct > 0
                          ? 'bg-[#E8F4FC] text-[#0284C7]'
                          : 'bg-[#FDF0F5] text-[#BE185D]'
                    }`}
                  >
                    {pct}%
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                  <span className="font-semibold text-slate-600">
                    {formatGenerationLabel(unit.generation, lang)}
                    {unit.siblingOrder ? ` · #${unit.siblingOrder}` : ''}
                  </span>
                  <div className="flex items-center gap-2">
                    <span>
                      {uploadedSlots}/{totalSlots} {pct === 100 ? '✓' : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => openEditFamilyModal(unit)}
                      className="text-[#0284C7] font-semibold hover:underline cursor-pointer"
                    >
                      {t(lang, 'edit')}
                    </button>
                  </div>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white overflow-hidden border border-[#E2F1FA]">
                  <div
                    className={`h-full rounded-full transition-all ${
                      pct === 100
                        ? 'bg-[#15803D]'
                        : pct > 0
                          ? 'bg-[#0284C7]'
                          : 'bg-[#F472B6]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Taburan Lokasi */}
      <div className="bg-white rounded-3xl border border-[#CBE6F7] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-editorial text-xl font-bold text-[#1E293B]">
              Taburan Lokasi Ahli Keluarga (Sabah &amp; Malaysia)
            </h2>
            <p className="text-xs text-slate-500">
              Klik mana-mana daerah atau bandar untuk menapis senarai keluarga dan ahli.
            </p>
          </div>
          {locationFilter !== 'Semua' && (
            <button
              type="button"
              onClick={() => setLocationFilter('Semua')}
              className="text-xs font-semibold text-[#0284C7] hover:underline cursor-pointer"
            >
              Tunjuk Semua Daerah
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {locationStats.map(([loc, count]) => {
            const active = locationFilter === loc;
            const pct = Math.round((count / maxLocCount) * 100);
            return (
              <button
                key={loc}
                type="button"
                onClick={() => setLocationFilter(active ? 'Semua' : loc)}
                className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                  active
                    ? 'bg-[#E8F4FC] border-[#0284C7]'
                    : 'bg-[#F9FCFE] border-[#DCEEF9] hover:border-[#7DD3FC]'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-semibold text-[#1E293B]">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#0284C7]" />
                    {loc}
                  </span>
                  <span className="tabular-nums text-[#15803D]">{count} ahli</span>
                </div>
                <div className="mt-2 h-1.5 w-full rounded-full bg-[#E2F1FA] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#38BDF8] via-[#4ADE80] to-[#F472B6]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        {locationFilter !== 'Semua' && (
          <div className="p-4 rounded-2xl bg-[#F4FAFE] border border-[#CBE6F7] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-[#0284C7] inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" />
                <span>
                  Senarai Ahli di Lokasi: {locationFilter} ({locationMatchedMembers.length} ahli)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setLocationFilter('Semua')}
                className="text-[11px] font-semibold text-[#BE185D] hover:underline cursor-pointer"
              >
                Tutup Senarai Lokasi
              </button>
            </div>
            {locationMatchedMembers.length === 0 ? (
              <p className="text-xs text-slate-500 italic">
                Tiada rekod ahli ditemui di lokasi {locationFilter}.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto pr-1">
                {locationMatchedMembers.map((m) => {
                  const no = hierarchyData.memberNoMap[m.id];
                  const isAlive = m.status === 'Hidup' && !(m.passedDate || '').trim();
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => openMemberFamilyModal({ memberId: m.id, name: m.name })}
                      className="p-2.5 rounded-xl bg-white border border-[#DCEEF9] hover:border-[#0284C7] flex items-center gap-2.5 text-left transition cursor-pointer"
                    >
                      <AvatarThumb url={m.photoUrl} name={m.name} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-[#1E293B] truncate">
                          {no ? `[${no}] ` : ''}
                          {m.name}
                        </div>
                        <div className="text-[10px] text-slate-500 truncate">
                          {m.generation}
                          {m.spouse ? ` · Pasangan: ${m.spouse}` : ''}
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${
                          isAlive
                            ? 'bg-[#ECF8EE] text-[#15803D]'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {isAlive ? 'Hidup' : 'Pergi'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Mode Switch + Search & Gen Filter */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-[#CBE6F7] rounded-xl shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('hierarchy')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
              viewMode === 'hierarchy' ? 'bg-[#1E3A5F] text-white' : 'text-slate-600'
            }`}
          >
            <Table2 className="w-3.5 h-3.5" />
            <span>Jadual Hierarki (1 · 1.1 · 1.1.1)</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('families')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
              viewMode === 'families' ? 'bg-[#15803D] text-white' : 'text-slate-600'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Keluarga Besar ({filteredFamilies.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('individuals')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
              viewMode === 'individuals' ? 'bg-[#0284C7] text-white' : 'text-slate-600'
            }`}
          >
            Semua Ahli ({filteredDirectory.length})
          </button>
        </div>

        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari no. hierarki (cth 1.1.2), nama ahli, pasangan atau daerah..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#CBE6F7] text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-[#CBE6F7] rounded-xl shrink-0">
          {(['Semua', '1st Gen', '2nd Gen', '3rd Gen'] as const).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGenFilter(g)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                genFilter === g ? 'bg-[#0284C7] text-white' : 'text-slate-600'
              }`}
            >
              {g}
            </button>
          ))}
          {viewMode === 'individuals' && (
            <button
              type="button"
              onClick={() => setDirSortMode((cur) => (cur === 'hierarchy' ? 'oldest' : 'hierarchy'))}
              className={`ml-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                dirSortMode === 'oldest'
                  ? 'bg-[#15803D] text-white'
                  : 'bg-[#F8FBFE] text-[#0284C7] border border-[#CBE6F7]'
              }`}
            >
              {dirSortMode === 'oldest' ? 'Susunan: Paling Tua Atas' : 'Susun Ikut Umur'}
            </button>
          )}
        </div>
      </div>

      {/* View 0: Jadual Hierarki Keluarga (1, 1.1, 1.1.1, 1.1.1.1) + Ringkasan Alive/Departed + Umur Generasi 1/2/3 */}
      {viewMode === 'hierarchy' ? (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-[#CBE6F7] shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-[#CBE6F7] flex flex-wrap items-center justify-between gap-2 bg-[#F8FBFE]">
              <div>
                <h2 className="font-editorial text-lg font-bold text-[#1E293B]">
                  Jadual Hierarki Direktori Keluarga (1 · 1.1 · 1.1.1 · 1.1.1.1)
                </h2>
                <p className="text-xs text-slate-500">
                  Klik <strong>Edit</strong> untuk membaiki maklumat atau klik ikon kamera untuk menukar foto profil yang jelas.
                </p>
              </div>
              <span className="text-xs font-semibold text-[#0284C7] tabular-nums">
                {filteredHierarchyRows.length} rekod dipaparkan
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse min-w-[920px]">
                <thead>
                  <tr className="bg-[#1E3A5F] text-white text-left">
                    <th className="px-3 py-2.5 font-bold border-r border-white/15 w-20">No.</th>
                    <th className="px-3 py-2.5 font-bold border-r border-white/15">Nama</th>
                    <th className="px-3 py-2.5 font-bold border-r border-white/15 w-28">Tarikh Lahir</th>
                    <th className="px-3 py-2.5 font-bold border-r border-white/15 w-28">Tarikh Meninggal</th>
                    <th className="px-3 py-2.5 font-bold border-r border-white/15">Pasangan</th>
                    <th className="px-3 py-2.5 font-bold border-r border-white/15 w-28">Tarikh Lahir</th>
                    <th className="px-3 py-2.5 font-bold border-r border-white/15 w-28">Tarikh Meninggal</th>
                    <th className="px-3 py-2.5 font-bold text-center w-44">Tindakan</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredHierarchyRows.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                        Tiada rekod ahli keluarga lagi. Tambah ahli di Panel Admin atau klik &ldquo;Add Keluarga Besar&rdquo;.
                      </td>
                    </tr>
                  ) : (
                    filteredHierarchyRows.map((row) => {
                      const rowColors = getGenerationVisualColors(
                        row.depth === 0 ? 'Pengasas' : row.generationLabel
                      );
                      const rowBg = rowColors.rowBg;
                      const isPendingPreview = Boolean(row.memberId && pendingIds?.has(row.memberId));
                      const canAddChildFamily =
                        canEditDirectory &&
                        (row.generationLabel !== '3rd Gen' || allowThirdGenAddFamily);

                      return (
                        <tr
                          key={`${row.hierarchyNo}-${row.memberId || 'founder'}`}
                          className={`${rowBg} border-b border-slate-200 hover:brightness-95 transition`}
                        >
                          <td className="px-3 py-2 border-r border-slate-200 tabular-nums font-bold whitespace-nowrap">
                            {row.hierarchyNo}
                          </td>
                          <td className="px-3 py-2 border-r border-slate-200">
                            <div
                              className={`flex items-center gap-2 ${
                                row.depth === 2 ? 'pl-4' : row.depth === 3 ? 'pl-8' : ''
                              }`}
                            >
                              <AvatarThumb
                                url={row.photoUrl}
                                name={row.name}
                                size="sm"
                                onPreview={
                                  row.photoUrl
                                    ? () =>
                                        openPreview(row.photoUrl!, `${row.hierarchyNo} · ${row.name}`)
                                    : undefined
                                }
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  openMemberFamilyModal({
                                    memberId: row.member?.id,
                                    name: row.name,
                                  })
                                }
                                className="truncate max-w-[220px] text-left hover:text-[#0284C7] hover:underline cursor-pointer"
                                title={t(lang, 'clickFamilyHint')}
                              >
                                {row.name}
                              </button>
                              {isPendingPreview && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold shrink-0">
                                  Sementara
                                </span>
                              )}
                              {row.member && (
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[9px] font-semibold shrink-0 ${
                                    (row.member.maritalStatus || (row.member.spouse ? 'Berkahwin' : 'Bujang')) ===
                                    'Berkahwin'
                                      ? 'bg-[#FDF0F5] text-[#BE185D]'
                                      : 'bg-white/80 text-slate-600'
                                  }`}
                                >
                                  {row.member.maritalStatus || (row.member.spouse ? t(lang, 'married') : t(lang, 'single'))}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-3 py-2 border-r border-slate-200 tabular-nums whitespace-nowrap">
                            {row.birthDate || '-'}
                          </td>
                          <td className="px-3 py-2 border-r border-slate-200 tabular-nums whitespace-nowrap">
                            {row.passedDate || '-'}
                          </td>
                          <td className="px-3 py-2 border-r border-slate-200">
                            {row.spouseName ? (
                              <div className="flex items-center gap-2">
                                {row.spousePhotoUrl && (
                                  <AvatarThumb
                                    url={row.spousePhotoUrl}
                                    name={row.spouseName}
                                    size="sm"
                                    onPreview={() =>
                                      openPreview(row.spousePhotoUrl!, row.spouseName)
                                    }
                                  />
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    openMemberFamilyModal({
                                      memberId: row.member?.id,
                                      name: row.spouseName,
                                    })
                                  }
                                  className="truncate max-w-[180px] text-left hover:text-[#BE185D] hover:underline cursor-pointer"
                                  title={t(lang, 'clickFamilyHint')}
                                >
                                  {row.spouseName}
                                </button>
                              </div>
                            ) : (
                              <span className="text-slate-400">-</span>
                            )}
                          </td>
                          <td className="px-3 py-2 border-r border-slate-200 tabular-nums whitespace-nowrap">
                            {row.spouseBirthDate || '-'}
                          </td>
                          <td className="px-3 py-2 border-r border-slate-200 tabular-nums whitespace-nowrap">
                            {row.spousePassedDate || '-'}
                          </td>
                          <td className="px-3 py-2 text-center">
                            {row.kind === 'member' && row.member ? (
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={!canEditDirectory}
                                  onClick={() => openEditMemberModal(row.member!)}
                                  className={`px-2 py-1 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 ${
                                    canEditDirectory
                                      ? 'bg-white border border-[#0284C7]/40 text-[#0284C7] hover:bg-[#E8F4FC] cursor-pointer'
                                      : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                  }`}
                                >
                                  <Edit3 className="w-3 h-3" />
                                  <span>Edit</span>
                                </button>
                                <label
                                  title={
                                    canEditDirectory
                                      ? 'Muat naik / tukar foto profil'
                                      : 'Dikunci oleh Admin'
                                  }
                                  className={`px-2 py-1 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 ${
                                    canEditDirectory
                                      ? 'bg-white border border-[#F9C6DC] text-[#BE185D] hover:bg-[#FDF0F5] cursor-pointer'
                                      : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                  }`}
                                >
                                  <Camera className="w-3 h-3" />
                                  <input
                                    type="file"
                                    accept="image/*"
                                    disabled={!canEditDirectory}
                                    className="hidden"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (!file || !row.member) return;
                                      compressImageToDataUrl(
                                        file,
                                        AVATAR_MAX_DIM,
                                        AVATAR_QUALITY,
                                        (dataUrl) => {
                                          onUpdateMemberPhoto(row.member!.id, dataUrl);
                                          if (!isAdmin) {
                                            setFamilyNotice(
                                              `Foto baharu ${row.member!.name} dihantar untuk kelulusan Admin.`
                                            );
                                          }
                                        }
                                      );
                                    }}
                                  />
                                </label>
                                {canAddChildFamily && (
                                  <button
                                    type="button"
                                    onClick={() => setFamilyModalMember(row.member!)}
                                    title="Tambah Pasangan & Anak"
                                    className="px-2 py-1 rounded-md bg-white border border-[#B7E4C0] text-[#15803D] hover:bg-[#ECF8EE] text-[11px] font-semibold cursor-pointer"
                                  >
                                    +Keluarga
                                  </button>
                                )}
                                {canEditDirectory && onDeleteMember && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      triggerInlineDelete(`row-${row.member!.id}`, () =>
                                        onDeleteMember(row.member!.id)
                                      )
                                    }
                                    title={t(lang, 'delete')}
                                    className={`px-2 py-1 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                                      confirmDeleteId === `row-${row.member!.id}`
                                        ? 'bg-[#BE185D] text-white'
                                        : 'bg-white border border-[#F9C6DC] text-[#BE185D] hover:bg-[#FDF0F5]'
                                    }`}
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    {confirmDeleteId === `row-${row.member!.id}` && <span>Sah?</span>}
                                  </button>
                                )}
                              </div>
                            ) : (
                              <span className="text-[11px] text-slate-500">Pengasas</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Ringkasan Alive/Departed + Jadual Umur Generasi 1, 2 & 3 (Sepadan Rujukan Spreadsheet) */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
            {/* Jadual Gen. Alive / Departed */}
            <div className="xl:col-span-3 bg-white rounded-2xl border border-[#CBE6F7] overflow-hidden shadow-sm">
              <table className="w-full text-xs border-collapse tabular-nums">
                <thead>
                  <tr className="bg-[#1E3A5F] text-white">
                    <th className="px-3 py-2 text-left font-bold">Gen.</th>
                    <th className="px-3 py-2 text-center font-bold">Alive</th>
                    <th className="px-3 py-2 text-center font-bold">Departed</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-slate-200">
                    <td className="px-3 py-2 font-semibold">1st</td>
                    <td className="px-3 py-2 text-center font-bold text-[#15803D]">
                      {hierarchyData.genSummary.first.alive}
                    </td>
                    <td className="px-3 py-2 text-center font-bold text-[#BE185D]">
                      {hierarchyData.genSummary.first.departed}
                    </td>
                  </tr>
                  <tr className="border-b border-slate-200 bg-[#F9FCFE]">
                    <td className="px-3 py-2 font-semibold">2nd</td>
                    <td className="px-3 py-2 text-center font-bold text-[#15803D]">
                      {hierarchyData.genSummary.second.alive}
                    </td>
                    <td className="px-3 py-2 text-center font-bold text-[#BE185D]">
                      {hierarchyData.genSummary.second.departed}
                    </td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="px-3 py-2 font-semibold">3rd</td>
                    <td className="px-3 py-2 text-center font-bold text-[#15803D]">
                      {hierarchyData.genSummary.third.alive}
                    </td>
                    <td className="px-3 py-2 text-center font-bold text-[#BE185D]">
                      {hierarchyData.genSummary.third.departed}
                    </td>
                  </tr>
                  <tr className="bg-[#1E3A5F] text-white font-bold">
                    <td className="px-3 py-2">Jumlah</td>
                    <td className="px-3 py-2 text-center">
                      {hierarchyData.genSummary.totalAlive}
                    </td>
                    <td className="px-3 py-2 text-center">
                      {hierarchyData.genSummary.totalDeparted}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* 3 Jadual Generasi (1st, 2nd, 3rd Generation) */}
            {(
              [
                {
                  title: '1st Generation',
                  list: hierarchyData.firstGenList,
                  headerClass: 'bg-[#1E3A5F] text-white',
                  rowStripe: 'bg-[#EFF6FF]',
                },
                {
                  title: '2nd Generation',
                  list: hierarchyData.secondGenList,
                  headerClass: 'bg-[#166534] text-white',
                  rowStripe: 'bg-[#ECFDF5]',
                },
                {
                  title: '3rd Generation',
                  list: hierarchyData.thirdGenList,
                  headerClass: 'bg-[#6D28D9] text-white',
                  rowStripe: 'bg-[#F5F3FF]',
                },
              ] as const
            ).map((panel) => (
              <div
                key={panel.title}
                className="xl:col-span-3 bg-white rounded-2xl border border-[#CBE6F7] overflow-hidden shadow-sm"
              >
                <div className={`px-3 py-2 text-center text-xs font-bold ${panel.headerClass}`}>
                  {panel.title} ({panel.list.length})
                </div>
                <div className="max-h-80 overflow-y-auto">
                  <table className="w-full text-xs border-collapse tabular-nums">
                    <thead>
                      <tr className={`${panel.headerClass} border-t border-white/20 text-[11px]`}>
                        <th className="px-2 py-1.5 text-center w-10">Bil.</th>
                        <th className="px-2.5 py-1.5 text-left">Name</th>
                        <th className="px-2.5 py-1.5 text-center w-20">Current Age</th>
                      </tr>
                    </thead>
                    <tbody>
                      {panel.list.length === 0 ? (
                        <tr>
                          <td colSpan={3} className="px-3 py-4 text-center text-slate-400">
                            Tiada rekod
                          </td>
                        </tr>
                      ) : (
                        panel.list.map((item, idx) => {
                          const age = calculateAgeYears(item.birthDate, item.passedDate);
                          return (
                            <tr
                              key={item.id}
                              className={`${idx % 2 === 1 ? panel.rowStripe : 'bg-white'} border-b border-slate-100`}
                            >
                              <td className="px-2 py-1.5 text-center font-semibold text-slate-500">
                                {item.bil}
                              </td>
                              <td className="px-2.5 py-1.5 text-[#1E293B] font-medium">
                                <button
                                  type="button"
                                  onClick={() =>
                                    openMemberFamilyModal({
                                      memberId: item.id,
                                      name: item.name,
                                    })
                                  }
                                  className="text-left hover:text-[#0284C7] hover:underline cursor-pointer"
                                  title={t(lang, 'clickFamilyHint')}
                                >
                                  {item.name}
                                </button>
                                {!item.isAlive && (
                                  <span className="ml-1 text-[10px] text-[#BE185D]">(Pergi)</span>
                                )}
                              </td>
                              <td className="px-2.5 py-1.5 text-center font-semibold">
                                {age !== null ? age : '—'}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : viewMode === 'families' ? (
        /* View 1: Direktori Keluarga Besar */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredFamilies.map((unit) => {
            const mapQuery = encodeURIComponent(`${unit.location}, Malaysia`);
            const prog = getFamilyPhotoProgress(unit);
            const uColors = getGenerationVisualColors(unit.generation);
            return (
              <div
                key={unit.id}
                className={`rounded-3xl border overflow-hidden flex flex-col justify-between shadow-sm ${uColors.cardBg} ${uColors.cardBorder}`}
              >
                <div>
                  <div className="relative h-44 bg-gradient-to-r from-[#E8F4FC] via-[#ECF8EE] to-[#FDF0F5] border-b border-[#CBE6F7]">
                    {unit.familyPhotoUrl ? (
                      <button
                        type="button"
                        onClick={() =>
                          openPreview(
                            unit.familyPhotoUrl!,
                            `Gambar Keluarga Besar — ${unit.familyName}`
                          )
                        }
                        className="w-full h-full cursor-zoom-in block"
                      >
                        <img
                          src={unit.familyPhotoUrl}
                          alt={unit.familyName}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-center px-4 gap-2">
                        <ImageIcon className="w-7 h-7 text-[#0284C7]/60" />
                        <span className="text-xs text-slate-500">
                          Belum ada Gambar Keluarga Besar ({unit.generation})
                        </span>
                        <button
                          type="button"
                          disabled={!canEditDirectory}
                          onClick={() => openEditFamilyModal(unit)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-[#CBE6F7] text-[11px] font-semibold text-[#0284C7] hover:bg-[#E8F4FC] cursor-pointer disabled:opacity-50"
                        >
                          <Upload className="w-3 h-3" />
                          <span>Muat Naik Gambar Keluarga</span>
                        </button>
                      </div>
                    )}

                    <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-white/90 backdrop-blur-sm text-[11px] font-bold text-[#0284C7] border border-[#CBE6F7]">
                      {unit.generation}
                    </div>
                    <div
                      className={`absolute top-3 right-3 px-2.5 py-1 rounded-lg backdrop-blur-sm text-[11px] font-bold border inline-flex items-center gap-1 tabular-nums ${
                        prog.pct === 100
                          ? 'bg-[#ECF8EE]/95 text-[#15803D] border-[#B7E4C0]'
                          : 'bg-white/90 text-[#BE185D] border-[#F9C6DC]'
                      }`}
                    >
                      {prog.pct === 100 && <CheckCircle2 className="w-3.5 h-3.5" />}
                      <span>
                        {prog.pct}% Foto ({prog.uploadedSlots}/{prog.totalSlots})
                      </span>
                    </div>
                  </div>

                  <div className="p-5 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-semibold text-[#0284C7]">
                          {unit.branch} · {unit.location}
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedUnitForMembers(unit)}
                          className="font-editorial text-xl font-bold text-[#1E293B] hover:text-[#0284C7] hover:underline mt-0.5 text-left cursor-pointer"
                          title={t(lang, 'clickFamilyHint')}
                        >
                          {unit.familyName}
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openFlowchartFor(unit.id)}
                          title="Jana Carta Alir khusus untuk keluarga ini"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#ECF8EE] text-[#15803D] hover:bg-[#DCF4E1] text-xs font-semibold cursor-pointer"
                        >
                          <FileImage className="w-3.5 h-3.5" />
                          <span>Carta Alir</span>
                        </button>
                        <button
                          type="button"
                          disabled={!canEditDirectory}
                          onClick={() => openEditFamilyModal(unit)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold ${
                            canEditDirectory
                              ? 'bg-[#E8F4FC] text-[#0284C7] hover:bg-[#D5ECFA] cursor-pointer'
                              : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit &amp; Save</span>
                        </button>
                        {canEditDirectory && (
                          <button
                            type="button"
                            onClick={() =>
                              triggerInlineDelete(`unit-${unit.id}`, () => onDeleteFamilyUnit(unit.id))
                            }
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                              confirmDeleteId === `unit-${unit.id}`
                                ? 'bg-[#BE185D] text-white'
                                : 'bg-[#FDF0F5] text-[#BE185D] hover:bg-[#FCE2EE]'
                            }`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>
                              {confirmDeleteId === `unit-${unit.id}` ? 'Sahkan Padam?' : 'Delete'}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="h-1.5 w-full rounded-full bg-[#F1F5F9] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          prog.pct === 100 ? 'bg-[#15803D]' : 'bg-[#0284C7]'
                        }`}
                        style={{ width: `${prog.pct}%` }}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 p-3 rounded-2xl bg-[#F4FAFE] border border-[#DCEEF9] text-xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AvatarThumb
                          url={unit.husbandPhotoUrl}
                          name={unit.husbandName}
                          size="md"
                          onPreview={
                            unit.husbandPhotoUrl
                              ? () => openPreview(unit.husbandPhotoUrl!, unit.husbandName)
                              : undefined
                          }
                        />
                        <div className="min-w-0">
                          <div className="text-[11px] text-slate-500">Suami / Ketua</div>
                          <button
                            type="button"
                            onClick={() => openMemberFamilyModal({ name: unit.husbandName })}
                            className="font-bold text-[#1E293B] hover:text-[#0284C7] hover:underline truncate block max-w-full text-left cursor-pointer"
                          >
                            {unit.husbandName}
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AvatarThumb
                          url={unit.wifePhotoUrl}
                          name={unit.wifeName}
                          size="md"
                          onPreview={
                            unit.wifePhotoUrl
                              ? () => openPreview(unit.wifePhotoUrl!, unit.wifeName)
                              : undefined
                          }
                        />
                        <div className="min-w-0">
                          <div className="text-[11px] text-slate-500">Isteri / Pasangan</div>
                          <button
                            type="button"
                            onClick={() => openMemberFamilyModal({ name: unit.wifeName })}
                            className="font-bold text-[#BE185D] hover:underline flex items-center gap-1 truncate max-w-full text-left cursor-pointer"
                          >
                            <Heart className="w-3 h-3 shrink-0" />
                            <span className="truncate">{unit.wifeName}</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#1E293B]">
                          Anak-Anak &amp; Ahli Keluarga ({unit.children.length})
                        </span>
                        <button
                          type="button"
                          disabled={!canEditDirectory}
                          onClick={() => {
                            setTargetUnitForChild(unit);
                            setChildName('');
                            setChildBirth('');
                            setChildPassed('');
                            setChildPhone('');
                            setChildPhoto('');
                            setChildSiblingOrder(Math.min(15, unit.children.length + 1));
                            setChildGen(unit.generation === '1st Gen' ? '2nd Gen' : '3rd Gen');
                            setChildStatus('Hidup');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#ECF8EE] text-[#15803D] text-[11px] font-semibold hover:bg-[#DCF4E1] cursor-pointer disabled:opacity-50"
                        >
                          <UserPlus className="w-3 h-3" />
                          <span>+ Add Ahli Keluarga</span>
                        </button>
                      </div>

                      {unit.children.length === 0 ? (
                        <p className="text-xs text-slate-400 italic py-1">
                          Belum ada anak / ahli didaftarkan di bawah keluarga ini.
                        </p>
                      ) : (
                        <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
                          {unit.children.map((c) => {
                            const matchedChildMember =
                              members.find(
                                (mem) =>
                                  mem.id === c.id ||
                                  mem.name.trim().toLowerCase() === c.name.trim().toLowerCase()
                              ) || {
                                id: c.id,
                                name: c.name,
                                generation: c.generation,
                                status: c.status,
                                birthDate: c.birthDate,
                                passedDate: c.passedDate,
                                parentId: unit.id,
                                branch: unit.branch,
                                location: c.location || unit.location,
                                phone: c.phone,
                                photoUrl: c.photoUrl,
                              };
                            const noHier = hierarchyData.memberNoMap[matchedChildMember.id];
                            const canAddChildFamily =
                              canEditDirectory &&
                              (matchedChildMember.generation !== '3rd Gen' || allowThirdGenAddFamily);

                            return (
                              <div
                                key={c.id}
                                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[#F9FCFE] border border-[#E2F1FA] text-xs"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <AvatarThumb
                                    url={c.photoUrl || matchedChildMember.photoUrl}
                                    name={c.name}
                                    size="sm"
                                    onPreview={
                                      c.photoUrl || matchedChildMember.photoUrl
                                        ? () =>
                                            openPreview(
                                              (c.photoUrl || matchedChildMember.photoUrl)!,
                                              c.name
                                            )
                                        : undefined
                                    }
                                  />
                                  <div className="min-w-0 truncate">
                                    {noHier && (
                                      <span className="text-[10px] font-bold text-[#0284C7] mr-1 tabular-nums">
                                        [{noHier}]
                                      </span>
                                    )}
                                    <span className="font-semibold text-[#1E293B]">{c.name}</span>{' '}
                                    <span className="text-[11px] text-slate-500 tabular-nums">
                                      · {c.generation} ·{' '}
                                      {c.maritalStatus ||
                                        matchedChildMember.maritalStatus ||
                                        t(lang, 'single')}{' '}
                                      · Lahir {c.birthDate || '-'}
                                      {c.passedDate ? ` · Pergi ${c.passedDate}` : ''}
                                    </span>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    disabled={!canEditDirectory}
                                    onClick={() => openEditMemberModal(matchedChildMember)}
                                    className="px-2 py-0.5 rounded-md bg-white border border-[#CBE6F7] text-[#0284C7] text-[10px] font-semibold cursor-pointer disabled:opacity-40"
                                  >
                                    Edit
                                  </button>
                                  {canAddChildFamily && (
                                    <button
                                      type="button"
                                      onClick={() => setFamilyModalMember(matchedChildMember)}
                                      title="Tambah pasangan & anak untuk ahli ini"
                                      className="px-2 py-0.5 rounded-md bg-[#E8F4FC] text-[#0284C7] hover:bg-[#D5ECFA] text-[10px] font-semibold cursor-pointer"
                                    >
                                      + Pasangan &amp; Anak
                                    </button>
                                  )}
                                  {canEditDirectory && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        triggerInlineDelete(`child-${unit.id}-${c.id}`, () =>
                                          onDeleteChildFromFamilyUnit(unit.id, c.id)
                                        )
                                      }
                                      title="Padam ahli ini"
                                      className={`px-2 py-0.5 rounded-md text-[10px] font-semibold cursor-pointer ${
                                        confirmDeleteId === `child-${unit.id}-${c.id}`
                                          ? 'bg-[#BE185D] text-white'
                                          : 'text-[#BE185D] hover:underline'
                                      }`}
                                    >
                                      {confirmDeleteId === `child-${unit.id}-${c.id}`
                                        ? 'Sah?'
                                        : 'Padam'}
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="px-5 py-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs bg-[#FAFDFE]">
                  <span className="text-slate-500 tabular-nums">
                    Tel:{' '}
                    <strong className="text-[#1E293B]">
                      {directoryUnlocked ? unit.phone || 'Tiada rekod' : maskPhone(unit.phone)}
                    </strong>
                  </span>
                  <div className="flex items-center gap-1.5">
                    {(() => {
                      const waDigits = (unit.phone || '').replace(/[^0-9]/g, '');
                      const waMsg = encodeURIComponent(
                        `Salam & Selamat Hari Lahir / Sejahtera buat ${unit.familyName}!`
                      );
                      const waHref = waDigits
                        ? `https://wa.me/${waDigits}?text=${waMsg}`
                        : `https://wa.me/?text=${waMsg}`;
                      return (
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#ECF8EE] text-[#15803D] font-semibold"
                        >
                          <MessageCircle className="w-3 h-3" />
                          <span>WhatsApp</span>
                        </a>
                      );
                    })()}
                    {directoryUnlocked && (
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E8F4FC] text-[#0284C7] font-semibold"
                      >
                        <MapPin className="w-3 h-3" />
                        <span>Maps</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* View 2: Semua Ahli Individu */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDirectory.map((m) => {
            const mapQuery = encodeURIComponent(`${m.address || m.location}, Malaysia`);
            const noHier = hierarchyData.memberNoMap[m.id];
            const canAddFamily =
              canEditDirectory && (m.generation !== '3rd Gen' || allowThirdGenAddFamily);
            const mColors = getGenerationVisualColors(m.generation);
            const isPendingPreview = pendingIds?.has(m.id);

            return (
              <div
                key={m.id}
                className={`rounded-3xl border p-5 flex flex-col justify-between gap-3 shadow-sm ${mColors.cardBg} ${mColors.cardBorder}`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <AvatarThumb
                        url={m.photoUrl}
                        name={m.name}
                        size="lg"
                        onPreview={
                          m.photoUrl
                            ? () => openPreview(m.photoUrl!, m.name)
                            : undefined
                        }
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`text-[11px] font-bold tabular-nums ${mColors.badgeText}`}>
                            No. {noHier || '—'} · {m.generation}
                          </span>
                          {isPendingPreview && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold">
                              Sementara
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => openMemberFamilyModal({ memberId: m.id, name: m.name })}
                          title={t(lang, 'clickFamilyHint')}
                          className="font-editorial font-bold text-base text-[#1E293B] hover:text-[#0284C7] hover:underline leading-snug text-left cursor-pointer"
                        >
                          {m.name}
                        </button>
                        <p className="text-xs text-slate-600 mt-0.5">{m.branch}</p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span
                        className={`text-[11px] font-semibold ${
                          m.status === 'Hidup' && !m.passedDate ? 'text-[#15803D]' : 'text-[#BE185D]'
                        }`}
                      >
                        {m.passedDate ? 'Telah Pergi' : m.status}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                          (m.maritalStatus || (m.spouse ? 'Berkahwin' : 'Bujang')) === 'Berkahwin'
                            ? 'bg-[#FDF0F5] text-[#BE185D]'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {m.maritalStatus || (m.spouse ? t(lang, 'married') : t(lang, 'single'))}
                      </span>
                    </div>
                  </div>

                  <div className="text-xs text-slate-500 space-y-1 tabular-nums">
                    <div>
                      Lahir: <strong className="text-[#1E293B]">{m.birthDate || '-'}</strong>
                      {m.passedDate && (
                        <span className="ml-2 text-[#BE185D]">
                          · Pergi: <strong>{m.passedDate}</strong>
                        </span>
                      )}
                    </div>
                    {m.spouse && (
                      <div className="text-[#BE185D] font-medium flex items-center gap-1">
                        <Heart className="w-3 h-3 shrink-0" />
                        <span>Pasangan: {m.spouse}</span>
                      </div>
                    )}
                    <div>
                      Lokasi: <strong className="text-[#1E293B]">{m.location}</strong>
                      {directoryUnlocked && m.address ? ` (${m.address})` : ''}
                    </div>
                    <div>
                      Telefon:{' '}
                      <span className="font-medium text-[#1E293B]">
                        {directoryUnlocked ? m.phone || 'Tiada rekod' : maskPhone(m.phone)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={!canEditDirectory}
                      onClick={() => openEditMemberModal(m)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-semibold ${
                        canEditDirectory
                          ? 'bg-[#E8F4FC] border-[#A5D4F3] text-[#0284C7] hover:bg-[#D5ECFA] cursor-pointer'
                          : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>

                    <label
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold ${
                        canEditDirectory
                          ? 'bg-[#FDF0F5] border-[#F9C6DC] text-[#BE185D] hover:bg-[#FCE2EE] cursor-pointer'
                          : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>{m.photoUrl ? 'Tukar Foto' : 'Upload Foto'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={!canEditDirectory}
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          compressImageToDataUrl(file, AVATAR_MAX_DIM, AVATAR_QUALITY, (dataUrl) => {
                            onUpdateMemberPhoto(m.id, dataUrl);
                            if (!isAdmin) {
                              setFamilyNotice(
                                `Foto profil baharu ${m.name} dihantar untuk kelulusan Admin.`
                              );
                            }
                          });
                        }}
                      />
                    </label>

                    {canAddFamily && (
                      <button
                        type="button"
                        onClick={() => setFamilyModalMember(m)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#ECF8EE] border border-[#B7E4C0] text-[#15803D] text-xs font-semibold hover:bg-[#DCF4E1] cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>+ Pasangan &amp; Anak</span>
                      </button>
                    )}

                    {canEditDirectory && onDeleteMember && (
                      <button
                        type="button"
                        onClick={() =>
                          triggerInlineDelete(`ind-${m.id}`, () => onDeleteMember(m.id))
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                          confirmDeleteId === `ind-${m.id}`
                            ? 'bg-[#BE185D] border-[#BE185D] text-white'
                            : 'bg-[#FDF0F5] border-[#F9C6DC] text-[#BE185D] hover:bg-[#FCE2EE]'
                        }`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{confirmDeleteId === `ind-${m.id}` ? 'Sahkan Padam?' : 'Padam'}</span>
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {m.status === 'Hidup' && !m.passedDate && (
                      (() => {
                        const waDigits = (m.phone || '').replace(/[^0-9]/g, '');
                        const waMsg = encodeURIComponent(
                          `Selamat Hari Lahir / Salam sejahtera ${m.name}!`
                        );
                        const waHref = waDigits
                          ? `https://wa.me/${waDigits}?text=${waMsg}`
                          : `https://wa.me/?text=${waMsg}`;
                        return (
                          <a
                            href={waHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#ECF8EE] text-[#15803D] text-xs font-semibold hover:bg-[#DCF4E1]"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </a>
                        );
                      })()
                    )}
                    {directoryUnlocked && (
                      <>
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#E8F4FC] text-[#0284C7] text-xs font-semibold hover:bg-[#D5ECFA]"
                        >
                          <MapPin className="w-3.5 h-3.5" />
                          <span>Maps</span>
                        </a>
                        <a
                          href={`https://waze.com/ul?q=${mapQuery}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FDF0F5] text-[#BE185D] text-xs font-semibold hover:bg-[#FCE2EE]"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          <span>Waze</span>
                        </a>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Senarai Ahli Keluarga apabila Nama Keluarga diklik */}
      {selectedUnitForMembers && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t(lang, 'familyMembersModalTitle')}
          onClick={() => setSelectedUnitForMembers(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-[#CBE6F7] max-h-[90vh] overflow-y-auto space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-bold text-[#0284C7] uppercase tracking-wide">
                  {t(lang, 'familyMembersModalTitle')} · {formatGenerationLabel(selectedUnitForMembers.generation, lang)}
                  {selectedUnitForMembers.siblingOrder ? ` · ${t(lang, 'childNoPrefix')}${selectedUnitForMembers.siblingOrder}` : ''}
                </div>
                <h3 className="font-editorial text-2xl font-bold text-[#1E293B]">
                  {selectedUnitForMembers.familyName}
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedUnitForMembers.branch} · {selectedUnitForMembers.location}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUnitForMembers(null)}
                aria-label={t(lang, 'close')}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
                <span>{t(lang, 'close')}</span>
              </button>
            </div>

            {selectedUnitForMembers.familyPhotoUrl && (
              <button
                type="button"
                onClick={() =>
                  openPreview(selectedUnitForMembers.familyPhotoUrl!, selectedUnitForMembers.familyName)
                }
                className="w-full cursor-zoom-in block"
              >
                <img
                  src={selectedUnitForMembers.familyPhotoUrl}
                  alt={selectedUnitForMembers.familyName}
                  referrerPolicy="no-referrer"
                  className="w-full h-44 object-cover rounded-2xl border border-[#CBE6F7]"
                />
              </button>
            )}

            {/* Ketua Unit & Pasangan (Sentiasa Bersebelahan Suami & Isteri) */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-[#F4FAFE] border border-[#CBE6F7] flex items-center gap-3">
                <AvatarThumb
                  url={selectedUnitForMembers.husbandPhotoUrl}
                  name={selectedUnitForMembers.husbandName}
                  size="lg"
                  onPreview={
                    selectedUnitForMembers.husbandPhotoUrl
                      ? () =>
                          openPreview(
                            selectedUnitForMembers.husbandPhotoUrl!,
                            selectedUnitForMembers.husbandName
                          )
                      : undefined
                  }
                />
                <div className="min-w-0">
                  <div className="text-[10px] font-bold text-[#0284C7] uppercase">
                    {lang === 'en' ? 'Husband / Head' : 'Suami / Ketua'}
                    {selectedUnitForMembers.generation === '1st Gen' &&
                      selectedUnitForMembers.directChildRole === 'husband' &&
                      ` · Anak ${headFamilyLabel}`}
                  </div>
                  <div className="font-bold text-sm text-[#1E293B] truncate">
                    {selectedUnitForMembers.husbandName || '-'}
                  </div>
                  <div className="text-[11px] text-slate-500 tabular-nums">
                    {t(lang, 'birthDateLabel')}: {selectedUnitForMembers.husbandBirthDate || '-'}
                  </div>
                  {selectedUnitForMembers.husbandPassedDate && (
                    <div className="text-[11px] text-[#BE185D] tabular-nums">
                      {lang === 'en' ? 'Departed' : 'Meninggal'}: {selectedUnitForMembers.husbandPassedDate}
                    </div>
                  )}
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#FDF0F5]/80 border border-[#F9C6DC] flex items-center gap-3">
                <AvatarThumb
                  url={selectedUnitForMembers.wifePhotoUrl}
                  name={selectedUnitForMembers.wifeName}
                  size="lg"
                  onPreview={
                    selectedUnitForMembers.wifePhotoUrl
                      ? () =>
                          openPreview(
                            selectedUnitForMembers.wifePhotoUrl!,
                            selectedUnitForMembers.wifeName
                          )
                      : undefined
                  }
                />
                <div className="min-w-0">
                  <div className="text-[10px] font-bold text-[#BE185D] uppercase">
                    {lang === 'en' ? 'Wife / Spouse' : 'Isteri / Pasangan'}
                    {selectedUnitForMembers.generation === '1st Gen' &&
                      selectedUnitForMembers.directChildRole === 'wife' &&
                      ` · Anak ${headFamilyLabel}`}
                  </div>
                  <div className="font-bold text-sm text-[#1E293B] truncate">
                    {selectedUnitForMembers.wifeName || '-'}
                  </div>
                  <div className="text-[11px] text-slate-500 tabular-nums">
                    {t(lang, 'birthDateLabel')}: {selectedUnitForMembers.wifeBirthDate || '-'}
                  </div>
                  {selectedUnitForMembers.wifePassedDate && (
                    <div className="text-[11px] text-[#BE185D] tabular-nums">
                      {lang === 'en' ? 'Departed' : 'Meninggal'}: {selectedUnitForMembers.wifePassedDate}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Senarai Anak / Ahli Dalam Keluarga */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-[#1E293B]">
                {lang === 'en' ? 'Children & Members' : 'Anak-Anak & Ahli Keluarga'} ({selectedUnitForMembers.children.length})
              </div>
              {selectedUnitForMembers.children.length === 0 ? (
                <p className="text-xs text-slate-500 italic py-2">{t(lang, 'noMembersInFamily')}</p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {[...selectedUnitForMembers.children]
                    .sort((a, b) => (a.siblingOrder ?? 99) - (b.siblingOrder ?? 99))
                    .map((c, idx) => {
                      const hierNo = hierarchyData.memberNoMap[c.id];
                      const kidMarital = c.maritalStatus || t(lang, 'single');
                      return (
                        <div
                          key={c.id}
                          className="p-2.5 rounded-xl bg-[#F9FCFE] border border-[#DCEEF9] flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <AvatarThumb
                              url={c.photoUrl}
                              name={c.name}
                              size="sm"
                              onPreview={c.photoUrl ? () => openPreview(c.photoUrl!, c.name) : undefined}
                            />
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => openMemberFamilyModal({ memberId: c.id, name: c.name })}
                                className="font-bold text-[#1E293B] hover:text-[#0284C7] hover:underline truncate block text-left cursor-pointer"
                                title={t(lang, 'clickFamilyHint')}
                              >
                                {hierNo ? `[${hierNo}] ` : `${t(lang, 'childNoPrefix')}${c.siblingOrder ?? idx + 1} · `}
                                {c.name}
                              </button>
                              <div className="text-[11px] text-slate-500 tabular-nums">
                                {formatGenerationLabel(c.generation, lang)} · {kidMarital} · {t(lang, 'birthDateLabel')}: {c.birthDate || '-'}
                                {c.passedDate ? ` · ${lang === 'en' ? 'Departed' : 'Meninggal'}: ${c.passedDate}` : ''}
                              </div>
                            </div>
                          </div>
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-md shrink-0 ${
                              c.passedDate || c.status === 'Telah Pergi'
                                ? 'bg-slate-200 text-slate-600'
                                : 'bg-[#ECF8EE] text-[#15803D]'
                            }`}
                          >
                            {c.passedDate || c.status === 'Telah Pergi' ? t(lang, 'departed') : t(lang, 'living')}
                          </span>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const targetId = selectedUnitForMembers.id;
                    setSelectedUnitForMembers(null);
                    openFlowchartFor(targetId);
                  }}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#ECF8EE] border border-[#B7E4C0] text-[#15803D] text-xs font-semibold hover:bg-[#DCF4E1] cursor-pointer"
                >
                  <FileImage className="w-3.5 h-3.5" />
                  <span>Jana Carta Alir Keluarga Ini</span>
                </button>
                {canEditDirectory && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = selectedUnitForMembers;
                      setSelectedUnitForMembers(null);
                      openEditFamilyModal(target);
                    }}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#0284C7] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{t(lang, 'edit')}</span>
                  </button>
                )}
                {canEditDirectory && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = selectedUnitForMembers;
                      setSelectedUnitForMembers(null);
                      setTargetUnitForChild(target);
                      setChildSiblingOrder(Math.min(15, target.children.length + 1));
                    }}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#15803D] text-white text-xs font-semibold cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>+ {t(lang, 'add')}</span>
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedUnitForMembers(null)}
                className="px-4 py-2 rounded-xl border border-[#CBE6F7] text-xs font-semibold text-slate-600 hover:bg-[#F8FBFE] cursor-pointer"
              >
                {t(lang, 'close')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Pratonton Foto */}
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
                className="w-9 h-9 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={previewImage.url}
              alt={previewImage.title}
              referrerPolicy="no-referrer"
              className="w-full max-h-[70vh] object-contain rounded-2xl bg-slate-50"
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="px-4 py-2 rounded-xl border border-[#CBE6F7] text-xs font-semibold text-slate-600 cursor-pointer"
              >
                {t(lang, 'close')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Edit & Save Ahli Direktori (Perlu Kelulusan Admin bagi bukan Admin) */}
      {editingMember && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Edit Maklumat Ahli Direktori"
        >
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-[#CBE6F7] max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-editorial text-xl font-bold text-[#1E293B]">
                  Edit Maklumat Ahli — {editingMember.name}
                </h3>
                <p className="text-xs text-slate-500">
                  {isAdmin
                    ? 'Mod Admin aktif: suntingan terus disimpan.'
                    : 'Setiap perubahan akan dihantar untuk kelulusan Admin sebelum disiarkan.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="w-9 h-9 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditedMemberForm} className="space-y-3">
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#F4FAFE] border border-[#CBE6F7]">
                <AvatarThumb url={emPhotoUrl} name={emName || editingMember.name} size="lg" />
                <div className="flex-1 space-y-1.5">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0284C7] text-white text-xs font-semibold cursor-pointer">
                    <Camera className="w-3.5 h-3.5" />
                    <span>Upload Foto Profil Jelas (HD)</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        compressImageToDataUrl(file, AVATAR_MAX_DIM, AVATAR_QUALITY, (url) =>
                          setEmPhotoUrl(url)
                        );
                      }}
                    />
                  </label>
                  <input
                    type="text"
                    value={emPhotoUrl}
                    onChange={(e) => setEmPhotoUrl(e.target.value)}
                    placeholder="Atau tampal URL foto profil"
                    className="w-full px-2.5 py-1 rounded-lg border border-[#CBE6F7] text-[11px] bg-white font-code"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Nama Penuh
                  </label>
                  <input
                    type="text"
                    required
                    value={emName}
                    onChange={(e) => setEmName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    {t(lang, 'siblingOrderLabel')}
                  </label>
                  <select
                    value={Math.max(1, Math.min(15, emSiblingOrder || 1))}
                    onChange={(e) => setEmSiblingOrder(Number(e.target.value) || 1)}
                    className="w-full px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs bg-white tabular-nums"
                  >
                    {Array.from({ length: 15 }, (_, idx) => idx + 1).map((n) => (
                      <option key={n} value={n}>
                        {t(lang, 'childNoPrefix')}
                        {n}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Generasi
                  </label>
                  <select
                    value={emGen}
                    onChange={(e) => setEmGen(e.target.value as GenerationLevel)}
                    className="w-full px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs bg-white"
                  >
                    <option value="1st Gen">1st Gen</option>
                    <option value="2nd Gen">2nd Gen</option>
                    <option value="3rd Gen">3rd Gen</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Nama Keluarga / Ibu Bapa (Auto Keluar)
                  </label>
                  <input
                    type="text"
                    list="dir-parent-family-choices"
                    value={emFamilySearch}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEmFamilySearch(val);
                      const matched = parentFamilyChoices.find(
                        (c) =>
                          c.label.toLowerCase() === val.trim().toLowerCase() ||
                          c.searchText.includes(val.trim().toLowerCase())
                      );
                      if (matched) {
                        setEmParentId(matched.id);
                        setEmGen(matched.suggestedChildGen);
                      }
                    }}
                    placeholder="Taip nama keluarga / ibu bapa..."
                    className="w-full px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs bg-white mb-1.5"
                  />
                  <datalist id="dir-parent-family-choices">
                    {parentFamilyChoices
                      .filter((c) => c.id !== editingMember.id)
                      .map((c) => (
                        <option key={c.id} value={c.label} />
                      ))}
                  </datalist>
                  <select
                    value={emParentId || 'founders'}
                    onChange={(e) => {
                      const nextPid = e.target.value;
                      setEmParentId(nextPid);
                      const matched = parentFamilyChoices.find((c) => c.id === nextPid);
                      if (matched) {
                        setEmFamilySearch(matched.label);
                        setEmGen(matched.suggestedChildGen);
                      }
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs bg-white"
                  >
                    <option value="founders">Ketua Keluarga / Pengasas (1st Gen)</option>
                    {members
                      .filter((cand) => cand.id !== editingMember.id)
                      .map((cand) => (
                        <option key={cand.id} value={cand.id}>
                          {hierarchyData.memberNoMap[cand.id] ? `[${hierarchyData.memberNoMap[cand.id]}] ` : ''}
                          {cand.name} ({cand.generation})
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    No. Hierarki Tersuai
                  </label>
                  <input
                    type="text"
                    value={emCustomHierNo}
                    onChange={(e) => setEmCustomHierNo(e.target.value)}
                    placeholder={`Auto (${hierarchyData.memberNoMap[editingMember.id] || '-'})`}
                    className="w-full px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Status Hidup
                  </label>
                  <select
                    value={emStatus}
                    onChange={(e) => setEmStatus(e.target.value as MemberStatus)}
                    className="w-full px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs bg-white"
                  >
                    <option value="Hidup">Hidup</option>
                    <option value="Telah Pergi">Telah Pergi</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    {t(lang, 'maritalStatusLabel')}
                  </label>
                  <select
                    value={emMaritalStatus}
                    onChange={(e) => setEmMaritalStatus(e.target.value as MaritalStatus)}
                    className="w-full px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs bg-white"
                  >
                    <option value="Bujang">{t(lang, 'single')}</option>
                    <option value="Berkahwin">{t(lang, 'married')}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Tarikh Lahir
                  </label>
                  <DatePickerInput value={emBirthDate} onChange={setEmBirthDate} />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Tarikh Meninggal (Jika Ada)
                  </label>
                  <DatePickerInput value={emPassedDate} onChange={setEmPassedDate} />
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#FDF0F5]/60 border border-[#F9C6DC] space-y-2.5">
                <div className="text-[11px] font-bold text-[#BE185D]">Maklumat Pasangan</div>
                <input
                  type="text"
                  list="portal-member-names"
                  value={emSpouse}
                  onChange={(e) => setEmSpouse(e.target.value)}
                  placeholder="Nama Pasangan (Suami / Isteri)"
                  className="w-full px-3 py-2 rounded-xl border border-[#F9C6DC] text-xs bg-white"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                      Tarikh Lahir Pasangan
                    </label>
                    <DatePickerInput
                      value={emSpouseBirthDate}
                      onChange={setEmSpouseBirthDate}
                      className="w-full px-3 py-2 rounded-xl border border-[#F9C6DC] text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                      Tarikh Meninggal Pasangan
                    </label>
                    <DatePickerInput
                      value={emSpousePassedDate}
                      onChange={setEmSpousePassedDate}
                      className="w-full px-3 py-2 rounded-xl border border-[#F9C6DC] text-xs bg-white"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={emLocation}
                  onChange={(e) => setEmLocation(e.target.value)}
                  placeholder="Lokasi"
                  className="px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs"
                />
                <input
                  type="text"
                  value={emPhone}
                  onChange={(e) => setEmPhone(e.target.value)}
                  placeholder="No. Telefon (+601...)"
                  className="px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs"
                />
              </div>

              {!isAdmin && (
                <input
                  type="text"
                  required
                  list="portal-member-names"
                  value={emSubmittedBy}
                  onChange={(e) => setEmSubmittedBy(e.target.value)}
                  placeholder="Nama anda sebagai pengirim suntingan"
                  className="w-full px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs"
                />
              )}

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="px-4 py-2.5 rounded-xl border border-[#CBE6F7] text-xs font-semibold text-slate-600 cursor-pointer"
                >
                  {t(lang, 'close')}
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#15803D] text-white text-xs font-semibold cursor-pointer"
                >
                  {isAdmin ? t(lang, 'save') : 'Save & Hantar Untuk Kelulusan Admin'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Mohon Akses Edit Direktori */}
      {showRequestAccessModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleRequestAccessSubmit}
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#F9C6DC] space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-editorial text-xl font-bold text-[#1E293B]">
                  Mohon Akses Edit Direktori
                </h3>
                <p className="text-xs text-slate-500">
                  Admin akan menerima permohonan anda untuk membuka kunci suntingan.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowRequestAccessModal(false)}
                className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              required
              list="portal-member-names"
              value={reqAccessName}
              onChange={(e) => setReqAccessName(e.target.value)}
              placeholder="Nama penuh anda"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-xs"
            />
            <textarea
              rows={3}
              value={reqAccessReason}
              onChange={(e) => setReqAccessReason(e.target.value)}
              placeholder="Nyatakan maklumat yang perlu ditambah atau dibaiki"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-xs"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowRequestAccessModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-[#CBE6F7] text-xs font-semibold text-slate-600 cursor-pointer"
              >
                {t(lang, 'close')}
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-[#BE185D] text-white text-xs font-semibold cursor-pointer"
              >
                Hantar Permohonan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Add / Update Butiran & Gambar Keluarga Besar */}
      {showFamilyModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Urus Keluarga Besar"
        >
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-[#CBE6F7] max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-editorial text-xl font-bold text-[#1E293B]">
                  {editingUnitId
                    ? 'Update Butiran & Gambar Keluarga Besar'
                    : 'Tambah Keluarga Besar (Generasi 1, 2 atau 3)'}
                </h3>
                <p className="text-xs text-slate-500">
                  Muat naik Gambar Keluarga Besar serta Gambar Profil &amp; tarikh lahir/meninggal suami, isteri dan anak-anak.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFamilyModal(false)}
                className="w-9 h-9 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleFamilyFormSubmit} className="space-y-4">
              {/* Upload Gambar Keluarga Besar */}
              <div className="p-3.5 rounded-2xl bg-[#ECF8EE]/70 border border-[#B7E4C0] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#15803D]">
                    Gambar Keluarga Besar ({famGen})
                  </span>
                  <div className="flex gap-2">
                    <label className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#15803D] text-white text-xs font-semibold cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Gambar Keluarga</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          compressImageToDataUrl(file, 1400, 0.92, (url) => setFamGroupPhoto(url));
                        }}
                      />
                    </label>
                    {famGroupPhoto && (
                      <button
                        type="button"
                        onClick={() => setFamGroupPhoto('')}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-[#F9C6DC] text-[#BE185D] text-xs font-semibold cursor-pointer"
                      >
                        Padam
                      </button>
                    )}
                  </div>
                </div>
                {famGroupPhoto && (
                  <img
                    src={famGroupPhoto}
                    alt="Pratonton Keluarga Besar"
                    className="w-full h-36 object-cover rounded-xl border border-[#B7E4C0]"
                  />
                )}
                <input
                  type="text"
                  value={famGroupPhoto}
                  onChange={(e) => setFamGroupPhoto(e.target.value)}
                  placeholder="Atau tampal URL Gambar Keluarga Besar (https://...)"
                  className="w-full px-3 py-1.5 rounded-xl border border-[#CBE6F7] text-xs bg-white font-code"
                />
              </div>

              {/* Suami & Isteri + Gambar Profil + Tarikh */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-2xl bg-[#F4FAFE] border border-[#CBE6F7] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <AvatarThumb url={famHusbandPhoto} name={famHusband || 'Suami'} size="md" />
                      <span className="text-xs font-bold text-[#0284C7]">Suami / Ketua</span>
                    </div>
                    <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#CBE6F7] text-[11px] font-semibold text-[#0284C7] cursor-pointer">
                      <Camera className="w-3 h-3" />
                      <span>Foto</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          compressImageToDataUrl(file, AVATAR_MAX_DIM, AVATAR_QUALITY, (url) =>
                            setFamHusbandPhoto(url)
                          );
                        }}
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    list="portal-member-names"
                    value={famHusband}
                    onChange={(e) => setFamHusband(e.target.value)}
                    placeholder="Nama Suami / Ketua Keluarga"
                    required
                    className="w-full px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs bg-white"
                  />
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">
                      {t(lang, 'birthDateLabel')} (Suami)
                    </label>
                    <DatePickerInput
                      value={famHusbandBirth}
                      onChange={setFamHusbandBirth}
                      placeholder={t(lang, 'birthDateLabel')}
                      className="w-full px-3 py-1.5 rounded-lg border border-[#CBE6F7] text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">
                      {t(lang, 'deathDateLabel')} (Suami)
                    </label>
                    <DatePickerInput
                      value={famHusbandPassed}
                      onChange={setFamHusbandPassed}
                      placeholder={t(lang, 'deathDateLabel')}
                      className="w-full px-3 py-1.5 rounded-lg border border-[#CBE6F7] text-xs bg-white"
                    />
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#FDF0F5]/70 border border-[#F9C6DC] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <AvatarThumb url={famWifePhoto} name={famWife || 'Isteri'} size="md" />
                      <span className="text-xs font-bold text-[#BE185D]">Isteri / Pasangan</span>
                    </div>
                    <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#F9C6DC] text-[11px] font-semibold text-[#BE185D] cursor-pointer">
                      <Camera className="w-3 h-3" />
                      <span>Foto</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          compressImageToDataUrl(file, AVATAR_MAX_DIM, AVATAR_QUALITY, (url) =>
                            setFamWifePhoto(url)
                          );
                        }}
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    list="portal-member-names"
                    value={famWife}
                    onChange={(e) => setFamWife(e.target.value)}
                    placeholder="Nama Isteri / Pasangan"
                    required
                    className="w-full px-3 py-2 rounded-xl border border-[#F9C6DC] text-xs bg-white"
                  />
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">
                      {t(lang, 'birthDateLabel')} (Isteri)
                    </label>
                    <DatePickerInput
                      value={famWifeBirth}
                      onChange={setFamWifeBirth}
                      placeholder={t(lang, 'birthDateLabel')}
                      className="w-full px-3 py-1.5 rounded-lg border border-[#F9C6DC] text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">
                      {t(lang, 'deathDateLabel')} (Isteri)
                    </label>
                    <DatePickerInput
                      value={famWifePassed}
                      onChange={setFamWifePassed}
                      placeholder={t(lang, 'deathDateLabel')}
                      className="w-full px-3 py-1.5 rounded-lg border border-[#F9C6DC] text-xs bg-white"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={famTitle}
                  onChange={(e) => setFamTitle(e.target.value)}
                  placeholder="Nama Keluarga (cth: Keluarga Thomas & Mary)"
                  className="px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-sm"
                />
                <input
                  type="text"
                  value={famBranch}
                  onChange={(e) => setFamBranch(e.target.value)}
                  placeholder="Cabang (cth: Anak ke-2)"
                  className="px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select
                  value={famGen}
                  onChange={(e) => {
                    const nextGen = e.target.value as GenerationLevel;
                    setFamGen(nextGen);
                    if (nextGen === '1st Gen') {
                      setFamParentId('founders');
                    } else if (famParentId === 'founders' || !famParentId) {
                      const candidate = parentFamilyChoices.find((p) =>
                        nextGen === '2nd Gen' ? p.generation === '1st Gen' : p.generation === '2nd Gen'
                      );
                      if (candidate) setFamParentId(candidate.id);
                    }
                  }}
                  className="px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-sm bg-white"
                >
                  <option value="1st Gen">1st Gen</option>
                  <option value="2nd Gen">2nd Gen</option>
                  <option value="3rd Gen">3rd Gen</option>
                </select>
                <input
                  type="text"
                  value={famLocation}
                  onChange={(e) => setFamLocation(e.target.value)}
                  placeholder="Lokasi / Daerah"
                  className="px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-sm"
                />
                <input
                  type="text"
                  value={famPhone}
                  onChange={(e) => setFamPhone(e.target.value)}
                  placeholder="No. Telefon (+601...)"
                  className="px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-sm"
                />
              </div>

              {/* Susunan Generasi, Keluarga Induk & Nombor Hierarki Automatik */}
              <div className="p-3.5 rounded-2xl bg-[#E8F4FC]/70 border border-[#CBE6F7] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-[#0284C7]">
                    Nombor Hierarki Automatik ({famGen})
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-white border border-[#7DD3FC] text-xs font-bold text-[#0284C7] tabular-nums">
                    No. Hierarki: {famHierPreview}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {famGen !== '1st Gen' && (
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Ibu Bapa / Keluarga Induk
                      </label>
                      <select
                        value={famParentId}
                        onChange={(e) => setFamParentId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs bg-white"
                      >
                        {parentFamilyChoices
                          .filter((c) =>
                            famGen === '2nd Gen'
                              ? c.generation === '1st Gen' || c.generation === 'Founder'
                              : c.generation === '2nd Gen' || c.generation === '1st Gen'
                          )
                          .map((choice) => (
                            <option key={choice.id} value={choice.id}>
                              {choice.label}
                            </option>
                          ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      {t(lang, 'siblingOrderLabel')}
                    </label>
                    <select
                      value={famSiblingOrder}
                      onChange={(e) => {
                        const ord = Number(e.target.value) || 1;
                        setFamSiblingOrder(ord);
                        if (!famBranch || /^Anak ke-\d+/i.test(famBranch.trim())) {
                          setFamBranch(`Anak ke-${ord}`);
                        }
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs bg-white tabular-nums"
                    >
                      {Array.from({ length: 15 }, (_, idx) => idx + 1).map((n) => (
                        <option key={n} value={n}>
                          {t(lang, 'childNoPrefix')}
                          {n}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Override No. Hierarki (Pilihan)
                    </label>
                    <input
                      type="text"
                      value={famCustomHierNo}
                      onChange={(e) => setFamCustomHierNo(e.target.value)}
                      placeholder={`Auto: ${computeAutoHierarchyNo(
                        members,
                        hierarchyData.memberNoMap,
                        famGen,
                        famGen === '1st Gen' ? 'founders' : famParentId,
                        famSiblingOrder
                      )}`}
                      className="w-full px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs bg-white tabular-nums"
                    />
                  </div>
                </div>

                {famGen === '1st Gen' && (
                  <div className="pt-1">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      {lang === 'en'
                        ? `Who is child of ${headFamilyLabel}?`
                        : `Siapa anak kepada ${headFamilyLabel}?`}
                    </label>
                    <div className="grid grid-cols-2 gap-2 max-w-sm">
                      <button
                        type="button"
                        onClick={() => setFamDirectChildRole('husband')}
                        className={`px-2.5 py-2 rounded-xl border text-[11px] font-semibold cursor-pointer ${
                          famDirectChildRole === 'husband'
                            ? 'bg-[#0284C7] border-[#0284C7] text-white'
                            : 'bg-white border-[#CBE6F7] text-slate-600'
                        }`}
                      >
                        {lang === 'en' ? 'Husband' : 'Suami'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setFamDirectChildRole('wife')}
                        className={`px-2.5 py-2 rounded-xl border text-[11px] font-semibold cursor-pointer ${
                          famDirectChildRole === 'wife'
                            ? 'bg-[#BE185D] border-[#BE185D] text-white'
                            : 'bg-white border-[#F9C6DC] text-slate-600'
                        }`}
                      >
                        {lang === 'en' ? 'Wife' : 'Isteri'}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Anak-Anak Section */}
              <div className="p-4 rounded-2xl bg-[#F7FBFE] border border-[#CBE6F7] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#1E293B]">
                    Senarai Anak-Anak &amp; Gambar Profil ({famChildren.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setFamChildren((prev) => [
                        ...prev,
                        {
                          id: `tmp-${Date.now()}-${prev.length}`,
                          name: '',
                          generation: famGen === '1st Gen' ? '2nd Gen' : '3rd Gen',
                          birthDate: '',
                          passedDate: '',
                          siblingOrder: Math.min(15, prev.length + 1),
                          status: 'Hidup',
                          maritalStatus: 'Bujang',
                          photoUrl: '',
                        },
                      ])
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#15803D] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Tambah Anak</span>
                  </button>
                </div>

                {famChildren.length === 0 && (
                  <p className="text-xs text-slate-400">Tekan &ldquo;+ Tambah Anak&rdquo; untuk memasukkan anak.</p>
                )}

                <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                  {famChildren.map((child, idx) => (
                    <div
                      key={child.id}
                      className="bg-white p-2.5 rounded-xl border border-[#DCEEF9] space-y-2"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-1.5 py-0.5 rounded bg-[#E8F4FC] text-[#0284C7] text-[10px] font-bold tabular-nums">
                          {famHierPreview}.{child.siblingOrder ?? idx + 1}
                        </span>
                        <AvatarThumb url={child.photoUrl} name={child.name || `#${idx + 1}`} size="sm" />
                        <label
                          title="Upload foto anak"
                          className="px-2 py-1 rounded-md bg-[#E8F4FC] text-[#0284C7] text-[10px] font-semibold cursor-pointer"
                        >
                          Foto
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              compressImageToDataUrl(file, AVATAR_MAX_DIM, AVATAR_QUALITY, (url) => {
                                setFamChildren((prev) =>
                                  prev.map((c, i) => (i === idx ? { ...c, photoUrl: url } : c))
                                );
                              });
                            }}
                          />
                        </label>
                        <input
                          type="text"
                          value={child.name}
                          onChange={(e) =>
                            setFamChildren((prev) =>
                              prev.map((c, i) => (i === idx ? { ...c, name: e.target.value } : c))
                            )
                          }
                          placeholder={`Nama Anak #${idx + 1}`}
                          className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded-lg border border-[#CBE6F7] text-xs"
                        />
                        <select
                          value={Math.max(1, Math.min(15, child.siblingOrder ?? idx + 1))}
                          onChange={(e) =>
                            setFamChildren((prev) =>
                              prev.map((c, i) =>
                                i === idx ? { ...c, siblingOrder: Number(e.target.value) || 1 } : c
                              )
                            )
                          }
                          aria-label={t(lang, 'siblingOrderLabel')}
                          className="px-2 py-1.5 rounded-lg border border-[#CBE6F7] text-xs bg-white tabular-nums"
                        >
                          {Array.from({ length: 15 }, (_, nIdx) => nIdx + 1).map((n) => (
                            <option key={n} value={n}>
                              {t(lang, 'childNoPrefix')}
                              {n}
                            </option>
                          ))}
                        </select>
                        <select
                          value={child.generation}
                          onChange={(e) =>
                            setFamChildren((prev) =>
                              prev.map((c, i) =>
                                i === idx ? { ...c, generation: e.target.value as GenerationLevel } : c
                              )
                            )
                          }
                          className="px-2 py-1.5 rounded-lg border border-[#CBE6F7] text-xs bg-white"
                        >
                          <option value="2nd Gen">2nd Gen</option>
                          <option value="3rd Gen">3rd Gen</option>
                          <option value="1st Gen">1st Gen</option>
                        </select>
                        <select
                          value={child.maritalStatus || 'Bujang'}
                          onChange={(e) =>
                            setFamChildren((prev) =>
                              prev.map((c, i) =>
                                i === idx
                                  ? { ...c, maritalStatus: e.target.value as MaritalStatus }
                                  : c
                              )
                            )
                          }
                          aria-label={t(lang, 'maritalStatusLabel')}
                          className="px-2 py-1.5 rounded-lg border border-[#CBE6F7] text-xs bg-white"
                        >
                          <option value="Bujang">{t(lang, 'single')}</option>
                          <option value="Berkahwin">{t(lang, 'married')}</option>
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            setFamChildren((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-[#BE185D] p-1 cursor-pointer"
                          title="Buang baris"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">
                            {t(lang, 'birthDateLabel')}
                          </label>
                          <DatePickerInput
                            value={child.birthDate}
                            onChange={(val) =>
                              setFamChildren((prev) =>
                                prev.map((c, i) => (i === idx ? { ...c, birthDate: val } : c))
                              )
                            }
                            placeholder={t(lang, 'birthDateLabel')}
                            className="w-full px-2 py-1.5 rounded-lg border border-[#CBE6F7] text-xs bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">
                            {t(lang, 'deathDateLabel')}
                          </label>
                          <DatePickerInput
                            value={child.passedDate || ''}
                            onChange={(val) =>
                              setFamChildren((prev) =>
                                prev.map((c, i) =>
                                  i === idx
                                    ? {
                                        ...c,
                                        passedDate: val,
                                        status: val ? 'Telah Pergi' : 'Hidup',
                                      }
                                    : c
                                )
                              )
                            }
                            placeholder={t(lang, 'deathDateLabel')}
                            className="w-full px-2 py-1.5 rounded-lg border border-[#CBE6F7] text-xs bg-white"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setFamTitle('');
                    setFamHusband('');
                    setFamWife('');
                    setFamHusbandBirth('');
                    setFamHusbandPassed('');
                    setFamWifeBirth('');
                    setFamWifePassed('');
                    setFamBranch('');
                    setFamPhone('');
                    setFamGroupPhoto('');
                    setFamHusbandPhoto('');
                    setFamWifePhoto('');
                    setFamChildren([]);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#FDF0F5] text-[#BE185D] text-xs font-semibold cursor-pointer"
                >
                  {t(lang, 'clear')}
                </button>
                <button
                  type="button"
                  onClick={() => setShowFamilyModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-[#CBE6F7] text-sm text-slate-600 cursor-pointer"
                >
                  {t(lang, 'close')}
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#0284C7] text-white text-sm font-semibold cursor-pointer"
                >
                  Simpan Butiran &amp; Gambar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Add Ahli Keluarga ke Keluarga Besar sedia ada */}
      {targetUnitForChild && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Tambah Ahli ke Keluarga"
        >
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#CBE6F7] space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-editorial text-xl font-bold text-[#1E293B]">
                  Add Ahli Keluarga
                </h3>
                <p className="text-xs text-slate-500">
                  Keluarga: <strong>{targetUnitForChild.familyName}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTargetUnitForChild(null)}
                className="w-9 h-9 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddChildSubmit} className="space-y-3">
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#F4FAFE] border border-[#CBE6F7]">
                <AvatarThumb url={childPhoto} name={childName || 'Ahli'} size="lg" />
                <div className="flex-1 space-y-1.5">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0284C7] text-white text-xs font-semibold cursor-pointer">
                    <Camera className="w-3.5 h-3.5" />
                    <span>Upload Gambar Profil</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        compressImageToDataUrl(file, AVATAR_MAX_DIM, AVATAR_QUALITY, (url) =>
                          setChildPhoto(url)
                        );
                      }}
                    />
                  </label>
                  <input
                    type="text"
                    value={childPhoto}
                    onChange={(e) => setChildPhoto(e.target.value)}
                    placeholder="Atau URL foto profil"
                    className="w-full px-2.5 py-1 rounded-lg border border-[#CBE6F7] text-[11px] bg-white font-code"
                  />
                </div>
              </div>

              <input
                type="text"
                required
                value={childName}
                onChange={(e) => setChildName(e.target.value)}
                placeholder="Nama penuh anak / ahli"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-sm"
              />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <select
                  value={childGen}
                  onChange={(e) => setChildGen(e.target.value as GenerationLevel)}
                  className="px-2.5 py-2.5 rounded-xl border border-[#CBE6F7] text-xs bg-white"
                >
                  <option value="2nd Gen">2nd Gen</option>
                  <option value="3rd Gen">3rd Gen</option>
                  <option value="1st Gen">1st Gen</option>
                </select>
                <select
                  value={childSiblingOrder}
                  onChange={(e) => setChildSiblingOrder(Number(e.target.value) || 1)}
                  className="px-2.5 py-2.5 rounded-xl border border-[#CBE6F7] text-xs bg-white tabular-nums"
                >
                  {Array.from({ length: 15 }, (_, idx) => idx + 1).map((n) => (
                    <option key={n} value={n}>
                      {t(lang, 'childNoPrefix')}
                      {n}
                    </option>
                  ))}
                </select>
                <select
                  value={childStatus}
                  onChange={(e) => setChildStatus(e.target.value as MemberStatus)}
                  className="px-2.5 py-2.5 rounded-xl border border-[#CBE6F7] text-xs bg-white"
                >
                  <option value="Hidup">Hidup</option>
                  <option value="Telah Pergi">Telah Pergi</option>
                </select>
                <select
                  value={childMaritalStatus}
                  onChange={(e) => setChildMaritalStatus(e.target.value as MaritalStatus)}
                  className="px-2.5 py-2.5 rounded-xl border border-[#CBE6F7] text-xs bg-white"
                >
                  <option value="Bujang">{t(lang, 'single')}</option>
                  <option value="Berkahwin">{t(lang, 'married')}</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                    {t(lang, 'birthDateLabel')}
                  </label>
                  <DatePickerInput value={childBirth} onChange={setChildBirth} />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                    {t(lang, 'deathDateLabel')}
                  </label>
                  <DatePickerInput value={childPassed} onChange={setChildPassed} />
                </div>
              </div>
              <input
                type="text"
                value={childPhone}
                onChange={(e) => setChildPhone(e.target.value)}
                placeholder="No. Telefon (pilihan)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-sm"
              />
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setChildName('');
                    setChildBirth('');
                    setChildPassed('');
                    setChildPhone('');
                    setChildPhoto('');
                  }}
                  className="px-3.5 py-2.5 rounded-xl bg-[#FDF0F5] text-[#BE185D] text-xs font-semibold cursor-pointer"
                >
                  {t(lang, 'clear')}
                </button>
                <button
                  type="button"
                  onClick={() => setTargetUnitForChild(null)}
                  className="px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-xs font-semibold text-slate-600 cursor-pointer"
                >
                  {t(lang, 'close')}
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#15803D] text-white text-sm font-semibold cursor-pointer"
                >
                  Simpan Ahli
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Borang Kemas Kini Modal */}
      {showUpdateModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Borang Kemas Kini Maklumat Sendiri"
        >
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-[#CBE6F7] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-editorial text-xl font-bold text-[#1E293B]">
                  Borang Kemas Kini / Muat Naik Foto Profil
                </h3>
                <p className="text-xs text-slate-500">
                  Permohonan akan masuk ke senarai menunggu untuk kelulusan Admin.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowUpdateModal(false)}
                aria-label="Tutup"
                className="w-9 h-9 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {updateSuccess ? (
              <div className="p-6 rounded-2xl bg-[#ECF8EE] border border-[#A7E6B7] text-center text-sm font-semibold text-[#15803D]">
                Terima kasih! Permohonan anda telah dihantar ke senarai kelulusan Admin.
              </div>
            ) : (
              <form onSubmit={handleUpdateFormSubmit} className="space-y-3">
                <select
                  value={updateType}
                  onChange={(e) =>
                    setUpdateType(e.target.value as PendingMemberUpdate['type'])
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-sm bg-white"
                >
                  <option value="Foto Profil">Kemas Kini Foto Profil</option>
                  <option value="Kemas Kini Maklumat">Kemas Kini Telefon &amp; Alamat</option>
                  <option value="Pendaftaran Bayi Baharu">Pendaftaran Bayi / Ahli Baharu</option>
                </select>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    list="portal-member-names"
                    value={memberName}
                    onChange={(e) => setMemberName(e.target.value)}
                    placeholder="Nama penuh"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-sm"
                  />
                  <select
                    value={generation}
                    onChange={(e) => setGeneration(e.target.value as GenerationLevel)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-sm bg-white"
                  >
                    <option value="1st Gen">1st Gen</option>
                    <option value="2nd Gen">2nd Gen</option>
                    <option value="3rd Gen">3rd Gen</option>
                  </select>
                  <select
                    value={siblingOrder}
                    onChange={(e) => setSiblingOrder(Number(e.target.value) || 1)}
                    aria-label={t(lang, 'siblingOrderLabel')}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-sm bg-white tabular-nums"
                  >
                    {Array.from({ length: 15 }, (_, idx) => idx + 1).map((n) => (
                      <option key={n} value={n}>
                        {t(lang, 'childNoPrefix')}
                        {n}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                      Tarikh Lahir
                    </label>
                    <DatePickerInput value={birthDate} onChange={setBirthDate} />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                      Tarikh Meninggal (Jika Ada)
                    </label>
                    <DatePickerInput value={passedDate} onChange={setPassedDate} />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="No. Telefon (+6013...)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-sm"
                  />
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Daerah / Bandar"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-sm"
                  />
                </div>

                <input
                  type="text"
                  list="portal-member-names"
                  value={submittedBy}
                  onChange={(e) => setSubmittedBy(e.target.value)}
                  placeholder="Dihantar oleh (nama anda)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-sm"
                />

                {updateType === 'Foto Profil' ? (
                  <div className="space-y-2 p-3 rounded-2xl bg-[#F4FAFE] border border-[#CBE6F7]">
                    <div className="flex items-center gap-3">
                      <AvatarThumb url={photoUrl} name={memberName || 'Profil'} size="lg" />
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0284C7] text-white text-xs font-semibold cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Muat Naik Foto Profil</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            compressImageToDataUrl(
                              file,
                              AVATAR_MAX_DIM,
                              AVATAR_QUALITY,
                              (url) => setPhotoUrl(url)
                            );
                          }}
                        />
                      </label>
                    </div>
                    <input
                      type="text"
                      value={photoUrl}
                      onChange={(e) => setPhotoUrl(e.target.value)}
                      placeholder="Atau tampal URL Foto Profil / Google Drive"
                      className="w-full px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs bg-white font-code"
                    />
                  </div>
                ) : (
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Alamat rumah terkini"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-sm"
                  />
                )}

                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={handleClearUpdateForm}
                    className="px-4 py-2.5 rounded-xl bg-[#FDF0F5] text-[#BE185D] text-xs font-semibold cursor-pointer"
                  >
                    {t(lang, 'clear')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowUpdateModal(false)}
                    className="flex-1 py-2.5 rounded-xl border border-[#CBE6F7] text-sm text-slate-600 cursor-pointer"
                  >
                    {t(lang, 'close')}
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-[#15803D] text-white text-sm font-semibold cursor-pointer"
                  >
                    Hantar
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      <MemberFamilyModal
        member={familyModalMember}
        allMembers={members}
        familyUnits={familyUnits}
        lang={lang}
        onClose={() => setFamilyModalMember(null)}
        onSave={(payload) => {
          onSaveMemberFamily(payload);
          if (!isAdmin) {
            setFamilyNotice(
              'Kemas kini pasangan & anak telah dipaparkan secara sementara & dihantar untuk semakan Admin.'
            );
          }
          setFamilyModalMember(null);
        }}
      />

      <FlowchartPreviewModal
        open={showFlowchartModal}
        onClose={() => setShowFlowchartModal(false)}
        founders={founders}
        members={members}
        familyUnits={familyUnits}
        focusMemberId={flowchartFocusId}
        portalTitle={getPortalDisplayName(familyTitle || '')}
        lang={lang}
        onNotify={onNotify}
      />
    </section>
  );
}

