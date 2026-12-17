/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from 'react';
import {
  AlertCircle,
  Cake,
  Calendar,
  Check,
  ChevronRight,
  Code2,
  Copy,
  Eraser,
  Heart,
  Image as ImageIcon,
  Laptop,
  Leaf,
  MapPin,
  MessageCircle,
  Palmtree,
  Smartphone,
  Star,
  X,
} from 'lucide-react';
import {
  applyPendingUpdatesTemporaryOverlay,
  collectDatabaseMemberNames,
  compareMembersOldestFirst,
  createInitialFamilyUnits,
  createInitialMembers,
  deduplicateMembersForBirthday,
  DEFAULT_ADMIN_TAB_LABELS,
  DEFAULT_LANDING_CONFIG,
  DEFAULT_MEMOIR_TABS,
  DEFAULT_NOTIFICATIONS,
  DEFAULT_TAB_LABELS,
  DEFAULT_TABUNG_CATEGORIES,
  FONT_TEMPLATES,
  FOUNDERS,
  generateDummyFamilyDataset,
  getPortalDisplayName,
  getSignedBirthdayDiffDays,
  INITIAL_AUDIT_LOGS,
  INITIAL_BANNERS,
  INITIAL_GUESTBOOK,
  INITIAL_MEMOIRS,
  INITIAL_PENDING_UPDATES,
  INITIAL_RSVPS,
  INITIAL_TABUNG,
  mergeSyncedMembersIntoPortal,
  normalizeFoundersOrder,
  normalizeParentKey,
  parseSiblingOrderNumber,
  resequenceSiblingOrders,
  sortGenerationByOldestAge,
  syncFamilyUnitsFromMembersPure,
  THEME_TEMPLATES,
  type AuditLogEntry,
  type FamilyMember,
  type FamilyUnit,
  type FamilyUnitChild,
  type Founder,
  type GenerationLevel,
  type GuestbookEntry,
  type HeroBlockId,
  type LandingConfig,
  type MemberFamilyPayload,
  type MemoirEntry,
  type NotificationSettings,
  type PageTabLabels,
  type PendingMemberUpdate,
  type RsvpEntry,
  type ScheduledBanner,
  type TabungTransaction,
} from './data/familyData';
import { GasCodeModal } from './components/GasCodeModal';
import { FamilyTreeView } from './components/FamilyTreeView';
import { DirectoryView } from './components/DirectoryBirthdayView';
import { BirthdayView } from './components/BirthdayView';
import { EventsTabungView, MemoirGalleryView } from './components/MemoirEventsView';
import { AdminConsoleView, type AdminUser } from './components/AdminConsoleView';
import { ImageZoomModal } from './components/ImageZoomModal';
import type { FamilyImportRow } from './utils/flowchartExport';
import { formatGenerationLabel, t, type AppLang } from './utils/i18n';

type PageTab = keyof PageTabLabels;

const STORAGE_KEYS = {
  founders: 'pk_v3_founders',
  familyUnits: 'pk_v3_family_units',
  members: 'pk_v3_members',
  landing: 'pk_v3_landing',
  presets: 'pk_v3_presets',
  banners: 'pk_v3_banners',
  memoirs: 'pk_v3_memoirs',
  pending: 'pk_v3_pending',
  rsvps: 'pk_v3_rsvps',
  tabung: 'pk_v3_tabung',
  guestbook: 'pk_v3_guestbook',
  audit: 'pk_v3_audit',
  notifications: 'pk_v3_notifications',
  lang: 'pk_v3_lang',
};

function loadSaved<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    // ignore storage read errors
  }
  return fallback;
}

function loadSavedLanding(): LandingConfig {
  const saved = loadSaved<Partial<LandingConfig>>(STORAGE_KEYS.landing, {});
  const rawOrder: HeroBlockId[] =
    Array.isArray(saved.blockOrder) && saved.blockOrder.length > 0
      ? saved.blockOrder
      : DEFAULT_LANDING_CONFIG.blockOrder;
  let normalizedOrder: HeroBlockId[] = rawOrder.includes('generations')
    ? [...rawOrder]
    : ['hero', 'generations', ...rawOrder.filter((b) => b !== 'hero')];
  if (!normalizedOrder.includes('birthdays')) {
    const heroIdx = normalizedOrder.indexOf('hero');
    normalizedOrder.splice(heroIdx >= 0 ? heroIdx + 1 : 0, 0, 'birthdays');
  }

  return {
    ...DEFAULT_LANDING_CONFIG,
    ...saved,
    logoUrl: saved.logoUrl || '',
    classicCouplePhoto: saved.classicCouplePhoto || DEFAULT_LANDING_CONFIG.classicCouplePhoto,
    blockOrder: normalizedOrder,
    colorTheme:
      saved.colorTheme && THEME_TEMPLATES[saved.colorTheme]
        ? saved.colorTheme
        : DEFAULT_LANDING_CONFIG.colorTheme,
    customColors: {
      ...DEFAULT_LANDING_CONFIG.customColors,
      ...(saved.customColors || {}),
    },
    fontStyle:
      saved.fontStyle && FONT_TEMPLATES[saved.fontStyle]
        ? saved.fontStyle
        : DEFAULT_LANDING_CONFIG.fontStyle,
    containerWidth:
      saved.containerWidth === 'compact' ||
      saved.containerWidth === 'standard' ||
      saved.containerWidth === 'wide'
        ? saved.containerWidth
        : DEFAULT_LANDING_CONFIG.containerWidth,
    heroAlign:
      saved.heroAlign === 'split-left' ||
      saved.heroAlign === 'split-right' ||
      saved.heroAlign === 'centered'
        ? saved.heroAlign
        : DEFAULT_LANDING_CONFIG.heroAlign,
    tabLabels: {
      ...DEFAULT_TAB_LABELS,
      ...(saved.tabLabels || {}),
    },
    adminTabLabels: {
      ...DEFAULT_ADMIN_TAB_LABELS,
      ...(saved.adminTabLabels || {}),
    },
    heroPhotos:
      Array.isArray(saved.heroPhotos) && saved.heroPhotos.length === 3
        ? saved.heroPhotos
        : DEFAULT_LANDING_CONFIG.heroPhotos,
    editingLocks: {
      ...DEFAULT_LANDING_CONFIG.editingLocks,
      ...(saved.editingLocks || {}),
    },
    allowThirdGenAddFamily:
      saved.allowThirdGenAddFamily !== undefined
        ? Boolean(saved.allowThirdGenAddFamily)
        : DEFAULT_LANDING_CONFIG.allowThirdGenAddFamily,
    memoirTabs:
      Array.isArray(saved.memoirTabs) && saved.memoirTabs.length > 0
        ? saved.memoirTabs
        : DEFAULT_MEMOIR_TABS,
    tabungCategories:
      Array.isArray(saved.tabungCategories) && saved.tabungCategories.length > 0
        ? saved.tabungCategories
        : DEFAULT_TABUNG_CATEGORIES,
    googleSheetUrl: saved.googleSheetUrl || '',
  };
}

