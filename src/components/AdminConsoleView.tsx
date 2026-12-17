import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Bell,
  Camera,
  Check,
  Code2,
  Download,
  Eraser,
  ExternalLink,
  Eye,
  EyeOff,
  FileSpreadsheet,
  HardDrive,
  Image as ImageIcon,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Palette,
  Plus,
  Receipt,
  RefreshCw,
  RotateCcw,
  Shield,
  ShieldCheck,
  Trash2,
  Unlock,
  Upload,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  buildDummyExcelXml,
  buildHierarchyDirectoryData,
  buildHierarchyExcelXml,
  buildParentFamilyChoices,
  buildCsvTemplateFromMembers,
  compareHierarchyStrings,
  compareMembersOldestFirst,
  DEFAULT_ADMIN_TAB_LABELS,
  DEFAULT_LANDING_CONFIG,
  DEFAULT_MEMOIR_TABS,
  DEFAULT_TAB_LABELS,
  DEFAULT_TABUNG_CATEGORIES,
  FONT_TEMPLATES,
  getPortalDisplayName,
  normalizeParentKey,
  sortMembersBySiblingOrder,
  THEME_TEMPLATES,
  type AdminSubTabLabels,
  type AuditLogEntry,
  type ContainerWidthId,
  type EditingLocksConfig,
  type FamilyMember,
  type FamilyUnit,
  type FamilyUnitChild,
  type FontStyleId,
  type Founder,
  type GenerationLevel,
  type HeroAlignId,
  type HeroBlockId,
  type LandingConfig,
  type MaritalStatus,
  type MemberFamilyPayload,
  type MemoirEntry,
  type MemberStatus,
  type NotificationSettings,
  type PageTabLabels,
  type PendingMemberUpdate,
  type RsvpEntry,
  type ScheduledBanner,
  type TabungTransaction,
  type ThemeTemplateId,
} from '../data/familyData';
import {
  getGenerationVisualColors,
  parseFamilyImportFile,
  parseFamilyImportFileText,
  type FamilyImportRow,
} from '../utils/flowchartExport';
import { AVATAR_MAX_DIM, AVATAR_QUALITY, compressImageToDataUrl } from '../utils/imageHelper';
import { t, type AppLang } from '../utils/i18n';
import { calculateAgeYears, DatePickerInput } from './DatePickerInput';
import { DirectoryView } from './DirectoryBirthdayView';

export interface AdminUser {
  username: string;
  role: 'Super Admin' | 'Moderator Memoir' | 'Bendahara Acara';
  displayName: string;
}

interface AdminConsoleViewProps {
  adminToken: string | null;
  adminUser: AdminUser | null;
  initialResetToken?: string | null;
  onClearUrlResetToken?: () => void;
  onAuthSuccess: (token: string, user: AdminUser) => void;
  onLogout: () => void;

  landingConfig: LandingConfig;
  layoutPresets: Record<'normal' | 'perayaan', LandingConfig>;
  founders: Founder[];
  onUpdateFounders: (nextFounders: Founder[], classicCouplePhoto: string) => void;
  onUpdateLanding: (next: LandingConfig, logDetail: string) => void;
  onSavePreset: (mode: 'normal' | 'perayaan', config: LandingConfig) => void;
  onRevertLayout: () => void;
  canRevertLayout: boolean;

  members: FamilyMember[];
  pendingUpdates: PendingMemberUpdate[];
  onApproveUpdate: (id: string) => void;
  onRejectUpdate: (id: string) => void;
  onClearProcessedUpdates: () => void;
  onClearAllPendingUpdates: () => void;
  onAddMember: (member: Omit<FamilyMember, 'id'>) => void;
  onUpdateMember: (id: string, patch: Partial<FamilyMember>) => void;
  onMoveMemberOrder?: (id: string, delta: -1 | 1) => void;
  onSortMembersByAge?: (gen?: GenerationLevel) => void;
  onDeleteMember: (id: string) => void;
  onClearAllMembers: () => void;
  onImportMembersCsv: (rows: Array<Omit<FamilyMember, 'id'>>) => void;

  banners: ScheduledBanner[];
  onSaveBanner: (banner: ScheduledBanner) => void;
  onUpdateBannerImage: (id: string, imageUrl: string) => void;
  onDeleteBanner: (id: string) => void;
  onClearAllBanners: () => void;

  memoirs: MemoirEntry[];
  onAddMemoir: (entry: Omit<MemoirEntry, 'id' | 'date'>) => void;
  onModerateMemoir: (id: string, status: 'Approved' | 'Rejected') => void;
  onToggleFeaturedMemoir: (id: string) => void;
  onDeleteMemoir: (id: string) => void;
  onClearAllMemoirs: () => void;

  rsvps: RsvpEntry[];
  onAddRsvp: (entry: Omit<RsvpEntry, 'id' | 'submittedAt'>) => void;
  onDeleteRsvp: (id: string) => void;
  onClearAllRsvps: () => void;
  tabung: TabungTransaction[];
  onAddTabung: (tx: Omit<TabungTransaction, 'id'>) => void;
  onConfirmTabung: (id: string) => void;
  onUpdateTabungReceipt: (id: string, receiptUrl: string) => void;
  onDeleteTabung: (id: string) => void;
  onClearAllTabung: () => void;

  notifications: NotificationSettings;
  onUpdateNotifications: (next: NotificationSettings) => void;
  auditLogs: AuditLogEntry[];
  onAddAuditLog: (action: string, detail: string) => void;
  onDeleteAuditLog: (id: string) => void;
  onClearAuditLogs: () => void;

  onClearAllData: () => void;
  onOpenGasModal: () => void;
  onBackupDownload: () => void;
  onNotify: (message: string, type?: 'success' | 'error') => void;
  onZoomImage?: (url: string, title?: string) => void;
  onSyncImportedRows?: (rows: FamilyImportRow[], sourceLabel: string) => void;
  onLoadDummyData?: () => void;
  onRefreshPortal?: () => void;
  onSaveFamilyUnit?: (unit: Omit<FamilyUnit, 'id'>, existingId?: string) => void;
  onDeleteFamilyUnit?: (id: string) => void;
  onAddMemberToFamilyUnit?: (unitId: string, child: Omit<FamilyUnitChild, 'id'>) => void;
  onDeleteChildFromFamilyUnit?: (unitId: string, childId: string) => void;
  onSaveMemberFamily?: (payload: MemberFamilyPayload) => void;
  familyUnits?: FamilyUnit[];
  lang?: AppLang;
}

type AdminSubTab = keyof AdminSubTabLabels;

const BLOCK_LABELS: Record<HeroBlockId, string> = {
  hero: 'Bahagian Hero & 3 Foto Utama',
  birthdays: 'Senarai Hari Jadi (Halaman Utama)',
  generations: 'Statistik 1st / 2nd / 3rd Gen',
  announcements: 'Papan Kenyataan & Acara Terjadual',
  memoirs: 'Album Memoir Unggulan',
  guestbook: 'Buku Ucapan & Doa Keluarga',
};

const TAB_KEYS: Array<{ key: keyof PageTabLabels; desc: string }> = [
  { key: 'utama', desc: 'Tab Utama' },
  { key: 'salasilah', desc: 'Tab Pokok Keluarga' },
  { key: 'birthday', desc: 'Tab Birthday' },
  { key: 'direktori', desc: 'Tab Direktori & Lokasi' },
  { key: 'memoir', desc: 'Tab Galeri Memoir' },
  { key: 'acara', desc: 'Tab Acara & Tabung' },
  { key: 'admin', desc: 'Tab Admin' },
];

const ADMIN_TAB_KEYS: Array<{ key: AdminSubTab; desc: string }> = [
  { key: 'penampilan', desc: 'Tab 1 (Tema & Layout)' },
  { key: 'direktori', desc: 'Tab 2 (Direktori Keluarga)' },
  { key: 'ahli', desc: 'Tab 3 (Ahli & Kelulusan)' },
  { key: 'acara', desc: 'Tab 4 (Acara & Banner)' },
  { key: 'memoir', desc: 'Tab 5 (Memoir)' },
  { key: 'tabung', desc: 'Tab 6 (Tabung)' },
  { key: 'keselamatan', desc: 'Tab 7 (Keselamatan & Log)' },
  { key: 'sistem', desc: 'Tab 8 (Sistem & Backup)' },
];

export function AdminConsoleView(props: AdminConsoleViewProps) {
  const {
    adminToken,
    adminUser,
    initialResetToken,
    onClearUrlResetToken,
    onAuthSuccess,
    onLogout,
    landingConfig,
    founders,
    onUpdateFounders,
    onUpdateLanding,
    onSavePreset,
    onRevertLayout,
    canRevertLayout,
    members,
    pendingUpdates,
    onApproveUpdate,
    onRejectUpdate,
    onClearProcessedUpdates,
    onClearAllPendingUpdates,
    onAddMember,
    onUpdateMember,
    onMoveMemberOrder,
    onSortMembersByAge,
    onDeleteMember,
    onClearAllMembers,
    onImportMembersCsv,
    banners,
    onSaveBanner,
    onUpdateBannerImage,
    onDeleteBanner,
    onClearAllBanners,
    memoirs,
    onAddMemoir,
    onModerateMemoir,
    onToggleFeaturedMemoir,
    onDeleteMemoir,
    onClearAllMemoirs,
    rsvps,
    onAddRsvp,
    onDeleteRsvp,
    onClearAllRsvps,
    tabung,
    onAddTabung,
    onConfirmTabung,
    onUpdateTabungReceipt,
    onDeleteTabung,
    onClearAllTabung,
    notifications,
    onUpdateNotifications,
    auditLogs,
    onAddAuditLog,
    onDeleteAuditLog,
    onClearAuditLogs,
    onClearAllData,
    onOpenGasModal,
    onBackupDownload,
    onNotify,
    onZoomImage,
    onSyncImportedRows,
    onLoadDummyData,
    onRefreshPortal,
    onSaveFamilyUnit,
    onDeleteFamilyUnit,
    onAddMemberToFamilyUnit,
    onDeleteChildFromFamilyUnit,
    onSaveMemberFamily,
    familyUnits = [],
    lang = 'ms',
  } = props;

  // Auth state
  const [claimed, setClaimed] = useState<boolean>(true);
  const [resetEmail, setResetEmail] = useState('deargold.f.laiwon@gmail.com');
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState<'login' | 'reset'>(
    initialResetToken ? 'reset' : 'login'
  );
  const [usernameInput, setUsernameInput] = useState('admin');
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  const [resetTokenInput, setResetTokenInput] = useState(initialResetToken || '');
  const [resetCodeInput, setResetCodeInput] = useState('');
  const [resetNewPw, setResetNewPw] = useState('');
  const [previewResetLink, setPreviewResetLink] = useState<string | null>(null);
  const [previewResetCode, setPreviewResetCode] = useState<string | null>(null);

  const [subTab, setSubTab] = useState<AdminSubTab>('penampilan');
  const [confirmClearKey, setConfirmClearKey] = useState<string | null>(null);

  const triggerConfirmClear = (key: string, action: () => void) => {
    if (confirmClearKey === key) {
      setConfirmClearKey(null);
      action();
    } else {
      setConfirmClearKey(key);
      setTimeout(() => {
        setConfirmClearKey((cur) => (cur === key ? null : cur));
      }, 4500);
    }
  };

  // Add new member directly in Admin
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberGen, setNewMemberGen] = useState<GenerationLevel>('3rd Gen');
  const [newMemberStatus, setNewMemberStatus] = useState<MemberStatus>('Hidup');
  const [newMemberMaritalStatus, setNewMemberMaritalStatus] = useState<MaritalStatus>('Bujang');
  const [newMemberBirth, setNewMemberBirth] = useState('');
  const [newMemberPassed, setNewMemberPassed] = useState('');
  const [newMemberParent, setNewMemberParent] = useState('founders');
  const [newMemberFamilySearch, setNewMemberFamilySearch] = useState('');
  const [newMemberOrder, setNewMemberOrder] = useState('');
  const [newMemberSpouse, setNewMemberSpouse] = useState('');
  const [newMemberBranch, setNewMemberBranch] = useState('');
  const [newMemberLoc, setNewMemberLoc] = useState('');
  const [newMemberPhone, setNewMemberPhone] = useState('');

  // Excel / Google Sheets Sync & Dummy Dataset
  const [googleSheetUrl, setGoogleSheetUrl] = useState(landingConfig.googleSheetUrl || '');
  const [syncingSheet, setSyncingSheet] = useState(false);
  const [confirmDummyLoad, setConfirmDummyLoad] = useState(false);

  // Add RSVP directly in Admin
  const [rsvpFamilyName, setRsvpFamilyName] = useState('');
  const [rsvpBranch, setRsvpBranch] = useState('Anak ke-1');
  const [rsvpAttending, setRsvpAttending] = useState<'Hadir' | 'Tidak Hadir'>('Hadir');
  const [rsvpCount, setRsvpCount] = useState(2);

  // Password change & Co-admins
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwStatus, setPwStatus] = useState('');
  const [currentDirPin, setCurrentDirPin] = useState('emin2026');
  const [newPin, setNewPin] = useState('');
  const [pinStatus, setPinStatus] = useState('');
  const [coadmins, setCoadmins] = useState<
    Array<{ id: string; username: string; displayName: string; role: string; active: boolean }>
  >([]);
  const [coUser, setCoUser] = useState('');
  const [coName, setCoName] = useState('');
  const [coRole, setCoRole] = useState<'Moderator Memoir' | 'Bendahara Acara' | 'Super Admin'>('Moderator Memoir');
  const [coPw, setCoPw] = useState('');
  const [coStatusMsg, setCoStatusMsg] = useState('');

  // Banner creation
  const [bannerTitle, setBannerTitle] = useState('');
  const [bannerCat, setBannerCat] = useState<ScheduledBanner['category']>('Gathering');
  const [bannerMsg, setBannerMsg] = useState('');
  const [bannerStart, setBannerStart] = useState('2026-12-01');
  const [bannerEnd, setBannerEnd] = useState('2026-12-31');
  const [bannerVenue, setBannerVenue] = useState('');
  const [bannerImage, setBannerImage] = useState('');

  // Tabung creation & category management
  const activeTabungCategories =
    landingConfig.tabungCategories && landingConfig.tabungCategories.length > 0
      ? landingConfig.tabungCategories
      : DEFAULT_TABUNG_CATEGORIES;
  const [tabungCatDrafts, setTabungCatDrafts] = useState<string[]>(activeTabungCategories);
  const [newTabungCatInput, setNewTabungCatInput] = useState('');
  const [txType, setTxType] = useState<'Masuk' | 'Keluar'>('Masuk');
  const [txCat, setTxCat] = useState<TabungTransaction['category']>(
    activeTabungCategories[0] || 'Majlis Keluarga'
  );
  const [txDesc, setTxDesc] = useState('');
  const [txMember, setTxMember] = useState('');
  const [txAmt, setTxAmt] = useState('');
  const [txReceipt, setTxReceipt] = useState('');
  const [previewMedia, setPreviewMedia] = useState<{ url: string; title: string } | null>(null);
  const openMediaPreview = (url: string, title: string) => {
    if (onZoomImage) onZoomImage(url, title);
    else setPreviewMedia({ url, title });
  };

  // Reset All Portal Password Modal
  const [showResetAllModal, setShowResetAllModal] = useState(false);
  const [resetAllPw, setResetAllPw] = useState('');
  const [resetAllErr, setResetAllErr] = useState('');
  const [resetAllLoading, setResetAllLoading] = useState(false);

  // Link health, logo & memoir quick add
  const [linkResults, setLinkResults] = useState<Array<{ url: string; ok: boolean; status: string }>>([]);
  const [checkingLinks, setCheckingLinks] = useState(false);
  const [testEmailStatus, setTestEmailStatus] = useState('');
  const [testingEmail, setTestingEmail] = useState(false);
  const [logoStatus, setLogoStatus] = useState('');
  const [memTitle, setMemTitle] = useState('');
  const [memAuthor, setMemAuthor] = useState('');
  const [memYear, setMemYear] = useState('2026');
  const [memGroup, setMemGroup] = useState<MemoirEntry['eventGroup']>('Annual Family Gathering');
  const [memType, setMemType] = useState<MemoirEntry['mediaType']>('Foto');
  const [memUrl, setMemUrl] = useState('');
  const [memStory, setMemStory] = useState('');
  const activeMemoirTabs =
    landingConfig.memoirTabs && landingConfig.memoirTabs.length > 0
      ? landingConfig.memoirTabs
      : DEFAULT_MEMOIR_TABS;
  const [memoirTabDrafts, setMemoirTabDrafts] = useState<string[]>(activeMemoirTabs);
  const [newMemoirTabInput, setNewMemoirTabInput] = useState('');
  const [founderDraft, setFounderDraft] = useState<Founder[]>(founders);
  const [classicPhotoDraft, setClassicPhotoDraft] = useState(landingConfig.classicCouplePhoto);
  const [founderSavedMsg, setFounderSavedMsg] = useState('');

  const hierarchyIndex = useMemo(
    () => buildHierarchyDirectoryData(founders, members, familyUnits),
    [founders, members, familyUnits]
  );

  const parentFamilyChoices = useMemo(
    () => buildParentFamilyChoices(founders, members, familyUnits, hierarchyIndex.memberNoMap),
    [founders, members, familyUnits, hierarchyIndex.memberNoMap]
  );

  const sortedAdminMembers = useMemo(
    () =>
      [...members].sort((a, b) => {
        const noA = hierarchyIndex.memberNoMap[a.id];
        const noB = hierarchyIndex.memberNoMap[b.id];
        if (noA && noB) {
          const cmp = compareHierarchyStrings(noA, noB);
          if (cmp !== 0) return cmp;
        } else if (noA) return -1;
        else if (noB) return 1;
        return compareMembersOldestFirst(a, b);
      }),
    [members, hierarchyIndex.memberNoMap]
  );

  useEffect(() => {
    setTabungCatDrafts(activeTabungCategories);
    if (activeTabungCategories.length > 0 && !activeTabungCategories.includes(txCat)) {
      setTxCat(activeTabungCategories[0]);
    }
  }, [landingConfig.tabungCategories]);

  useEffect(() => {
    setMemoirTabDrafts(activeMemoirTabs);
    if (activeMemoirTabs.length > 0 && !activeMemoirTabs.includes(memGroup)) {
      setMemGroup(activeMemoirTabs[0]);
    }
  }, [landingConfig.memoirTabs]);

  useEffect(() => {
    setFounderDraft(founders);
  }, [founders]);

  useEffect(() => {
    setClassicPhotoDraft(landingConfig.classicCouplePhoto);
  }, [landingConfig.classicCouplePhoto]);

  useEffect(() => {
    setGoogleSheetUrl(landingConfig.googleSheetUrl || '');
  }, [landingConfig.googleSheetUrl]);

  const handleImageFileToDataUrl = (
    file: File,
    maxDim: number,
    onReady: (dataUrl: string) => void
  ) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, w, h);
        onReady(canvas.toDataURL('image/png'));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    if (initialResetToken) {
      setResetTokenInput(initialResetToken);
      setAuthMode('reset');
    }
  }, [initialResetToken]);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/status', {
      headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : {},
    })
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        setClaimed(Boolean(d.claimed));
        if (d.resetEmail) setResetEmail(d.resetEmail);
        setAuthLoading(false);
      })
      .catch(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, [adminToken]);

  useEffect(() => {
    if (!adminToken) return;
    fetch('/api/admin/coadmins', {
      headers: { Authorization: `Bearer ${adminToken}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.coadmins) setCoadmins(d.coadmins);
      })
      .catch(() => {});

    fetch('/api/admin/directory-pin', {
      headers: { Authorization: `Bearer ${adminToken}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.currentPin) setCurrentDirPin(d.currentPin);
      })
      .catch(() => {});
  }, [adminToken]);

  const handleClaim = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const resp = await fetch('/api/admin/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: passwordInput }),
    });
    const data = await resp.json();
    if (!resp.ok) {
      setAuthError(data.error || 'Gagal mengaktifkan akaun admin.');
      return;
    }
    setClaimed(true);
    setPasswordInput('');
    onAddAuditLog('Aktifkan Admin', 'Kata laluan admin utama diaktifkan.');
    onAuthSuccess(data.token, data.user);
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const resp = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: usernameInput, password: passwordInput }),
    });
    const data = await resp.json();
    if (!resp.ok) {
      if (data.needsClaim) setClaimed(false);
      setAuthError(data.error || 'Log masuk gagal.');
      return;
    }
    setPasswordInput('');
    onAuthSuccess(data.token, data.user);
  };

  const handleForgotPassword = async () => {
    setAuthError('');
    setAuthNotice('');
    const resp = await fetch('/api/admin/forgot-password', { method: 'POST' });
    const data = await resp.json();
    if (!resp.ok) {
      setAuthError(data.error || 'Gagal menghantar pautan reset.');
      return;
    }
    setPreviewResetLink(data.previewResetLink || null);
    setPreviewResetCode(data.previewCode || null);
    setAuthNotice(data.message);
    setAuthMode('reset');
    onAddAuditLog('Reset Kata Laluan', `Pautan reset 15-minit dihantar ke ${data.email}.`);
  };

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const resp = await fetch('/api/admin/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: resetTokenInput.trim() || undefined,
        code: resetCodeInput.trim() || undefined,
        newPassword: resetNewPw,
      }),
    });
    const data = await resp.json();
    if (!resp.ok) {
      setAuthError(data.error || 'Reset kata laluan gagal.');
      return;
    }
    setAuthNotice('Kata laluan berjaya ditetapkan semula! Sila log masuk dengan kata laluan baharu.');
    setResetTokenInput('');
    setResetCodeInput('');
    setResetNewPw('');
    setPreviewResetLink(null);
    setPreviewResetCode(null);
    onClearUrlResetToken?.();
    setAuthMode('login');
    onAddAuditLog('Tukar Kata Laluan', 'Kata laluan ditetapkan semula melalui pautan e-mel.');
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setPwStatus('');
    const resp = await fetch('/api/admin/change-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ currentPassword: curPw, newPassword: newPw }),
    });
    const data = await resp.json();
    if (!resp.ok) {
      setPwStatus(data.error || 'Gagal menukar kata laluan.');
      return;
    }
    setCurPw('');
    setNewPw('');
    setPwStatus(data.message);
    onNotify(data.message || 'Kata laluan Admin berjaya dikemas kini.');
    if (data.token && adminUser) {
      onAuthSuccess(data.token, adminUser);
    }
    onAddAuditLog('Tukar Kata Laluan', 'Kata laluan ditukar dan sesi lain ditamatkan.');
  };

  const handleAddCoAdmin = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setCoStatusMsg('');
    const resp = await fetch('/api/admin/coadmins', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        username: coUser,
        displayName: coName,
        role: coRole,
        password: coPw,
      }),
    });
    const data = await resp.json();
    if (resp.ok && data.coadmins) {
      setCoadmins(data.coadmins);
      onAddAuditLog('Co-Admin', `Menambah ${coName} (${coRole}).`);
      setCoUser('');
      setCoName('');
      setCoPw('');
      setCoStatusMsg('Co-Admin berjaya ditambah.');
      onNotify(`Co-Admin "${coName}" berjaya ditambah.`);
    } else {
      const err = data.error || 'Gagal menambah Co-Admin.';
      setCoStatusMsg(err);
      onNotify(err, 'error');
    }
  };

  const handleToggleCoAdmin = async (username: string) => {
    if (!adminToken) return;
    setCoStatusMsg('');
    const resp = await fetch('/api/admin/coadmins/toggle', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ username }),
    });
    if (resp.ok) {
      setCoadmins((prev) =>
        prev.map((c) => (c.username === username ? { ...c, active: !c.active } : c))
      );
      onAddAuditLog('Co-Admin', `Mengubah status akses co-admin (${username}).`);
      onNotify(`Status akses Co-Admin "${username}" telah dikemas kini.`);
    }
  };

  const handleDeleteCoAdmin = async (username: string) => {
    if (!adminToken) return;
    setCoStatusMsg('');
    const resp = await fetch(`/api/admin/coadmins/${encodeURIComponent(username)}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });
    const data = await resp.json();
    if (resp.ok && data.coadmins) {
      setCoadmins(data.coadmins);
      setCoStatusMsg(`Co-Admin "${username}" telah dipadam.`);
      onAddAuditLog('Padam Co-Admin', `Memadam akaun co-admin (${username}).`);
      onNotify(`Co-Admin "${username}" berjaya dipadam.`);
    } else {
      const err = data.error || 'Gagal memadam Co-Admin.';
      setCoStatusMsg(err);
      onNotify(err, 'error');
    }
  };

  const handleClearAllCoAdmins = async () => {
    if (!adminToken) return;
    const targets = coadmins.filter((c) => c.username !== 'admin');
    for (const c of targets) {
      await fetch(`/api/admin/coadmins/${encodeURIComponent(c.username)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
    }
    const resp = await fetch('/api/admin/coadmins', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data = await resp.json().catch(() => null);
    if (data?.coadmins) setCoadmins(data.coadmins);
    setCoStatusMsg('Semua akaun Co-Admin telah dikosongkan.');
    onAddAuditLog('Clear Co-Admin', 'Mengosongkan semua akaun co-admin.');
    onNotify('Semua akaun Co-Admin berjaya dikosongkan.');
  };

  const handleUpdateDirPin = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    const resp = await fetch('/api/admin/directory-pin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ newPin }),
    });
    const data = await resp.json().catch(() => null);
    if (resp.ok) {
      if (data?.currentPin) setCurrentDirPin(data.currentPin);
      else if (newPin.trim()) setCurrentDirPin(newPin.trim());
      setNewPin('');
      setPinStatus('PIN direktori keluarga berjaya dikemas kini.');
      onAddAuditLog('PIN Direktori', 'PIN buku alamat digital telah ditukar.');
      onNotify('PIN buku alamat keluarga berjaya dikemas kini.');
    } else {
      const errMsg = data?.error || 'Gagal mengemas kini PIN direktori.';
      setPinStatus(errMsg);
      onNotify(errMsg, 'error');
    }
  };

  const handleMoveBlock = (index: number, dir: -1 | 1) => {
    const order = [...landingConfig.blockOrder];
    const target = index + dir;
    if (target < 0 || target >= order.length) return;
    [order[index], order[target]] = [order[target], order[index]];
    onUpdateLanding(
      { ...landingConfig, blockOrder: order },
      `Mengubah susunan blok (${BLOCK_LABELS[order[target]]})`
    );
  };

  const handleToggleBlockVisibility = (id: HeroBlockId) => {
    const hidden = landingConfig.hiddenBlocks.includes(id)
      ? landingConfig.hiddenBlocks.filter((b) => b !== id)
      : [...landingConfig.hiddenBlocks, id];
    onUpdateLanding(
      { ...landingConfig, hiddenBlocks: hidden },
      `Menukar paparan blok ${BLOCK_LABELS[id]}`
    );
  };

  const handleDownloadExcelTemplate = () => {
    const xml = buildHierarchyExcelXml(founders, members, familyUnits);
    const blob = new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'template-direktori-hierarki-keluarga.xls';
    a.click();
    URL.revokeObjectURL(url);
    onAddAuditLog('Eksport Template Excel', 'Memuat turun template Excel (.xls) direktori & hierarki keluarga.');
    onNotify('Template Excel (.xls) mengikut jadual hierarki & data keluarga berjaya dimuat turun.');
  };

  const handleExportCsv = (type: 'directory' | 'birthday' | 'rsvp' | 'tabung') => {
    let csv = '';
    let filename = 'keluarga.csv';
    if (type === 'directory') {
      csv =
        'Nama,Generasi,Status,Tarikh Lahir,Cabang,Lokasi,Telefon,Tarikh Meninggal,Pasangan,Urutan Anak\n' +
        sortMembersBySiblingOrder(members)
          .map(
            (m) =>
              `"${m.name}","${m.generation}","${m.status}","${m.birthDate}","${m.branch}","${m.location}","${m.phone || ''}","${m.passedDate || ''}","${m.spouse || ''}","${m.siblingOrder ?? ''}"`
          )
          .join('\n');
      filename = 'direktori-keluarga.csv';
    } else if (type === 'birthday') {
      csv =
        'Nama,Generasi,Tarikh Lahir,Lokasi\n' +
        members
          .filter((m) => m.status === 'Hidup' && !m.passedDate)
          .map((m) => `"${m.name}","${m.generation}","${m.birthDate}","${m.location}"`)
          .join('\n');
      filename = 'senarai-hari-jadi.csv';
    } else if (type === 'tabung') {
      csv =
        'Tarikh,Jenis,Kategori,Keterangan,Ahli,Jumlah,Status\n' +
        tabung
          .map(
            (t) =>
              `"${t.date}","${t.type}","${t.category}","${t.description}","${t.memberName}",${t.amount},"${t.transferStatus}"`
          )
          .join('\n');
      filename = 'rekod-tabung-keluarga.csv';
    } else {
      csv =
        'Keluarga,Cabang,Kehadiran,Bilangan,Catatan\n' +
        rsvps
          .map(
            (r) =>
              `"${r.familyName}","${r.branch}","${r.attending}",${r.guestCount},"${r.notes}"`
          )
          .join('\n');
      filename = 'rekap-rsvp-jamuan.csv';
    }

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`Fail ${filename} berjaya dimuat turun.`);
  };

  const handleDownloadDummyExcel = () => {
    const xml = buildDummyExcelXml();
    const blob = new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dummy-data-100-ahli-keluarga.xls';
    a.click();
    URL.revokeObjectURL(url);
    onAddAuditLog('Muat Turun Data Dummy', 'Memuat turun fail Excel ~100 data dummy (7 cabang 1st Gen).');
    onNotify('Fail Excel data dummy (~100 ahli, 7 adik-beradik 1st Gen) berjaya dimuat turun.');
  };

  const handleCsvFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    try {
      const parsed = await parseFamilyImportFile(file);
      if (parsed.length === 0) {
        onNotify('Tiada baris ahli yang sah ditemui dalam fail Excel / CSV tersebut.', 'error');
        return;
      }
      if (onSyncImportedRows) {
        onSyncImportedRows(parsed, file.name);
      } else {
        onImportMembersCsv(
          parsed.map((r) => ({
            name: r.name,
            generation: r.generation,
            status: r.passedDate || r.status === 'Telah Pergi' ? 'Telah Pergi' : 'Hidup',
            maritalStatus: r.maritalStatus || (r.spouse ? 'Berkahwin' : 'Bujang'),
            birthDate: r.birthDate || '01/01/2000',
            passedDate: r.passedDate || undefined,
            spouse: r.spouse || undefined,
            branch: r.branch || (r.siblingOrder ? `Anak ke-${r.siblingOrder}` : 'Cabang Import'),
            location: r.location || 'Kota Kinabalu',
            phone: r.phone || undefined,
            siblingOrder: r.siblingOrder,
            customHierarchyNo: r.customHierarchyNo || undefined,
          }))
        );
        onAddAuditLog('Impor Template Excel/CSV', `Mengimport ${parsed.length} rekod daripada ${file.name}.`);
      }
    } catch {
      onNotify('Gagal membaca fail Excel (.xlsx/.xls) atau CSV.', 'error');
    }
  };

  const handleSaveGoogleSheetUrl = () => {
    const cleanUrl = googleSheetUrl.trim();
    onUpdateLanding(
      { ...landingConfig, googleSheetUrl: cleanUrl },
      cleanUrl ? 'Menyimpan pautan Google Sheet di Google Drive' : 'Mengosongkan pautan Google Sheet'
    );
  };

  const handleGoogleSheetSync = async () => {
    const cleanUrl = googleSheetUrl.trim();
    if (!cleanUrl) {
      onNotify('Sila masukkan pautan Google Sheets terlebih dahulu.', 'error');
      return;
    }
    if (!adminToken) {
      onNotify('Sila log masuk Admin untuk menyegerakkan Google Sheets.', 'error');
      return;
    }
    if ((landingConfig.googleSheetUrl || '').trim() !== cleanUrl) {
      onUpdateLanding(
        { ...landingConfig, googleSheetUrl: cleanUrl },
        'Menyimpan pautan Google Sheet di Google Drive'
      );
    }
    setSyncingSheet(true);
    try {
      const resp = await fetch('/api/admin/fetch-google-sheet', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ url: cleanUrl }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data.csv) {
        throw new Error(data.error || 'Gagal memuat turun Google Sheets.');
      }
      const parsed = parseFamilyImportFileText(String(data.csv));
      if (parsed.length === 0) {
        throw new Error('Google Sheets kosong atau format lajur tidak sepadan dengan template direktori.');
      }
      if (onSyncImportedRows) {
        onSyncImportedRows(parsed, 'Google Sheets');
      } else {
        onNotify(`Berjaya membaca ${parsed.length} rekod daripada Google Sheets.`);
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menyegerakkan Google Sheets.', 'error');
    } finally {
      setSyncingSheet(false);
    }
  };

  const handleCheckLinksHealth = async () => {
    if (!adminToken) return;
    setCheckingLinks(true);
    const urls = [
      ...landingConfig.heroPhotos.map((p) => p.url),
      ...memoirs.map((m) => m.mediaUrl || '').filter(Boolean),
    ];
    try {
      const resp = await fetch('/api/admin/check-links', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ urls }),
      });
      const data = await resp.json();
      if (data.results) setLinkResults(data.results);
    } finally {
      setCheckingLinks(false);
    }
  };

  // Unauthenticated View (No default password displayed anywhere!)
  if (!adminToken || !adminUser) {
    return (
      <section aria-label="Log Masuk Admin" className="max-w-md mx-auto py-6">
        <div className="bg-white rounded-3xl border border-[#CBE6F7] shadow-sm p-7 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#E8F4FC] text-[#0284C7] flex items-center justify-center">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-editorial text-2xl font-bold text-[#1E293B]">
                {!claimed
                  ? 'Aktifkan Kata Laluan Admin'
                  : authMode === 'reset'
                    ? 'Tetapkan Semula Kata Laluan'
                    : 'Log Masuk Admin'}
              </h1>
              <p className="text-xs text-slate-500">
                {!claimed
                  ? 'Tetapkan kata laluan pilihan anda untuk mengunci akses pentadbir.'
                  : 'Akses dilindungi pengesahan pelayan.'}
              </p>
            </div>
          </div>

          {authError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {authError}
            </div>
          )}
          {authNotice && (
            <div className="p-3.5 rounded-xl bg-[#ECF8EE] border border-[#A7E6B7] text-xs text-[#15803D] font-medium space-y-2">
              <div>{authNotice}</div>
              {previewResetLink && (
                <button
                  type="button"
                  onClick={() => {
                    try {
                      const u = new URL(previewResetLink);
                      const t = u.searchParams.get('resetToken') || '';
                      setResetTokenInput(t);
                      setAuthMode('reset');
                    } catch {
                      // ignore
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#A7E6B7] text-[#15803D] font-semibold cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Buka Pautan Reset</span>
                </button>
              )}
              {previewResetCode && (
                <div className="font-code text-[11px] text-slate-700">
                  Kod pengesahan: <strong>{previewResetCode}</strong>
                </div>
              )}
            </div>
          )}

          {authLoading ? (
            <div className="text-sm text-slate-500 py-6 text-center">Menyemak status akses...</div>
          ) : !claimed ? (
            <form onSubmit={handleClaim} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Kata Laluan Admin Baharu (min. 6 aksara)
                </label>
                <input
                  type="password"
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Masukkan kata laluan pilihan anda"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-sm"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPasswordInput('')}
                  className="px-4 py-2.5 rounded-xl bg-[#FDF0F5] text-[#BE185D] text-xs font-semibold cursor-pointer"
                >
                  Clear
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#15803D] text-white text-sm font-semibold hover:bg-[#166534] transition cursor-pointer"
                >
                  Aktifkan &amp; Log Masuk
                </button>
              </div>
            </form>
          ) : authMode === 'reset' ? (
            <form onSubmit={handleResetPassword} className="space-y-3">
              {!resetTokenInput && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Kod Pengesahan 6-Digit ({resetEmail})
                  </label>
                  <input
                    type="text"
                    required
                    value={resetCodeInput}
                    onChange={(e) => setResetCodeInput(e.target.value)}
                    placeholder="Masukkan kod 6-digit"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-sm font-code"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Kata Laluan Baharu
                </label>
                <input
                  type="password"
                  required
                  value={resetNewPw}
                  onChange={(e) => setResetNewPw(e.target.value)}
                  placeholder="Minimum 6 aksara"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-sm"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setResetCodeInput('');
                    setResetNewPw('');
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#FDF0F5] text-[#BE185D] text-xs font-semibold cursor-pointer"
                >
                  Clear
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#0284C7] text-white text-sm font-semibold cursor-pointer"
                >
                  Tetapkan Semula Kata Laluan
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  onClearUrlResetToken?.();
                }}
                className="w-full text-xs text-slate-500 hover:underline cursor-pointer"
              >
                Kembali ke Log Masuk
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  ID Pengguna
                </label>
                <input
                  type="text"
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  placeholder="admin"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Kata Laluan
                </label>
                <input
                  type="password"
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Masukkan kata laluan"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-sm"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPasswordInput('');
                    setAuthError('');
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#FDF0F5] text-[#BE185D] text-xs font-semibold cursor-pointer"
                >
                  Clear
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#0284C7] text-white text-sm font-semibold hover:bg-[#0369A1] transition cursor-pointer"
                >
                  Log Masuk Admin
                </button>
              </div>

              <button
                type="button"
                onClick={handleForgotPassword}
                className="w-full py-2 text-xs font-medium text-[#DB2777] hover:underline flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Forgot password? Hantar link reset ke {resetEmail}</span>
              </button>
            </form>
          )}
        </div>
      </section>
    );
  }

  const pendingCount = pendingUpdates.filter((p) => p.status === 'Pending').length;
  const pendingMemoirCount = memoirs.filter((m) => m.moderationStatus === 'Pending').length;
  const adminTabLabels: AdminSubTabLabels = {
    penampilan: landingConfig.adminTabLabels?.penampilan?.trim() || DEFAULT_ADMIN_TAB_LABELS.penampilan,
    direktori: landingConfig.adminTabLabels?.direktori?.trim() || DEFAULT_ADMIN_TAB_LABELS.direktori,
    ahli: landingConfig.adminTabLabels?.ahli?.trim() || DEFAULT_ADMIN_TAB_LABELS.ahli,
    acara: landingConfig.adminTabLabels?.acara?.trim() || DEFAULT_ADMIN_TAB_LABELS.acara,
    memoir: landingConfig.adminTabLabels?.memoir?.trim() || DEFAULT_ADMIN_TAB_LABELS.memoir,
    tabung: landingConfig.adminTabLabels?.tabung?.trim() || DEFAULT_ADMIN_TAB_LABELS.tabung,
    keselamatan: landingConfig.adminTabLabels?.keselamatan?.trim() || DEFAULT_ADMIN_TAB_LABELS.keselamatan,
    sistem: landingConfig.adminTabLabels?.sistem?.trim() || DEFAULT_ADMIN_TAB_LABELS.sistem,
  };

  return (
    <section aria-label="Konsol Pentadbir Portal Keluarga" className="space-y-6">
      {/* Admin Top Status Bar */}
      <div className="bg-white rounded-3xl border border-[#CBE6F7] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#ECF8EE] text-[#15803D] flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-editorial text-2xl font-bold text-[#1E293B]">
              Panel Admin {getPortalDisplayName(landingConfig.familyTitle)} — {adminUser.displayName}
            </h1>
            <p className="text-xs text-slate-600">
              Peranan: <strong className="text-[#15803D]">{adminUser.role}</strong> ·{' '}
              {pendingCount} kelulusan ahli · {pendingMemoirCount} moderasi memoir
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FDF0F5] border border-[#F9C6DC] text-xs font-semibold text-[#BE185D] hover:bg-[#FCE2EE] cursor-pointer self-start sm:self-auto"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Log Keluar</span>
        </button>
      </div>

      {/* Sub-Tabs (Boleh di-rename oleh Admin) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {[
          { id: 'penampilan' as AdminSubTab, label: adminTabLabels.penampilan },
          { id: 'direktori' as AdminSubTab, label: adminTabLabels.direktori },
          { id: 'ahli' as AdminSubTab, label: `${adminTabLabels.ahli} (${pendingCount})` },
          { id: 'acara' as AdminSubTab, label: adminTabLabels.acara },
          { id: 'memoir' as AdminSubTab, label: `${adminTabLabels.memoir} (${pendingMemoirCount})` },
          { id: 'tabung' as AdminSubTab, label: adminTabLabels.tabung },
          { id: 'keselamatan' as AdminSubTab, label: adminTabLabels.keselamatan },
          { id: 'sistem' as AdminSubTab, label: adminTabLabels.sistem },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
              subTab === t.id
                ? 'bg-[#0284C7] text-white'
                : 'bg-white border border-[#CBE6F7] text-slate-600 hover:text-[#0284C7]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 1B. Sub-Tab Khusus Admin: Direktori Keluarga Penuh + Google Sheet Drive */}
      {subTab === 'direktori' && (
        <div className="space-y-5">
          <div className="bg-white rounded-3xl border border-[#CBE6F7] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-editorial text-xl font-bold text-[#1E293B]">
                  Pengurusan Direktori Keluarga &amp; Google Sheet di Google Drive
                </h2>
                <p className="text-xs text-slate-500">
                  Admin boleh tambah, edit, pindah generasi atau keluarga induk, padam ahli, susun hierarki, jana carta alir serta buka &amp; segerakkan Google Sheet terus dari sini.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {googleSheetUrl.trim() && (
                  <a
                    href={googleSheetUrl.trim()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#15803D] text-white text-xs font-semibold hover:bg-[#166534] transition shadow-sm"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Buka Google Sheet di Google Drive</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setSubTab('ahli')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E8F4FC] text-[#0284C7] text-xs font-semibold hover:bg-[#D5ECFA] cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                  <span>Susun Hierarki &amp; Kelulusan ({pendingCount})</span>
                </button>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#F7FBFE] border border-[#CBE6F7] flex flex-col lg:flex-row lg:items-center gap-2.5 justify-between">
              <div className="text-xs text-slate-600">
                <strong className="text-[#1E293B]">Pautan Google Sheet Backup (Google Drive):</strong>{' '}
                Tampal URL Google Sheet anda supaya Admin &amp; ahli mudah membuka atau menyegerakkan perubahan.
              </div>
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
                <input
                  type="url"
                  value={googleSheetUrl}
                  onChange={(e) => setGoogleSheetUrl(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  className="w-full sm:w-72 px-3 py-2 rounded-xl border border-[#CBE6F7] bg-white text-xs"
                />
                <button
                  type="button"
                  onClick={handleSaveGoogleSheetUrl}
                  className="px-3 py-2 rounded-xl bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#0369A1] cursor-pointer shrink-0"
                >
                  Simpan Pautan
                </button>
                <button
                  type="button"
                  disabled={syncingSheet}
                  onClick={handleGoogleSheetSync}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#15803D] text-white text-xs font-semibold hover:bg-[#166534] disabled:opacity-60 cursor-pointer shrink-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncingSheet ? 'animate-spin' : ''}`} />
                  <span>{syncingSheet ? 'Menyelaras...' : 'Sync Sekarang'}</span>
                </button>
              </div>
            </div>
          </div>

          <DirectoryView
            founders={founders}
            members={members}
            familyUnits={familyUnits}
            directoryUnlocked={true}
            familyTitle={landingConfig.familyTitle}
            googleSheetUrl={landingConfig.googleSheetUrl || googleSheetUrl}
            lang={lang}
            isAdmin={true}
            isLocked={false}
            allowThirdGenAddFamily={true}
            pendingCount={pendingCount}
            onRefresh={onRefreshPortal}
            onImportTemplateRows={onSyncImportedRows}
            onUnlockDirectory={async () => ({ ok: true })}
            onSubmitPendingUpdate={() => {}}
            onSaveEditedMember={(id, patch) => onUpdateMember(id, patch)}
            onDeleteMember={onDeleteMember}
            onSaveFamilyUnit={(unit, existingId) => {
              if (onSaveFamilyUnit) onSaveFamilyUnit(unit, existingId);
            }}
            onDeleteFamilyUnit={(id) => {
              if (onDeleteFamilyUnit) onDeleteFamilyUnit(id);
            }}
            onAddMemberToFamilyUnit={(unitId, child) => {
              if (onAddMemberToFamilyUnit) onAddMemberToFamilyUnit(unitId, child);
            }}
            onDeleteChildFromFamilyUnit={(unitId, childId) => {
              if (onDeleteChildFromFamilyUnit) onDeleteChildFromFamilyUnit(unitId, childId);
            }}
            onUpdateMemberPhoto={(memberId, photoUrl) =>
              onUpdateMember(memberId, { photoUrl })
            }
            onSaveMemberFamily={(payload) => {
              if (onSaveMemberFamily) onSaveMemberFamily(payload);
            }}
            onZoomImage={onZoomImage}
            onNotify={onNotify}
          />
        </div>
      )}

      {/* 1. Penampilan, Logo, Tulisan, Tema Warna, Rename Tab & Susun Atur */}
      {subTab === 'penampilan' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white rounded-3xl border border-[#CBE6F7] p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-xl font-bold text-[#1E293B]">
                Nama Keluarga, Logo &amp; Rename Tab
              </h2>
              <ImageIcon className="w-5 h-5 text-[#0284C7]" />
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Rename Nama Keluarga (Menukar Tajuk &ldquo;{getPortalDisplayName(landingConfig.familyTitle)}&rdquo;)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={landingConfig.familyTitle}
                    onChange={(e) =>
                      onUpdateLanding(
                        { ...landingConfig, familyTitle: e.target.value },
                        `Menukar nama keluarga kepada "${e.target.value}"`
                      )
                    }
                    placeholder="cth: Ahmad & Aminah"
                    className="flex-1 px-3.5 py-2 rounded-xl border border-[#CBE6F7] text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateLanding(
                        { ...landingConfig, familyTitle: '' },
                        'Mengosongkan nama keluarga'
                      );
                      onNotify('Nama keluarga dikosongkan.');
                    }}
                    className="px-3 py-2 rounded-xl bg-[#FDF0F5] text-[#BE185D] text-xs font-semibold cursor-pointer"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateLanding(
                        { ...landingConfig, familyTitle: 'Portal Keluarga' },
                        'Menetapkan semula nama keluarga kepada Portal Keluarga'
                      );
                      onNotify('Nama keluarga ditetapkan ke lalai.');
                    }}
                    className="px-3 py-2 rounded-xl bg-[#E8F4FC] text-[#0284C7] text-xs font-semibold cursor-pointer"
                  >
                    Lalai
                  </button>
                </div>
              </div>

              {/* Add / Upload / Delete Logo Keluarga */}
              <div className="p-4 rounded-2xl bg-[#F7FBFE] border border-[#CBE6F7] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#1E293B]">
                    Logo Keluarga (Add / Clear / Delete)
                  </span>
                  {landingConfig.logoUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateLanding(
                          { ...landingConfig, logoUrl: '' },
                          'Memadam logo keluarga'
                        );
                        setLogoStatus('Logo keluarga telah dipadam.');
                        onNotify('Logo keluarga telah dipadam.');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FDF0F5] text-[#BE185D] text-xs font-semibold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Logo</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-white border border-[#CBE6F7] flex items-center justify-center overflow-hidden shrink-0">
                    {landingConfig.logoUrl ? (
                      <img
                        src={landingConfig.logoUrl}
                        alt="Logo Keluarga"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-[11px] text-slate-400 text-center px-1">Tiada Logo</span>
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#15803D] text-white text-xs font-semibold cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Add / Muat Naik Logo</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            handleImageFileToDataUrl(file, 220, (dataUrl) => {
                              onUpdateLanding(
                                { ...landingConfig, logoUrl: dataUrl },
                                'Memuat naik logo keluarga baharu'
                              );
                              setLogoStatus('Logo keluarga berjaya ditambah.');
                              onNotify('Logo keluarga berjaya dimuat naik.');
                            });
                          }}
                        />
                      </label>
                    </div>
                    <input
                      type="text"
                      value={landingConfig.logoUrl}
                      onChange={(e) => {
                        onUpdateLanding(
                          { ...landingConfig, logoUrl: e.target.value },
                          'Mengemas kini pautan logo keluarga'
                        );
                        setLogoStatus('');
                      }}
                      placeholder="Atau tampal URL logo (https://...)"
                      className="w-full px-3 py-1.5 rounded-xl border border-[#CBE6F7] text-xs font-code bg-white"
                    />
                  </div>
                </div>
                {logoStatus && <p className="text-[11px] font-semibold text-[#15803D]">{logoStatus}</p>}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-slate-600">
                    Ayat Skrip Atas (Eyebrow) &amp; Pengenalan
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateLanding(
                        { ...landingConfig, eyebrowText: '', heroIntro: '' },
                        'Mengosongkan teks skrip & pengenalan'
                      );
                      onNotify('Teks pengenalan dikosongkan.');
                    }}
                    className="text-[11px] font-semibold text-[#BE185D] hover:underline cursor-pointer"
                  >
                    Clear Teks
                  </button>
                </div>
                <input
                  type="text"
                  value={landingConfig.eyebrowText}
                  onChange={(e) =>
                    onUpdateLanding(
                      { ...landingConfig, eyebrowText: e.target.value },
                      'Mengemas kini ayat pembuka skrip'
                    )
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-[#CBE6F7] text-sm mb-2"
                />
                <textarea
                  rows={2}
                  value={landingConfig.heroIntro}
                  onChange={(e) =>
                    onUpdateLanding(
                      { ...landingConfig, heroIntro: e.target.value },
                      'Mengemas kini teks pengenalan halaman utama'
                    )
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-[#CBE6F7] text-sm"
                />
              </div>
            </div>

            {/* Rename Every Main Tab */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#1E293B]">
                  Rename Tab Halaman Utama
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateLanding(
                      { ...landingConfig, tabLabels: DEFAULT_TAB_LABELS },
                      'Mengembalikan nama tab utama kepada lalai'
                    );
                    onNotify('Nama tab utama dikembalikan ke lalai.');
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#BE185D] hover:underline cursor-pointer"
                >
                  <Eraser className="w-3 h-3" />
                  <span>Clear / Lalai</span>
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {TAB_KEYS.map(({ key, desc }) => (
                  <div key={key}>
                    <label className="block text-[11px] text-slate-500 mb-0.5">{desc}</label>
                    <input
                      type="text"
                      value={landingConfig.tabLabels[key]}
                      onChange={(e) =>
                        onUpdateLanding(
                          {
                            ...landingConfig,
                            tabLabels: {
                              ...landingConfig.tabLabels,
                              [key]: e.target.value,
                            },
                          },
                          `Menukar nama tab ${key} kepada "${e.target.value}"`
                        )
                      }
                      className="w-full px-3 py-1.5 rounded-xl border border-[#CBE6F7] text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Rename Admin Sub-Tabs */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#1E293B]">
                  Rename Tab Di Halaman Admin
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateLanding(
                      { ...landingConfig, adminTabLabels: DEFAULT_ADMIN_TAB_LABELS },
                      'Mengembalikan nama tab Admin kepada lalai'
                    );
                    onNotify('Nama tab Admin dikembalikan ke lalai.');
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#BE185D] hover:underline cursor-pointer"
                >
                  <Eraser className="w-3 h-3" />
                  <span>Clear / Lalai</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {ADMIN_TAB_KEYS.map(({ key, desc }) => (
                  <div key={key}>
                    <label className="block text-[11px] text-slate-500 mb-0.5">{desc}</label>
                    <input
                      type="text"
                      value={landingConfig.adminTabLabels?.[key] ?? DEFAULT_ADMIN_TAB_LABELS[key]}
                      onChange={(e) =>
                        onUpdateLanding(
                          {
                            ...landingConfig,
                            adminTabLabels: {
                              ...(landingConfig.adminTabLabels || DEFAULT_ADMIN_TAB_LABELS),
                              [key]: e.target.value,
                            },
                          },
                          `Menukar nama tab Admin "${key}" kepada "${e.target.value}"`
                        )
                      }
                      className="w-full px-3 py-1.5 rounded-xl border border-[#CBE6F7] text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-[#1E293B]">
                  Tukar 3 Gambar Kolaj Halaman Utama (URL / Muat Naik Fail)
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const cleared = landingConfig.heroPhotos.map((p) => ({
                      ...p,
                      url: '',
                    })) as LandingConfig['heroPhotos'];
                    onUpdateLanding(
                      { ...landingConfig, heroPhotos: cleared },
                      'Mengosongkan semua 3 gambar kolaj utama'
                    );
                    onNotify('Semua gambar utama dikosongkan.');
                  }}
                  className="text-[11px] font-semibold text-[#BE185D] hover:underline cursor-pointer"
                >
                  Clear Semua Foto
                </button>
              </div>
              {landingConfig.heroPhotos.map((photo, idx) => (
                <div key={photo.id} className="space-y-1">
                  <label className="text-[11px] text-slate-500">
                    Slot Foto #{idx + 1} ({photo.caption})
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={photo.url}
                      onChange={(e) => {
                        const nextPhotos = [...landingConfig.heroPhotos] as LandingConfig['heroPhotos'];
                        nextPhotos[idx] = { ...photo, url: e.target.value };
                        onUpdateLanding(
                          { ...landingConfig, heroPhotos: nextPhotos },
                          `Menukar URL gambar utama slot #${idx + 1}`
                        );
                      }}
                      placeholder="Tampal URL atau muat naik gambar"
                      className="flex-1 px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs font-code"
                    />
                    <label className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-[#ECF8EE] text-[#15803D] text-xs font-semibold cursor-pointer shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Muat Naik</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          handleImageFileToDataUrl(file, 1400, (dataUrl) => {
                            const nextPhotos = [...landingConfig.heroPhotos] as LandingConfig['heroPhotos'];
                            nextPhotos[idx] = { ...photo, url: dataUrl };
                            onUpdateLanding(
                              { ...landingConfig, heroPhotos: nextPhotos },
                              `Memuat naik foto utama slot #${idx + 1}`
                            );
                            onNotify(`Foto utama slot #${idx + 1} berjaya dimuat naik.`);
                          });
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const nextPhotos = [...landingConfig.heroPhotos] as LandingConfig['heroPhotos'];
                        nextPhotos[idx] = { ...photo, url: '' };
                        onUpdateLanding(
                          { ...landingConfig, heroPhotos: nextPhotos },
                          `Mengosongkan URL gambar slot #${idx + 1}`
                        );
                        onNotify(`Slot foto #${idx + 1} dikosongkan.`);
                      }}
                      className="px-2.5 py-2 rounded-xl bg-[#FDF0F5] text-[#BE185D] text-xs font-semibold cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Edit Potret Klasik & Butiran Kepala Keluarga */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-[#1E293B]">
                    Potret Klasik &amp; Butiran Kepala Keluarga
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Ubah gambar klasik pasangan serta nama, tarikh lahir dan tarikh meninggal untuk paparan utama (Suami didahulukan, diikuti Isteri).
                  </p>
                </div>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#15803D] text-white text-xs font-semibold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Muat Naik Foto Klasik</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      handleImageFileToDataUrl(file, 1400, (dataUrl) => {
                        setClassicPhotoDraft(dataUrl);
                        setFounderSavedMsg('');
                        onNotify('Foto klasik dimuatkan — tekan Simpan untuk sahkan.');
                      });
                    }}
                  />
                </label>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#FDF0F5]/70 border border-[#F9C6DC] space-y-3">
                <div className="flex flex-col sm:flex-row gap-3 items-center">
                  <div className="w-24 h-20 rounded-xl bg-white border border-[#F9C6DC] overflow-hidden flex items-center justify-center shrink-0">
                    {classicPhotoDraft ? (
                      <img
                        src={classicPhotoDraft}
                        alt="Pratonton Potret Klasik"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <span className="text-[10px] text-slate-400 text-center px-1">Tiada Foto</span>
                    )}
                  </div>
                  <div className="flex-1 w-full space-y-2">
                    <input
                      type="text"
                      value={classicPhotoDraft}
                      onChange={(e) => {
                        setClassicPhotoDraft(e.target.value);
                        setFounderSavedMsg('');
                      }}
                      placeholder="URL Foto Klasik Pasangan (https://...)"
                      className="w-full px-3 py-1.5 rounded-xl border border-[#CBE6F7] text-xs font-code bg-white"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setClassicPhotoDraft('');
                          setFounderDraft((prev) =>
                            prev.map((fd) => ({
                              ...fd,
                              name: '',
                              birthDate: '',
                              passedDate: '',
                            }))
                          );
                          setFounderSavedMsg('');
                          onNotify('Borang kepala keluarga dikosongkan.');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#F9C6DC] text-[11px] font-semibold text-[#BE185D] cursor-pointer"
                      >
                        <Eraser className="w-3 h-3" />
                        <span>Clear Semua</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {founderDraft.map((fd, idx) => (
                    <div
                      key={fd.id}
                      className="p-3 rounded-xl bg-white border border-[#F9C6DC] space-y-1.5"
                    >
                      <div className={`text-[11px] font-bold ${idx === 0 ? 'text-[#0284C7]' : 'text-[#BE185D]'}`}>
                        {idx === 0 ? 'Suami (Ayahanda)' : 'Isteri (Bonda)'}
                      </div>
                      <input
                        type="text"
                        value={fd.name}
                        onChange={(e) => {
                          setFounderDraft((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, name: e.target.value } : item
                            )
                          );
                          setFounderSavedMsg('');
                        }}
                        placeholder="Nama penuh"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBE6F7] text-xs"
                      />
                      <DatePickerInput
                        label="Tarikh Lahir"
                        value={fd.birthDate}
                        onChange={(val) => {
                          setFounderDraft((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, birthDate: val } : item
                            )
                          );
                          setFounderSavedMsg('');
                        }}
                      />
                      <DatePickerInput
                        label="Tarikh Meninggal"
                        value={fd.passedDate}
                        onChange={(val) => {
                          setFounderDraft((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, passedDate: val } : item
                            )
                          );
                          setFounderSavedMsg('');
                        }}
                      />
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  {founderSavedMsg ? (
                    <span className="text-xs font-semibold text-[#15803D]">{founderSavedMsg}</span>
                  ) : (
                    <span />
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateFounders(founderDraft, classicPhotoDraft);
                      setFounderSavedMsg('Potret klasik & butiran kepala keluarga berjaya disimpan.');
                      onNotify('Potret klasik & butiran kepala keluarga berjaya disimpan.');
                    }}
                    className="px-4 py-2 rounded-xl bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#0369A1] cursor-pointer"
                  >
                    Simpan Potret &amp; Butiran Kepala Keluarga
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white rounded-3xl border border-[#CBE6F7] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-editorial text-xl font-bold text-[#1E293B]">
                Jenis Tulisan, Warna &amp; Layout Halaman
              </h2>
              <div className="flex items-center gap-2">
                {canRevertLayout && (
                  <button
                    type="button"
                    onClick={() => {
                      onRevertLayout();
                      onNotify('Susun atur sebelumnya dipulihkan.');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FDF0F5] border border-[#F9C6DC] text-xs font-semibold text-[#BE185D] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Pulihkan</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onUpdateLanding(
                      {
                        ...landingConfig,
                        colorTheme: DEFAULT_LANDING_CONFIG.colorTheme,
                        customColors: DEFAULT_LANDING_CONFIG.customColors,
                        fontStyle: DEFAULT_LANDING_CONFIG.fontStyle,
                        containerWidth: DEFAULT_LANDING_CONFIG.containerWidth,
                        heroAlign: DEFAULT_LANDING_CONFIG.heroAlign,
                        blockOrder: DEFAULT_LANDING_CONFIG.blockOrder,
                        hiddenBlocks: [],
                      },
                      'Mengembalikan tulisan, warna & layout kepada lalai'
                    );
                    onNotify('Tema, tulisan & layout dikembalikan ke lalai.');
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#E8F4FC] text-[#0284C7] text-xs font-semibold cursor-pointer"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  <span>Reset Layout</span>
                </button>
              </div>
            </div>

            {/* Pilihan Jenis Tulisan (Font Pairing) */}
            <div className="p-4 rounded-2xl bg-[#F7FBFE] border border-[#CBE6F7] space-y-3">
              <div className="text-xs font-bold text-[#1E293B]">
                Pilihan Jenis Tulisan (Tajuk &amp; Teks Portal)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(Object.keys(FONT_TEMPLATES) as FontStyleId[]).map((fid) => {
                  const ft = FONT_TEMPLATES[fid];
                  const active = (landingConfig.fontStyle || 'playfair-jakarta') === fid;
                  return (
                    <button
                      key={fid}
                      type="button"
                      onClick={() => {
                        onUpdateLanding(
                          { ...landingConfig, fontStyle: fid },
                          `Menukar jenis tulisan kepada ${ft.name}`
                        );
                        onNotify(`Tulisan ditukar kepada ${ft.name}.`);
                      }}
                      className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                        active
                          ? 'bg-white border-2 border-[#0284C7] shadow-sm'
                          : 'bg-white/80 border-[#CBE6F7] hover:bg-white'
                      }`}
                    >
                      <div
                        className="font-bold text-sm text-[#1E293B]"
                        style={{ fontFamily: ft.headingFont }}
                      >
                        {ft.name}
                      </div>
                      <div
                        className="text-[11px] text-slate-500 mt-1"
                        style={{ fontFamily: ft.bodyFont }}
                      >
                        {ft.description}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 5 Theme Color Templates + Custom Color Picker */}
            <div className="p-4 rounded-2xl bg-[#F7FBFE] border border-[#CBE6F7] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#1E293B]">
                  <Palette className="w-4 h-4 text-[#0284C7]" />
                  <span>Template Tema &amp; Warna Khas</span>
                </div>
                <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0284C7] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(landingConfig.customColors?.enabled)}
                    onChange={(e) => {
                      const nextCustom = {
                        ...(landingConfig.customColors || DEFAULT_LANDING_CONFIG.customColors),
                        enabled: e.target.checked,
                      };
                      onUpdateLanding(
                        { ...landingConfig, customColors: nextCustom },
                        e.target.checked ? 'Mengaktifkan warna khas' : 'Mematikan warna khas'
                      );
                      onNotify(
                        e.target.checked ? 'Warna khas diaktifkan.' : 'Menggunakan warna template.'
                      );
                    }}
                  />
                  <span>Guna Warna Khas</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(Object.keys(THEME_TEMPLATES) as ThemeTemplateId[]).map((tid) => {
                  const tpl = THEME_TEMPLATES[tid];
                  const active =
                    !landingConfig.customColors?.enabled &&
                    (landingConfig.colorTheme || 'pastel-trio') === tid;
                  return (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => {
                        onUpdateLanding(
                          {
                            ...landingConfig,
                            colorTheme: tid,
                            customColors: {
                              ...(landingConfig.customColors || DEFAULT_LANDING_CONFIG.customColors),
                              enabled: false,
                              primary: tpl.primary,
                              secondary: tpl.secondary,
                              accent: tpl.accent,
                            },
                          },
                          `Menukar template tema warna kepada ${tpl.name}`
                        );
                        onNotify(`Tema warna "${tpl.name}" diaktifkan.`);
                      }}
                      className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                        active
                          ? 'bg-white border-2 border-[#0284C7] shadow-sm'
                          : 'bg-white/80 border-[#CBE6F7] hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-4 h-4 rounded-full border border-white shadow-sm"
                            style={{ backgroundColor: tpl.primary }}
                          />
                          <span
                            className="w-4 h-4 rounded-full border border-white shadow-sm"
                            style={{ backgroundColor: tpl.secondary }}
                          />
                          <span
                            className="w-4 h-4 rounded-full border border-white shadow-sm"
                            style={{ backgroundColor: tpl.accent }}
                          />
                        </div>
                        {active && (
                          <span className="text-[10px] font-bold text-[#0284C7]">Aktif ✓</span>
                        )}
                      </div>
                      <div className="font-semibold text-xs text-[#1E293B] mt-2">{tpl.name}</div>
                      <div className="text-[11px] text-slate-500 leading-snug mt-0.5">
                        {tpl.description}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Custom 3-color override pickers */}
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#CBE6F7]">
                {(
                  [
                    { field: 'primary' as const, label: 'Warna Utama' },
                    { field: 'secondary' as const, label: 'Warna Kedua' },
                    { field: 'accent' as const, label: 'Warna Aksen' },
                  ]
                ).map((item) => {
                  const val =
                    landingConfig.customColors?.[item.field] ||
                    DEFAULT_LANDING_CONFIG.customColors[item.field];
                  return (
                    <label
                      key={item.field}
                      className="flex items-center justify-between gap-2 p-2 rounded-xl bg-white border border-[#CBE6F7] text-[11px] font-semibold text-slate-600 cursor-pointer"
                    >
                      <span>{item.label}</span>
                      <input
                        type="color"
                        value={val}
                        onChange={(e) => {
                          onUpdateLanding(
                            {
                              ...landingConfig,
                              customColors: {
                                ...(landingConfig.customColors || DEFAULT_LANDING_CONFIG.customColors),
                                enabled: true,
                                [item.field]: e.target.value,
                              },
                            },
                            `Menukar ${item.label} khas kepada ${e.target.value}`
                          );
                        }}
                        className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent"
                      />
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Adjust Page Layout Width, Hero Alignment & Presets */}
            <div className="p-4 rounded-2xl bg-[#F7FBFE] border border-[#CBE6F7] space-y-3">
              <div className="text-xs font-bold text-[#1E293B]">
                Adjust Layout Halaman (Lebar &amp; Susunan Hero)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">
                    Lebar Kandungan Halaman
                  </label>
                  <div className="flex gap-1.5">
                    {(
                      [
                        { id: 'compact', label: 'Padat' },
                        { id: 'standard', label: 'Standard' },
                        { id: 'wide', label: 'Lebar' },
                      ] as Array<{ id: ContainerWidthId; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          onUpdateLanding(
                            { ...landingConfig, containerWidth: opt.id },
                            `Menukar lebar layout kepada ${opt.label}`
                          );
                          onNotify(`Lebar halaman ditukar ke ${opt.label}.`);
                        }}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                          (landingConfig.containerWidth || 'standard') === opt.id
                            ? 'bg-[#0284C7] text-white'
                            : 'bg-white border border-[#CBE6F7] text-slate-600'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">
                    Susunan Bahagian Hero
                  </label>
                  <div className="flex gap-1.5">
                    {(
                      [
                        { id: 'split-left', label: 'Teks Kiri' },
                        { id: 'split-right', label: 'Teks Kanan' },
                        { id: 'centered', label: 'Tengah' },
                      ] as Array<{ id: HeroAlignId; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          onUpdateLanding(
                            { ...landingConfig, heroAlign: opt.id },
                            `Menukar susunan hero kepada ${opt.label}`
                          );
                          onNotify(`Susunan hero ditukar ke ${opt.label}.`);
                        }}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                          (landingConfig.heroAlign || 'split-left') === opt.id
                            ? 'bg-[#15803D] text-white'
                            : 'bg-white border border-[#CBE6F7] text-slate-600'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onUpdateLanding(
                      { ...landingConfig, presetMode: 'normal' },
                      'Mengaktifkan Mod Normal'
                    );
                    onNotify('Mod Normal diaktifkan.');
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                    landingConfig.presetMode === 'normal'
                      ? 'bg-[#15803D] text-white'
                      : 'bg-white border border-[#CBE6F7] text-slate-600'
                  }`}
                >
                  Mod Normal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateLanding(
                      {
                        ...landingConfig,
                        presetMode: 'perayaan',
                        blockOrder: [
                          'hero',
                          'announcements',
                          'birthdays',
                          'generations',
                          'memoirs',
                          'guestbook',
                        ],
                      },
                      'Mengaktifkan Mod Perayaan'
                    );
                    onNotify('Mod Perayaan / Gathering diaktifkan.');
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                    landingConfig.presetMode === 'perayaan'
                      ? 'bg-[#0284C7] text-white'
                      : 'bg-white border border-[#CBE6F7] text-slate-600'
                  }`}
                >
                  Mod Perayaan / Gathering
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSavePreset(landingConfig.presetMode, landingConfig);
                    onNotify(`Preset Mod ${landingConfig.presetMode} disimpan.`);
                  }}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#15803D] text-[#15803D] hover:bg-[#ECF8EE] cursor-pointer"
                >
                  Simpan Preset
                </button>
              </div>
            </div>

            {/* Block Reorder List */}
            <div className="space-y-2.5">
              {landingConfig.blockOrder.map((blockId, idx) => {
                const isHidden = landingConfig.hiddenBlocks.includes(blockId);
                return (
                  <div
                    key={blockId}
                    className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F9FCFE] border border-[#DCEEF9]"
                  >
                    <div className="text-xs font-semibold text-[#1E293B]">
                      {idx + 1}. {BLOCK_LABELS[blockId]}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleMoveBlock(idx, -1)}
                        disabled={idx === 0}
                        aria-label="Naikkan blok"
                        className="w-8 h-8 rounded-lg bg-white border border-[#CBE6F7] flex items-center justify-center text-slate-600 disabled:opacity-40 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveBlock(idx, 1)}
                        disabled={idx === landingConfig.blockOrder.length - 1}
                        aria-label="Turunkan blok"
                        className="w-8 h-8 rounded-lg bg-white border border-[#CBE6F7] flex items-center justify-center text-slate-600 disabled:opacity-40 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleBlockVisibility(blockId)}
                        aria-label="Tunjuk atau sembunyi blok"
                        className="w-8 h-8 rounded-lg bg-white border border-[#CBE6F7] flex items-center justify-center text-slate-600 cursor-pointer"
                      >
                        {isHidden ? (
                          <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                        ) : (
                          <Eye className="w-3.5 h-3.5 text-[#15803D]" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 2. Kawalan Kunci, Ahli (Add, Delete, Clear) & Approval Queue */}
      {subTab === 'ahli' && (
        <div className="space-y-6">
          {/* Kawalan Lock / Unlock & Butang Tambah Keluarga 3rd Gen */}
          <div className="bg-white rounded-3xl border border-[#F9C6DC] p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-editorial text-xl font-bold text-[#1E293B] inline-flex items-center gap-2">
                  <Lock className="w-5 h-5 text-[#BE185D]" />
                  <span>Kawalan Kunci Edit &amp; Had Generasi Ketiga (3rd Gen)</span>
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Kunci atau buka hak edit ahli keluarga bagi Direktori, Birthday &amp; Salasilah, serta kawal butang Tambah Keluarga untuk 3rd Gen.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const nextLocks: EditingLocksConfig = {
                    direktori: false,
                    birthday: false,
                    salasilah: false,
                  };
                  onUpdateLanding(
                    { ...landingConfig, editingLocks: nextLocks, allowThirdGenAddFamily: true },
                    'Membuka semua kunci edit & mengaktifkan Tambah Keluarga 3rd Gen'
                  );
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#ECF8EE] border border-[#B7E4C0] text-[#15803D] text-xs font-semibold cursor-pointer shrink-0"
              >
                <Unlock className="w-3.5 h-3.5" />
                <span>Buka Semua Kunci</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              {(
                [
                  { key: 'direktori' as const, label: 'Direktori Keluarga' },
                  { key: 'birthday' as const, label: 'Hari Jadi (Birthday)' },
                  { key: 'salasilah' as const, label: 'Salasilah Keluarga' },
                ] as const
              ).map((sec) => {
                const locked = Boolean(landingConfig.editingLocks?.[sec.key]);
                return (
                  <button
                    key={sec.key}
                    type="button"
                    onClick={() => {
                      const nextLocks: EditingLocksConfig = {
                        ...(landingConfig.editingLocks || DEFAULT_LANDING_CONFIG.editingLocks),
                        [sec.key]: !locked,
                      };
                      onUpdateLanding(
                        { ...landingConfig, editingLocks: nextLocks },
                        `${!locked ? 'Mengunci' : 'Membuka kunci'} edit bahagian ${sec.label}`
                      );
                    }}
                    className={`p-4 rounded-2xl border text-left transition cursor-pointer flex items-center justify-between gap-2 ${
                      locked
                        ? 'bg-[#FDF0F5] border-[#F9C6DC] text-[#BE185D]'
                        : 'bg-[#ECF8EE] border-[#B7E4C0] text-[#15803D]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold uppercase tracking-wide opacity-80">
                        {sec.label}
                      </div>
                      <div className="font-editorial font-bold text-base mt-0.5">
                        {locked ? 'Dikunci (Lock)' : 'Dibuka (Unlock)'}
                      </div>
                    </div>
                    {locked ? (
                      <Lock className="w-5 h-5 shrink-0" />
                    ) : (
                      <Unlock className="w-5 h-5 shrink-0" />
                    )}
                  </button>
                );
              })}

              {/* Enable / Disable Butang Tambah Keluarga untuk Generasi Ketiga */}
              <button
                type="button"
                onClick={() => {
                  const current = landingConfig.allowThirdGenAddFamily !== false;
                  onUpdateLanding(
                    { ...landingConfig, allowThirdGenAddFamily: !current },
                    `${!current ? 'Mengaktifkan' : 'Menyahaktifkan'} butang Tambah Keluarga untuk 3rd Gen`
                  );
                }}
                className={`p-4 rounded-2xl border text-left transition cursor-pointer flex items-center justify-between gap-2 ${
                  landingConfig.allowThirdGenAddFamily !== false
                    ? 'bg-[#E8F4FC] border-[#CBE6F7] text-[#0284C7]'
                    : 'bg-slate-100 border-slate-300 text-slate-600'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold uppercase tracking-wide opacity-80">
                    Tambah Keluarga 3rd Gen
                  </div>
                  <div className="font-editorial font-bold text-base mt-0.5">
                    {landingConfig.allowThirdGenAddFamily !== false
                      ? 'Enabled (Aktif)'
                      : 'Disabled (Tutup)'}
                  </div>
                </div>
                <Users className="w-5 h-5 shrink-0" />
              </button>
            </div>
          </div>

          {/* Add Ahli Baharu + Clear */}
          <div className="bg-white rounded-3xl border border-[#BEE8C8] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-xl font-bold text-[#1E293B] inline-flex items-center gap-2">
                <Plus className="w-5 h-5 text-[#15803D]" />
                <span>Add Ahli Keluarga Terus</span>
              </h2>
              <button
                type="button"
                onClick={() => {
                  setNewMemberName('');
                  setNewMemberBirth('');
                  setNewMemberPassed('');
                  setNewMemberParent('founders');
                  setNewMemberOrder('');
                  setNewMemberSpouse('');
                  setNewMemberBranch('');
                  setNewMemberLoc('');
                  setNewMemberPhone('');
                  onNotify('Borang tambah ahli telah dikosongkan.');
                }}
                className="px-3 py-1.5 rounded-xl bg-[#FDF0F5] text-[#BE185D] text-xs font-semibold cursor-pointer"
              >
                Clear Borang
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newMemberName.trim()) return;
                const ord = parseInt(newMemberOrder, 10);
                onAddMember({
                  name: newMemberName.trim(),
                  generation: newMemberGen,
                  status: newMemberPassed ? 'Telah Pergi' : newMemberStatus,
                  maritalStatus: newMemberSpouse.trim() ? 'Berkahwin' : newMemberMaritalStatus,
                  birthDate: newMemberBirth.trim() || '01/01/2000',
                  passedDate: newMemberPassed.trim() || undefined,
                  parentId: newMemberParent || 'founders',
                  siblingOrder: Number.isFinite(ord) && ord > 0 ? ord : undefined,
                  spouse: newMemberSpouse.trim() || undefined,
                  branch:
                    newMemberBranch.trim() ||
                    (Number.isFinite(ord) && ord > 0 ? `Anak ke-${ord}` : 'Keluarga'),
                  location: newMemberLoc.trim() || 'Malaysia',
                  phone: newMemberPhone.trim() || undefined,
                });
                setNewMemberName('');
                setNewMemberBirth('');
                setNewMemberPassed('');
                setNewMemberOrder('');
                setNewMemberSpouse('');
                setNewMemberPhone('');
                setNewMemberMaritalStatus('Bujang');
              }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end"
            >
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">Nama Penuh</label>
                <input
                  type="text"
                  required
                  value={newMemberName}
                  onChange={(e) => setNewMemberName(e.target.value)}
                  placeholder="Nama penuh ahli"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">Generasi</label>
                <select
                  value={newMemberGen}
                  onChange={(e) => setNewMemberGen(e.target.value as GenerationLevel)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#CBE6F7] text-xs bg-white"
                >
                  <option value="1st Gen">1st Gen</option>
                  <option value="2nd Gen">2nd Gen</option>
                  <option value="3rd Gen">3rd Gen</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">Status</label>
                  <select
                    value={newMemberStatus}
                    onChange={(e) => setNewMemberStatus(e.target.value as MemberStatus)}
                    className="w-full px-2.5 py-2.5 rounded-xl border border-[#CBE6F7] text-xs bg-white"
                  >
                    <option value="Hidup">Hidup</option>
                    <option value="Telah Pergi">Telah Pergi</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    {t(lang, 'maritalStatusLabel')}
                  </label>
                  <select
                    value={newMemberMaritalStatus}
                    onChange={(e) => setNewMemberMaritalStatus(e.target.value as MaritalStatus)}
                    className="w-full px-2.5 py-2.5 rounded-xl border border-[#CBE6F7] text-xs bg-white"
                  >
                    <option value="Bujang">{t(lang, 'single')}</option>
                    <option value="Berkahwin">{t(lang, 'married')}</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Carian Keluarga / Ibu Bapa (Auto Keluar)
                </label>
                <input
                  type="text"
                  list="admin-parent-family-choices"
                  value={newMemberFamilySearch}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNewMemberFamilySearch(val);
                    const matched = parentFamilyChoices.find(
                      (c) =>
                        c.label.toLowerCase() === val.trim().toLowerCase() ||
                        c.label.toLowerCase().includes(val.trim().toLowerCase())
                    );
                    if (matched) {
                      setNewMemberParent(matched.parentId);
                      setNewMemberGen(matched.suggestedChildGen);
                    }
                  }}
                  placeholder="Taip nama keluarga / ibu bapa..."
                  className="w-full px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs bg-[#F8FCFF] mb-1.5"
                />
                <datalist id="admin-parent-family-choices">
                  {parentFamilyChoices.map((c) => (
                    <option key={c.id} value={c.label} />
                  ))}
                </datalist>
                <select
                  value={newMemberParent}
                  onChange={(e) => {
                    const pid = e.target.value;
                    setNewMemberParent(pid);
                    const chosen = parentFamilyChoices.find((c) => c.parentId === pid);
                    if (chosen) {
                      setNewMemberGen(chosen.suggestedChildGen);
                    }
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs bg-white"
                >
                  <option value="founders">Ketua Keluarga / Kepala Keluarga (1st Gen)</option>
                  {sortedAdminMembers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {hierarchyIndex.memberNoMap[p.id] ? `[${hierarchyIndex.memberNoMap[p.id]}] ` : ''}
                      {p.name} ({p.generation})
                    </option>
                  ))}
                </select>
              </div>

              <DatePickerInput
                label="Tarikh Lahir"
                value={newMemberBirth}
                onChange={setNewMemberBirth}
              />
              <DatePickerInput
                label="Tarikh Meninggal (jika ada)"
                value={newMemberPassed}
                onChange={setNewMemberPassed}
              />

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Anak ke- (1–15)
                </label>
                <select
                  value={newMemberOrder}
                  onChange={(e) => setNewMemberOrder(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#CBE6F7] text-xs bg-white"
                >
                  <option value="">Auto / Ikut Senarai</option>
                  {Array.from({ length: 15 }, (_, idx) => idx + 1).map((n) => (
                    <option key={n} value={String(n)}>
                      Anak ke-{n}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Nama Pasangan (jika ada)
                </label>
                <input
                  type="text"
                  list="portal-member-names"
                  value={newMemberSpouse}
                  onChange={(e) => setNewMemberSpouse(e.target.value)}
                  placeholder="Nama suami / isteri"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-xs"
                />
              </div>

              <input
                type="text"
                value={newMemberBranch}
                onChange={(e) => setNewMemberBranch(e.target.value)}
                placeholder="Cabang (cth: Anak ke-1)"
                className="px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-xs"
              />
              <input
                type="text"
                value={newMemberLoc}
                onChange={(e) => setNewMemberLoc(e.target.value)}
                placeholder="Lokasi"
                className="px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-xs"
              />
              <input
                type="text"
                value={newMemberPhone}
                onChange={(e) => setNewMemberPhone(e.target.value)}
                placeholder="Telefon (+601...)"
                className="px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-xs"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-[#15803D] text-white text-xs font-semibold hover:bg-[#166534] cursor-pointer"
              >
                + Add Ahli
              </button>
            </form>
          </div>

          {/* Approval Queue */}
          <div className="bg-white rounded-3xl border border-[#CBE6F7] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-editorial text-xl font-bold text-[#1E293B] inline-flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-[#0284C7]" />
                <span>Senarai Menunggu Kelulusan (Approval Queue)</span>
              </h2>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onClearProcessedUpdates}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FDF0F5] text-[#BE185D] text-xs font-semibold cursor-pointer"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  <span>Clear Selesai</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerConfirmClear('clearPending', onClearAllPendingUpdates)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FDF0F5] border border-[#F9C6DC] text-[#BE185D] text-xs font-semibold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{confirmClearKey === 'clearPending' ? 'Klik Sekali Lagi Sah!' : 'Clear Semua'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadExcelTemplate}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#15803D] text-white text-xs font-semibold hover:bg-[#166534] cursor-pointer shadow-sm"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{t(lang, 'exportExcelTemplate')}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadDummyExcel}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#0369A1] cursor-pointer shadow-sm"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Download Dummy (~100 Ahli)</span>
                </button>
                {onLoadDummyData && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!confirmDummyLoad) {
                        setConfirmDummyLoad(true);
                        setTimeout(() => setConfirmDummyLoad(false), 4500);
                        return;
                      }
                      setConfirmDummyLoad(false);
                      onLoadDummyData();
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-600 text-white text-xs font-semibold hover:bg-violet-700 cursor-pointer shadow-sm"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>
                      {confirmDummyLoad
                        ? 'Sahkan Muat ~100 Data Dummy?'
                        : 'Muat Data Dummy (7 Keluarga 1st Gen)'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const csv = buildCsvTemplateFromMembers(founders, members, familyUnits);
                    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `template-tambah-ahli-keluarga-${new Date().toISOString().slice(0, 10)}.csv`;
                    a.click();
                    URL.revokeObjectURL(url);
                    onNotify('Template Tambah Ahli Keluarga (.csv) berjaya dimuat turun.');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#B7E4C0] text-[#15803D] text-xs font-semibold hover:bg-[#ECF8EE] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Template Tambah Ahli Keluarga</span>
                </button>
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F5F3FF] border border-[#DDD6FE] text-xs font-semibold text-[#6D28D9] cursor-pointer hover:bg-[#EDE9FE]">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Muat Naik Ahli Keluarga</span>
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv,.xml,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
                    onChange={handleCsvFileUpload}
                    className="hidden"
                  />
                </label>
                {onRefreshPortal && (
                  <button
                    type="button"
                    onClick={onRefreshPortal}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#CBE6F7] text-[#1E293B] text-xs font-semibold hover:bg-[#F7FBFE] cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Refresh</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleExportCsv('directory')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E8F4FC] text-[#0284C7] text-xs font-semibold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Ekspor Direktori CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleExportCsv('birthday')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#ECF8EE] text-[#15803D] text-xs font-semibold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Ekspor Hari Jadi</span>
                </button>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#F7FBFE] border border-[#CBE6F7] flex flex-col md:flex-row md:items-center gap-3 justify-between">
              <div className="space-y-0.5 text-xs">
                <div className="font-semibold text-[#1E293B] inline-flex items-center gap-1.5">
                  <FileSpreadsheet className="w-4 h-4 text-[#15803D]" />
                  <span>Segerak Google Sheets / Google Excel Terus ke Portal</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Tampal pautan Google Sheets yang dikongsi (&ldquo;Anyone with link can view / edit&rdquo;) selepas mengedit lajur No. Hierarki, Anak ke-, atau maklumat ahli untuk menyelaraskan direktori &amp; salasilah secara automatik.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <input
                  type="url"
                  value={googleSheetUrl}
                  onChange={(e) => setGoogleSheetUrl(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  className="w-full sm:w-64 px-3 py-2 rounded-xl border border-[#CBE6F7] bg-white text-xs"
                />
                <button
                  type="button"
                  onClick={handleSaveGoogleSheetUrl}
                  className="px-3 py-2 rounded-xl bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#0369A1] cursor-pointer shrink-0"
                >
                  Simpan
                </button>
                {googleSheetUrl.trim() && (
                  <a
                    href={googleSheetUrl.trim()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#ECF8EE] border border-[#15803D]/30 text-[#15803D] text-xs font-semibold hover:bg-[#DCF4E1] shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Buka Google Sheet di Google Drive</span>
                  </a>
                )}
                <button
                  type="button"
                  disabled={syncingSheet}
                  onClick={handleGoogleSheetSync}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#15803D] text-white text-xs font-semibold hover:bg-[#166534] disabled:opacity-60 cursor-pointer shrink-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncingSheet ? 'animate-spin' : ''}`} />
                  <span>{syncingSheet ? 'Menyelaras...' : 'Sync Google Sheet'}</span>
                </button>
              </div>
            </div>

            {pendingUpdates.filter((p) => p.status === 'Pending').length === 0 ? (
              <p className="text-xs text-slate-500">Tiada permohonan menunggu semakan.</p>
            ) : (
              <div className="space-y-3">
                {pendingUpdates
                  .filter((p) => p.status === 'Pending')
                  .map((req) => (
                    <div
                      key={req.id}
                      className="p-4 rounded-2xl bg-[#F7FBFE] border border-[#CBE6F7] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        {req.photoUrl && (
                          <img
                            src={req.photoUrl}
                            alt={req.memberName}
                            className="w-12 h-12 rounded-xl object-cover border border-[#CBE6F7] shrink-0"
                          />
                        )}
                        <div className="space-y-1 text-xs min-w-0">
                          <div className="font-semibold text-[#0284C7]">
                            {req.type}
                            {req.targetSection ? ` · Bahagian: ${req.targetSection.toUpperCase()}` : ''}
                          </div>
                          <div className="font-editorial font-bold text-base text-[#1E293B]">
                            {req.memberName} ({req.generation})
                          </div>
                          <div className="text-slate-600 space-y-0.5 tabular-nums">
                            <div>
                              {req.birthDate ? `Lahir: ${req.birthDate} · ` : ''}
                              {req.passedDate ? `Meninggal: ${req.passedDate} · ` : ''}
                              {req.spouse ? `Pasangan: ${req.spouse} · ` : ''}
                              {req.siblingOrder ? `Urutan #${req.siblingOrder} · ` : ''}
                              {req.phone ? `Tel: ${req.phone} · ` : ''}
                              {req.location ? `Lokasi: ${req.location} · ` : ''}
                              Dihantar oleh {req.submittedBy} ({req.submittedAt})
                            </div>
                            {req.notes && (
                              <div className="text-[#BE185D] font-medium">Catatan: {req.notes}</div>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onApproveUpdate(req.id)}
                          className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#15803D] text-white text-xs font-semibold cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>
                            {req.type === 'Permohonan Akses Edit'
                              ? 'Buka Kunci & Luluskan'
                              : 'Luluskan'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRejectUpdate(req.id)}
                          className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#FDF0F5] border border-[#F9C6DC] text-[#BE185D] text-xs font-semibold cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Tolak</span>
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>

          {/* Member Directory Table with Hierarchy, Generation Move, Age Sort, Custom No, Photo & Delete */}
          <div className="bg-white rounded-3xl border border-[#CBE6F7] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-editorial text-xl font-bold text-[#1E293B]">
                  Pengurusan Ahli &amp; Susunan Hierarki ({members.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Admin boleh menukar generasi (naik/turun), memindahkan anak ke keluarga induk sebenar, melaras urutan Anak ke- (1–15), mengubah No. Hierarki, atau menyusun ikut umur paling tua di atas.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {onSortMembersByAge && members.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => onSortMembersByAge()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#E8F4FC] border border-[#A5D4F3] text-[#0284C7] text-xs font-semibold hover:bg-[#D5ECFA] cursor-pointer"
                    >
                      <span>Susun Semua Ikut Umur (Tua → Muda)</span>
                    </button>
                    {(['1st Gen', '2nd Gen', '3rd Gen'] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => onSortMembersByAge(g)}
                        className="px-2.5 py-2 rounded-xl bg-[#F4FBF6] border border-[#BEE8C8] text-[#15803D] text-[11px] font-semibold hover:bg-[#DCF4E1] cursor-pointer"
                      >
                        Umur {g}
                      </button>
                    ))}
                  </>
                )}
                {members.length > 0 && (
                  <button
                    type="button"
                    onClick={() => triggerConfirmClear('clearMembers', onClearAllMembers)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FDF0F5] border border-[#F9C6DC] text-[#BE185D] text-xs font-semibold cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>
                      {confirmClearKey === 'clearMembers'
                        ? 'Sahkan Clear Semua Ahli?'
                        : 'Clear Semua Ahli'}
                    </span>
                  </button>
                )}
              </div>
            </div>
            {members.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">
                Belum ada ahli keluarga direkodkan. Gunakan borang di atas atau impor CSV untuk mula menambah ahli.
              </p>
            ) : (
              <div className="max-h-[34rem] overflow-y-auto divide-y divide-slate-100">
                {sortedAdminMembers.map((m) => {
                  const autoOrCurNo = hierarchyIndex.memberNoMap[m.id] || '';
                  const ageYears = calculateAgeYears(m.birthDate, m.passedDate);
                  const curParentNorm = normalizeParentKey(m.parentId);
                  const resolvedParentValue =
                    curParentNorm === 'founders'
                      ? 'founders'
                      : members.find(
                          (p) =>
                            p.id === m.parentId ||
                            p.id === curParentNorm ||
                            p.name.trim().toLowerCase() === curParentNorm.toLowerCase()
                        )?.id || 'founders';

                  const genColors = getGenerationVisualColors(m.generation);
                  return (
                    <div
                      key={m.id}
                      className={`py-3 px-2.5 my-1 rounded-2xl border flex flex-col xl:flex-row xl:items-center justify-between gap-3 text-xs ${genColors.cardBg} ${genColors.cardBorder}`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {m.photoUrl ? (
                          <button
                            type="button"
                            onClick={() => openMediaPreview(m.photoUrl!, m.name)}
                            className="w-9 h-9 rounded-full overflow-hidden border border-[#CBE6F7] shrink-0 cursor-zoom-in"
                          >
                            <img
                              src={m.photoUrl}
                              alt={m.name}
                              className="w-full h-full object-cover object-top"
                            />
                          </button>
                        ) : (
                          <div className={`w-9 h-9 rounded-full font-bold text-[10px] flex items-center justify-center shrink-0 ${genColors.badgeBg} ${genColors.badgeText}`}>
                            {m.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="font-semibold text-[#1E293B] truncate flex flex-wrap items-center gap-1">
                            {autoOrCurNo ? (
                              <span className="text-[#0284C7] font-bold mr-1 tabular-nums">
                                [{autoOrCurNo}]
                              </span>
                            ) : m.siblingOrder ? (
                              <span>#{m.siblingOrder} ·</span>
                            ) : null}
                            <span>{m.name}</span>
                            <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${genColors.badgeBg} ${genColors.badgeText}`}>
                              {m.generation}
                            </span>
                            {ageYears !== null && (
                              <span className="text-[11px] font-semibold text-[#15803D] tabular-nums">
                                ({ageYears} thn)
                              </span>
                            )}
                          </div>
                          <div className="text-slate-500 tabular-nums truncate">
                            {m.branch} · {m.location} · Lahir: {m.birthDate || '-'}
                            {m.passedDate ? ` · Meninggal: ${m.passedDate}` : ''}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {onMoveMemberOrder && (
                          <div className="inline-flex items-center rounded-lg border border-[#CBE6F7] bg-[#F8FBFE] overflow-hidden">
                            <button
                              type="button"
                              title="Naikkan kedudukan dalam adik-beradik"
                              onClick={() => onMoveMemberOrder(m.id, -1)}
                              className="px-1.5 py-1.5 hover:bg-[#E8F4FC] text-[#0284C7] cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Turunkan kedudukan dalam adik-beradik"
                              onClick={() => onMoveMemberOrder(m.id, 1)}
                              className="px-1.5 py-1.5 border-l border-[#CBE6F7] hover:bg-[#E8F4FC] text-[#0284C7] cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}

                        <input
                          key={`${m.id}-${m.customHierarchyNo || ''}`}
                          type="text"
                          defaultValue={m.customHierarchyNo || ''}
                          aria-label={`No. Hierarki ${m.name}`}
                          placeholder={`No (${autoOrCurNo || 'Auto'})`}
                          title="Tetapkan No. Hierarki tersuai (kosongkan untuk auto)"
                          onBlur={(e) => {
                            const nextVal = e.target.value.trim();
                            if (nextVal !== (m.customHierarchyNo || '')) {
                              onUpdateMember(m.id, { customHierarchyNo: nextVal || undefined });
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.currentTarget.blur();
                            }
                          }}
                          className="w-24 px-2 py-1.5 rounded-lg border border-[#CBE6F7] bg-white text-[11px] tabular-nums"
                        />

                        <select
                          aria-label={`Anak ke- ${m.name}`}
                          value={Math.max(1, Math.min(15, m.siblingOrder || 1))}
                          onChange={(e) =>
                            onUpdateMember(m.id, {
                              siblingOrder: Number(e.target.value) || 1,
                            })
                          }
                          title="Tukar urutan Anak ke- (selaraskan hierarki)"
                          className="px-2 py-1.5 rounded-lg border border-[#CBE6F7] bg-white tabular-nums"
                        >
                          {Array.from({ length: 15 }, (_, idx) => idx + 1).map((n) => (
                            <option key={n} value={n}>
                              Anak ke-{n}
                            </option>
                          ))}
                        </select>

                        <select
                          aria-label={`Generasi ${m.name}`}
                          value={m.generation}
                          onChange={(e) => {
                            const nextGen = e.target.value as GenerationLevel;
                            onUpdateMember(m.id, {
                              generation: nextGen,
                              parentId: nextGen === '1st Gen' ? 'founders' : m.parentId,
                            });
                          }}
                          title="Tukar generasi (naik/turun)"
                          className="px-2 py-1.5 rounded-lg border border-[#CBE6F7] bg-white"
                        >
                          <option value="1st Gen">1st Gen</option>
                          <option value="2nd Gen">2nd Gen</option>
                          <option value="3rd Gen">3rd Gen</option>
                        </select>

                        <select
                          aria-label={`Keluarga Induk ${m.name}`}
                          value={resolvedParentValue}
                          onChange={(e) =>
                            onUpdateMember(m.id, {
                              parentId: e.target.value || 'founders',
                            })
                          }
                          title="Pindah ke Ibu / Bapa / Keluarga Induk"
                          className="max-w-[170px] px-2 py-1.5 rounded-lg border border-[#CBE6F7] bg-white"
                        >
                          <option value="founders">Pengasas (1st Gen)</option>
                          {sortedAdminMembers
                            .filter((cand) => cand.id !== m.id)
                            .map((cand) => (
                              <option key={cand.id} value={cand.id}>
                                {hierarchyIndex.memberNoMap[cand.id]
                                  ? `[${hierarchyIndex.memberNoMap[cand.id]}] `
                                  : ''}
                                {cand.name}
                              </option>
                            ))}
                        </select>

                        <label className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-[#E8F4FC] text-[#0284C7] font-semibold cursor-pointer">
                          <Camera className="w-3.5 h-3.5" />
                          <span>Foto</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="sr-only"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              compressImageToDataUrl(
                                file,
                                AVATAR_MAX_DIM,
                                AVATAR_QUALITY,
                                (url) => onUpdateMember(m.id, { photoUrl: url })
                              );
                              e.target.value = '';
                            }}
                          />
                        </label>
                        <select
                          aria-label={`${t(lang, 'maritalStatusLabel')} ${m.name}`}
                          value={m.maritalStatus || (m.spouse ? 'Berkahwin' : 'Bujang')}
                          onChange={(e) =>
                            onUpdateMember(m.id, { maritalStatus: e.target.value as MaritalStatus })
                          }
                          className="px-2 py-1.5 rounded-lg border border-[#CBE6F7] bg-white"
                        >
                          <option value="Bujang">{t(lang, 'single')}</option>
                          <option value="Berkahwin">{t(lang, 'married')}</option>
                        </select>
                        <select
                          aria-label={`Status ${m.name}`}
                          value={m.status}
                          onChange={(e) =>
                            onUpdateMember(m.id, { status: e.target.value as MemberStatus })
                          }
                          className="px-2 py-1.5 rounded-lg border border-[#CBE6F7] bg-white"
                        >
                          <option value="Hidup">Hidup</option>
                          <option value="Telah Pergi">Telah Pergi</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => onDeleteMember(m.id)}
                          aria-label={`Delete ${m.name}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FDF0F5] text-[#BE185D] font-semibold hover:bg-[#FCE2EE] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. Acara, Jadual Banner & RSVP (Add / Clear / Delete) */}
      {subTab === 'acara' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white rounded-3xl border border-[#CBE6F7] p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-xl font-bold text-[#1E293B]">
                Add &amp; Jadualkan Banner
              </h2>
              <button
                type="button"
                onClick={() => {
                  setBannerTitle('');
                  setBannerMsg('');
                  setBannerVenue('');
                  setBannerImage('');
                  onNotify('Borang banner telah dikosongkan.');
                }}
                className="px-3 py-1 rounded-lg bg-[#FDF0F5] text-[#BE185D] text-xs font-semibold cursor-pointer"
              >
                Clear
              </button>
            </div>
            <input
              type="text"
              value={bannerTitle}
              onChange={(e) => setBannerTitle(e.target.value)}
              placeholder="Tajuk pengumuman / acara"
              className="w-full px-3.5 py-2 rounded-xl border border-[#CBE6F7] text-sm"
            />
            <select
              value={bannerCat}
              onChange={(e) => setBannerCat(e.target.value as ScheduledBanner['category'])}
              className="w-full px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs bg-white"
            >
              <option value="Gathering">Annual Family Gathering</option>
              <option value="Kaamatan">Pesta Kaamatan</option>
              <option value="Kelahiran">Pengumuman Kelahiran</option>
              <option value="Duka">Pengumuman Duka</option>
              <option value="Umum">Umum</option>
            </select>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] text-slate-500">Tarikh Mula</label>
                <input
                  type="date"
                  value={bannerStart}
                  onChange={(e) => setBannerStart(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500">Tarikh Tamat</label>
                <input
                  type="date"
                  value={bannerEnd}
                  onChange={(e) => setBannerEnd(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs"
                />
              </div>
            </div>
            <input
              type="text"
              value={bannerVenue}
              onChange={(e) => setBannerVenue(e.target.value)}
              placeholder="Lokasi acara"
              className="w-full px-3.5 py-2 rounded-xl border border-[#CBE6F7] text-sm"
            />
            <textarea
              rows={3}
              value={bannerMsg}
              onChange={(e) => setBannerMsg(e.target.value)}
              placeholder="Mesej pengumuman..."
              className="w-full px-3.5 py-2 rounded-xl border border-[#CBE6F7] text-sm"
            />
            <div className="p-3 rounded-2xl bg-[#F7FBFE] border border-[#CBE6F7] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#1E293B]">
                  Gambar / Poster Acara (Pilihan)
                </span>
                <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0284C7] text-white text-[11px] font-semibold cursor-pointer">
                  <Upload className="w-3 h-3" />
                  <span>Upload Gambar</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      compressImageToDataUrl(file, 1400, 0.92, (url) => setBannerImage(url));
                    }}
                  />
                </label>
              </div>
              {bannerImage && (
                <img
                  src={bannerImage}
                  alt="Pratonton Gambar Acara"
                  className="w-full h-28 object-cover rounded-xl border border-[#CBE6F7]"
                />
              )}
              <input
                type="text"
                value={bannerImage}
                onChange={(e) => setBannerImage(e.target.value)}
                placeholder="Atau tampal URL gambar acara"
                className="w-full px-3 py-1.5 rounded-lg border border-[#CBE6F7] text-xs bg-white font-code"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                if (!bannerTitle.trim()) return;
                onSaveBanner({
                  id: `evt-${Date.now()}`,
                  title: bannerTitle.trim(),
                  category: bannerCat,
                  message: bannerMsg.trim(),
                  startDate: bannerStart,
                  endDate: bannerEnd,
                  venue: bannerVenue.trim() || undefined,
                  imageUrl: bannerImage.trim() || undefined,
                  active: true,
                });
                setBannerTitle('');
                setBannerMsg('');
                setBannerVenue('');
                setBannerImage('');
              }}
              className="w-full py-2.5 rounded-xl bg-[#15803D] text-white text-xs font-semibold cursor-pointer"
            >
              + Add Banner Terjadual
            </button>
          </div>

          <div className="lg:col-span-7 bg-white rounded-3xl border border-[#CBE6F7] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-editorial text-xl font-bold text-[#1E293B]">
                Senarai Banner ({banners.length}) &amp; RSVP ({rsvps.length})
              </h2>
              <div className="flex flex-wrap gap-2">
                {banners.length > 0 && (
                  <button
                    type="button"
                    onClick={() => triggerConfirmClear('clearBanners', onClearAllBanners)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FDF0F5] text-[#BE185D] text-xs font-semibold cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>
                      {confirmClearKey === 'clearBanners' ? 'Sahkan Clear Banner?' : 'Clear Banner'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleExportCsv('rsvp')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E8F4FC] text-[#0284C7] text-xs font-semibold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Muat Turun RSVP CSV</span>
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {banners.length === 0 ? (
                <p className="text-xs text-slate-400 py-2">Tiada banner acara dijadualkan.</p>
              ) : (
                banners.map((b) => (
                  <div
                    key={b.id}
                    className="p-4 rounded-2xl bg-[#F7FBFE] border border-[#CBE6F7] flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                  >
                    <div className="flex gap-3 min-w-0">
                      {b.imageUrl && (
                        <button
                          type="button"
                          onClick={() => openMediaPreview(b.imageUrl!, b.title)}
                          className="w-16 h-16 rounded-xl overflow-hidden border border-[#CBE6F7] shrink-0 cursor-zoom-in"
                        >
                          <img
                            src={b.imageUrl}
                            alt={b.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </button>
                      )}
                      <div className="space-y-1 text-xs min-w-0">
                        <div className="font-semibold text-[#0284C7]">
                          {b.category} · Tayang {b.startDate} hingga {b.endDate}
                        </div>
                        <div className="font-editorial font-bold text-base text-[#1E293B]">
                          {b.title}
                        </div>
                        <p className="text-slate-600">{b.message}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#E8F4FC] text-[#0284C7] text-xs font-semibold cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{b.imageUrl ? 'Tukar Foto' : 'Upload Foto'}</span>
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
                      <button
                        type="button"
                        onClick={() => onDeleteBanner(b.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FDF0F5] text-[#BE185D] text-xs font-semibold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-[#1E293B]">Add &amp; Urus Rekod RSVP</h3>
                {rsvps.length > 0 && (
                  <button
                    type="button"
                    onClick={() => triggerConfirmClear('clearRsvps', onClearAllRsvps)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FDF0F5] text-[#BE185D] text-[11px] font-semibold cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>
                      {confirmClearKey === 'clearRsvps' ? 'Sahkan Clear RSVP?' : 'Clear Semua RSVP'}
                    </span>
                  </button>
                )}
              </div>

              {/* Add RSVP form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!rsvpFamilyName.trim()) return;
                  onAddRsvp({
                    eventId: banners[0]?.id || 'evt-umum',
                    familyName: rsvpFamilyName.trim(),
                    branch: rsvpBranch.trim() || 'Umum',
                    attending: rsvpAttending,
                    guestCount: rsvpAttending === 'Hadir' ? Math.max(1, rsvpCount) : 0,
                    notes: '',
                  });
                  setRsvpFamilyName('');
                }}
                className="grid grid-cols-1 sm:grid-cols-4 gap-2"
              >
                <input
                  type="text"
                  required
                  list="portal-member-names"
                  value={rsvpFamilyName}
                  onChange={(e) => setRsvpFamilyName(e.target.value)}
                  placeholder="Nama keluarga"
                  className="sm:col-span-2 px-3 py-1.5 rounded-lg border border-[#CBE6F7] text-xs"
                />
                <input
                  type="number"
                  min={1}
                  value={rsvpCount}
                  onChange={(e) => setRsvpCount(Number(e.target.value))}
                  placeholder="Bilangan"
                  className="px-3 py-1.5 rounded-lg border border-[#CBE6F7] text-xs"
                />
                <div className="flex gap-1">
                  <button
                    type="submit"
                    className="flex-1 px-3 py-1.5 rounded-lg bg-[#15803D] text-white text-xs font-semibold cursor-pointer"
                  >
                    + Add
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRsvpFamilyName('');
                      setRsvpBranch('Anak ke-1');
                      setRsvpCount(2);
                      setRsvpAttending('Hadir');
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#FDF0F5] text-[#BE185D] text-xs font-semibold cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </form>

              {rsvps.length === 0 ? (
                <p className="text-xs text-slate-400">Belum ada rekod RSVP.</p>
              ) : (
                rsvps.map((r) => (
                  <div
                    key={r.id}
                    className="p-3 rounded-xl bg-[#F4FBF6] border border-[#BEE8C8] flex items-center justify-between text-xs"
                  >
                    <span>
                      <strong>{r.familyName}</strong> ({r.branch}) · {r.attending} ({r.guestCount} org)
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteRsvp(r.id)}
                      className="text-[#BE185D] font-semibold hover:underline cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* 4. Moderasi & Add Memoir */}
      {subTab === 'memoir' && (
        <div className="space-y-6">
          {/* Urus Tab / Kategori Memoir (Rename & Add) */}
          <div className="bg-white rounded-3xl border border-[#BEE8C8] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-editorial text-xl font-bold text-[#1E293B]">
                  {t(lang, 'memoirTabsTitle')}
                </h2>
                <p className="text-xs text-slate-500">
                  Admin boleh rename mana-mana tab memoir sedia ada atau tambah tab kategori baharu.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onUpdateLanding(
                    { ...landingConfig, memoirTabs: DEFAULT_MEMOIR_TABS },
                    'Reset tab kategori Memoir ke lalai'
                  );
                  setMemoirTabDrafts(DEFAULT_MEMOIR_TABS);
                  onNotify('Tab kategori Memoir dikembalikan ke senarai lalai.');
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FDF0F5] text-[#BE185D] text-xs font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Lalai</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {memoirTabDrafts.map((tabName, idx) => (
                <div
                  key={`${idx}-${activeMemoirTabs[idx] || tabName}`}
                  className="flex items-center gap-2 p-2.5 rounded-xl bg-[#F7FBFE] border border-[#CBE6F7]"
                >
                  <span className="text-[11px] font-bold text-slate-400 w-5 text-center">
                    {idx + 1}
                  </span>
                  <input
                    type="text"
                    value={tabName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMemoirTabDrafts((prev) => prev.map((x, i) => (i === idx ? val : x)));
                    }}
                    className="flex-1 px-3 py-1.5 rounded-lg border border-[#CBE6F7] text-xs bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const clean = memoirTabDrafts.map((x) => x.trim()).filter(Boolean);
                      if (clean.length === 0) return;
                      onUpdateLanding(
                        { ...landingConfig, memoirTabs: clean },
                        `Mengemas kini nama tab Memoir: ${clean[idx] || ''}`
                      );
                      onNotify('Nama tab Memoir berjaya disimpan.');
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#0284C7] text-white text-[11px] font-semibold cursor-pointer"
                  >
                    Rename
                  </button>
                  {memoirTabDrafts.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = activeMemoirTabs.filter((_, i) => i !== idx);
                        onUpdateLanding(
                          { ...landingConfig, memoirTabs: next },
                          `Memadam tab Memoir: ${activeMemoirTabs[idx]}`
                        );
                        onNotify(`Tab "${activeMemoirTabs[idx]}" dipadam.`);
                      }}
                      className="px-2 py-1.5 rounded-lg bg-[#FDF0F5] text-[#BE185D] text-[11px] font-semibold cursor-pointer"
                    >
                      Padam
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
              <input
                type="text"
                value={newMemoirTabInput}
                onChange={(e) => setNewMemoirTabInput(e.target.value)}
                placeholder="Nama tab kategori memoir baharu (cth: Hari Raya Keluarga)"
                className="flex-1 min-w-[220px] px-3.5 py-2 rounded-xl border border-[#CBE6F7] text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  const clean = newMemoirTabInput.trim();
                  if (!clean) return;
                  if (activeMemoirTabs.includes(clean)) {
                    onNotify('Nama tab ini sudah wujud.', 'error');
                    return;
                  }
                  const next = [...activeMemoirTabs, clean];
                  onUpdateLanding(
                    { ...landingConfig, memoirTabs: next },
                    `Menambah tab Memoir baharu: ${clean}`
                  );
                  setNewMemoirTabInput('');
                  onNotify(`Tab baharu "${clean}" berjaya ditambah.`);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#15803D] text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Tab Memoir</span>
              </button>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-[#CBE6F7] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-xl font-bold text-[#1E293B]">
                Add Memoir &amp; Kapsul Masa Terus (Foto, Suara &amp; Video 10s)
              </h2>
              <button
                type="button"
                onClick={() => {
                  setMemTitle('');
                  setMemAuthor('');
                  setMemUrl('');
                  setMemStory('');
                  onNotify('Borang memoir dikosongkan.');
                }}
                className="px-3 py-1.5 rounded-xl bg-[#FDF0F5] text-[#BE185D] text-xs font-semibold cursor-pointer"
              >
                Clear
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!memTitle.trim() || !memStory.trim()) return;
                onAddMemoir({
                  title: memTitle.trim(),
                  author: memAuthor.trim() || 'Admin Utama',
                  year: memYear.trim() || '2026',
                  eventGroup: memGroup,
                  mediaType: memType,
                  mediaUrl: memUrl.trim() || undefined,
                  subject: landingConfig.familyTitle || 'Keluarga',
                  story: memStory.trim(),
                  featured: false,
                  moderationStatus: 'Approved',
                });
                setMemTitle('');
                setMemUrl('');
                setMemStory('');
              }}
              className="grid grid-cols-1 sm:grid-cols-3 gap-3"
            >
              <input
                type="text"
                required
                value={memTitle}
                onChange={(e) => setMemTitle(e.target.value)}
                placeholder="Tajuk memoir"
                className="px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs"
              />
              <input
                type="text"
                list="portal-member-names"
                value={memAuthor}
                onChange={(e) => setMemAuthor(e.target.value)}
                placeholder="Penulis"
                className="px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs"
              />
              <div className="flex gap-2">
                <select
                  value={memGroup}
                  onChange={(e) => setMemGroup(e.target.value)}
                  className="flex-1 px-2.5 py-2 rounded-xl border border-[#CBE6F7] text-xs bg-white"
                >
                  {activeMemoirTabs.map((tab) => (
                    <option key={tab} value={tab}>
                      {tab}
                    </option>
                  ))}
                </select>
                <select
                  value={memType}
                  onChange={(e) => setMemType(e.target.value as MemoirEntry['mediaType'])}
                  className="px-2.5 py-2 rounded-xl border border-[#CBE6F7] text-xs bg-white"
                >
                  <option value="Foto">Foto</option>
                  <option value="Audio">Suara / Audio (10s)</option>
                  <option value="Video">Video Pendek (Max 10s)</option>
                </select>
              </div>
              <input
                type="text"
                value={memUrl}
                onChange={(e) => setMemUrl(e.target.value)}
                placeholder="URL Foto / Suara / Video atau muat naik di bawah"
                className="sm:col-span-2 px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs"
              />
              <input
                type="text"
                value={memYear}
                onChange={(e) => setMemYear(e.target.value)}
                placeholder="Tahun"
                className="px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs tabular-nums"
              />
              <div className="sm:col-span-3 flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-[#F7FBFE] border border-[#CBE6F7]">
                <label className="px-3 py-1.5 rounded-lg bg-[#E8F4FC] text-[#0284C7] text-xs font-semibold cursor-pointer">
                  Upload Foto
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      compressImageToDataUrl(f, 1400, 0.92, (url) => {
                        setMemType('Foto');
                        setMemUrl(url);
                        onNotify('Foto memoir HD berjaya dimuat naik.');
                      });
                    }}
                  />
                </label>
                <label className="px-3 py-1.5 rounded-lg bg-[#ECF8EE] text-[#15803D] text-xs font-semibold cursor-pointer">
                  Upload Suara / Audio (10s)
                  <input
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      if (f.size > 3 * 1024 * 1024) {
                        onNotify('Saiz fail audio terlalu besar (maksimum 3MB).', 'error');
                        return;
                      }
                      const r = new FileReader();
                      r.onload = () => {
                        setMemType('Audio');
                        setMemUrl(String(r.result || ''));
                        onNotify('Fail audio memoir berjaya dimuat naik.');
                      };
                      r.readAsDataURL(f);
                    }}
                  />
                </label>
                <label className="px-3 py-1.5 rounded-lg bg-[#FDF0F5] text-[#BE185D] text-xs font-semibold cursor-pointer">
                  Upload Video (Max 10s)
                  <input
                    type="file"
                    accept="video/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      if (f.size > 6 * 1024 * 1024) {
                        onNotify('Saiz video terlalu besar (maksimum 6MB / 10 saat).', 'error');
                        return;
                      }
                      const probe = document.createElement('video');
                      probe.preload = 'metadata';
                      const objUrl = URL.createObjectURL(f);
                      probe.onloadedmetadata = () => {
                        URL.revokeObjectURL(objUrl);
                        if (probe.duration && probe.duration > 10.5) {
                          onNotify('Tempoh video melebihi 10 saat. Sila pilih video pendek <= 10 saat.', 'error');
                          return;
                        }
                        const r = new FileReader();
                        r.onload = () => {
                          setMemType('Video');
                          setMemUrl(String(r.result || ''));
                          onNotify('Video pendek memoir (<=10s) berjaya dimuat naik.');
                        };
                        r.readAsDataURL(f);
                      };
                      probe.src = objUrl;
                    }}
                  />
                </label>
                {memUrl && (
                  <span className="text-[11px] font-semibold text-[#15803D] ml-auto">
                    Media {memType} sedia disiarkan
                  </span>
                )}
              </div>
              <textarea
                rows={2}
                required
                value={memStory}
                onChange={(e) => setMemStory(e.target.value)}
                placeholder="Ringkasan kisah kenangan..."
                className="sm:col-span-2 px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#15803D] text-white text-xs font-semibold cursor-pointer"
              >
                + Add Memoir
              </button>
            </form>
          </div>

          <div className="bg-white rounded-3xl border border-[#CBE6F7] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-editorial text-xl font-bold text-[#1E293B]">
                Moderasi Galeri Memoir &amp; Album Unggulan ({memoirs.length})
              </h2>
              {memoirs.length > 0 && (
                <button
                  type="button"
                  onClick={() => triggerConfirmClear('clearMemoirs', onClearAllMemoirs)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FDF0F5] text-[#BE185D] text-xs font-semibold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>
                    {confirmClearKey === 'clearMemoirs' ? 'Sahkan Clear Memoir?' : 'Clear Semua Memoir'}
                  </span>
                </button>
              )}
            </div>
            {memoirs.length === 0 ? (
              <p className="text-xs text-slate-400 py-3 text-center">Belum ada rekod memoir.</p>
            ) : (
              <div className="space-y-3">
                {memoirs.map((m) => (
                  <div
                    key={m.id}
                    className="p-4 rounded-2xl bg-[#F7FBFE] border border-[#CBE6F7] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 text-xs">
                      <div className="font-semibold text-[#0284C7]">
                        {m.mediaType} · {m.eventGroup} · Status: {m.moderationStatus}
                      </div>
                      <div className="font-editorial font-bold text-base text-[#1E293B]">
                        {m.title}
                      </div>
                      <div className="text-slate-600">
                        Oleh {m.author} — {m.story.slice(0, 120)}...
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleFeaturedMemoir(m.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                          m.featured
                            ? 'bg-[#FDF0F5] text-[#BE185D] border border-[#F9C6DC]'
                            : 'bg-white border border-[#CBE6F7] text-slate-600'
                        }`}
                      >
                        {m.featured ? 'Unggulan ★' : 'Jadikan Unggulan'}
                      </button>
                      {m.moderationStatus !== 'Approved' && (
                        <button
                          type="button"
                          onClick={() => onModerateMemoir(m.id, 'Approved')}
                          className="px-3 py-1.5 rounded-xl bg-[#15803D] text-white text-xs font-semibold cursor-pointer"
                        >
                          Luluskan
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteMemoir(m.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FDF0F5] text-[#BE185D] text-xs font-semibold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. Tabung & Sumbangan */}
      {subTab === 'tabung' && (
        <div className="space-y-6">
          {/* Urus Pilihan Jenis Majlis / Kategori Tabung */}
          <div className="bg-white rounded-3xl border border-[#BEE8C8] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-editorial text-xl font-bold text-[#1E293B]">
                  {t(lang, 'tabungCatManageTitle')}
                </h2>
                <p className="text-xs text-slate-500">
                  Admin boleh tambah pilihan jenis majlis / sumbangan baharu atau rename kategori sedia ada.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onUpdateLanding(
                    { ...landingConfig, tabungCategories: DEFAULT_TABUNG_CATEGORIES },
                    'Reset kategori Tabung ke senarai lalai'
                  );
                  setTabungCatDrafts(DEFAULT_TABUNG_CATEGORIES);
                  onNotify('Kategori Tabung dikembalikan ke lalai.');
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FDF0F5] text-[#BE185D] text-xs font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Lalai</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {tabungCatDrafts.map((catName, idx) => (
                <div
                  key={`${idx}-${activeTabungCategories[idx] || catName}`}
                  className="flex items-center gap-2 p-2.5 rounded-xl bg-[#F7FBFE] border border-[#CBE6F7]"
                >
                  <span className="text-[11px] font-bold text-slate-400 w-5 text-center">
                    {idx + 1}
                  </span>
                  <input
                    type="text"
                    value={catName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTabungCatDrafts((prev) => prev.map((x, i) => (i === idx ? val : x)));
                    }}
                    className="flex-1 px-3 py-1.5 rounded-lg border border-[#CBE6F7] text-xs bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const clean = tabungCatDrafts.map((x) => x.trim()).filter(Boolean);
                      if (clean.length === 0) return;
                      onUpdateLanding(
                        { ...landingConfig, tabungCategories: clean },
                        `Mengemas kini nama jenis majlis Tabung: ${clean[idx] || ''}`
                      );
                      onNotify('Nama kategori Tabung berjaya disimpan.');
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#0284C7] text-white text-[11px] font-semibold cursor-pointer"
                  >
                    Rename
                  </button>
                  {tabungCatDrafts.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = activeTabungCategories.filter((_, i) => i !== idx);
                        onUpdateLanding(
                          { ...landingConfig, tabungCategories: next },
                          `Memadam kategori Tabung: ${activeTabungCategories[idx]}`
                        );
                        onNotify(`Kategori "${activeTabungCategories[idx]}" dipadam.`);
                      }}
                      className="px-2 py-1.5 rounded-lg bg-[#FDF0F5] text-[#BE185D] text-[11px] font-semibold cursor-pointer"
                    >
                      Padam
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
              <input
                type="text"
                value={newTabungCatInput}
                onChange={(e) => setNewTabungCatInput(e.target.value)}
                placeholder="Nama pilihan jenis majlis baharu (cth: Majlis Kesyukuran)"
                className="flex-1 min-w-[220px] px-3.5 py-2 rounded-xl border border-[#CBE6F7] text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  const clean = newTabungCatInput.trim();
                  if (!clean) return;
                  if (activeTabungCategories.includes(clean)) {
                    onNotify('Pilihan jenis majlis ini sudah wujud.', 'error');
                    return;
                  }
                  const next = [...activeTabungCategories, clean];
                  onUpdateLanding(
                    { ...landingConfig, tabungCategories: next },
                    `Menambah pilihan jenis majlis Tabung: ${clean}`
                  );
                  setNewTabungCatInput('');
                  onNotify(`Pilihan jenis majlis "${clean}" berjaya ditambah.`);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#15803D] text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Add Jenis Majlis</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white rounded-3xl border border-[#CBE6F7] p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-xl font-bold text-[#1E293B] inline-flex items-center gap-2">
                <Wallet className="w-5 h-5 text-[#15803D]" />
                <span>Add Transaksi Tabung</span>
              </h2>
              <button
                type="button"
                onClick={() => {
                  setTxDesc('');
                  setTxMember('');
                  setTxAmt('');
                  setTxReceipt('');
                  onNotify('Borang tabung dikosongkan.');
                }}
                className="px-3 py-1 rounded-lg bg-[#FDF0F5] text-[#BE185D] text-xs font-semibold cursor-pointer"
              >
                Clear
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={txType}
                onChange={(e) => setTxType(e.target.value as 'Masuk' | 'Keluar')}
                className="px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs bg-white"
              >
                <option value="Masuk">Pemasukan (+)</option>
                <option value="Keluar">Perbelanjaan (-)</option>
              </select>
              <select
                value={txCat}
                onChange={(e) => setTxCat(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs bg-white"
              >
                {activeTabungCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              value={txDesc}
              onChange={(e) => setTxDesc(e.target.value)}
              placeholder="Keterangan transaksi"
              className="w-full px-3.5 py-2 rounded-xl border border-[#CBE6F7] text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                list="portal-member-names"
                value={txMember}
                onChange={(e) => setTxMember(e.target.value)}
                placeholder="Nama ahli / pembekal"
                className="px-3.5 py-2 rounded-xl border border-[#CBE6F7] text-sm"
              />
              <input
                type="number"
                value={txAmt}
                onChange={(e) => setTxAmt(e.target.value)}
                placeholder="Jumlah RM"
                className="px-3.5 py-2 rounded-xl border border-[#CBE6F7] text-sm tabular-nums"
              />
            </div>
            <div className="p-3 rounded-2xl bg-[#F7FBFE] border border-[#CBE6F7] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#1E293B] inline-flex items-center gap-1.5">
                  <Receipt className="w-3.5 h-3.5 text-[#0284C7]" />
                  <span>Gambar / Resit Bukti ({txType})</span>
                </span>
                <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0284C7] text-white text-[11px] font-semibold cursor-pointer">
                  <Upload className="w-3 h-3" />
                  <span>Upload Resit</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      compressImageToDataUrl(file, 1400, 0.92, (url) => setTxReceipt(url));
                    }}
                  />
                </label>
              </div>
              {txReceipt && (
                <img
                  src={txReceipt}
                  alt="Pratonton Resit"
                  className="w-full h-24 object-contain rounded-xl bg-white border border-[#CBE6F7]"
                />
              )}
              <input
                type="text"
                value={txReceipt}
                onChange={(e) => setTxReceipt(e.target.value)}
                placeholder="Atau tampal URL resit"
                className="w-full px-3 py-1.5 rounded-lg border border-[#CBE6F7] text-xs bg-white font-code"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                const amt = Number(txAmt);
                if (!txDesc.trim() || !amt) return;
                onAddTabung({
                  date: new Date().toLocaleDateString('en-GB'),
                  type: txType,
                  category: txCat,
                  description: txDesc.trim(),
                  memberName: txMember.trim() || 'Ahli Keluarga',
                  amount: amt,
                  transferStatus: 'Disahkan',
                  receiptUrl: txReceipt.trim() || undefined,
                });
                setTxDesc('');
                setTxMember('');
                setTxAmt('');
                setTxReceipt('');
              }}
              className="w-full py-2.5 rounded-xl bg-[#15803D] text-white text-xs font-semibold cursor-pointer"
            >
              + Add Rekod Tabung
            </button>
          </div>

          <div className="lg:col-span-7 bg-white rounded-3xl border border-[#CBE6F7] p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-editorial text-xl font-bold text-[#1E293B]">
                Senarai &amp; Pengesahan Transfer ({tabung.length})
              </h2>
              <div className="flex flex-wrap gap-2">
                {tabung.length > 0 && (
                  <button
                    type="button"
                    onClick={() => triggerConfirmClear('clearTabung', onClearAllTabung)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FDF0F5] text-[#BE185D] text-xs font-semibold cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>
                      {confirmClearKey === 'clearTabung' ? 'Sahkan Clear Tabung?' : 'Clear Tabung'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleExportCsv('tabung')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E8F4FC] text-[#0284C7] text-xs font-semibold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Ekspor Tabung CSV</span>
                </button>
              </div>
            </div>
            {tabung.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">Belum ada transaksi tabung.</p>
            ) : (
              <div className="space-y-2.5">
                {tabung.map((tx) => (
                  <div
                    key={tx.id}
                    className="p-3.5 rounded-2xl bg-[#F7FBFE] border border-[#CBE6F7] flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[#1E293B]">
                        <span
                          className={`mr-1.5 ${
                            tx.type === 'Masuk' ? 'text-[#15803D]' : 'text-[#BE185D]'
                          }`}
                        >
                          [{tx.type}]
                        </span>
                        {tx.description} — RM {tx.amount.toFixed(2)}
                      </div>
                      <div className="text-slate-500">
                        {tx.memberName} · {tx.category} · {tx.date}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {tx.receiptUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            openMediaPreview(tx.receiptUrl!, `Resit (${tx.type}): ${tx.description}`)
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#E8F4FC] text-[#0284C7] font-semibold cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Lihat Resit</span>
                        </button>
                      )}
                      <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#CBE6F7] text-[#1E293B] font-semibold cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{tx.receiptUrl ? 'Tukar Resit' : 'Upload Resit'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            compressImageToDataUrl(file, 1400, 0.92, (url) => {
                              onUpdateTabungReceipt(tx.id, url);
                            });
                          }}
                        />
                      </label>
                      {tx.transferStatus === 'Menunggu' ? (
                        <button
                          type="button"
                          onClick={() => onConfirmTabung(tx.id)}
                          className="px-3 py-1.5 rounded-xl bg-[#15803D] text-white font-semibold cursor-pointer"
                        >
                          Sahkan
                        </button>
                      ) : (
                        <span className="font-semibold text-[#15803D]">Disahkan</span>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteTabung(tx.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FDF0F5] text-[#BE185D] font-semibold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          </div>
        </div>
      )}

      {/* 6. Keselamatan, Co-Admin, Notifikasi & Log */}
      {subTab === 'keselamatan' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-6">
            <form
              onSubmit={handleChangePassword}
              className="bg-white rounded-3xl border border-[#CBE6F7] p-6 space-y-3"
            >
              <div className="flex items-center gap-2 font-editorial text-xl font-bold text-[#1E293B]">
                <KeyRound className="w-5 h-5 text-[#0284C7]" />
                <span>Tukar Kata Laluan Admin</span>
              </div>
              <p className="text-xs text-slate-600">
                Menukar kata laluan akan menamatkan semua sesi aktif lain. E-mel reset: <strong>{resetEmail}</strong>.
              </p>
              {pwStatus && <p className="text-xs font-semibold text-[#15803D]">{pwStatus}</p>}
              <input
                type="password"
                required
                value={curPw}
                onChange={(e) => setCurPw(e.target.value)}
                placeholder="Kata laluan semasa"
                className="w-full px-3.5 py-2 rounded-xl border border-[#CBE6F7] text-sm"
              />
              <input
                type="password"
                required
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                placeholder="Kata laluan baharu (min. 6 aksara)"
                className="w-full px-3.5 py-2 rounded-xl border border-[#CBE6F7] text-sm"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCurPw('');
                    setNewPw('');
                    onNotify('Borang kata laluan dikosongkan.');
                  }}
                  className="px-4 py-2 rounded-xl bg-[#FDF0F5] text-[#BE185D] text-xs font-semibold cursor-pointer"
                >
                  Clear
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#0284C7] text-white text-xs font-semibold cursor-pointer"
                >
                  Kemas Kini Kata Laluan
                </button>
              </div>
            </form>

            <form
              onSubmit={handleUpdateDirPin}
              className="bg-white rounded-3xl border border-[#CBE6F7] p-6 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-editorial text-lg font-bold text-[#1E293B]">
                  {t(lang, 'dirPinTitle')}
                </h3>
                <span className="px-2.5 py-1 rounded-lg bg-[#ECF8EE] border border-[#B7E4C0] text-[#15803D] text-xs font-bold font-code">
                  {t(lang, 'currentPinLabel')}: {currentDirPin}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                PIN direktori tidak dipaparkan di halaman awam dan hanya kelihatan kepada Admin di sini.
              </p>
              {pinStatus && <p className="text-xs font-semibold text-[#15803D]">{pinStatus}</p>}
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value)}
                  placeholder="PIN baharu (min. 4 aksara)"
                  className="flex-1 px-3.5 py-2 rounded-xl border border-[#CBE6F7] text-sm"
                />
                <button
                  type="button"
                  onClick={() => setNewPin('')}
                  className="px-3 py-2 rounded-xl bg-[#FDF0F5] text-[#BE185D] text-xs font-semibold cursor-pointer"
                >
                  Clear
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#15803D] text-white text-xs font-semibold cursor-pointer"
                >
                  Simpan PIN
                </button>
              </div>
            </form>

            <div className="bg-white rounded-3xl border border-[#CBE6F7] p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-editorial text-xl font-bold text-[#1E293B]">
                  <Users className="w-5 h-5 text-[#15803D]" />
                  <span>Multi-Admin &amp; Peranan Terhad</span>
                </div>
                {coadmins.filter((c) => c.username !== 'admin').length > 0 && (
                  <button
                    type="button"
                    onClick={() => triggerConfirmClear('clearCoAdmins', handleClearAllCoAdmins)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FDF0F5] text-[#BE185D] text-xs font-semibold cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>
                      {confirmClearKey === 'clearCoAdmins' ? 'Sahkan Clear?' : 'Clear Co-Admin'}
                    </span>
                  </button>
                )}
              </div>
              <form onSubmit={handleAddCoAdmin} className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={coUser}
                    onChange={(e) => setCoUser(e.target.value)}
                    placeholder="ID pengguna"
                    className="px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs"
                  />
                  <input
                    type="text"
                    required
                    value={coName}
                    onChange={(e) => setCoName(e.target.value)}
                    placeholder="Nama paparan"
                    className="px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={coRole}
                    onChange={(e) =>
                      setCoRole(
                        e.target.value as 'Moderator Memoir' | 'Bendahara Acara' | 'Super Admin'
                      )
                    }
                    className="px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs bg-white"
                  >
                    <option value="Moderator Memoir">Moderator Memoir</option>
                    <option value="Bendahara Acara">Bendahara Acara</option>
                    <option value="Super Admin">Super Admin</option>
                  </select>
                  <input
                    type="password"
                    required
                    value={coPw}
                    onChange={(e) => setCoPw(e.target.value)}
                    placeholder="Kata laluan (min 6 aksara)"
                    className="px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#15803D] text-white text-xs font-semibold cursor-pointer"
                  >
                    + Add Co-Admin
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCoUser('');
                      setCoName('');
                      setCoPw('');
                      setCoStatusMsg('');
                    }}
                    className="px-3 py-2 rounded-xl bg-[#FDF0F5] text-[#BE185D] text-xs font-semibold cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
                {coStatusMsg && <p className="text-xs font-semibold text-[#0284C7]">{coStatusMsg}</p>}
              </form>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                {coadmins.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-2 text-xs p-2.5 rounded-xl bg-[#F7FBFE] border border-[#DCEEF9]"
                  >
                    <div>
                      <strong>{c.displayName}</strong> ({c.username}) · {c.role}
                    </div>
                    {c.username !== 'admin' && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleCoAdmin(c.username)}
                          className="px-2.5 py-1 rounded-lg bg-[#E8F4FC] text-[#0284C7] font-semibold cursor-pointer"
                        >
                          {c.active ? 'Aktif (Nyahaktif)' : 'Tidak Aktif (Aktifkan)'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCoAdmin(c.username)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FDF0F5] text-[#BE185D] font-semibold cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-6">
            <div className="bg-white rounded-3xl border border-[#CBE6F7] p-6 space-y-3">
              <div className="flex items-center gap-2 font-editorial text-xl font-bold text-[#1E293B]">
                <Bell className="w-5 h-5 text-[#0284C7]" />
                <span>Kawalan Notifikasi Hari Jadi Automatik</span>
              </div>
              <div className="flex flex-wrap gap-4 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={notifications.emailEnabled}
                    onChange={(e) => {
                      onUpdateNotifications({
                        ...notifications,
                        emailEnabled: e.target.checked,
                      });
                      onNotify('Tetapan e-mel harian dikemas kini.');
                    }}
                  />
                  <span>Trigger E-mel Harian</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={notifications.whatsappEnabled}
                    onChange={(e) => {
                      onUpdateNotifications({
                        ...notifications,
                        whatsappEnabled: e.target.checked,
                      });
                      onNotify('Tetapan WhatsApp dikemas kini.');
                    }}
                  />
                  <span>Butang Ucapan WhatsApp</span>
                </label>
              </div>
              <textarea
                rows={2}
                value={notifications.greetingTemplate}
                onChange={(e) =>
                  onUpdateNotifications({
                    ...notifications,
                    greetingTemplate: e.target.value,
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs"
              />
              <button
                type="button"
                disabled={testingEmail}
                onClick={async () => {
                  if (!adminToken) return;
                  setTestingEmail(true);
                  setTestEmailStatus('Menghantar e-mel ujian ke pelayan...');
                  try {
                    const resp = await fetch('/api/admin/test-birthday-email', {
                      method: 'POST',
                      headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${adminToken}`,
                      },
                      body: JSON.stringify({ targetEmail: notifications.adminEmail }),
                    });
                    const data = await resp.json().catch(() => ({}));
                    if (resp.ok && data.ok) {
                      const msg =
                        data.message ||
                        `E-mel ujian berjaya dihantar ke ${notifications.adminEmail}.`;
                      setTestEmailStatus(msg);
                      onAddAuditLog('Ujian E-mel', msg);
                      onNotify(msg);
                    } else {
                      const err =
                        data.error ||
                        'Pelayan tidak dapat menghantar e-mel. Sila semak RESEND_API_KEY atau gunakan versi Google Apps Script.';
                      setTestEmailStatus(err);
                      onNotify(err, 'error');
                    }
                  } catch {
                    const err = 'Ralat sambungan pelayan semasa menghantar e-mel ujian.';
                    setTestEmailStatus(err);
                    onNotify(err, 'error');
                  } finally {
                    setTestingEmail(false);
                  }
                }}
                className="px-4 py-2 rounded-xl bg-[#E8F4FC] text-[#0284C7] text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {testingEmail ? 'Menghantar E-mel...' : 'Uji Hantar E-mel ke Admin'}
              </button>
              {testEmailStatus && (
                <p
                  className={`text-xs font-medium ${
                    testEmailStatus.toLowerCase().includes('berjaya')
                      ? 'text-[#15803D]'
                      : 'text-[#BE185D]'
                  }`}
                >
                  {testEmailStatus}
                </p>
              )}
            </div>

            <div className="bg-white rounded-3xl border border-[#CBE6F7] p-6 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-editorial text-xl font-bold text-[#1E293B]">
                  <Activity className="w-5 h-5 text-[#15803D]" />
                  <span>Log Audit Aktiviti Admin ({auditLogs.length})</span>
                </div>
                {auditLogs.length > 0 && (
                  <button
                    type="button"
                    onClick={() => triggerConfirmClear('clearLogs', onClearAuditLogs)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FDF0F5] text-[#BE185D] text-xs font-semibold cursor-pointer"
                  >
                    <Eraser className="w-3.5 h-3.5" />
                    <span>
                      {confirmClearKey === 'clearLogs' ? 'Sahkan Clear Log?' : 'Clear Log'}
                    </span>
                  </button>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {auditLogs.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">Tiada log aktiviti.</p>
                ) : (
                  auditLogs.map((log) => (
                    <div key={log.id} className="py-2.5 flex items-start justify-between gap-2 text-xs">
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <strong className="text-[#1E293B]">
                            {log.action} · {log.actor} ({log.role})
                          </strong>
                          <span className="text-slate-400 tabular-nums">{log.timestamp}</span>
                        </div>
                        <p className="text-slate-600">{log.detail}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteAuditLog(log.id)}
                        className="text-[#BE185D] hover:underline shrink-0 cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 7. Sistem GAS, Backup & Clear Semua Data Keluarga */}
      {subTab === 'sistem' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-3xl border border-[#CBE6F7] p-6 space-y-4">
            <div className="flex items-center gap-2 font-editorial text-xl font-bold text-[#1E293B]">
              <HardDrive className="w-5 h-5 text-[#15803D]" />
              <span>Backup &amp; Eksport Google Apps Script</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Muat turun salinan sandaran penuh (JSON) atau buka kod Google Apps Script lengkap untuk dipasang pada Google Drive &amp; Sheets anda.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  onBackupDownload();
                  onAddAuditLog('Backup Data', 'Salinan sandaran penuh dimuat turun.');
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#15803D] text-white text-xs font-semibold cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Muat Turun Backup Penuh</span>
              </button>
              <button
                type="button"
                onClick={onOpenGasModal}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0284C7] text-white text-xs font-semibold cursor-pointer"
              >
                <Code2 className="w-4 h-4" />
                <span>Buka Kod Google Apps Script</span>
              </button>
              {googleSheetUrl.trim() && (
                <a
                  href={googleSheetUrl.trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#ECF8EE] border border-[#15803D]/30 text-[#15803D] text-xs font-semibold hover:bg-[#DCF4E1] transition"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Buka Google Sheet di Google Drive</span>
                </a>
              )}
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-[#CBE6F7] p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-editorial text-xl font-bold text-[#1E293B]">
                Cek Kesihatan Tautan Gambar
              </h2>
              {linkResults.length > 0 && (
                <button
                  type="button"
                  onClick={() => setLinkResults([])}
                  className="px-2.5 py-1 rounded-lg bg-[#FDF0F5] text-[#BE185D] text-xs font-semibold cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            <p className="text-xs text-slate-600">
              Mengesan tautan gambar halaman utama atau Google Drive yang rosak sebelum menjejaskan paparan.
            </p>
            <button
              type="button"
              onClick={handleCheckLinksHealth}
              disabled={checkingLinks}
              className="px-4 py-2.5 rounded-xl bg-[#E8F4FC] text-[#0284C7] text-xs font-semibold cursor-pointer"
            >
              {checkingLinks ? 'Menyemak Tautan...' : 'Jalankan Semakan Tautan'}
            </button>
            {linkResults.length > 0 && (
              <div className="space-y-2 pt-2">
                {linkResults.map((r, i) => (
                  <div
                    key={i}
                    className="p-2.5 rounded-xl bg-[#F7FBFE] border border-[#CBE6F7] flex items-center justify-between gap-3 text-xs"
                  >
                    <span className="truncate font-code text-[11px] text-slate-600">{r.url}</span>
                    <span className={`font-semibold shrink-0 ${r.ok ? 'text-[#15803D]' : 'text-red-600'}`}>
                      {r.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Reset All Portal (Password-Protected & Amaran Keras) */}
          <div className="md:col-span-2 bg-white rounded-3xl border-2 border-[#F43F5E]/40 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#BE185D] uppercase tracking-wide">
                <AlertTriangle className="w-4 h-4" />
                <span>Zon Bahaya · Reset All Portal</span>
              </div>
              <h2 className="font-editorial text-xl font-bold text-[#BE185D]">
                {t(lang, 'resetAllBtn')}
              </h2>
              <p className="text-xs text-slate-600">
                Mengosongkan keseluruhan portal (semua ahli, keluarga besar, ketua keluarga, acara, RSVP, memoir, tabung &amp; ucapan) menjadi kosong sepenuhnya. Memerlukan kata laluan Admin.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setResetAllPw('');
                setResetAllErr('');
                setShowResetAllModal(true);
              }}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#BE185D] text-white text-xs font-bold hover:bg-[#9D174D] transition cursor-pointer shrink-0 shadow-sm"
            >
              <AlertTriangle className="w-4 h-4" />
              <span>{t(lang, 'resetAllBtn')}</span>
            </button>
          </div>
        </div>
      )}

      {/* Modal Amaran Keras & Pengesahan Password Reset All */}
      {showResetAllModal && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t(lang, 'resetAllWarningTitle')}
          onClick={() => !resetAllLoading && setShowResetAllModal(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!adminToken || !resetAllPw) return;
              setResetAllErr('');
              setResetAllLoading(true);
              try {
                const resp = await fetch('/api/admin/verify-password', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${adminToken}`,
                  },
                  body: JSON.stringify({ password: resetAllPw }),
                });
                const data = await resp.json().catch(() => ({}));
                if (!resp.ok || !data.ok) {
                  setResetAllErr(data.error || 'Kata laluan Admin tidak sah.');
                  onNotify(data.error || 'Kata laluan Admin salah — Reset All dibatalkan.', 'error');
                  setResetAllLoading(false);
                  return;
                }
                onClearAllData();
                setShowResetAllModal(false);
                setResetAllPw('');
                onAddAuditLog('Reset All Portal', 'Keseluruhan data portal dikosongkan selepas pengesahan kata laluan Admin.');
              } catch {
                setResetAllErr('Gagal mengesahkan kata laluan dengan pelayan.');
              } finally {
                setResetAllLoading(false);
              }
            }}
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border-2 border-[#BE185D] space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 text-[#BE185D]">
                <div className="w-10 h-10 rounded-2xl bg-[#FDF0F5] flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-editorial text-lg font-bold">
                    {t(lang, 'resetAllWarningTitle')}
                  </h3>
                  <p className="text-[11px] font-semibold text-slate-500">
                    Tindakan ini tidak boleh dibatalkan
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={resetAllLoading}
                onClick={() => setShowResetAllModal(false)}
                className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#FDF0F5] border border-[#F9C6DC] text-xs text-[#9D174D] space-y-1.5 leading-relaxed">
              <p className="font-bold">AMARAN: Semua rekod portal akan dipadamkan!</p>
              <p>
                Direktori ahli, keluarga besar, carta salasilah, ketua keluarga, acara, RSVP, memoir, rekod tabung dan ucapan akan menjadi <strong>kosong sepenuhnya</strong>. Sila muat turun Backup Penuh terlebih dahulu jika perlu.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Masukkan Kata Laluan Admin untuk Sahkan
              </label>
              <input
                type="password"
                required
                value={resetAllPw}
                onChange={(e) => setResetAllPw(e.target.value)}
                placeholder="Kata laluan Admin"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-sm"
              />
              {resetAllErr && (
                <p className="text-xs font-semibold text-[#BE185D] mt-1">{resetAllErr}</p>
              )}
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                disabled={resetAllLoading}
                onClick={() => setShowResetAllModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-[#CBE6F7] text-xs font-semibold text-slate-600 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={resetAllLoading}
                className="flex-1 py-2.5 rounded-xl bg-[#BE185D] text-white text-xs font-bold hover:bg-[#9D174D] cursor-pointer disabled:opacity-60"
              >
                {resetAllLoading ? 'Mengesahkan...' : 'Sahkan Reset All'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Lightbox Pratonton Gambar Acara & Resit Tabung */}
      {previewMedia && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewMedia(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-xl w-full p-4 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-editorial font-bold text-lg text-[#1E293B] truncate">
                {previewMedia.title}
              </h3>
              <button
                type="button"
                onClick={() => setPreviewMedia(null)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>{t(lang, 'close')}</span>
              </button>
            </div>
            <img
              src={previewMedia.url}
              alt={previewMedia.title}
              referrerPolicy="no-referrer"
              className="w-full max-h-[70vh] object-contain rounded-2xl bg-slate-50"
            />
          </div>
        </div>
      )}
    </section>
  );
}