export default function App() {
  const [initialResetToken, setInitialResetToken] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    return params.get('resetToken');
  });

  const [activeTab, setActiveTab] = useState<PageTab>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('resetToken')) return 'admin';
    }
    return 'utama';
  });
  const [showGasModal, setShowGasModal] = useState(false);
  const [showHomeTutorial, setShowHomeTutorial] = useState(false);
  const [zoomPreview, setZoomPreview] = useState<{ src: string; title?: string } | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const openZoom = (src: string, title?: string) => {
    if (!src) return;
    setZoomPreview({ src, title });
  };
  const [toast, setToast] = useState<{
    id: number;
    message: string;
    type: 'success' | 'error';
  } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ id: Date.now(), message, type });
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const [lang, setLang] = useState<AppLang>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.lang);
      return saved === 'en' ? 'en' : 'ms';
    } catch {
      return 'ms';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.lang, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  // Admin Bearer token kept strictly in React memory (never localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [directoryPinUnlocked, setDirectoryPinUnlocked] = useState(false);

  // Core App Data
  const [founders, setFounders] = useState<Founder[]>(() =>
    normalizeFoundersOrder(loadSaved(STORAGE_KEYS.founders, FOUNDERS))
  );
  const [members, setMembers] = useState<FamilyMember[]>(() =>
    loadSaved(STORAGE_KEYS.members, createInitialMembers())
  );
  const [familyUnits, setFamilyUnits] = useState<FamilyUnit[]>(() => {
    const saved = loadSaved<FamilyUnit[] | null>(STORAGE_KEYS.familyUnits, null);
    if (saved && Array.isArray(saved)) return saved;
    const initMembers = loadSaved(STORAGE_KEYS.members, createInitialMembers());
    return createInitialFamilyUnits(initMembers);
  });
  const [landingConfig, setLandingConfig] = useState<LandingConfig>(() => loadSavedLanding());
  const [previousLanding, setPreviousLanding] = useState<LandingConfig | null>(null);
  const [layoutPresets, setLayoutPresets] = useState<Record<'normal' | 'perayaan', LandingConfig>>(
    () =>
      loadSaved(STORAGE_KEYS.presets, {
        normal: DEFAULT_LANDING_CONFIG,
        perayaan: {
          ...DEFAULT_LANDING_CONFIG,
          presetMode: 'perayaan',
          blockOrder: ['hero', 'announcements', 'birthdays', 'generations', 'memoirs', 'guestbook'],
        },
      })
  );
  const [banners, setBanners] = useState<ScheduledBanner[]>(() =>
    loadSaved(STORAGE_KEYS.banners, INITIAL_BANNERS)
  );
  const [memoirs, setMemoirs] = useState<MemoirEntry[]>(() =>
    loadSaved(STORAGE_KEYS.memoirs, INITIAL_MEMOIRS)
  );
  const [pendingUpdates, setPendingUpdates] = useState<PendingMemberUpdate[]>(() =>
    loadSaved(STORAGE_KEYS.pending, INITIAL_PENDING_UPDATES)
  );
  const [rsvps, setRsvps] = useState<RsvpEntry[]>(() =>
    loadSaved(STORAGE_KEYS.rsvps, INITIAL_RSVPS)
  );
  const [tabung, setTabung] = useState<TabungTransaction[]>(() =>
    loadSaved(STORAGE_KEYS.tabung, INITIAL_TABUNG)
  );
  const [guestbook, setGuestbook] = useState<GuestbookEntry[]>(() =>
    loadSaved(STORAGE_KEYS.guestbook, INITIAL_GUESTBOOK)
  );
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() =>
    loadSaved(STORAGE_KEYS.audit, INITIAL_AUDIT_LOGS)
  );
  const [notifications, setNotifications] = useState<NotificationSettings>(() =>
    loadSaved(STORAGE_KEYS.notifications, DEFAULT_NOTIFICATIONS)
  );

  // Home guestbook quick input
  const [gbAuthor, setGbAuthor] = useState('');
  const [gbMessage, setGbMessage] = useState('');

  const portalTitle = getPortalDisplayName(landingConfig.familyTitle);

  useEffect(() => {
    document.title = portalTitle;
  }, [portalTitle]);

  // Clean up any legacy storage keys once on mount
  useEffect(() => {
    try {
      [
        'hds_v2_founders',
        'hds_v2_family_units',
        'hds_v2_members',
        'hds_v2_landing',
        'hds_v2_presets',
        'hds_v2_banners',
        'hds_v2_memoirs',
        'hds_v2_pending',
        'hds_v2_rsvps',
        'hds_v2_tabung',
        'hds_v2_guestbook',
        'hds_v2_audit',
        'hds_v2_notifications',
      ].forEach((k) => localStorage.removeItem(k));
    } catch {
      // ignore storage cleanup errors
    }
  }, []);

  // Persist domain records cleanly
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.founders, JSON.stringify(founders));
      localStorage.setItem(STORAGE_KEYS.familyUnits, JSON.stringify(familyUnits));
      localStorage.setItem(STORAGE_KEYS.members, JSON.stringify(members));
      localStorage.setItem(STORAGE_KEYS.landing, JSON.stringify(landingConfig));
      localStorage.setItem(STORAGE_KEYS.presets, JSON.stringify(layoutPresets));
      localStorage.setItem(STORAGE_KEYS.banners, JSON.stringify(banners));
      localStorage.setItem(STORAGE_KEYS.memoirs, JSON.stringify(memoirs));
      localStorage.setItem(STORAGE_KEYS.pending, JSON.stringify(pendingUpdates));
      localStorage.setItem(STORAGE_KEYS.rsvps, JSON.stringify(rsvps));
      localStorage.setItem(STORAGE_KEYS.tabung, JSON.stringify(tabung));
      localStorage.setItem(STORAGE_KEYS.guestbook, JSON.stringify(guestbook));
      localStorage.setItem(STORAGE_KEYS.audit, JSON.stringify(auditLogs));
      localStorage.setItem(STORAGE_KEYS.notifications, JSON.stringify(notifications));
    } catch {
      // ignore quota errors
    }
  }, [
    founders,
    familyUnits,
    members,
    landingConfig,
    layoutPresets,
    banners,
    memoirs,
    pendingUpdates,
    rsvps,
    tabung,
    guestbook,
    auditLogs,
    notifications,
  ]);

  const handleClearUrlResetToken = () => {
    setInitialResetToken(null);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('resetToken');
      window.history.replaceState({}, '', url.toString());
    }
  };

  const addAuditLog = (action: string, detail: string) => {
    const now = new Date();
    const ts = `${now.toLocaleDateString('en-GB')} ${now.toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
    })}`;
    setAuditLogs((prev) => [
      {
        id: `log-${Date.now()}`,
        timestamp: ts,
        actor: adminUser?.displayName || 'Admin Utama',
        role: adminUser?.role || 'Super Admin',
        action,
        detail,
      },
      ...prev,
    ]);
  };

  // Temporary live preview projection of Pending updates (visible immediately until Admin approves/rejects)
  const pendingProjection = useMemo(
    () => applyPendingUpdatesTemporaryOverlay(founders, members, familyUnits, pendingUpdates),
    [founders, members, familyUnits, pendingUpdates]
  );
  const effectiveMembers = pendingProjection.members;
  const effectiveFamilyUnits = pendingProjection.familyUnits;
  const effectivePendingIds = pendingProjection.pendingIds;

  // Generation statistics dynamically synchronized across members, familyUnits & founders
  const stats = useMemo(() => {
    const byGen: Record<GenerationLevel, { hidup: number; pergi: number; total: number }> = {
      '1st Gen': { hidup: 0, pergi: 0, total: 0 },
      '2nd Gen': { hidup: 0, pergi: 0, total: 0 },
      '3rd Gen': { hidup: 0, pergi: 0, total: 0 },
    };
    let totalHidup = 0;
    let totalPergi = 0;
    founders.forEach((f) => {
      if (!f.name.trim()) return;
      if (f.passedDate.trim()) totalPergi += 1;
      else totalHidup += 1;
    });

    const countedKeys = new Set<string>();
    const addPersonCount = (
      gen: GenerationLevel,
      name: string,
      passedDate?: string,
      status?: 'Hidup' | 'Telah Pergi'
    ) => {
      const cleanName = (name || '').trim();
      if (!cleanName || cleanName === '-') return;
      const key = `${gen}|${cleanName.toLowerCase()}`;
      if (countedKeys.has(key)) return;
      countedKeys.add(key);
      const isDeparted = Boolean((passedDate || '').trim()) || status === 'Telah Pergi';
      byGen[gen].total += 1;
      if (isDeparted) {
        byGen[gen].pergi += 1;
        totalPergi += 1;
      } else {
        byGen[gen].hidup += 1;
        totalHidup += 1;
      }
    };

    effectiveMembers.forEach((m) => addPersonCount(m.generation, m.name, m.passedDate, m.status));
    effectiveFamilyUnits.forEach((u) => {
      const primaryName =
        u.directChildRole === 'wife'
          ? u.wifeName || u.husbandName
          : u.husbandName || u.wifeName;
      const primaryPassed =
        u.directChildRole === 'wife' ? u.wifePassedDate : u.husbandPassedDate;
      if (primaryName) addPersonCount(u.generation, primaryName, primaryPassed);
      (u.children || []).forEach((c) => addPersonCount(c.generation, c.name, c.passedDate, c.status));
    });

    const totalAll = totalHidup + totalPergi;
    return { byGen, totalHidup, totalPergi, totalAll };
  }, [effectiveMembers, effectiveFamilyUnits, founders]);

  const databaseMemberNames = useMemo(
    () => collectDatabaseMemberNames(founders, effectiveMembers, effectiveFamilyUnits),
    [founders, effectiveMembers, effectiveFamilyUnits]
  );

  const upcomingBirthdays = useMemo(() => {
    return deduplicateMembersForBirthday(effectiveMembers.filter((m) => m.status === 'Hidup'))
      .map((m) => {
        const signedDiff = getSignedBirthdayDiffDays(m.birthDate);
        if (signedDiff === null) return null;
        const parts = (m.birthDate || '').split('/');
        const day = Number(parts[0]);
        const month = Number(parts[1]);
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        let nextBday = new Date(today.getFullYear(), month - 1, day);
        if (nextBday.getTime() < today.getTime()) {
          nextBday = new Date(today.getFullYear() + 1, month - 1, day);
        }
        const daysUntil = Math.round(
          (nextBday.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
        );
        return { member: m, daysUntil, signedDiff };
      })
      .filter((x): x is { member: FamilyMember; daysUntil: number; signedDiff: number } => Boolean(x))
      .sort((a, b) => {
        const aInWin = a.signedDiff >= -3 && a.signedDiff <= 3 ? 0 : 1;
        const bInWin = b.signedDiff >= -3 && b.signedDiff <= 3 ? 0 : 1;
        if (aInWin !== bInWin) return aInWin - bInWin;
        if (a.daysUntil !== b.daysUntil) return a.daysUntil - b.daysUntil;
        return compareMembersOldestFirst(a.member, b.member);
      })
      .slice(0, 6);
  }, [effectiveMembers]);

  const handleClearAllFamilyData = () => {
    setFounders(FOUNDERS);
    setMembers([]);
    setFamilyUnits([]);
    setBanners([]);
    setMemoirs([]);
    setPendingUpdates([]);
    setRsvps([]);
    setTabung([]);
    setGuestbook([]);
    setAuditLogs([]);
    setLandingConfig((prev) => ({
      ...prev,
      classicCouplePhoto: '',
      heroPhotos: [
        { id: 'hero-1', url: '', caption: 'Foto Utama 1' },
        { id: 'hero-2', url: '', caption: 'Foto Utama 2' },
        { id: 'hero-3', url: '', caption: 'Foto Utama 3' },
      ],
      editingLocks: { direktori: false, birthday: false, salasilah: false },
      allowThirdGenAddFamily: true,
    }));
    showToast('Semua data keluarga telah dikosongkan dan sedia untuk digunakan.');
  };

  const commitSaveFamilyUnit = (unit: Omit<FamilyUnit, 'id'>, existingId?: string) => {
    const isWifeChild = unit.directChildRole === 'wife';
    const orderNum = unit.siblingOrder ?? parseSiblingOrderNumber(unit.branch) ?? 1;
    const primaryName = (isWifeChild ? unit.wifeName : unit.husbandName) || unit.husbandName || unit.wifeName;
    const partnerName = isWifeChild ? unit.husbandName : unit.wifeName;
    const primaryBirth = isWifeChild ? unit.wifeBirthDate : unit.husbandBirthDate;
    const primaryPassed = isWifeChild ? unit.wifePassedDate : unit.husbandPassedDate;
    const partnerBirth = isWifeChild ? unit.husbandBirthDate : unit.wifeBirthDate;
    const partnerPassed = isWifeChild ? unit.husbandPassedDate : unit.wifePassedDate;
    const primaryPhoto = isWifeChild ? unit.wifePhotoUrl : unit.husbandPhotoUrl;
    const resolvedBranch = unit.branch || `Anak ke-${orderNum}`;

    const resolvedParentId =
      unit.generation === '1st Gen' ? 'founders' : unit.parentId || 'founders';

    if (existingId) {
      setFamilyUnits((prev) =>
        prev.map((u) =>
          u.id === existingId
            ? {
                ...unit,
                id: existingId,
                parentId: resolvedParentId,
                siblingOrder: orderNum,
                customHierarchyNo: unit.customHierarchyNo || undefined,
                branch: resolvedBranch,
              }
            : u
        )
      );
      setMembers((prev) => {
        let matchedHeadId = existingId.startsWith('fam-') ? existingId.slice(4) : `head-${Date.now()}`;
        let matchedHead = false;
        const mapped = prev.map((m) => {
          const matchedChild = unit.children.find((c) => c.id === m.id);
          if (matchedChild) {
            return {
              ...m,
              name: matchedChild.name,
              generation: matchedChild.generation,
              status: matchedChild.passedDate ? ('Telah Pergi' as const) : matchedChild.status,
              maritalStatus: matchedChild.maritalStatus ?? m.maritalStatus,
              birthDate: matchedChild.birthDate || m.birthDate,
              passedDate: matchedChild.passedDate ?? m.passedDate,
              siblingOrder: matchedChild.siblingOrder ?? m.siblingOrder,
              location: matchedChild.location || unit.location || m.location,
              phone: matchedChild.phone ?? m.phone,
              photoUrl: matchedChild.photoUrl ?? m.photoUrl,
            };
          }
          if (
            `fam-${m.id}` === existingId ||
            (m.generation === unit.generation &&
              (m.name.trim().toLowerCase() === unit.husbandName.trim().toLowerCase() ||
                m.name.trim().toLowerCase() === unit.wifeName.trim().toLowerCase()))
          ) {
            matchedHead = true;
            matchedHeadId = m.id;
            return {
              ...m,
              name: primaryName || m.name,
              generation: unit.generation,
              status: primaryPassed ? ('Telah Pergi' as const) : ('Hidup' as const),
              maritalStatus: (partnerName && partnerName !== '-' ? 'Berkahwin' : m.maritalStatus || 'Bujang') as 'Berkahwin' | 'Bujang',
              birthDate: primaryBirth || m.birthDate,
              passedDate: primaryPassed ?? m.passedDate,
              spouse: partnerName || m.spouse,
              spouseBirthDate: partnerBirth ?? m.spouseBirthDate,
              spousePassedDate: partnerPassed ?? m.spousePassedDate,
              parentId: resolvedParentId,
              siblingOrder: orderNum,
              customHierarchyNo:
                unit.customHierarchyNo !== undefined ? unit.customHierarchyNo : m.customHierarchyNo,
              branch: resolvedBranch,
              location: unit.location || m.location,
              phone: unit.phone ?? m.phone,
              photoUrl: primaryPhoto ?? m.photoUrl,
            };
          }
          return m;
        });

        const existingIds = new Set(mapped.map((m) => m.id));
        const missingChildren: FamilyMember[] = unit.children
          .filter((c) => !existingIds.has(c.id))
          .map((c, idx) => ({
            id: c.id || `child-${Date.now()}-${idx}`,
            name: c.name,
            generation: c.generation,
            status: c.passedDate ? ('Telah Pergi' as const) : c.status,
            maritalStatus: c.maritalStatus || 'Bujang',
            birthDate: c.birthDate || '01/01/2010',
            passedDate: c.passedDate || undefined,
            siblingOrder: c.siblingOrder ?? idx + 1,
            parentId: matchedHeadId,
            branch: resolvedBranch,
            location: c.location || unit.location,
            phone: c.phone,
            photoUrl: c.photoUrl,
          }));

        if (!matchedHead && primaryName.trim()) {
          mapped.unshift({
            id: matchedHeadId,
            name: primaryName,
            generation: unit.generation,
            status: primaryPassed ? 'Telah Pergi' : 'Hidup',
            maritalStatus: partnerName && partnerName !== '-' ? 'Berkahwin' : 'Bujang',
            birthDate: primaryBirth || '01/01/1980',
            passedDate: primaryPassed || undefined,
            spouse: partnerName || undefined,
            spouseBirthDate: partnerBirth || undefined,
            spousePassedDate: partnerPassed || undefined,
            siblingOrder: orderNum,
            customHierarchyNo: unit.customHierarchyNo || undefined,
            parentId: resolvedParentId,
            branch: resolvedBranch,
            location: unit.location,
            phone: unit.phone,
            photoUrl: primaryPhoto,
          });
        }
        return [...missingChildren, ...mapped];
      });
    } else {
      const stamp = Date.now();
      const newUnitId = `fam-${stamp}`;
      setFamilyUnits((prev) => [
        {
          ...unit,
          id: newUnitId,
          parentId: resolvedParentId,
          siblingOrder: orderNum,
          customHierarchyNo: unit.customHierarchyNo || undefined,
          branch: resolvedBranch,
        },
        ...prev,
      ]);
      setMembers((prev) => {
        const pNameLower = primaryName.trim().toLowerCase();
        const existingPrimary = prev.find(
          (m) =>
            m.name.trim().toLowerCase() === pNameLower &&
            (!primaryBirth || !m.birthDate || m.birthDate === primaryBirth)
        );
        const headId = existingPrimary?.id || `head-${stamp}`;
        const updatedPrev = existingPrimary
          ? prev.map((m) =>
              m.id === existingPrimary.id
                ? {
                    ...m,
                    generation: unit.generation,
                    status: primaryPassed ? ('Telah Pergi' as const) : m.status,
                    maritalStatus: (partnerName && partnerName !== '-' ? 'Berkahwin' : m.maritalStatus || 'Bujang') as 'Berkahwin' | 'Bujang',
                    birthDate: primaryBirth || m.birthDate,
                    passedDate: primaryPassed || m.passedDate,
                    spouse: partnerName || m.spouse,
                    spouseBirthDate: partnerBirth || m.spouseBirthDate,
                    spousePassedDate: partnerPassed || m.spousePassedDate,
                    siblingOrder: orderNum,
                    customHierarchyNo: unit.customHierarchyNo || m.customHierarchyNo,
                    parentId: resolvedParentId,
                    branch: resolvedBranch,
                    location: unit.location || m.location,
                    phone: unit.phone || m.phone,
                    photoUrl: primaryPhoto || m.photoUrl,
                  }
                : m
            )
          : [
              {
                id: headId,
                name: primaryName,
                generation: unit.generation,
                status: primaryPassed ? ('Telah Pergi' as const) : ('Hidup' as const),
                maritalStatus: (partnerName && partnerName !== '-' ? 'Berkahwin' : 'Bujang') as 'Berkahwin' | 'Bujang',
                birthDate: primaryBirth || '01/01/1980',
                passedDate: primaryPassed || undefined,
                spouse: partnerName || undefined,
                spouseBirthDate: partnerBirth || undefined,
                spousePassedDate: partnerPassed || undefined,
                siblingOrder: orderNum,
                customHierarchyNo: unit.customHierarchyNo || undefined,
                parentId: resolvedParentId,
                branch: resolvedBranch,
                location: unit.location,
                phone: unit.phone,
                photoUrl: primaryPhoto,
              },
              ...prev,
            ];

        const existingIds = new Set(updatedPrev.map((m) => m.id));
        const newChildren: FamilyMember[] = unit.children
          .filter((c) => !existingIds.has(c.id))
          .map((c, idx) => ({
            id: c.id || `child-${stamp}-${idx}`,
            name: c.name,
            generation: c.generation,
            status: c.passedDate ? ('Telah Pergi' as const) : c.status,
            maritalStatus: c.maritalStatus || 'Bujang',
            birthDate: c.birthDate || '01/01/2010',
            passedDate: c.passedDate || undefined,
            siblingOrder: c.siblingOrder ?? idx + 1,
            parentId: headId,
            branch: resolvedBranch,
            location: c.location || unit.location,
            phone: c.phone,
            photoUrl: c.photoUrl,
          }));
        return [...newChildren, ...updatedPrev];
      });
    }
  };

  const handleSaveFamilyUnit = (unit: Omit<FamilyUnit, 'id'>, existingId?: string) => {
    if (!adminToken) {
      setPendingUpdates((prev) => [
        {
          id: `req-${Date.now()}`,
          type: 'Tambah Keluarga Besar',
          memberId: existingId,
          memberName: unit.familyName,
          generation: unit.generation,
          parentId: unit.parentId,
          customHierarchyNo: unit.customHierarchyNo,
          siblingOrder: unit.siblingOrder,
          location: unit.location,
          familyUnitPayload: { unit, unitId: existingId },
          submittedBy: 'Ahli Keluarga',
          submittedAt: new Date().toLocaleDateString('en-GB'),
          status: 'Pending',
        },
        ...prev,
      ]);
      showToast(
        `Perubahan "${unit.familyName}" dipaparkan secara sementara & dihantar untuk kelulusan Admin.`
      );
      return;
    }

    commitSaveFamilyUnit(unit, existingId);
    addAuditLog('Direktori Keluarga', `${existingId ? 'Mengemas kini' : 'Menambah'} keluarga besar "${unit.familyName}".`);
    showToast(`Butiran keluarga "${unit.familyName}" berjaya disimpan.`);
  };

  const commitDeleteMember = (id: string) => {
    const target = members.find((m) => m.id === id);
    const targetLower = (target?.name || '').trim().toLowerCase();
    setMembers((prev) =>
      prev
        .filter((m) => m.id !== id)
        .map((m) => (m.parentId === id ? { ...m, parentId: 'founders' } : m))
    );
    setFamilyUnits((prev) =>
      prev
        .filter((u) => u.id !== `fam-${id}`)
        .map((u) => {
          const filteredChildren = u.children.filter((c) => c.id !== id);
          const clearHusband = targetLower && u.husbandName.trim().toLowerCase() === targetLower;
          const clearWife = targetLower && u.wifeName.trim().toLowerCase() === targetLower;
          return {
            ...u,
            husbandName: clearHusband ? '' : u.husbandName,
            wifeName: clearWife ? '' : u.wifeName,
            children: filteredChildren,
          };
        })
        .filter((u) => u.husbandName.trim() || u.wifeName.trim() || u.children.length > 0)
    );
    return target;
  };

  const handleDeleteMember = (id: string) => {
    const target = effectiveMembers.find((m) => m.id === id) || members.find((m) => m.id === id);
    if (!adminToken) {
      setPendingUpdates((prev) => [
        {
          id: `req-${Date.now()}`,
          type: 'Padam Ahli',
          memberId: id,
          deleteTargetId: id,
          memberName: target?.name || id,
          generation: target?.generation || '2nd Gen',
          submittedBy: 'Ahli Keluarga',
          submittedAt: new Date().toLocaleDateString('en-GB'),
          status: 'Pending',
        },
        ...prev,
      ]);
      showToast(
        `Permintaan padam "${target?.name || 'ahli'}" dipaparkan secara sementara & menunggu kelulusan Admin.`
      );
      return;
    }

    commitDeleteMember(id);
    addAuditLog('Padam Ahli', `Memadam rekod ahli: ${target?.name || id}.`);
    showToast(`Ahli "${target?.name || 'keluarga'}" berjaya dipadam daripada Direktori & Salasilah.`);
  };

  const handleDeleteFamilyUnit = (id: string) => {
    if (!adminToken) {
      const target = effectiveFamilyUnits.find((u) => u.id === id);
      setPendingUpdates((prev) => [
        {
          id: `req-${Date.now()}`,
          type: 'Padam Ahli',
          memberId: id,
          deleteTargetId: id,
          memberName: target?.familyName || id,
          generation: target?.generation || '1st Gen',
          submittedBy: 'Ahli Keluarga',
          submittedAt: new Date().toLocaleDateString('en-GB'),
          status: 'Pending',
        },
        ...prev,
      ]);
      showToast(`Permohonan padam "${target?.familyName || id}" dihantar untuk kelulusan Admin.`);
      return;
    }
    const target = familyUnits.find((u) => u.id === id);
    setFamilyUnits((prev) => prev.filter((u) => u.id !== id));
    setMembers((prev) =>
      prev.map((m) => (m.parentId === id ? { ...m, parentId: 'founders' } : m))
    );
    addAuditLog('Padam Keluarga', `Memadam keluarga besar "${target?.familyName || id}".`);
    showToast(`Keluarga "${target?.familyName || ''}" berjaya dipadam.`);
  };

  const handleAddMemberToFamilyUnit = (unitId: string, child: Omit<FamilyUnitChild, 'id'>) => {
    const targetUnit =
      effectiveFamilyUnits.find((u) => u.id === unitId) ||
      familyUnits.find((u) => u.id === unitId);
    const nextOrder =
      child.siblingOrder ?? (targetUnit ? targetUnit.children.length + 1 : 1);

    if (!adminToken) {
      setPendingUpdates((prev) => [
        {
          id: `req-${Date.now()}`,
          type: 'Pendaftaran Bayi Baharu',
          memberName: child.name,
          generation: child.generation,
          birthDate: child.birthDate,
          passedDate: child.passedDate,
          siblingOrder: nextOrder,
          memberStatus: child.passedDate ? 'Telah Pergi' : child.status,
          maritalStatus: child.maritalStatus,
          parentId: unitId,
          branch: targetUnit?.branch || `Anak ke-${nextOrder}`,
          location: child.location || targetUnit?.location || 'Kota Kinabalu',
          phone: child.phone,
          photoUrl: child.photoUrl,
          submittedBy: 'Ahli Keluarga',
          submittedAt: new Date().toLocaleDateString('en-GB'),
          status: 'Pending',
        },
        ...prev,
      ]);
      showToast(
        `${child.name} dipaparkan sementara dalam keluarga & menunggu kelulusan Admin.`
      );
      return;
    }

    const newChildId = `child-${Date.now()}`;
    setFamilyUnits((prev) =>
      prev.map((u) =>
        u.id === unitId
          ? {
              ...u,
              children: [...u.children, { ...child, id: newChildId, siblingOrder: nextOrder }],
            }
          : u
      )
    );
    setMembers((prev) => [
      {
        id: newChildId,
        name: child.name,
        generation: child.generation,
        status: child.passedDate ? 'Telah Pergi' : child.status,
        maritalStatus: child.maritalStatus || 'Bujang',
        birthDate: child.birthDate,
        passedDate: child.passedDate || undefined,
        siblingOrder: nextOrder,
        parentId: unitId,
        branch: targetUnit?.branch || landingConfig.familyTitle || 'Keluarga',
        location: child.location || targetUnit?.location || 'Kota Kinabalu',
        phone: child.phone,
        photoUrl: child.photoUrl,
      },
      ...prev,
    ]);
    addAuditLog(
      'Tambah Ahli Keluarga',
      `Menambah ${child.name} ke dalam ${targetUnit?.familyName || unitId}.`
    );
    showToast(`${child.name} berjaya ditambah ke dalam keluarga.`);
  };

  const applyPhotoUpdateDirect = (memberId: string, photoUrl: string) => {
    const targetMember = members.find((m) => m.id === memberId);
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, photoUrl: photoUrl || undefined } : m))
    );
    setFamilyUnits((prev) =>
      prev.map((u) => {
        const isHead =
          u.id === `fam-${memberId}` ||
          (targetMember &&
            (u.husbandName.toLowerCase() === targetMember.name.toLowerCase() ||
              u.wifeName.toLowerCase() === targetMember.name.toLowerCase()));
        const isWifeHead =
          targetMember && u.wifeName.toLowerCase() === targetMember.name.toLowerCase();
        return {
          ...u,
          husbandPhotoUrl:
            isHead && !isWifeHead ? photoUrl || undefined : u.husbandPhotoUrl,
          wifePhotoUrl: isHead && isWifeHead ? photoUrl || undefined : u.wifePhotoUrl,
          children: u.children.map((c) =>
            c.id === memberId ? { ...c, photoUrl: photoUrl || undefined } : c
          ),
        };
      })
    );
    return targetMember;
  };

  const handleUpdateMemberPhoto = (memberId: string, photoUrl: string, submittedBy?: string) => {
    const targetMember = members.find((m) => m.id === memberId);
    if (!adminToken) {
      setPendingUpdates((prev) => [
        {
          id: `req-${Date.now()}`,
          type: 'Foto Profil',
          memberId,
          memberName: targetMember?.name || 'Ahli Keluarga',
          generation: targetMember?.generation || '2nd Gen',
          photoUrl,
          submittedBy: submittedBy || 'Ahli Keluarga',
          submittedAt: new Date().toLocaleDateString('en-GB'),
          status: 'Pending',
        },
        ...prev,
      ]);
      showToast(
        `Foto profil baharu untuk ${targetMember?.name || 'ahli'} dihantar untuk kelulusan Admin.`
      );
      return;
    }
    applyPhotoUpdateDirect(memberId, photoUrl);
    addAuditLog(
      'Foto Profil Ahli',
      `Mengemas kini gambar profil bagi ${targetMember?.name || memberId}.`
    );
    showToast(`Foto profil bagi ${targetMember?.name || 'ahli'} berjaya dikemas kini.`);
  };

  const syncFamilyUnitsFromMembers = (nextMembers: FamilyMember[]) => {
    const memberById = new Map(nextMembers.map((m) => [m.id, m]));
    setFamilyUnits((prev) =>
      prev.map((u) => {
        const hLower = u.husbandName.trim().toLowerCase();
        const wLower = u.wifeName.trim().toLowerCase();
        const headMember = nextMembers.find(
          (m) =>
            u.id === `fam-${m.id}` ||
            m.name.trim().toLowerCase() === hLower ||
            m.name.trim().toLowerCase() === wLower
        );
        const unitParentNorm = normalizeParentKey(u.id);
        const directChildrenFromMembers = nextMembers.filter((m) => {
          const pk = normalizeParentKey(m.parentId);
          return (
            pk === unitParentNorm ||
            (headMember && pk === normalizeParentKey(headMember.id)) ||
            (hLower && pk === hLower) ||
            (wLower && pk === wLower)
          );
        });
        const mergedKidsMap = new Map<string, FamilyUnitChild>();
        (u.children || []).forEach((c) => {
          const matchedM = memberById.get(c.id);
          if (matchedM) {
            const pk = normalizeParentKey(matchedM.parentId);
            const stillBelongs =
              pk === unitParentNorm ||
              (headMember && pk === normalizeParentKey(headMember.id)) ||
              (hLower && pk === hLower) ||
              (wLower && pk === wLower);
            if (!stillBelongs) return;
            mergedKidsMap.set(matchedM.id, {
              ...c,
              name: matchedM.name,
              generation: matchedM.generation,
              birthDate: matchedM.birthDate,
              passedDate: matchedM.passedDate,
              siblingOrder: matchedM.siblingOrder,
              status: matchedM.passedDate ? 'Telah Pergi' : matchedM.status,
              maritalStatus: matchedM.maritalStatus ?? c.maritalStatus,
              location: matchedM.location,
              phone: matchedM.phone,
              photoUrl: matchedM.photoUrl,
            });
          } else {
            mergedKidsMap.set(c.id, c);
          }
        });
        directChildrenFromMembers.forEach((m) => {
          if (!mergedKidsMap.has(m.id)) {
            mergedKidsMap.set(m.id, {
              id: m.id,
              name: m.name,
              generation: m.generation,
              birthDate: m.birthDate,
              passedDate: m.passedDate,
              siblingOrder: m.siblingOrder,
              status: m.passedDate ? 'Telah Pergi' : m.status,
              maritalStatus: m.maritalStatus || (m.spouse ? 'Berkahwin' : 'Bujang'),
              phone: m.phone,
              location: m.location,
              photoUrl: m.photoUrl,
            });
          }
        });
        const sortedKids = Array.from(mergedKidsMap.values()).sort((a, b) => {
          const ao = typeof a.siblingOrder === 'number' && a.siblingOrder > 0 ? a.siblingOrder : 999999;
          const bo = typeof b.siblingOrder === 'number' && b.siblingOrder > 0 ? b.siblingOrder : 999999;
          if (ao !== bo) return ao - bo;
          return compareMembersOldestFirst(a, b);
        });
        return {
          ...u,
          generation: headMember ? headMember.generation : u.generation,
          siblingOrder: headMember?.siblingOrder ?? u.siblingOrder,
          branch: headMember?.branch || u.branch,
          children: sortedKids,
        };
      })
    );
  };

  const applyMemberPatchDirect = (memberId: string, patch: Partial<FamilyMember>) => {
    const existing = members.find((m) => m.id === memberId);
    const hasHierarchyChange =
      patch.siblingOrder !== undefined ||
      patch.generation !== undefined ||
      patch.parentId !== undefined;

    let computedNextMembers: FamilyMember[] = [];
    setMembers((prev) => {
      const merged = prev.map((m) => (m.id === memberId ? { ...m, ...patch } : m));
      computedNextMembers = hasHierarchyChange
        ? resequenceSiblingOrders(
            merged,
            memberId,
            patch.siblingOrder,
            patch.generation,
            patch.parentId
          )
        : merged;
      return computedNextMembers;
    });

    const oldNameLower = (existing?.name || '').trim().toLowerCase();
    const nextGen = patch.generation ?? existing?.generation;
    const nextParentNorm = normalizeParentKey(
      patch.parentId !== undefined ? patch.parentId : existing?.parentId
    );
    const parentChanged =
      patch.parentId !== undefined ||
      (patch.generation !== undefined && patch.generation !== existing?.generation);

    setFamilyUnits((prev) =>
      prev.map((u) => {
        const isHusband =
          u.id === `fam-${memberId}` || (oldNameLower && u.husbandName.trim().toLowerCase() === oldNameLower);
        const isWife = oldNameLower && u.wifeName.trim().toLowerCase() === oldNameLower;
        const unitNorm = normalizeParentKey(u.id);
        const unitHeadNames = [
          u.husbandName.trim().toLowerCase(),
          u.wifeName.trim().toLowerCase(),
        ].filter(Boolean);
        const matchingMemberHead = members.find(
          (m) =>
            u.id === `fam-${m.id}` ||
            (m.name && unitHeadNames.includes(m.name.trim().toLowerCase()))
        );
        const isNewParentUnit =
          nextParentNorm !== 'founders' &&
          (unitNorm === nextParentNorm ||
            u.id === patch.parentId ||
            (matchingMemberHead && normalizeParentKey(matchingMemberHead.id) === nextParentNorm) ||
            unitHeadNames.includes(nextParentNorm.toLowerCase()));

        let nextChildren = u.children
          .filter((c) => {
            if (!parentChanged) return true;
            const isTargetChild =
              c.id === memberId || (oldNameLower && c.name.trim().toLowerCase() === oldNameLower);
            return !isTargetChild || isNewParentUnit;
          })
          .map((c) =>
            c.id === memberId
              ? {
                  ...c,
                  name: patch.name ?? c.name,
                  generation: patch.generation ?? c.generation,
                  birthDate: patch.birthDate ?? c.birthDate,
                  passedDate: patch.passedDate !== undefined ? patch.passedDate : c.passedDate,
                  siblingOrder: patch.siblingOrder ?? c.siblingOrder,
                  status: patch.status ?? c.status,
                  maritalStatus: patch.maritalStatus ?? c.maritalStatus,
                  location: patch.location ?? c.location,
                  phone: patch.phone ?? c.phone,
                  photoUrl: patch.photoUrl ?? c.photoUrl,
                }
              : c
          );

        if (parentChanged && isNewParentUnit && existing) {
          const alreadyIn = nextChildren.some(
            (c) => c.id === memberId || (oldNameLower && c.name.trim().toLowerCase() === oldNameLower)
          );
          if (!alreadyIn) {
            nextChildren = [
              ...nextChildren,
              {
                id: memberId,
                name: patch.name ?? existing.name,
                generation: nextGen || existing.generation,
                birthDate: patch.birthDate ?? existing.birthDate,
                passedDate: patch.passedDate !== undefined ? patch.passedDate : existing.passedDate,
                siblingOrder: patch.siblingOrder ?? existing.siblingOrder,
                status: patch.status ?? existing.status,
                maritalStatus: patch.maritalStatus ?? existing.maritalStatus,
                location: patch.location ?? existing.location,
                phone: patch.phone ?? existing.phone,
                photoUrl: patch.photoUrl ?? existing.photoUrl,
              },
            ];
          }
        }

        const sortedChildren = [...nextChildren].sort((a, b) => {
          const ao = typeof a.siblingOrder === 'number' && a.siblingOrder > 0 ? a.siblingOrder : 999999;
          const bo = typeof b.siblingOrder === 'number' && b.siblingOrder > 0 ? b.siblingOrder : 999999;
          if (ao !== bo) return ao - bo;
          return compareMembersOldestFirst(a, b);
        });

        return {
          ...u,
          generation: isHusband || isWife ? nextGen || u.generation : u.generation,
          siblingOrder:
            isHusband || isWife ? (patch.siblingOrder ?? u.siblingOrder) : u.siblingOrder,
          branch:
            (isHusband || isWife) && patch.siblingOrder
              ? `Anak ke-${patch.siblingOrder}`
              : u.branch,
          husbandName: isHusband && patch.name ? patch.name : isWife && patch.spouse ? patch.spouse : u.husbandName,
          wifeName: isWife && patch.name ? patch.name : isHusband && patch.spouse ? patch.spouse : u.wifeName,
          husbandBirthDate:
            isHusband && patch.birthDate !== undefined
              ? patch.birthDate
              : isWife && patch.spouseBirthDate !== undefined
                ? patch.spouseBirthDate
                : u.husbandBirthDate,
          husbandPassedDate:
            isHusband && patch.passedDate !== undefined
              ? patch.passedDate
              : isWife && patch.spousePassedDate !== undefined
                ? patch.spousePassedDate
                : u.husbandPassedDate,
          wifeBirthDate:
            isWife && patch.birthDate !== undefined
              ? patch.birthDate
              : isHusband && patch.spouseBirthDate !== undefined
                ? patch.spouseBirthDate
                : u.wifeBirthDate,
          wifePassedDate:
            isWife && patch.passedDate !== undefined
              ? patch.passedDate
              : isHusband && patch.spousePassedDate !== undefined
                ? patch.spousePassedDate
                : u.wifePassedDate,
          children: sortedChildren,
        };
      })
    );
  };

  const handleSaveEditedMember = (
    memberId: string,
    patch: Partial<FamilyMember>,
    submittedBy?: string
  ) => {
    const existing = members.find((m) => m.id === memberId);
    if (!adminToken) {
      setPendingUpdates((prev) => [
        {
          id: `req-${Date.now()}`,
          type: 'Edit Ahli Direktori',
          memberId,
          memberName: patch.name || existing?.name || 'Ahli Keluarga',
          generation: patch.generation || existing?.generation || '2nd Gen',
          parentId: patch.parentId ?? existing?.parentId,
          customHierarchyNo: patch.customHierarchyNo ?? existing?.customHierarchyNo,
          birthDate: patch.birthDate ?? existing?.birthDate,
          passedDate: patch.passedDate !== undefined ? patch.passedDate : existing?.passedDate,
          spouse: patch.spouse !== undefined ? patch.spouse : existing?.spouse,
          spouseBirthDate:
            patch.spouseBirthDate !== undefined
              ? patch.spouseBirthDate
              : existing?.spouseBirthDate,
          spousePassedDate:
            patch.spousePassedDate !== undefined
              ? patch.spousePassedDate
              : existing?.spousePassedDate,
          siblingOrder: patch.siblingOrder ?? existing?.siblingOrder,
          memberStatus: patch.status ?? existing?.status,
          branch: patch.branch ?? existing?.branch,
          location: patch.location ?? existing?.location,
          phone: patch.phone ?? existing?.phone,
          photoUrl: patch.photoUrl ?? existing?.photoUrl,
          submittedBy: submittedBy || 'Ahli Direktori',
          submittedAt: new Date().toLocaleDateString('en-GB'),
          status: 'Pending',
        },
        ...prev,
      ]);
      showToast(
        `Perubahan maklumat "${patch.name || existing?.name || 'ahli'}" dihantar & menunggu kelulusan Admin.`
      );
      return;
    }

    applyMemberPatchDirect(memberId, patch);
    addAuditLog(
      'Edit Ahli Direktori',
      `Mengemas kini butiran ${patch.name || existing?.name || memberId}.`
    );
    showToast(`Maklumat "${patch.name || existing?.name || 'ahli'}" berjaya disimpan.`);
  };

  const handleEditBirthday = (payload: {
    memberId: string;
    memberName: string;
    generation: GenerationLevel;
    birthDate: string;
    passedDate?: string;
    status: 'Hidup' | 'Telah Pergi';
    submittedBy: string;
  }) => {
    if (!adminToken) {
      setPendingUpdates((prev) => [
        {
          id: `req-${Date.now()}`,
          type: 'Edit Birthday',
          memberId: payload.memberId,
          memberName: payload.memberName,
          generation: payload.generation,
          birthDate: payload.birthDate,
          passedDate: payload.passedDate,
          memberStatus: payload.status,
          submittedBy: payload.submittedBy || 'Ahli Keluarga',
          submittedAt: new Date().toLocaleDateString('en-GB'),
          status: 'Pending',
        },
        ...prev,
      ]);
      showToast(
        `Kemas kini tarikh lahir/kematian untuk "${payload.memberName}" dihantar untuk kelulusan Admin.`
      );
      return;
    }

    applyMemberPatchDirect(payload.memberId, {
      birthDate: payload.birthDate,
      passedDate: payload.passedDate,
      status: payload.status,
    });
    addAuditLog('Edit Birthday', `Mengemas kini tarikh bagi ${payload.memberName}.`);
    showToast(`Tarikh lahir bagi "${payload.memberName}" berjaya dikemas kini.`);
  };

  const handleRequestEditAccess = (
    section: 'direktori' | 'birthday' | 'salasilah',
    requesterName: string,
    reason: string
  ) => {
    setPendingUpdates((prev) => [
      {
        id: `req-${Date.now()}`,
        type: 'Permohonan Akses Edit',
        memberName: requesterName,
        generation: '2nd Gen',
        targetSection: section,
        notes: reason,
        submittedBy: requesterName,
        submittedAt: new Date().toLocaleDateString('en-GB'),
        status: 'Pending',
      },
      ...prev,
    ]);
    showToast(`Permohonan akses edit (${section}) telah dihantar kepada Admin.`);
  };

  const handleDeleteChildFromFamilyUnit = (unitId: string, childId: string) => {
    if (!adminToken) {
      const target = effectiveMembers.find((m) => m.id === childId);
      setPendingUpdates((prev) => [
        {
          id: `req-${Date.now()}`,
          type: 'Padam Ahli',
          memberId: childId,
          deleteTargetId: childId,
          memberName: target?.name || childId,
          generation: target?.generation || '3rd Gen',
          submittedBy: 'Ahli Keluarga',
          submittedAt: new Date().toLocaleDateString('en-GB'),
          status: 'Pending',
        },
        ...prev,
      ]);
      showToast(`Permintaan padam "${target?.name || 'ahli'}" menunggu kelulusan Admin.`);
      return;
    }
    setFamilyUnits((prev) =>
      prev.map((u) =>
        u.id === unitId
          ? { ...u, children: u.children.filter((c) => c.id !== childId) }
          : u
      )
    );
    setMembers((prev) => prev.filter((m) => m.id !== childId));
    showToast('Rekod anak berjaya dipadam daripada Direktori & Salasilah.');
  };

  const commitSaveMemberFamily = (payload: MemberFamilyPayload) => {
    const existingMember = members.find((m) => m.id === payload.memberId);
    const existingUnit = familyUnits.find(
      (u) =>
        u.id === `fam-${payload.memberId}` ||
        (existingMember &&
          (u.husbandName.trim().toLowerCase() === existingMember.name.trim().toLowerCase() ||
            u.wifeName.trim().toLowerCase() === existingMember.name.trim().toLowerCase()))
    );
    const childFromUnit = existingUnit?.children.find((c) => c.id === payload.memberId);

    const memberName = existingMember?.name || childFromUnit?.name || 'Ahli Keluarga';
    const memberBranch =
      existingMember?.branch || existingUnit?.branch || landingConfig.familyTitle || 'Keluarga';
    const memberGen =
      existingMember?.generation || childFromUnit?.generation || ('2nd Gen' as GenerationLevel);
    const memberLoc =
      payload.location || existingMember?.location || childFromUnit?.location || 'Kota Kinabalu';
    const memberPhone = payload.phone ?? existingMember?.phone ?? childFromUnit?.phone;
    const memberPhoto = existingMember?.photoUrl || childFromUnit?.photoUrl;

    const childIdSet = new Set(payload.children.map((c) => c.id));

    setMembers((prev) => {
      const updated = prev
        .filter((m) => !(m.parentId === payload.memberId && !childIdSet.has(m.id)))
        .map((m) => {
          if (m.id === payload.memberId) {
            return {
              ...m,
              siblingOrder: payload.siblingOrder ?? m.siblingOrder,
              branch: payload.siblingOrder ? `Anak ke-${payload.siblingOrder}` : m.branch,
              spouse: payload.spouseName || undefined,
              spouseBirthDate: payload.spouseBirthDate || undefined,
              spousePassedDate: payload.spousePassedDate || undefined,
              location: memberLoc,
              phone: memberPhone,
            };
          }
          const matchedChild = payload.children.find((c) => c.id === m.id);
          if (matchedChild) {
            return {
              ...m,
              name: matchedChild.name,
              generation: matchedChild.generation,
              status: matchedChild.passedDate ? ('Telah Pergi' as const) : matchedChild.status,
              birthDate: matchedChild.birthDate || m.birthDate,
              passedDate: matchedChild.passedDate || undefined,
              siblingOrder: matchedChild.siblingOrder ?? m.siblingOrder,
              parentId: payload.memberId,
              location: matchedChild.location || memberLoc,
              phone: matchedChild.phone ?? m.phone,
              photoUrl: matchedChild.photoUrl ?? m.photoUrl,
            };
          }
          return m;
        });

      const existingIds = new Set(updated.map((m) => m.id));
      const newChildMembers: FamilyMember[] = payload.children
        .filter((c) => !existingIds.has(c.id))
        .map((c, idx) => ({
          id: c.id,
          name: c.name,
          generation: c.generation,
          status: c.passedDate ? 'Telah Pergi' : c.status,
          birthDate: c.birthDate || '01/01/2010',
          passedDate: c.passedDate || undefined,
          siblingOrder: c.siblingOrder ?? idx + 1,
          parentId: payload.memberId,
          branch: memberBranch,
          location: c.location || memberLoc,
          phone: c.phone,
          photoUrl: c.photoUrl,
        }));

      const nextList = [...updated, ...newChildMembers];
      if (!existingIds.has(payload.memberId) && childFromUnit) {
        nextList.push({
          id: payload.memberId,
          name: memberName,
          generation: memberGen,
          status: childFromUnit.status,
          birthDate: childFromUnit.birthDate,
          passedDate: childFromUnit.passedDate,
          spouse: payload.spouseName || undefined,
          spouseBirthDate: payload.spouseBirthDate || undefined,
          spousePassedDate: payload.spousePassedDate || undefined,
          parentId: existingUnit?.id || 'founders',
          branch: memberBranch,
          location: memberLoc,
          phone: memberPhone,
          photoUrl: memberPhoto,
        });
      }
      return nextList;
    });

    const isHusband = payload.memberRole === 'Suami';
    const husbandName = isHusband ? memberName : payload.spouseName || '-';
    const wifeName = isHusband ? payload.spouseName || '-' : memberName;
    const husbandBirthDate = isHusband ? existingMember?.birthDate : payload.spouseBirthDate;
    const husbandPassedDate = isHusband ? existingMember?.passedDate : payload.spousePassedDate;
    const wifeBirthDate = isHusband ? payload.spouseBirthDate : existingMember?.birthDate;
    const wifePassedDate = isHusband ? payload.spousePassedDate : existingMember?.passedDate;
    const husbandPhotoUrl = isHusband ? memberPhoto : payload.spousePhotoUrl;
    const wifePhotoUrl = isHusband ? payload.spousePhotoUrl : memberPhoto;
    const autoFamilyName = `Keluarga ${memberName}${payload.spouseName ? ` & ${payload.spouseName}` : ''}`;

    setFamilyUnits((prev) => {
      const mLower = memberName.trim().toLowerCase();
      const idx = prev.findIndex(
        (u) =>
          u.id === `fam-${payload.memberId}` ||
          u.husbandName.trim().toLowerCase() === mLower ||
          u.wifeName.trim().toLowerCase() === mLower
      );

      if (idx >= 0) {
        return prev.map((u, i) =>
          i === idx
            ? {
                ...u,
                familyName: u.familyName || autoFamilyName,
                husbandName,
                wifeName,
                husbandBirthDate: husbandBirthDate ?? u.husbandBirthDate,
                husbandPassedDate: husbandPassedDate ?? u.husbandPassedDate,
                wifeBirthDate: wifeBirthDate ?? u.wifeBirthDate,
                wifePassedDate: wifePassedDate ?? u.wifePassedDate,
                husbandPhotoUrl: husbandPhotoUrl ?? u.husbandPhotoUrl,
                wifePhotoUrl: wifePhotoUrl ?? u.wifePhotoUrl,
                familyPhotoUrl: payload.familyPhotoUrl ?? u.familyPhotoUrl,
                siblingOrder: payload.siblingOrder ?? u.siblingOrder,
                branch: payload.siblingOrder ? `Anak ke-${payload.siblingOrder}` : u.branch,
                location: memberLoc,
                phone: memberPhone,
                children: payload.children,
              }
            : u
        );
      }

      if (!payload.spouseName && payload.children.length === 0) return prev;

      return [
        {
          id: `fam-${payload.memberId}`,
          familyName: autoFamilyName,
          husbandName,
          wifeName,
          husbandBirthDate,
          husbandPassedDate,
          wifeBirthDate,
          wifePassedDate,
          generation: memberGen,
          branch: memberBranch,
          location: memberLoc,
          phone: memberPhone,
          familyPhotoUrl: payload.familyPhotoUrl,
          husbandPhotoUrl,
          wifePhotoUrl,
          children: payload.children,
        },
        ...prev,
      ];
    });

    return memberName;
  };

  const handleSaveMemberFamily = (payload: MemberFamilyPayload) => {
    const existingMember =
      effectiveMembers.find((m) => m.id === payload.memberId) ||
      members.find((m) => m.id === payload.memberId);
    const targetName = existingMember?.name || 'Ahli Keluarga';

    if (!adminToken) {
      setPendingUpdates((prev) => [
        {
          id: `req-${Date.now()}`,
          type: 'Kemas Kini Keluarga & Anak',
          memberId: payload.memberId,
          memberName: targetName,
          generation: existingMember?.generation || '2nd Gen',
          spouse: payload.spouseName,
          memberFamilyPayload: payload,
          submittedBy: 'Ahli Keluarga',
          submittedAt: new Date().toLocaleDateString('en-GB'),
          status: 'Pending',
        },
        ...prev,
      ]);
      showToast(
        `Perubahan pasangan & anak bagi "${targetName}" dipaparkan secara sementara & menunggu kelulusan Admin.`
      );
      return;
    }

    const savedName = commitSaveMemberFamily(payload);
    addAuditLog(
      'Pasangan & Anak',
      `Mengemas kini pasangan (${payload.spouseName || '-'}) dan ${payload.children.length} anak bagi ${savedName}.`
    );
    showToast(`Maklumat pasangan & anak bagi ${savedName} berjaya disimpan.`);
  };

  const handleUpdateBannerImage = (id: string, imageUrl: string) => {
    setBanners((prev) =>
      prev.map((b) => (b.id === id ? { ...b, imageUrl: imageUrl || undefined } : b))
    );
    addAuditLog('Gambar Acara', `Mengemas kini gambar/poster acara (${id}).`);
    showToast('Gambar acara berjaya dikemas kini.');
  };

  const handleUpdateTabungReceipt = (id: string, receiptUrl: string) => {
    setTabung((prev) =>
      prev.map((t) => (t.id === id ? { ...t, receiptUrl: receiptUrl || undefined } : t))
    );
    addAuditLog('Bukti Resit Tabung', `Memuat naik bukti resit transaksi (${id}).`);
    showToast('Bukti resit transaksi berjaya dikemas kini.');
  };

  // Scheduled active banners for today (or upcoming if within window)
  const activeScheduledBanners = useMemo(() => {
    const todayIso = new Date().toISOString().slice(0, 10);
    const matching = banners.filter(
      (b) => b.active && b.startDate <= todayIso && b.endDate >= todayIso
    );
    return matching.length > 0 ? matching : banners.filter((b) => b.active);
  }, [banners]);

  const handleUnlockDirectory = async (pin: string) => {
    try {
      const resp = await fetch('/api/directory/unlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        return { ok: false, error: data.error || 'PIN tidak sah.' };
      }
      setDirectoryPinUnlocked(true);
      showToast('Direktori hubungan berjaya dibuka.');
      return { ok: true };
    } catch {
      return { ok: false, error: 'Gagal menghubungi pelayan pengesahan.' };
    }
  };

  const handleUpdateLanding = (next: LandingConfig, logDetail: string) => {
    setPreviousLanding(landingConfig);
    setLandingConfig(next);
    addAuditLog('Susun Atur & Tema', logDetail);
    showToast(logDetail);
  };

  const handleRevertLayout = () => {
    if (!previousLanding) return;
    setLandingConfig(previousLanding);
    setPreviousLanding(null);
    addAuditLog('Pulihkan Susun Atur', 'Memulihkan susunan halaman utama sebelumnya.');
    showToast('Susunan halaman utama sebelumnya dipulihkan.');
  };

  const handleSyncImportedRows = (rows: FamilyImportRow[], sourceLabel: string) => {
    if (!rows || rows.length === 0) return;
    if (!adminToken) {
      setPendingUpdates((prev) => [
        {
          id: `req-${Date.now()}`,
          type: 'Import Template Ahli',
          memberName: `${rows.length} Ahli (${sourceLabel})`,
          generation: '1st Gen',
          importRowsPayload: rows,
          notes: `Muat naik fail template: ${sourceLabel}`,
          submittedBy: 'Ahli Keluarga',
          submittedAt: new Date().toLocaleDateString('en-GB'),
          status: 'Pending',
        },
        ...prev,
      ]);
      showToast(
        `Fail "${sourceLabel}" (${rows.length} ahli) dipaparkan secara sementara & dihantar untuk kelulusan Admin.`
      );
      return;
    }

    const synced = mergeSyncedMembersIntoPortal(founders, members, familyUnits, rows);
    setMembers(synced.members);
    setFamilyUnits(synced.familyUnits);
    addAuditLog(
      'Sync Template / Excel',
      `Menyelaraskan ${rows.length} rekod ahli daripada ${sourceLabel}.`
    );
    showToast(`${rows.length} rekod daripada "${sourceLabel}" berjaya diselaraskan dengan Direktori & Salasilah.`);
  };

  const handleLoadDummyDataset = () => {
    const dummy = generateDummyFamilyDataset();
    setFounders(dummy.founders);
    setMembers(dummy.members);
    setFamilyUnits(dummy.familyUnits);
    addAuditLog(
      'Data Dummy (~100 Ahli)',
      `Memuatkan dataset dummy: 7 keluarga 1st Gen, ${dummy.members.length} ahli merentasi 3 generasi.`
    );
    showToast(
      `Data dummy (${dummy.members.length} ahli + 2 Pengasas, 7 keluarga 1st Gen) berjaya dimuatkan!`
    );
  };

  const handleRefreshPortal = () => {
    setFamilyUnits((prev) => syncFamilyUnitsFromMembersPure(members, prev));
    showToast('Direktori, Salasilah & susunan hierarki telah disegarkan.');
  };

  const handleApproveUpdate = (id: string) => {
    const req = pendingUpdates.find((p) => p.id === id);
    if (!req) return;
    setPendingUpdates((prev) =>
      prev.map((p) => (p.id === id ? { ...p, status: 'Approved' } : p))
    );

    if (req.type === 'Permohonan Akses Edit') {
      const sec = req.targetSection || 'direktori';
      setLandingConfig((prev) => ({
        ...prev,
        editingLocks: {
          ...(prev.editingLocks || DEFAULT_LANDING_CONFIG.editingLocks),
          [sec]: false,
        },
      }));
      addAuditLog(
        'Buka Kunci Akses',
        `Meluluskan permohonan akses edit bahagian "${sec}" oleh ${req.memberName}.`
      );
      showToast(`Akses edit bahagian "${sec}" dibuka untuk ${req.memberName}.`);
      return;
    }

    if (req.type === 'Kemas Kini Keluarga & Anak' && req.memberFamilyPayload) {
      commitSaveMemberFamily(req.memberFamilyPayload);
      addAuditLog('Kelulusan Ahli', `Meluluskan kemas kini keluarga bagi ${req.memberName}.`);
      showToast(`Kemas kini keluarga ${req.memberName} telah diluluskan dan disiarkan.`);
      return;
    }

    if (req.type === 'Tambah Keluarga Besar' && req.familyUnitPayload) {
      commitSaveFamilyUnit(req.familyUnitPayload.unit, req.familyUnitPayload.unitId);
      addAuditLog('Kelulusan Ahli', `Meluluskan unit keluarga "${req.memberName}".`);
      showToast(`Keluarga "${req.memberName}" telah diluluskan dan disiarkan.`);
      return;
    }

    if (req.type === 'Import Template Ahli' && req.importRowsPayload && req.importRowsPayload.length > 0) {
      const synced = mergeSyncedMembersIntoPortal(founders, members, familyUnits, req.importRowsPayload);
      setMembers(synced.members);
      setFamilyUnits(synced.familyUnits);
      addAuditLog('Kelulusan Import', `Meluluskan import template ${req.memberName}.`);
      showToast(`Import ${req.memberName} berjaya diselaraskan secara rasmi.`);
      return;
    }

    if (req.type === 'Padam Ahli') {
      const delId = req.deleteTargetId || req.memberId;
      if (delId) {
        if (delId.startsWith('fam-')) {
          setFamilyUnits((prev) => prev.filter((u) => u.id !== delId));
          setMembers((prev) => prev.map((m) => (m.parentId === delId ? { ...m, parentId: 'founders' } : m)));
        } else {
          commitDeleteMember(delId);
        }
      }
      addAuditLog('Kelulusan Padam', `Meluluskan pemadaman rekod ${req.memberName}.`);
      showToast(`Rekod "${req.memberName}" telah dipadam secara rasmi.`);
      return;
    }

    if (req.type === 'Pendaftaran Bayi Baharu') {
      const newId = `new-${Date.now()}`;
      setMembers((prev) => {
        const added: FamilyMember = {
          id: newId,
          name: req.memberName,
          generation: req.generation,
          status: req.passedDate ? 'Telah Pergi' : req.memberStatus || 'Hidup',
          maritalStatus: req.maritalStatus || (req.spouse ? 'Berkahwin' : 'Bujang'),
          birthDate: req.birthDate || '01/12/2026',
          passedDate: req.passedDate || undefined,
          spouse: req.spouse || undefined,
          spouseBirthDate: req.spouseBirthDate || undefined,
          spousePassedDate: req.spousePassedDate || undefined,
          siblingOrder: req.siblingOrder,
          customHierarchyNo: req.customHierarchyNo || undefined,
          parentId: req.parentId || 'founders',
          branch: req.branch || 'Ahli Baharu Keluarga',
          location: req.location || 'Kota Kinabalu',
          phone: req.phone,
          address: req.address,
          photoUrl: req.photoUrl,
        };
        const nextList = [added, ...prev];
        return req.siblingOrder
          ? resequenceSiblingOrders(nextList, newId, req.siblingOrder, added.generation, added.parentId)
          : nextList;
      });
    } else {
      const targetNameLower = req.memberName.trim().toLowerCase();
      const matched = members.find(
        (m) => m.id === req.memberId || m.name.trim().toLowerCase() === targetNameLower
      );
      if (matched) {
        applyMemberPatchDirect(matched.id, {
          name: req.memberName || matched.name,
          generation: req.generation || matched.generation,
          parentId: req.parentId !== undefined ? req.parentId : matched.parentId,
          customHierarchyNo:
            req.customHierarchyNo !== undefined
              ? req.customHierarchyNo
              : matched.customHierarchyNo,
          birthDate: req.birthDate !== undefined ? req.birthDate : matched.birthDate,
          passedDate: req.passedDate !== undefined ? req.passedDate : matched.passedDate,
          spouse: req.spouse !== undefined ? req.spouse : matched.spouse,
          spouseBirthDate:
            req.spouseBirthDate !== undefined ? req.spouseBirthDate : matched.spouseBirthDate,
          spousePassedDate:
            req.spousePassedDate !== undefined ? req.spousePassedDate : matched.spousePassedDate,
          siblingOrder: req.siblingOrder ?? matched.siblingOrder,
          status: req.passedDate
            ? 'Telah Pergi'
            : req.memberStatus ?? matched.status,
          maritalStatus: req.maritalStatus ?? matched.maritalStatus,
          branch: req.branch || matched.branch,
          phone: req.phone ?? matched.phone,
          location: req.location || matched.location,
          address: req.address ?? matched.address,
          photoUrl: req.photoUrl ?? matched.photoUrl,
        });
      }
      if (req.photoUrl) {
        setFamilyUnits((prev) =>
          prev.map((u) => ({
            ...u,
            husbandPhotoUrl:
              u.husbandName.trim().toLowerCase() === targetNameLower
                ? req.photoUrl
                : u.husbandPhotoUrl,
            wifePhotoUrl:
              u.wifeName.trim().toLowerCase() === targetNameLower
                ? req.photoUrl
                : u.wifePhotoUrl,
            children: u.children.map((c) =>
              c.id === req.memberId || c.name.trim().toLowerCase() === targetNameLower
                ? { ...c, photoUrl: req.photoUrl }
                : c
            ),
          }))
        );
      }
    }
    addAuditLog('Kelulusan Ahli', `Meluluskan permohonan ${req.type} untuk ${req.memberName}.`);
    showToast(`Permohonan untuk ${req.memberName} telah diluluskan dan disiarkan.`);
  };

  const handleRejectUpdate = (id: string) => {
    const req = pendingUpdates.find((p) => p.id === id);
    setPendingUpdates((prev) =>
      prev.map((p) => (p.id === id ? { ...p, status: 'Rejected' } : p))
    );
    if (req) {
      addAuditLog('Kelulusan Ahli', `Menolak permohonan ${req.type} untuk ${req.memberName}.`);
      showToast(`Permohonan untuk ${req.memberName} ditolak & perubahan sementara dibatalkan.`);
    }
  };

  const handleAddGuestbook = (entry: Omit<GuestbookEntry, 'id' | 'createdAt'>) => {
    setGuestbook((prev) => [
      {
        id: `gb-${Date.now()}`,
        createdAt: new Date().toLocaleDateString('en-GB'),
        ...entry,
      },
      ...prev,
    ]);
    showToast('Ucapan berjaya disiarkan ke Buku Ucapan.');
  };

  const handleHomeGuestbookSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!gbMessage.trim()) return;
    handleAddGuestbook({
      targetType: 'Umum',
      targetName: portalTitle,
      author: gbAuthor.trim() || 'Ahli Keluarga',
      message: gbMessage.trim(),
    });
    setGbAuthor('');
    setGbMessage('');
  };

  const handleBackupDownload = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      landingConfig,
      founders,
      members,
      familyUnits,
      banners,
      memoirs,
      pendingUpdates,
      rsvps,
      tabung,
      guestbook,
      auditLogs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-portal-keluarga-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Fail sandaran (backup JSON) berjaya dimuat turun.');
  };

  const baseTheme = THEME_TEMPLATES[landingConfig.colorTheme] || THEME_TEMPLATES['pastel-trio'];
  const theme = landingConfig.customColors?.enabled
    ? {
        ...baseTheme,
        primary: landingConfig.customColors.primary || baseTheme.primary,
        secondary: landingConfig.customColors.secondary || baseTheme.secondary,
        accent: landingConfig.customColors.accent || baseTheme.accent,
      }
    : baseTheme;

  const activeFont = FONT_TEMPLATES[landingConfig.fontStyle] || FONT_TEMPLATES['playfair-jakarta'];
  const containerWidthClass =
    landingConfig.containerWidth === 'compact'
      ? 'max-w-4xl'
      : landingConfig.containerWidth === 'wide'
        ? 'max-w-7xl'
        : 'max-w-6xl';

  const tabLabels: PageTabLabels = {
    utama:
      lang === 'en' && (!landingConfig.tabLabels?.utama || landingConfig.tabLabels.utama === DEFAULT_TAB_LABELS.utama)
        ? t('en', 'tabUtama')
        : landingConfig.tabLabels?.utama?.trim() || DEFAULT_TAB_LABELS.utama,
    salasilah:
      lang === 'en' && (!landingConfig.tabLabels?.salasilah || landingConfig.tabLabels.salasilah === DEFAULT_TAB_LABELS.salasilah)
        ? t('en', 'tabSalasilah')
        : landingConfig.tabLabels?.salasilah?.trim() || DEFAULT_TAB_LABELS.salasilah,
    birthday:
      lang === 'en' && (!landingConfig.tabLabels?.birthday || landingConfig.tabLabels.birthday === DEFAULT_TAB_LABELS.birthday)
        ? t('en', 'tabBirthday')
        : landingConfig.tabLabels?.birthday?.trim() || DEFAULT_TAB_LABELS.birthday,
    direktori:
      lang === 'en' && (!landingConfig.tabLabels?.direktori || landingConfig.tabLabels.direktori === DEFAULT_TAB_LABELS.direktori)
        ? t('en', 'tabDirektori')
        : landingConfig.tabLabels?.direktori?.trim() || DEFAULT_TAB_LABELS.direktori,
    memoir:
      lang === 'en' && (!landingConfig.tabLabels?.memoir || landingConfig.tabLabels.memoir === DEFAULT_TAB_LABELS.memoir)
        ? t('en', 'tabMemoir')
        : landingConfig.tabLabels?.memoir?.trim() || DEFAULT_TAB_LABELS.memoir,
    acara:
      lang === 'en' && (!landingConfig.tabLabels?.acara || landingConfig.tabLabels.acara === DEFAULT_TAB_LABELS.acara)
        ? t('en', 'tabAcara')
        : landingConfig.tabLabels?.acara?.trim() || DEFAULT_TAB_LABELS.acara,
    admin: landingConfig.tabLabels?.admin?.trim() || DEFAULT_TAB_LABELS.admin,
  };

  const renderLandingBlock = (blockId: HeroBlockId) => {
    if (landingConfig.hiddenBlocks.includes(blockId)) return null;

    if (blockId === 'hero') {
      const isCentered = landingConfig.heroAlign === 'centered';
      const isSplitRight = landingConfig.heroAlign === 'split-right';
      return (
        <section
          key="hero"
          aria-label="Halaman Utama"
          className={
            isCentered
              ? 'space-y-8 pt-4 pb-8 text-center'
              : 'grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center pt-4 pb-8'
          }
        >
          {/* Editorial Typographic Column */}
          <div
            className={`${
              isCentered
                ? 'max-w-2xl mx-auto space-y-5'
                : isSplitRight
                  ? 'lg:col-span-5 lg:order-2 space-y-5'
                  : 'lg:col-span-5 space-y-5'
            }`}
          >
            <p className="font-script text-3xl sm:text-4xl leading-tight" style={{ color: theme.primary }}>
              {landingConfig.eyebrowText}
            </p>

            <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[52px] font-bold leading-[1.08] text-[#1E293B] tracking-tight">
              <span className="italic block" style={{ color: theme.accent }}>
                {portalTitle}
              </span>
            </h1>

            {/* Hairline Divider */}
            <div className={`flex items-center gap-3 py-1 ${isCentered ? 'justify-center' : ''}`}>
              <div className="w-16 h-px" style={{ backgroundColor: theme.cardBorder }} />
              <Leaf className="w-4 h-4" style={{ color: theme.secondary }} />
              <div className="w-16 h-px" style={{ backgroundColor: theme.softAccent }} />
            </div>

            <p className={`text-sm sm:text-[15px] text-slate-600 leading-relaxed ${isCentered ? 'mx-auto max-w-xl' : 'max-w-md'}`}>
              {landingConfig.heroIntro}
            </p>

            <div className={`flex flex-wrap items-center gap-3 pt-2 ${isCentered ? 'justify-center' : ''}`}>
              <button
                type="button"
                onClick={() => setActiveTab('salasilah')}
                style={{
                  borderColor: theme.secondary,
                  backgroundColor: theme.softSecondary,
                  color: theme.secondary,
                }}
                className="px-7 py-3.5 border-2 text-xs font-semibold tracking-[0.16em] uppercase transition cursor-pointer rounded-xl hover:opacity-90"
              >
                {lang === 'en' && landingConfig.ctaLabel === DEFAULT_LANDING_CONFIG.ctaLabel
                  ? t('en', 'exploreTree')
                  : landingConfig.ctaLabel}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('birthday')}
                style={{ color: theme.accent }}
                className="text-xs font-semibold hover:underline cursor-pointer"
              >
                {t(lang, 'checkBirthday')} &rarr;
              </button>
            </div>
          </div>

          {/* 3-Photo Bento Collage */}
          <div
            className={`${
              isCentered
                ? 'grid grid-cols-1 sm:grid-cols-3 gap-4 items-stretch'
                : isSplitRight
                  ? 'lg:col-span-7 lg:order-1 grid grid-cols-2 gap-4 items-stretch'
                  : 'lg:col-span-7 grid grid-cols-2 gap-4 items-stretch'
            }`}
          >
            <div
              className={`${
                isCentered ? 'h-[207px]' : 'row-span-2 min-h-[340px] sm:min-h-[430px]'
              } rounded-2xl overflow-hidden shadow-md border flex items-center justify-center`}
              style={{ backgroundColor: theme.softPrimary, borderColor: theme.cardBorder }}
            >
              {landingConfig.heroPhotos[0].url ? (
                <img
                  src={landingConfig.heroPhotos[0].url}
                  alt={landingConfig.heroPhotos[0].caption}
                  referrerPolicy="no-referrer"
                  onClick={() => openZoom(landingConfig.heroPhotos[0].url, landingConfig.heroPhotos[0].caption || 'Foto Utama 1')}
                  className="w-full h-full object-cover object-top cursor-zoom-in"
                />
              ) : (
                <div className="p-6 text-center space-y-2">
                  <ImageIcon className="w-8 h-8 mx-auto opacity-45" style={{ color: theme.primary }} />
                  <div className="text-xs font-semibold text-slate-500">
                    {landingConfig.heroPhotos[0].caption || 'Foto Utama 1'}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Muat naik gambar melalui Panel Admin
                  </div>
                </div>
              )}
            </div>

            <div
              className="rounded-2xl overflow-hidden shadow-sm h-[164px] sm:h-[207px] border flex items-center justify-center"
              style={{ backgroundColor: theme.softSecondary, borderColor: theme.cardBorder }}
            >
              {landingConfig.heroPhotos[1].url ? (
                <img
                  src={landingConfig.heroPhotos[1].url}
                  alt={landingConfig.heroPhotos[1].caption}
                  referrerPolicy="no-referrer"
                  onClick={() => openZoom(landingConfig.heroPhotos[1].url, landingConfig.heroPhotos[1].caption || 'Foto Utama 2')}
                  className="w-full h-full object-cover object-top cursor-zoom-in"
                />
              ) : (
                <div className="p-4 text-center space-y-1.5">
                  <ImageIcon className="w-6 h-6 mx-auto opacity-45" style={{ color: theme.secondary }} />
                  <div className="text-xs font-semibold text-slate-500">
                    {landingConfig.heroPhotos[1].caption || 'Foto Utama 2'}
                  </div>
                </div>
              )}
            </div>

            <div
              className="rounded-2xl overflow-hidden shadow-sm h-[164px] sm:h-[207px] border flex items-center justify-center"
              style={{ backgroundColor: theme.softAccent, borderColor: theme.cardBorder }}
            >
              {landingConfig.heroPhotos[2].url ? (
                <img
                  src={landingConfig.heroPhotos[2].url}
                  alt={landingConfig.heroPhotos[2].caption}
                  referrerPolicy="no-referrer"
                  onClick={() => openZoom(landingConfig.heroPhotos[2].url, landingConfig.heroPhotos[2].caption || 'Foto Utama 3')}
                  className="w-full h-full object-cover cursor-zoom-in"
                />
              ) : (
                <div className="p-4 text-center space-y-1.5">
                  <ImageIcon className="w-6 h-6 mx-auto opacity-45" style={{ color: theme.accent }} />
                  <div className="text-xs font-semibold text-slate-500">
                    {landingConfig.heroPhotos[2].caption || 'Foto Utama 3'}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      );
    }

    if (blockId === 'birthdays') {
      return (
        <section
          key="birthdays"
          aria-label="Senarai Hari Jadi Keluarga"
          className="bg-white rounded-3xl border p-6 sm:p-8 space-y-5 shadow-sm"
          style={{ borderColor: theme.cardBorder }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div
                className="inline-flex items-center gap-1.5 text-xs font-semibold"
                style={{ color: theme.accent }}
              >
                <Cake className="w-4 h-4" />
                <span>Sambutan Hari Lahir Terdekat</span>
              </div>
              <h2 className="font-editorial text-2xl font-bold text-[#1E293B]">
                {t(lang, 'upcomingBirthdaysTitle')}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('birthday')}
              style={{ color: theme.primary }}
              className="text-xs font-semibold hover:underline cursor-pointer"
            >
              {t(lang, 'viewAllBirthdays')} &rarr;
            </button>
          </div>

          {upcomingBirthdays.length === 0 ? (
            <div
              className="rounded-2xl border p-5 text-center space-y-2"
              style={{ backgroundColor: theme.softPrimary, borderColor: theme.cardBorder }}
            >
              <p className="text-xs text-slate-600">{t(lang, 'noBirthdaysYet')}</p>
              <button
                type="button"
                onClick={() => setActiveTab('direktori')}
                style={{ backgroundColor: theme.primary }}
                className="px-4 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer"
              >
                {t(lang, 'add')} · {tabLabels.direktori}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {upcomingBirthdays.map(({ member, daysUntil }) => {
                const badgeText =
                  daysUntil === 0
                    ? t(lang, 'todayBirthday')
                    : daysUntil === 1
                      ? lang === 'en'
                        ? 'Tomorrow'
                        : 'Esok'
                      : `${daysUntil} ${t(lang, 'daysLeft')}`;
                const waDigits = (member.phone || '').replace(/[^0-9]/g, '');
                const waText = encodeURIComponent(
                  notifications.greetingTemplate.replace('{NAMA}', member.name)
                );
                const waHref = waDigits
                  ? `https://wa.me/${waDigits}?text=${waText}`
                  : `https://wa.me/?text=${waText}`;
                return (
                  <div
                    key={member.id}
                    className="rounded-2xl border p-4 flex items-center justify-between gap-3"
                    style={{
                      backgroundColor: daysUntil <= 7 ? theme.softAccent : theme.softPrimary,
                      borderColor: theme.cardBorder,
                    }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {member.photoUrl ? (
                        <img
                          src={member.photoUrl}
                          alt={member.name}
                          referrerPolicy="no-referrer"
                          onClick={() => openZoom(member.photoUrl!, member.name)}
                          className="w-10 h-10 rounded-full object-cover object-top border shrink-0 cursor-zoom-in"
                          style={{ borderColor: theme.cardBorder }}
                        />
                      ) : (
                        <div
                          className="w-10 h-10 rounded-full border font-bold text-xs flex items-center justify-center shrink-0 bg-white"
                          style={{ borderColor: theme.cardBorder, color: theme.primary }}
                        >
                          {member.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="font-editorial font-bold text-sm text-[#1E293B] truncate">
                          {member.name}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {member.generation} · {member.birthDate}
                        </div>
                        <span
                          className="inline-block mt-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-white border"
                          style={{
                            borderColor: theme.cardBorder,
                            color: daysUntil <= 7 ? theme.accent : theme.secondary,
                          }}
                        >
                          {badgeText}
                        </span>
                      </div>
                    </div>

                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={
                        waDigits
                          ? 'Hantar Ucapan WhatsApp Terus'
                          : 'Hantar Ucapan WhatsApp (Pilih Kenalan)'
                      }
                      style={{ backgroundColor: theme.secondary }}
                      className="p-2 rounded-xl text-white shrink-0 hover:opacity-90"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </a>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      );
    }

    if (blockId === 'generations') {
      return (
        <section
          key="generations"
          aria-label="Pengasas dan Ringkasan Generasi"
          className="bg-white rounded-3xl border p-6 sm:p-8 space-y-6 shadow-sm"
          style={{ borderColor: theme.cardBorder }}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Ruang Foto Klasik Suami & Isteri Kepala Keluarga */}
            <div className="lg:col-span-5 rounded-3xl border border-[#F9C6DC] bg-[#FDF0F5]/70 overflow-hidden shadow-sm">
              <div className="relative h-56 sm:h-64 bg-[#F7E8EF] border-b border-[#F9C6DC]">
                {landingConfig.classicCouplePhoto ? (
                  <img
                    src={landingConfig.classicCouplePhoto}
                    alt="Foto Klasik Pasangan Kepala Keluarga"
                    referrerPolicy="no-referrer"
                    onClick={() => openZoom(landingConfig.classicCouplePhoto, 'Potret Klasik Kepala Keluarga')}
                    className="w-full h-full object-cover object-top sepia-[0.18] cursor-zoom-in"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-center px-6 gap-1.5 text-xs text-slate-500">
                    <span>Ruang Foto Klasik Suami &amp; Isteri Kepala Keluarga</span>
                    <span className="text-[11px] text-slate-400">
                      Boleh diisi oleh Admin di tab {tabLabels.admin}
                    </span>
                  </div>
                )}
                <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-white/90 backdrop-blur-sm text-[11px] font-semibold text-[#BE185D] border border-[#F9C6DC]">
                  {t(lang, 'classicPortraitBadge')}
                </div>
              </div>

              <div className="p-4">
                <div className="grid grid-cols-2 divide-x divide-[#F9C6DC] text-center bg-white rounded-2xl py-3 border border-[#F9C6DC]">
                  {founders.map((f) => (
                    <div key={f.id} className="px-2.5">
                      <div className="font-editorial font-bold text-sm sm:text-base text-[#1E293B]">
                        {f.name || f.role}
                      </div>
                      <div className="text-[11px] text-[#BE185D] font-medium mt-1 tabular-nums">
                        {t(lang, 'birthDateLabel')}: {f.birthDate || '-'}
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        {lang === 'en' ? 'Departed' : 'Meninggal'}: {f.passedDate || '-'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Statistik Generasi 1, 2, 3 & Rumusan Keseluruhan */}
            <div className="lg:col-span-7 space-y-4">
              <div>
                <h2 className="font-editorial text-xl font-bold text-[#1E293B]">
                  {t(lang, 'statsTitle')}
                </h2>
                <p className="text-xs text-slate-500">{t(lang, 'statsSubtitle')}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(
                  [
                    {
                      gen: '1st Gen' as const,
                      title: formatGenerationLabel('1st Gen', lang),
                      bg: 'bg-[#E8F4FC] hover:bg-[#D8EEF9] border-[#CBE6F7]',
                      accent: 'text-[#0284C7]',
                    },
                    {
                      gen: '2nd Gen' as const,
                      title: formatGenerationLabel('2nd Gen', lang),
                      bg: 'bg-[#ECF8EE] hover:bg-[#DCF3E1] border-[#B7E4C0]',
                      accent: 'text-[#15803D]',
                    },
                    {
                      gen: '3rd Gen' as const,
                      title: formatGenerationLabel('3rd Gen', lang),
                      bg: 'bg-[#FDF0F5] hover:bg-[#FCE2EE] border-[#F9C6DC]',
                      accent: 'text-[#DB2777]',
                    },
                  ]
                ).map((item) => (
                  <button
                    key={item.gen}
                    type="button"
                    onClick={() => setActiveTab('salasilah')}
                    className={`rounded-2xl border p-4 text-left transition cursor-pointer group ${item.bg}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-editorial font-bold text-[#1E293B] text-base">
                        {item.title}
                      </span>
                      <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                    <div className={`text-lg font-bold mt-1.5 tabular-nums ${item.accent}`}>
                      {stats.byGen[item.gen].total} {t(lang, 'peopleUnit')}
                    </div>
                    <div className="mt-2 pt-2 border-t border-white/70 space-y-0.5 text-xs tabular-nums">
                      <div className="text-[#15803D] font-semibold">
                        {stats.byGen[item.gen].hidup} {t(lang, 'living').toLowerCase()}
                      </div>
                      <div className="text-[#BE185D]">
                        {stats.byGen[item.gen].pergi} {t(lang, 'departed').toLowerCase()}
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              {/* Rumusan Keseluruhan Generasi */}
              <div className="rounded-2xl bg-[#ECF8EE] border border-[#B7E4C0] p-4 grid grid-cols-3 divide-x divide-[#B7E4C0] text-center">
                <div className="px-2 tabular-nums">
                  <div className="text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
                    {t(lang, 'totalLabel')}
                  </div>
                  <strong className="text-2xl text-[#0284C7]">{stats.totalAll}</strong>
                  <div className="text-[11px] text-slate-500">{t(lang, 'includingFounders')}</div>
                </div>
                <div className="px-2 tabular-nums">
                  <div className="text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
                    {t(lang, 'living')}
                  </div>
                  <strong className="text-2xl text-[#15803D]">{stats.totalHidup}</strong>
                  <div className="text-[11px] text-slate-500">{t(lang, 'peopleUnit')}</div>
                </div>
                <div className="px-2 tabular-nums">
                  <div className="text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
                    {t(lang, 'departed')}
                  </div>
                  <strong className="text-2xl text-[#BE185D]">{stats.totalPergi}</strong>
                  <div className="text-[11px] text-slate-500">{t(lang, 'peopleUnit')}</div>
                </div>
              </div>
            </div>
          </div>
        </section>
      );
    }

    if (blockId === 'announcements') {
      return (
        <section key="announcements" aria-label="Papan Kenyataan & Acara" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-script text-2xl" style={{ color: theme.primary }}>
                Papan Kenyataan Pantas
              </p>
              <h2 className="font-editorial text-2xl font-bold text-[#1E293B]">
                Acara Terjadual &amp; <span className="italic" style={{ color: theme.secondary }}>Pengumuman</span>
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('acara')}
              style={{ color: theme.accent }}
              className="text-xs font-semibold hover:underline cursor-pointer"
            >
              Buka {tabLabels.acara} &rarr;
            </button>
          </div>

          {activeScheduledBanners.length === 0 ? (
            <div className="bg-white rounded-3xl border p-6 text-center text-xs text-slate-500" style={{ borderColor: theme.cardBorder }}>
              Belum ada pengumuman atau acara terjadual buat masa ini.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {activeScheduledBanners.map((b, idx) => {
                const cardBorder =
                  idx % 3 === 0
                    ? 'border-[#CBE6F7] bg-[#F4FAFE]'
                    : idx % 3 === 1
                      ? 'border-[#B7E4C0] bg-[#F4FCF6]'
                      : 'border-[#F9C6DC] bg-[#FEF6FA]';
                return (
                  <div
                    key={b.id}
                    className={`rounded-3xl border p-5 flex flex-col justify-between gap-3 ${cardBorder}`}
                  >
                    <div className="space-y-2">
                      {b.imageUrl && (
                        <img
                          src={b.imageUrl}
                          alt={b.title}
                          referrerPolicy="no-referrer"
                          onClick={() => openZoom(b.imageUrl!, b.title)}
                          className="w-full h-32 object-cover rounded-2xl border border-white/80 mb-2 cursor-zoom-in"
                        />
                      )}
                      <div className="text-xs font-semibold" style={{ color: theme.primary }}>
                        {b.category}
                      </div>
                      <h3 className="font-editorial text-lg font-bold text-[#1E293B]">{b.title}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">{b.message}</p>
                    </div>
                    <div className="pt-3 border-t border-white/80 text-[11px] text-slate-500 space-y-1">
                      {b.time && (
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[#15803D]" />
                          <span>{b.time}</span>
                        </div>
                      )}
                      {b.venue && (
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#DB2777]" />
                          <span>{b.venue}</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      );
    }

    if (blockId === 'memoirs') {
      const featured = memoirs
        .filter((m) => m.moderationStatus === 'Approved' && m.featured)
        .slice(0, 2);
      return (
        <section key="memoirs" aria-label="Album Unggulan" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-script text-2xl" style={{ color: theme.accent }}>
                Kapsul Masa Keluarga
              </p>
              <h2 className="font-editorial text-2xl font-bold text-[#1E293B]">
                Album &amp; Memoir <span className="italic" style={{ color: theme.primary }}>Unggulan</span>
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('memoir')}
              style={{ color: theme.primary }}
              className="text-xs font-semibold hover:underline cursor-pointer"
            >
              Lihat Semua {tabLabels.memoir} &rarr;
            </button>
          </div>

          {featured.length === 0 ? (
            <div className="bg-white rounded-3xl border p-6 text-center text-xs text-slate-500" style={{ borderColor: theme.cardBorder }}>
              Belum ada album memoir unggulan direkodkan.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {featured.map((m) => (
                <div
                  key={m.id}
                  className="bg-white rounded-3xl border p-6 space-y-2.5 shadow-sm"
                  style={{ borderColor: theme.cardBorder }}
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: theme.secondary }}>
                    <Star className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                    <span>
                      {m.eventGroup} · {m.year} ({m.mediaType})
                    </span>
                  </div>
                  <h3 className="font-editorial text-xl font-bold text-[#1E293B]">{m.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{m.story}</p>
                  <div className="text-xs text-slate-400">Oleh {m.author}</div>
                </div>
              ))}
            </div>
          )}
        </section>
      );
    }

    // guestbook
    return (
      <section
        key="guestbook"
        aria-label="Buku Ucapan dan Doa"
        className="bg-white rounded-3xl border border-[#F9C6DC] p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 shadow-sm"
      >
        <div className="lg:col-span-5 space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#DB2777]">
            <Heart className="w-4 h-4" />
            <span>{t(lang, 'guestbookTitle')}</span>
          </div>
          <h2 className="font-editorial text-2xl font-bold text-[#1E293B]">
            {lang === 'en'
              ? 'Leave a Blessing, Prayer or Congratulatory Wish'
              : 'Tinggalkan Pesanan, Doa atau Ucapan Tahniah'}
          </h2>
          <form onSubmit={handleHomeGuestbookSubmit} className="space-y-3 pt-1">
            <input
              type="text"
              list="portal-member-names"
              value={gbAuthor}
              onChange={(e) => setGbAuthor(e.target.value)}
              placeholder={t(lang, 'yourNamePlaceholder')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-sm"
            />
            <textarea
              rows={3}
              required
              value={gbMessage}
              onChange={(e) => setGbMessage(e.target.value)}
              placeholder={t(lang, 'writeWishPlaceholder')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBE6F7] text-sm"
            />
            <div className="flex items-center gap-2">
              <button
                type="submit"
                style={{ backgroundColor: theme.primary }}
                className="px-5 py-2.5 rounded-xl text-white text-xs font-semibold hover:opacity-90 transition cursor-pointer"
              >
                {t(lang, 'sendWish')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setGbAuthor('');
                  setGbMessage('');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#F9C6DC] bg-[#FDF0F5] text-xs font-semibold text-[#BE185D] hover:bg-[#FCE2EE] transition cursor-pointer"
              >
                <Eraser className="w-3.5 h-3.5" />
                <span>{t(lang, 'clear')}</span>
              </button>
            </div>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-3 max-h-72 overflow-y-auto pr-1">
          {guestbook.length === 0 ? (
            <div className="p-6 rounded-2xl bg-[#F4FAFE] border border-[#CBE6F7] text-xs text-slate-500 text-center">
              Belum ada ucapan lagi. Jadilah yang pertama menulis ucapan untuk keluarga!
            </div>
          ) : (
            guestbook.map((g) => (
              <div
                key={g.id}
                className="p-4 rounded-2xl bg-[#F4FAFE] border border-[#CBE6F7] space-y-1"
              >
                <div className="flex items-center justify-between text-xs">
                  <strong className="text-[#1E293B]">{g.author}</strong>
                  <span className="text-slate-400 tabular-nums">
                    Untuk: {g.targetName} · {g.createdAt}
                  </span>
                </div>
                <p className="text-sm text-slate-600">{g.message}</p>
              </div>
            ))
          )}
        </div>
      </section>
    );
  };

  return (
    <div
      className="min-h-screen text-[#1E293B]"
      style={
        {
          background: theme.pageGradient,
          fontFamily: activeFont.bodyFont,
          '--font-serif': activeFont.headingFont,
          '--font-sans': activeFont.bodyFont,
        } as CSSProperties
      }
    >
      {/* Editorial Top Header */}
      <header
        className="bg-white/90 backdrop-blur-md border-b sticky top-0 z-30"
        style={{ borderColor: theme.cardBorder }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 min-h-16 py-2 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setActiveTab('utama')}
            className="flex items-center gap-2.5 text-left cursor-pointer shrink-0"
          >
            {landingConfig.logoUrl ? (
              <img
                src={landingConfig.logoUrl}
                alt={portalTitle}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-xl object-cover border shrink-0"
                style={{ borderColor: theme.cardBorder }}
              />
            ) : (
              <Palmtree className="w-5 h-5 shrink-0" style={{ color: theme.primary }} />
            )}
            <span className="font-bold text-base sm:text-lg text-[#1E293B] whitespace-nowrap">
              {portalTitle}
            </span>
          </button>

          <nav
            aria-label="Navigasi Portal"
            className="flex items-center gap-1 sm:gap-1.5 text-xs sm:text-sm font-medium overflow-x-auto"
          >
            {(
              [
                { id: 'utama', activeBg: theme.primary },
                { id: 'salasilah', activeBg: theme.secondary },
                { id: 'birthday', activeBg: theme.accent },
                { id: 'direktori', activeBg: theme.primary },
                { id: 'memoir', activeBg: theme.secondary },
                { id: 'acara', activeBg: theme.accent },
              ] as const
            ).map((nav) => {
              const active = activeTab === nav.id;
              return (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => setActiveTab(nav.id)}
                  style={active ? { backgroundColor: nav.activeBg, color: '#FFFFFF' } : undefined}
                  className={`px-3 py-1.5 rounded-lg whitespace-nowrap shrink-0 transition cursor-pointer min-h-[36px] ${
                    active ? 'font-semibold shadow-sm' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {tabLabels[nav.id]}
                </button>
              );
            })}
          </nav>

          {/* Kumpulan Kanan: Kod GAS + Penjuru Kanan BM/EN di atas Admin & Add to Home Screen di bawah */}
          <div className="flex items-start gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowGasModal(true)}
              style={{
                borderColor: theme.cardBorder,
                backgroundColor: theme.softSecondary,
                color: theme.secondary,
              }}
              className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold hover:opacity-90 transition cursor-pointer whitespace-nowrap shrink-0 mt-5"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>Kod GAS</span>
            </button>

            <div className="flex flex-col items-end shrink-0">
              <div
                className="inline-flex items-center rounded-md border p-0.5 bg-white/95 mb-1"
                style={{ borderColor: theme.cardBorder }}
                role="group"
                aria-label="Language Switcher"
              >
                <button
                  type="button"
                  onClick={() => setLang('ms')}
                  style={lang === 'ms' ? { backgroundColor: theme.primary, color: '#FFFFFF' } : undefined}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer transition ${
                    lang === 'ms' ? 'shadow-xs' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  BM
                </button>
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  style={lang === 'en' ? { backgroundColor: theme.primary, color: '#FFFFFF' } : undefined}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer transition ${
                    lang === 'en' ? 'shadow-xs' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  EN
                </button>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                style={
                  activeTab === 'admin'
                    ? { backgroundColor: theme.primary, color: '#FFFFFF' }
                    : undefined
                }
                className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm whitespace-nowrap transition cursor-pointer min-h-[34px] ${
                  activeTab === 'admin'
                    ? 'font-semibold shadow-sm'
                    : 'font-medium text-slate-600 hover:bg-slate-100'
                }`}
              >
                {tabLabels.admin}
              </button>

              <button
                type="button"
                onClick={() => setShowHomeTutorial(true)}
                style={{
                  borderColor: theme.cardBorder,
                  backgroundColor: theme.softPrimary,
                  color: theme.primary,
                }}
                className="mt-3.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[10px] font-semibold hover:opacity-90 transition cursor-pointer whitespace-nowrap shadow-xs"
              >
                <Smartphone className="w-3 h-3" />
                <span>{t(lang, 'addToHome')}</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Page Container */}
      <main className={`${containerWidthClass} mx-auto px-4 sm:px-8 py-8 sm:py-12 space-y-12`}>
        {activeTab === 'utama' &&
          landingConfig.blockOrder.map((blockId) => renderLandingBlock(blockId))}

        {activeTab === 'salasilah' && (
          <FamilyTreeView
            founders={founders}
            members={effectiveMembers}
            familyUnits={effectiveFamilyUnits}
            guestbook={guestbook}
            directoryUnlocked={directoryPinUnlocked || Boolean(adminToken)}
            familyTitle={landingConfig.familyTitle}
            googleSheetUrl={landingConfig.googleSheetUrl}
            lang={lang}
            isAdmin={Boolean(adminToken)}
            isLocked={Boolean(landingConfig.editingLocks?.salasilah)}
            allowThirdGenAddFamily={landingConfig.allowThirdGenAddFamily !== false}
            pendingCount={pendingUpdates.filter((p) => p.status === 'Pending').length}
            pendingIds={effectivePendingIds}
            onRefresh={handleRefreshPortal}
            onAddGuestbook={handleAddGuestbook}
            onSaveMemberFamily={handleSaveMemberFamily}
            onUpdateMemberPhoto={handleUpdateMemberPhoto}
            onDeleteMember={handleDeleteMember}
            onZoomImage={openZoom}
            onRequestEditAccess={(requesterName, reason) =>
              handleRequestEditAccess('salasilah', requesterName, reason)
            }
            onNotify={showToast}
          />
        )}

        {activeTab === 'birthday' && (
          <BirthdayView
            members={effectiveMembers}
            greetingTemplate={notifications.greetingTemplate}
            familyTitle={landingConfig.familyTitle}
            lang={lang}
            isAdmin={Boolean(adminToken)}
            isLocked={Boolean(landingConfig.editingLocks?.birthday)}
            pendingCount={pendingUpdates.filter((p) => p.status === 'Pending').length}
            onEditBirthday={handleEditBirthday}
            onZoomImage={openZoom}
            onRequestEditAccess={(requesterName, reason) =>
              handleRequestEditAccess('birthday', requesterName, reason)
            }
          />
        )}

        {activeTab === 'direktori' && (
          <DirectoryView
            founders={founders}
            members={effectiveMembers}
            familyUnits={effectiveFamilyUnits}
            directoryUnlocked={directoryPinUnlocked || Boolean(adminToken)}
            familyTitle={landingConfig.familyTitle}
            lang={lang}
            isAdmin={Boolean(adminToken)}
            isLocked={Boolean(landingConfig.editingLocks?.direktori)}
            allowThirdGenAddFamily={landingConfig.allowThirdGenAddFamily !== false}
            pendingCount={pendingUpdates.filter((p) => p.status === 'Pending').length}
            pendingIds={effectivePendingIds}
            onRefresh={handleRefreshPortal}
            onImportTemplateRows={handleSyncImportedRows}
            onUnlockDirectory={handleUnlockDirectory}
            onSubmitPendingUpdate={(upd) => {
              setPendingUpdates((prev) => [
                {
                  id: `req-${Date.now()}`,
                  submittedAt: new Date().toLocaleDateString('en-GB'),
                  status: 'Pending',
                  ...upd,
                },
                ...prev,
              ]);
            }}
            onSaveEditedMember={handleSaveEditedMember}
            onDeleteMember={handleDeleteMember}
            onSaveFamilyUnit={handleSaveFamilyUnit}
            onDeleteFamilyUnit={handleDeleteFamilyUnit}
            onAddMemberToFamilyUnit={handleAddMemberToFamilyUnit}
            onDeleteChildFromFamilyUnit={handleDeleteChildFromFamilyUnit}
            onUpdateMemberPhoto={handleUpdateMemberPhoto}
            onSaveMemberFamily={handleSaveMemberFamily}
            onZoomImage={openZoom}
            onRequestEditAccess={(requesterName, reason) =>
              handleRequestEditAccess('direktori', requesterName, reason)
            }
            onNotify={showToast}
          />
        )}

        {activeTab === 'memoir' && (
          <MemoirGalleryView
            memoirs={memoirs}
            memoirTabs={landingConfig.memoirTabs || DEFAULT_MEMOIR_TABS}
            lang={lang}
            isAdminOrMod={Boolean(adminToken)}
            onSubmitMemoir={(entry) => {
              setMemoirs((prev) => [
                {
                  id: `mem-${Date.now()}`,
                  date: new Date().toLocaleDateString('en-GB'),
                  featured: false,
                  moderationStatus: adminToken ? 'Approved' : 'Pending',
                  ...entry,
                },
                ...prev,
              ]);
            }}
            onZoomImage={openZoom}
            onNotify={showToast}
          />
        )}

        {activeTab === 'acara' && (
          <EventsTabungView
            banners={banners}
            rsvps={rsvps}
            tabung={tabung}
            tabungCategories={landingConfig.tabungCategories || DEFAULT_TABUNG_CATEGORIES}
            guestbook={guestbook}
            lang={lang}
            isAdminOrMod={Boolean(adminToken)}
            onSubmitRsvp={(entry) => {
              setRsvps((prev) => [
                {
                  id: `rsvp-${Date.now()}`,
                  submittedAt: new Date().toLocaleDateString('en-GB'),
                  ...entry,
                },
                ...prev,
              ]);
            }}
            onAddGuestbook={handleAddGuestbook}
            onAddTabung={(tx) => {
              setTabung((prev) => [{ id: `tab-${Date.now()}`, ...tx }, ...prev]);
              addAuditLog(
                'Tabung Keluarga',
                `Merekod ${tx.type} RM${tx.amount} (${tx.description}).`
              );
            }}
            onUpdateTabungReceipt={handleUpdateTabungReceipt}
            onUpdateBannerImage={handleUpdateBannerImage}
            onZoomImage={openZoom}
            onNotify={showToast}
          />
        )}

        {activeTab === 'admin' && (
          <AdminConsoleView
            adminToken={adminToken}
            adminUser={adminUser}
            initialResetToken={initialResetToken}
            onClearUrlResetToken={handleClearUrlResetToken}
            onAuthSuccess={(token, user) => {
              setAdminToken(token);
              setAdminUser(user);
              showToast(`Selamat kembali, ${user.displayName}.`);
            }}
            onLogout={() => {
              setAdminToken(null);
              setAdminUser(null);
              showToast('Anda telah log keluar daripada Panel Admin.');
            }}
            lang={lang}
            landingConfig={landingConfig}
            layoutPresets={layoutPresets}
            founders={founders}
            familyUnits={familyUnits}
            onSaveFamilyUnit={handleSaveFamilyUnit}
            onDeleteFamilyUnit={handleDeleteFamilyUnit}
            onAddMemberToFamilyUnit={handleAddMemberToFamilyUnit}
            onDeleteChildFromFamilyUnit={handleDeleteChildFromFamilyUnit}
            onSaveMemberFamily={handleSaveMemberFamily}
            onUpdateFounders={(nextFounders, nextPhoto) => {
              setFounders(normalizeFoundersOrder(nextFounders));
              setLandingConfig((prev) => ({ ...prev, classicCouplePhoto: nextPhoto }));
              addAuditLog(
                'Kepala Keluarga',
                'Mengemas kini foto klasik, nama & tarikh kepala keluarga.'
              );
              showToast('Potret klasik & butiran kepala keluarga berjaya disimpan.');
            }}
            onUpdateLanding={handleUpdateLanding}
            onSavePreset={(mode, cfg) => {
              setLayoutPresets((prev) => ({ ...prev, [mode]: cfg }));
              addAuditLog('Preset Susun Atur', `Menyimpan preset Mod ${mode}.`);
              showToast(`Preset susun atur Mod ${mode} berjaya disimpan.`);
            }}
            onRevertLayout={handleRevertLayout}
            canRevertLayout={Boolean(previousLanding)}
            members={members}
            pendingUpdates={pendingUpdates}
            onApproveUpdate={handleApproveUpdate}
            onRejectUpdate={handleRejectUpdate}
            onClearProcessedUpdates={() => {
              setPendingUpdates((prev) => prev.filter((p) => p.status === 'Pending'));
              addAuditLog('Kelulusan Ahli', 'Membersihkan rekod permohonan yang telah selesai.');
              showToast('Permohonan selesai berjaya dibersihkan.');
            }}
            onClearAllPendingUpdates={() => {
              setPendingUpdates([]);
              addAuditLog('Kelulusan Ahli', 'Mengosongkan semua rekod permohonan.');
              showToast('Semua rekod permohonan telah dikosongkan.');
            }}
            onAddMember={(newMember) => {
              const newId = `adm-${Date.now()}`;
              setMembers((prev) => {
                const added: FamilyMember = { id: newId, ...newMember };
                const nextList = [added, ...prev];
                return newMember.siblingOrder
                  ? resequenceSiblingOrders(
                      nextList,
                      newId,
                      newMember.siblingOrder,
                      added.generation,
                      added.parentId
                    )
                  : nextList;
              });
              addAuditLog('Tambah Ahli', `Menambah ahli baharu: ${newMember.name}.`);
              showToast(`Ahli "${newMember.name}" berjaya ditambah.`);
            }}
            onUpdateMember={(id, patch) => {
              applyMemberPatchDirect(id, patch);
              addAuditLog('Kemas Kini Ahli', `Mengemas kini rekod ahli & hierarki (${id}).`);
              showToast('Maklumat & susunan hierarki ahli berjaya dikemas kini.');
            }}
            onMoveMemberOrder={(id, delta) => {
              const target = members.find((m) => m.id === id);
              if (!target) return;
              const curOrder = target.siblingOrder || 1;
              const nextOrder = Math.max(1, curOrder + delta);
              const resequenced = resequenceSiblingOrders(members, id, nextOrder);
              setMembers(resequenced);
              syncFamilyUnitsFromMembers(resequenced);
              addAuditLog(
                'Susun Hierarki',
                `Menyelaras kedudukan anak ke-${nextOrder} bagi ${target.name}.`
              );
              showToast(`Kedudukan ${target.name} diselaraskan dalam direktori & salasilah.`);
            }}
            onSortMembersByAge={(gen) => {
              const sorted = sortGenerationByOldestAge(members, gen);
              setMembers(sorted);
              syncFamilyUnitsFromMembers(sorted);
              addAuditLog(
                'Susun Ikut Umur',
                `Menyusun ahli ${gen || 'semua generasi'} mengikut umur (paling tua di atas).`
              );
              showToast(
                gen
                  ? `Ahli ${gen} berjaya disusun ikut umur (paling tua di atas).`
                  : 'Semua ahli berjaya disusun ikut umur (paling tua di atas).'
              );
            }}
            onDeleteMember={handleDeleteMember}
            onClearAllMembers={() => {
              setMembers([]);
              addAuditLog('Padam Ahli', 'Mengosongkan semua rekod ahli keluarga.');
              showToast('Semua rekod ahli keluarga telah dikosongkan.');
            }}
            onImportMembersCsv={(rows) => {
              const created = rows.map((r, i) => ({
                id: `csv-${Date.now()}-${i}`,
                ...r,
              }));
              setMembers((prev) => [...created, ...prev]);
              showToast(`${created.length} rekod ahli berjaya diimport.`);
            }}
            banners={banners}
            onSaveBanner={(b) => {
              setBanners((prev) => [b, ...prev]);
              addAuditLog('Jadual Banner', `Menambah banner "${b.title}".`);
              showToast(`Acara "${b.title}" berjaya ditambah.`);
            }}
            onUpdateBannerImage={handleUpdateBannerImage}
            onDeleteBanner={(id) => {
              setBanners((prev) => prev.filter((b) => b.id !== id));
              addAuditLog('Jadual Banner', `Memadam banner (${id}).`);
              showToast('Banner acara berjaya dipadam.');
            }}
            onClearAllBanners={() => {
              setBanners([]);
              addAuditLog('Jadual Banner', 'Mengosongkan semua acara & banner.');
              showToast('Semua acara & banner telah dikosongkan.');
            }}
            memoirs={memoirs}
            onAddMemoir={(entry) => {
              setMemoirs((prev) => [
                {
                  id: `mem-${Date.now()}`,
                  date: new Date().toLocaleDateString('en-GB'),
                  ...entry,
                },
                ...prev,
              ]);
              addAuditLog('Tambah Memoir', `Menambah memoir "${entry.title}".`);
              showToast(`Memoir "${entry.title}" berjaya ditambah.`);
            }}
            onModerateMemoir={(id, status) => {
              setMemoirs((prev) =>
                prev.map((m) => (m.id === id ? { ...m, moderationStatus: status } : m))
              );
              addAuditLog('Moderasi Memoir', `Status memoir (${id}) ditukar kepada ${status}.`);
              showToast(`Status memoir dikemas kini kepada ${status}.`);
            }}
            onToggleFeaturedMemoir={(id) => {
              setMemoirs((prev) =>
                prev.map((m) => (m.id === id ? { ...m, featured: !m.featured } : m))
              );
              showToast('Status memoir unggulan dikemas kini.');
            }}
            onDeleteMemoir={(id) => {
              setMemoirs((prev) => prev.filter((m) => m.id !== id));
              addAuditLog('Padam Memoir', `Memadam rekod memoir (${id}).`);
              showToast('Rekod memoir berjaya dipadam.');
            }}
            onClearAllMemoirs={() => {
              setMemoirs([]);
              addAuditLog('Padam Memoir', 'Mengosongkan semua rekod memoir.');
              showToast('Semua rekod memoir telah dikosongkan.');
            }}
            rsvps={rsvps}
            onAddRsvp={(entry) => {
              setRsvps((prev) => [
                {
                  id: `rsvp-${Date.now()}`,
                  submittedAt: new Date().toLocaleDateString('en-GB'),
                  ...entry,
                },
                ...prev,
              ]);
              addAuditLog('Tambah RSVP', `Menambah RSVP keluarga ${entry.familyName}.`);
              showToast(`RSVP "${entry.familyName}" berjaya ditambah.`);
            }}
            onDeleteRsvp={(id) => {
              setRsvps((prev) => prev.filter((r) => r.id !== id));
              addAuditLog('Padam RSVP', `Memadam rekod RSVP (${id}).`);
              showToast('Rekod RSVP berjaya dipadam.');
            }}
            onClearAllRsvps={() => {
              setRsvps([]);
              addAuditLog('Padam RSVP', 'Mengosongkan semua rekod RSVP.');
              showToast('Semua rekod RSVP telah dikosongkan.');
            }}
            tabung={tabung}
            onAddTabung={(tx) => {
              setTabung((prev) => [{ id: `tab-${Date.now()}`, ...tx }, ...prev]);
              addAuditLog('Tabung Keluarga', `Merekod ${tx.type} RM${tx.amount} (${tx.description}).`);
              showToast(`Rekod tabung ${tx.type} RM${tx.amount} berjaya disimpan.`);
            }}
            onConfirmTabung={(id) => {
              setTabung((prev) =>
                prev.map((t) => (t.id === id ? { ...t, transferStatus: 'Disahkan' } : t))
              );
              addAuditLog('Tabung Keluarga', `Mengesahkan transfer (${id}).`);
              showToast('Transaksi tabung berjaya disahkan.');
            }}
            onUpdateTabungReceipt={handleUpdateTabungReceipt}
            onDeleteTabung={(id) => {
              setTabung((prev) => prev.filter((t) => t.id !== id));
              addAuditLog('Padam Tabung', `Memadam transaksi tabung (${id}).`);
              showToast('Rekod transaksi tabung berjaya dipadam.');
            }}
            onClearAllTabung={() => {
              setTabung([]);
              addAuditLog('Padam Tabung', 'Mengosongkan semua transaksi tabung.');
              showToast('Semua transaksi tabung telah dikosongkan.');
            }}
            notifications={notifications}
            onUpdateNotifications={(next) => {
              setNotifications(next);
              addAuditLog('Notifikasi', 'Mengemas kini tetapan peringatan hari jadi.');
              showToast('Tetapan notifikasi berjaya dikemas kini.');
            }}
            auditLogs={auditLogs}
            onAddAuditLog={addAuditLog}
            onDeleteAuditLog={(id) => {
              setAuditLogs((prev) => prev.filter((l) => l.id !== id));
              showToast('Entri log audit berjaya dipadam.');
            }}
            onClearAuditLogs={() => {
              setAuditLogs([]);
              showToast('Semua log audit telah dibersihkan.');
            }}
            onClearAllData={handleClearAllFamilyData}
            onOpenGasModal={() => setShowGasModal(true)}
            onBackupDownload={handleBackupDownload}
            onSyncImportedRows={handleSyncImportedRows}
            onLoadDummyData={handleLoadDummyDataset}
            onRefreshPortal={handleRefreshPortal}
            onZoomImage={openZoom}
            onNotify={showToast}
          />
        )}
      </main>

      <footer className="border-t bg-white/80 mt-12 py-6" style={{ borderColor: theme.cardBorder }}>
        <div
          className={`${containerWidthClass} mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500`}
        >
          <span>{portalTitle} · Warisan &amp; Salasilah Keluarga</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setShowGasModal(true)}
              style={{ color: theme.primary }}
              className="font-semibold hover:underline cursor-pointer"
            >
              Salin Kod Google Apps Script
            </button>
          </div>
        </div>
      </footer>

      {/* Floating Modern In-Page Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-[70] max-w-sm w-[calc(100%-2.5rem)] sm:w-auto pointer-events-auto"
        >
          <div
            className={`rounded-2xl border shadow-xl px-4 py-3 flex items-center gap-3 text-xs font-semibold backdrop-blur-md transition-all ${
              toast.type === 'error'
                ? 'bg-[#FDF0F5]/95 border-[#F9A8D4] text-[#BE185D]'
                : 'bg-[#ECF8EE]/95 border-[#86EFAC] text-[#15803D]'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <Check className="w-4 h-4 shrink-0" />
            )}
            <span className="flex-1 leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="p-1 rounded-lg hover:bg-black/5 cursor-pointer shrink-0"
              aria-label="Tutup notifikasi"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <GasCodeModal open={showGasModal} onClose={() => setShowGasModal(false)} />
      <ImageZoomModal
        open={Boolean(zoomPreview)}
        src={zoomPreview?.src || ''}
        title={zoomPreview?.title}
        onClose={() => setZoomPreview(null)}
      />
      <datalist id="portal-member-names">
        {databaseMemberNames.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>

      {/* Modal Tutorial Add to Home Screen / Bookmark (Telefon & Laptop) */}
      {showHomeTutorial && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Tutorial Add to Home Screen"
        >
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-[#CBE6F7] max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-editorial text-xl font-bold text-[#1E293B]">
                  Cara Add to Home Screen &amp; Bookmark
                </h3>
                <p className="text-xs text-slate-500">
                  Simpan {portalTitle} supaya mudah dibuka dengan satu sentuhan.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowHomeTutorial(false)}
                className="w-9 h-9 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
              <div className="p-4 rounded-2xl bg-[#E8F4FC] border border-[#CBE6F7] space-y-1.5">
                <div className="font-bold text-[#0284C7] flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4" />
                  <span>1. Telefon Android (Google Chrome)</span>
                </div>
                <ol className="list-decimal list-inside space-y-1">
                  <li>Buka laman aplikasi ini menggunakan pelayar <strong>Chrome</strong>.</li>
                  <li>Tekan ikon <strong>tiga titik (⋮)</strong> di penjuru kanan atas.</li>
                  <li>Pilih <strong>&ldquo;Add to Home screen&rdquo;</strong> atau <strong>&ldquo;Install app&rdquo;</strong>.</li>
                  <li>Tekan <strong>Add</strong> dan ikon portal akan muncul di skrin utama telefon anda.</li>
                </ol>
              </div>

              <div className="p-4 rounded-2xl bg-[#FDF0F5] border border-[#F9C6DC] space-y-1.5">
                <div className="font-bold text-[#BE185D] flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4" />
                  <span>2. iPhone / iPad (Safari)</span>
                </div>
                <ol className="list-decimal list-inside space-y-1">
                  <li>Pastikan anda membuka pautan menggunakan pelayar <strong>Safari</strong>.</li>
                  <li>Tekan ikon <strong>Share (ikon petak dengan anak panah ke atas)</strong> di bahagian bawah.</li>
                  <li>Skrol ke bawah dan pilih <strong>&ldquo;Add to Home Screen&rdquo;</strong>.</li>
                  <li>Tekan <strong>Add</strong> di penjuru kanan atas.</li>
                </ol>
              </div>

              <div className="p-4 rounded-2xl bg-[#ECF8EE] border border-[#B7E4C0] space-y-1.5">
                <div className="font-bold text-[#15803D] flex items-center gap-1.5">
                  <Laptop className="w-4 h-4" />
                  <span>3. Laptop / Komputer (Chrome / Edge / Safari)</span>
                </div>
                <ul className="list-disc list-inside space-y-1">
                  <li>
                    <strong>Cara Bookmark:</strong> Tekan kekunci <strong>Ctrl + D</strong> (Windows) atau <strong>Cmd + D</strong> (Mac), atau klik ikon <strong>Bintang (☆)</strong> di bar alamat.
                  </li>
                  <li>
                    <strong>Shortcut Desktop (Chrome):</strong> Klik ikon <strong>tiga titik (⋮)</strong> &rarr; <em>Cast, save, and share</em> &rarr; <strong>Create shortcut...</strong> (tandakan <em>Open as window</em>) &rarr; klik <strong>Create</strong>.
                  </li>
                </ul>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(window.location.href);
                    setCopiedUrl(true);
                    showToast('Pautan aplikasi berjaya disalin.');
                    setTimeout(() => setCopiedUrl(false), 2000);
                  } catch {
                    // ignore
                  }
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0284C7] text-white text-xs font-semibold cursor-pointer"
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedUrl ? 'Pautan Disalin!' : 'Salin Pautan Aplikasi'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowHomeTutorial(false)}
                className="px-4 py-2 rounded-xl border border-[#CBE6F7] text-xs font-semibold text-slate-600 cursor-pointer"
              >
                {t(lang, 'close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

