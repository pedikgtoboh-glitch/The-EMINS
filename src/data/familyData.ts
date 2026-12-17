export type GenerationLevel = '1st Gen' | '2nd Gen' | '3rd Gen';
export type MemberStatus = 'Hidup' | 'Telah Pergi';
export type MaritalStatus = 'Berkahwin' | 'Bujang';

export interface Founder {
  id: string;
  name: string;
  birthDate: string; // DD/MM/YYYY
  passedDate: string; // DD/MM/YYYY
  role: string;
  location: string;
  bio: string;
  photoUrl?: string;
}

export interface FamilyUnitChild {
  id: string;
  name: string;
  generation: GenerationLevel;
  birthDate: string;
  passedDate?: string;
  siblingOrder?: number;
  status: MemberStatus;
  maritalStatus?: MaritalStatus;
  phone?: string;
  location?: string;
  photoUrl?: string;
}

export interface FamilyUnit {
  id: string;
  familyName: string;
  husbandName: string;
  wifeName: string;
  husbandBirthDate?: string;
  husbandPassedDate?: string;
  wifeBirthDate?: string;
  wifePassedDate?: string;
  generation: GenerationLevel;
  branch: string;
  parentId?: string;
  customHierarchyNo?: string;
  siblingOrder?: number;
  directChildRole?: 'husband' | 'wife';
  location: string;
  phone?: string;
  familyPhotoUrl?: string;
  husbandPhotoUrl?: string;
  wifePhotoUrl?: string;
  children: FamilyUnitChild[];
}

export interface FamilyMember {
  id: string;
  name: string;
  generation: GenerationLevel;
  status: MemberStatus;
  maritalStatus?: MaritalStatus;
  birthDate: string; // DD/MM/YYYY
  passedDate?: string;
  anniversaryDate?: string;
  spouse?: string;
  spouseBirthDate?: string;
  spousePassedDate?: string;
  siblingOrder?: number;
  customHierarchyNo?: string;
  parentId?: string;
  branch: string;
  location: string;
  address?: string;
  phone?: string;
  photoUrl?: string;
}

export type HeroBlockId =
  | 'hero'
  | 'birthdays'
  | 'generations'
  | 'announcements'
  | 'memoirs'
  | 'guestbook';

export interface HeroPhoto {
  id: string;
  url: string;
  caption: string;
}

export interface PageTabLabels {
  utama: string;
  salasilah: string;
  birthday: string;
  direktori: string;
  memoir: string;
  acara: string;
  admin: string;
}

export interface AdminSubTabLabels {
  penampilan: string;
  direktori: string;
  ahli: string;
  acara: string;
  memoir: string;
  tabung: string;
  keselamatan: string;
  sistem: string;
}

export type ThemeTemplateId =
  | 'pastel-trio'
  | 'ocean-breeze'
  | 'emerald-heritage'
  | 'rose-lavender'
  | 'sunset-amber';

export type FontStyleId =
  | 'playfair-jakarta'
  | 'cormorant-lora'
  | 'outfit-dm'
  | 'cinzel-manrope';

export type ContainerWidthId = 'compact' | 'standard' | 'wide';
export type HeroAlignId = 'split-left' | 'split-right' | 'centered';

export interface FontTemplate {
  id: FontStyleId;
  name: string;
  description: string;
  headingFont: string;
  bodyFont: string;
}

export interface ThemeTemplate {
  id: ThemeTemplateId;
  name: string;
  description: string;
  primary: string;
  secondary: string;
  accent: string;
  pageGradient: string;
  cardBorder: string;
  softPrimary: string;
  softSecondary: string;
  softAccent: string;
}

export interface CustomColorOverrides {
  enabled: boolean;
  primary: string;
  secondary: string;
  accent: string;
}

export interface EditingLocksConfig {
  direktori: boolean;
  birthday: boolean;
  salasilah: boolean;
}

export interface LandingConfig {
  familyTitle: string;
  eyebrowText: string;
  heroPrefix: string;
  heroIntro: string;
  ctaLabel: string;
  logoUrl: string;
  classicCouplePhoto: string;
  colorTheme: ThemeTemplateId;
  customColors: CustomColorOverrides;
  fontStyle: FontStyleId;
  containerWidth: ContainerWidthId;
  heroAlign: HeroAlignId;
  tabLabels: PageTabLabels;
  adminTabLabels: AdminSubTabLabels;
  heroPhotos: [HeroPhoto, HeroPhoto, HeroPhoto];
  blockOrder: HeroBlockId[];
  hiddenBlocks: HeroBlockId[];
  presetMode: 'normal' | 'perayaan';
  editingLocks: EditingLocksConfig;
  allowThirdGenAddFamily: boolean;
  memoirTabs?: string[];
  tabungCategories?: string[];
  googleSheetUrl?: string;
}

export interface MemberFamilyPayload {
  memberId: string;
  memberRole: 'Suami' | 'Isteri';
  siblingOrder?: number;
  spouseName: string;
  spouseBirthDate?: string;
  spousePassedDate?: string;
  spousePhotoUrl?: string;
  familyPhotoUrl?: string;
  location?: string;
  phone?: string;
  children: FamilyUnitChild[];
}

export interface ScheduledBanner {
  id: string;
  title: string;
  category: 'Gathering' | 'Kaamatan' | 'Kelahiran' | 'Duka' | 'Umum';
  message: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  venue?: string;
  time?: string;
  imageUrl?: string;
  active: boolean;
}

export interface PendingImportRowSummary {
  id?: string;
  name: string;
  generation: GenerationLevel;
  status: MemberStatus;
  maritalStatus?: MaritalStatus;
  birthDate: string;
  branch?: string;
  location: string;
  phone?: string;
  passedDate?: string;
  spouse?: string;
  spouseBirthDate?: string;
  spousePassedDate?: string;
  siblingOrder?: number;
  customHierarchyNo?: string;
  parentRef?: string;
  parentNameHint?: string;
}

export interface PendingMemberUpdate {
  id: string;
  type:
    | 'Kemas Kini Maklumat'
    | 'Foto Profil'
    | 'Pendaftaran Bayi Baharu'
    | 'Edit Ahli Direktori'
    | 'Edit Birthday'
    | 'Permohonan Akses Edit'
    | 'Kemas Kini Keluarga & Anak'
    | 'Tambah Keluarga Besar'
    | 'Import Template Ahli'
    | 'Padam Ahli';
  memberId?: string;
  memberName: string;
  generation: GenerationLevel;
  parentId?: string;
  phone?: string;
  location?: string;
  address?: string;
  photoUrl?: string;
  birthDate?: string;
  passedDate?: string;
  spouse?: string;
  spouseBirthDate?: string;
  spousePassedDate?: string;
  siblingOrder?: number;
  customHierarchyNo?: string;
  memberStatus?: MemberStatus;
  maritalStatus?: MaritalStatus;
  branch?: string;
  targetSection?: 'direktori' | 'birthday' | 'salasilah';
  notes?: string;
  memberFamilyPayload?: MemberFamilyPayload;
  familyUnitPayload?: { unit: Omit<FamilyUnit, 'id'>; unitId?: string };
  importRowsPayload?: PendingImportRowSummary[];
  deleteTargetId?: string;
  submittedBy: string;
  submittedAt: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export interface MemoirEntry {
  id: string;
  title: string;
  author: string;
  date: string;
  year: string;
  eventGroup: string;
  mediaType: 'Foto' | 'Video' | 'Audio';
  mediaUrl?: string;
  subject: string;
  story: string;
  featured: boolean;
  moderationStatus: 'Approved' | 'Pending' | 'Rejected';
}

export interface RsvpEntry {
  id: string;
  eventId: string;
  familyName: string;
  branch: string;
  attending: 'Hadir' | 'Tidak Hadir';
  guestCount: number;
  notes: string;
  submittedAt: string;
}

export interface TabungTransaction {
  id: string;
  date: string;
  type: 'Masuk' | 'Keluar';
  category: string;
  description: string;
  memberName: string;
  amount: number;
  transferStatus: 'Disahkan' | 'Menunggu';
  receiptUrl?: string;
}

export interface GuestbookEntry {
  id: string;
  targetType: 'Umum' | 'Profil' | 'Acara';
  targetId?: string;
  targetName: string;
  author: string;
  message: string;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: string;
  action: string;
  detail: string;
}

export interface NotificationSettings {
  emailEnabled: boolean;
  whatsappEnabled: boolean;
  daysBefore: number;
  adminEmail: string;
  greetingTemplate: string;
}

export function getPortalDisplayName(familyTitle: string): string {
  const clean = (familyTitle || '').trim();
  if (!clean || clean.toLowerCase() === 'portal keluarga') {
    return 'Portal Keluarga';
  }
  if (/^portal\s+/i.test(clean)) {
    return clean;
  }
  if (/^keluarga\s+/i.test(clean)) {
    return `Portal ${clean}`;
  }
  return `Portal Keluarga ${clean}`;
}

export const FOUNDERS: Founder[] = [
  {
    id: 'founder-1',
    name: '',
    birthDate: '',
    passedDate: '',
    role: 'Ayahanda / Suami Kepala Keluarga',
    location: '',
    bio: '',
  },
  {
    id: 'founder-2',
    name: '',
    birthDate: '',
    passedDate: '',
    role: 'Bonda / Isteri Kepala Keluarga',
    location: '',
    bio: '',
  },
];

export function normalizeFoundersOrder(list: Founder[]): Founder[] {
  if (!Array.isArray(list) || list.length === 0) return FOUNDERS;
  if (list.length === 1) return [list[0], FOUNDERS[1]];
  const isHusband = (f: Founder) => /suami|ayahanda|husband|father/i.test(f.role || '');
  const isWife = (f: Founder) => /isteri|bonda|wife|mother/i.test(f.role || '');
  const husband = list.find(isHusband) || list[0];
  const wife = list.find((f) => f !== husband && isWife(f)) || list.find((f) => f !== husband) || FOUNDERS[1];
  return [
    { ...husband, role: husband.role || FOUNDERS[0].role },
    { ...wife, role: wife.role || FOUNDERS[1].role },
  ];
}

export const DEFAULT_TAB_LABELS: PageTabLabels = {
  utama: 'Utama',
  salasilah: 'Salasilah',
  birthday: 'Birthday',
  direktori: 'Direktori',
  memoir: 'Memoir',
  acara: 'Acara & Tabung',
  admin: 'Admin',
};

export const DEFAULT_MEMOIR_TABS: string[] = [
  'Annual Family Gathering',
  'Pesta Kaamatan',
  'Lamin Toboh',
  'Kisah Generasi 1',
];

export const DEFAULT_TABUNG_CATEGORIES: string[] = [
  'Majlis Keluarga',
  'Yuran Tahunan',
  'Khairat Kematian',
];

export const DEFAULT_ADMIN_TAB_LABELS: AdminSubTabLabels = {
  penampilan: 'Tema, Tulisan & Layout',
  direktori: 'Direktori Keluarga',
  ahli: 'Ahli & Kelulusan',
  acara: 'Acara & Jadual Banner',
  memoir: 'Moderasi Memoir',
  tabung: 'Tabung & Sumbangan',
  keselamatan: 'Kata Laluan, Co-Admin & Log',
  sistem: 'Sistem GAS & Backup',
};

export const FONT_TEMPLATES: Record<FontStyleId, FontTemplate> = {
  'playfair-jakarta': {
    id: 'playfair-jakarta',
    name: 'Editorial Klasik (Playfair + Jakarta)',
    description: 'Serif editorial elegan dipadankan dengan tulisan moden yang jelas.',
    headingFont: "'Playfair Display', Georgia, serif",
    bodyFont: "'Plus Jakarta Sans', system-ui, sans-serif",
  },
  'cormorant-lora': {
    id: 'cormorant-lora',
    name: 'Warisan Tradisi (Cormorant + Lora)',
    description: 'Gaya klasik buku warisan keluarga dengan bacaan lembut.',
    headingFont: "'Cormorant Garamond', Georgia, serif",
    bodyFont: "'Lora', Georgia, serif",
  },
  'outfit-dm': {
    id: 'outfit-dm',
    name: 'Moden Minimalis (Outfit + DM Sans)',
    description: 'Rupa kontemporari bersih untuk paparan mudah alih dan desktop.',
    headingFont: "'Outfit', system-ui, sans-serif",
    bodyFont: "'DM Sans', system-ui, sans-serif",
  },
  'cinzel-manrope': {
    id: 'cinzel-manrope',
    name: 'Diraja & Rasmi (Cinzel + Manrope)',
    description: 'Tajuk berwibawa sesuai untuk salasilah rasmi keluarga besar.',
    headingFont: "'Cinzel', Georgia, serif",
    bodyFont: "'Manrope', system-ui, sans-serif",
  },
};

export const THEME_TEMPLATES: Record<ThemeTemplateId, ThemeTemplate> = {
  'pastel-trio': {
    id: 'pastel-trio',
    name: 'Biru Muda · Hijau Muda · Pink',
    description: 'Tema ceria moden dengan biru langit, hijau pudina dan merah jambu lembut.',
    primary: '#0284C7',
    secondary: '#15803D',
    accent: '#DB2777',
    pageGradient: 'linear-gradient(135deg, #F0F8FE 0%, #F7FBF8 52%, #FEF4F8 100%)',
    cardBorder: '#CBE6F7',
    softPrimary: '#E8F4FC',
    softSecondary: '#ECF8EE',
    softAccent: '#FDF0F5',
  },
  'ocean-breeze': {
    id: 'ocean-breeze',
    name: 'Biru Samudera & Turquoise',
    description: 'Tenang dan segar berinspirasikan bayu laut Borneo.',
    primary: '#1D4ED8',
    secondary: '#0F766E',
    accent: '#0284C7',
    pageGradient: 'linear-gradient(135deg, #EFF6FF 0%, #F0FDFA 55%, #E0F2FE 100%)',
    cardBorder: '#BFDBFE',
    softPrimary: '#DBEAFE',
    softSecondary: '#CCFBF1',
    softAccent: '#E0F2FE',
  },
  'emerald-heritage': {
    id: 'emerald-heritage',
    name: 'Zamrud & Krim Warisan',
    description: 'Nuansa hijau hutan bersama krim klasik editorial.',
    primary: '#15803D',
    secondary: '#0369A1',
    accent: '#0F766E',
    pageGradient: 'linear-gradient(135deg, #F3FBF5 0%, #FCFBF8 55%, #EEF6FA 100%)',
    cardBorder: '#BBF7D0',
    softPrimary: '#DCFCE7',
    softSecondary: '#E0F2FE',
    softAccent: '#F0FDF4',
  },
  'rose-lavender': {
    id: 'rose-lavender',
    name: 'Rose Pink & Lavender',
    description: 'Lembut dan mesra keluarga untuk acara keraian dan ulang tahun.',
    primary: '#BE185D',
    secondary: '#7C3AED',
    accent: '#0284C7',
    pageGradient: 'linear-gradient(135deg, #FFF1F7 0%, #FAF5FF 55%, #F0F9FF 100%)',
    cardBorder: '#FBCFE8',
    softPrimary: '#FCE7F3',
    softSecondary: '#F3E8FF',
    softAccent: '#E0F2FE',
  },
  'sunset-amber': {
    id: 'sunset-amber',
    name: 'Senja Emas Kinabalu',
    description: 'Hangat dan harmoni dengan sentuhan emas dan zamrud.',
    primary: '#B45309',
    secondary: '#15803D',
    accent: '#DB2777',
    pageGradient: 'linear-gradient(135deg, #FFFBEB 0%, #F7FBF8 55%, #FEF2F2 100%)',
    cardBorder: '#FDE68A',
    softPrimary: '#FEF3C7',
    softSecondary: '#ECF8EE',
    softAccent: '#FDF0F5',
  },
};

export const DEFAULT_LANDING_CONFIG: LandingConfig = {
  familyTitle: 'Portal Keluarga',
  eyebrowText: 'Selamat datang ke',
  heroPrefix: 'Portal Warisan',
  heroIntro:
    'Menghimpunkan salasilah tiga generasi, senarai hari jadi, direktori hubungan, galeri memoir, acara tahunan, serta tabung kebajikan keluarga. Sila tetapkan nama keluarga anda di Panel Admin.',
  ctaLabel: 'TEROKA SALASILAH',
  logoUrl: '',
  classicCouplePhoto: '',
  colorTheme: 'pastel-trio',
  customColors: {
    enabled: false,
    primary: '#0284C7',
    secondary: '#15803D',
    accent: '#DB2777',
  },
  fontStyle: 'playfair-jakarta',
  containerWidth: 'standard',
  heroAlign: 'split-left',
  tabLabels: DEFAULT_TAB_LABELS,
  adminTabLabels: DEFAULT_ADMIN_TAB_LABELS,
  heroPhotos: [
    { id: 'hero-1', url: '', caption: 'Foto Utama 1' },
    { id: 'hero-2', url: '', caption: 'Foto Utama 2' },
    { id: 'hero-3', url: '', caption: 'Foto Utama 3' },
  ],
  blockOrder: ['hero', 'birthdays', 'generations', 'announcements', 'memoirs', 'guestbook'],
  hiddenBlocks: [],
  presetMode: 'normal',
  editingLocks: {
    direktori: false,
    birthday: false,
    salasilah: false,
  },
  allowThirdGenAddFamily: true,
  memoirTabs: DEFAULT_MEMOIR_TABS,
  tabungCategories: DEFAULT_TABUNG_CATEGORIES,
  googleSheetUrl: '',
};

export const INITIAL_BANNERS: ScheduledBanner[] = [];
export const INITIAL_MEMOIRS: MemoirEntry[] = [];
export const INITIAL_RSVPS: RsvpEntry[] = [];
export const INITIAL_TABUNG: TabungTransaction[] = [];
export const INITIAL_GUESTBOOK: GuestbookEntry[] = [];
export const INITIAL_PENDING_UPDATES: PendingMemberUpdate[] = [];
export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [];

export const DEFAULT_NOTIFICATIONS: NotificationSettings = {
  emailEnabled: true,
  whatsappEnabled: true,
  daysBefore: 3,
  adminEmail: 'deargold.f.laiwon@gmail.com',
  greetingTemplate:
    'Selamat Hari Lahir {NAMA}! Semoga dikurniakan kesihatan yang baik, kebahagiaan berpanjangan dan terus diberkati bersama keluarga tercinta.',
};

export function createInitialMembers(): FamilyMember[] {
  return [];
}

export function createInitialFamilyUnits(_members: FamilyMember[]): FamilyUnit[] {
  return [];
}

export interface HierarchyRow {
  hierarchyNo: string;
  depth: 0 | 1 | 2 | 3;
  kind: 'founder' | 'member';
  memberId?: string;
  member?: FamilyMember;
  name: string;
  birthDate: string;
  passedDate: string;
  spouseName: string;
  spouseBirthDate: string;
  spousePassedDate: string;
  generationLabel: 'Pengasas' | GenerationLevel;
  isAlive: boolean;
  maritalStatus?: MaritalStatus;
  photoUrl?: string;
  spousePhotoUrl?: string;
  parentId?: string;
  siblingOrder: number;
}

export interface GenerationPersonAgeItem {
  bil: number;
  hierarchyNo: string;
  id: string;
  name: string;
  birthDate: string;
  passedDate: string;
  isAlive: boolean;
}

export interface HierarchyDirectoryResult {
  rows: HierarchyRow[];
  memberNoMap: Record<string, string>;
  genSummary: {
    first: { alive: number; departed: number };
    second: { alive: number; departed: number };
    third: { alive: number; departed: number };
    totalAlive: number;
    totalDeparted: number;
  };
  firstGenList: GenerationPersonAgeItem[];
  secondGenList: GenerationPersonAgeItem[];
  thirdGenList: GenerationPersonAgeItem[];
}

const GEN_RANK: Record<GenerationLevel, number> = {
  '1st Gen': 1,
  '2nd Gen': 2,
  '3rd Gen': 3,
};

export function parseBirthDateTimestamp(birthDate?: string): number {
  const raw = (birthDate || '').trim();
  if (!raw) return Number.POSITIVE_INFINITY;
  const slashParts = raw.split('/');
  if (slashParts.length === 3) {
    const d = parseInt(slashParts[0], 10);
    const m = parseInt(slashParts[1], 10);
    const y = parseInt(slashParts[2], 10);
    if (y > 0 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return Date.UTC(y, m - 1, d);
    }
  }
  const isoParts = raw.split('-');
  if (isoParts.length === 3) {
    const y = parseInt(isoParts[0], 10);
    const m = parseInt(isoParts[1], 10);
    const d = parseInt(isoParts[2], 10);
    if (y > 1000 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return Date.UTC(y, m - 1, d);
    }
  }
  return Number.POSITIVE_INFINITY;
}

export function compareMembersOldestFirst(
  a: Pick<FamilyMember, 'birthDate' | 'name'>,
  b: Pick<FamilyMember, 'birthDate' | 'name'>
): number {
  const ta = parseBirthDateTimestamp(a.birthDate);
  const tb = parseBirthDateTimestamp(b.birthDate);
  if (ta !== tb) return ta - tb;
  return (a.name || '').localeCompare(b.name || '');
}

export function sortMembersOldestFirst<T extends Pick<FamilyMember, 'birthDate' | 'name'>>(list: T[]): T[] {
  return [...list].sort(compareMembersOldestFirst);
}

export function normalizeParentKey(parentId?: string): string {
  const raw = (parentId || '').trim();
  if (!raw || raw === 'founders' || raw === 'pengasas') return 'founders';
  return raw.startsWith('fam-') ? raw.slice(4) : raw;
}

export function compareHierarchyStrings(aNo: string, bNo: string): number {
  const pa = String(aNo || '')
    .split('.')
    .map((n) => parseInt(n, 10) || 0);
  const pb = String(bNo || '')
    .split('.')
    .map((n) => parseInt(n, 10) || 0);
  const maxLen = Math.max(pa.length, pb.length);
  for (let i = 0; i < maxLen; i += 1) {
    const va = pa[i] ?? -1;
    const vb = pb[i] ?? -1;
    if (va !== vb) return va - vb;
  }
  return 0;
}

export function sortMembersBySiblingOrder(members: FamilyMember[]): FamilyMember[] {
  const indexMap = new Map<string, number>();
  members.forEach((m, idx) => indexMap.set(m.id, idx));

  return [...members].sort((a, b) => {
    const genDiff = GEN_RANK[a.generation] - GEN_RANK[b.generation];
    if (genDiff !== 0) return genDiff;

    const aOrd = typeof a.siblingOrder === 'number' && a.siblingOrder > 0 ? a.siblingOrder : 999999;
    const bOrd = typeof b.siblingOrder === 'number' && b.siblingOrder > 0 ? b.siblingOrder : 999999;
    if (aOrd !== bOrd) return aOrd - bOrd;

    const ageDiff = parseBirthDateTimestamp(a.birthDate) - parseBirthDateTimestamp(b.birthDate);
    if (ageDiff !== 0) return ageDiff;

    return (indexMap.get(a.id) ?? 0) - (indexMap.get(b.id) ?? 0);
  });
}

function resequenceGroupSparseArray(
  list: FamilyMember[],
  targetGen: GenerationLevel,
  targetParentNorm: string
): Map<string, number> {
  const group = list
    .filter(
      (m) => m.generation === targetGen && normalizeParentKey(m.parentId) === targetParentNorm
    )
    .sort((a, b) => {
      const aOrd = typeof a.siblingOrder === 'number' && a.siblingOrder > 0 ? a.siblingOrder : 999999;
      const bOrd = typeof b.siblingOrder === 'number' && b.siblingOrder > 0 ? b.siblingOrder : 999999;
      if (aOrd !== bOrd) return aOrd - bOrd;
      return compareMembersOldestFirst(a, b);
    });
  const map = new Map<string, number>();
  const used = new Set<number>();
  let nextFallback = 1;
  group.forEach((m) => {
    const rawOrd = typeof m.siblingOrder === 'number' && m.siblingOrder > 0 ? Math.round(m.siblingOrder) : 0;
    if (rawOrd > 0 && !used.has(rawOrd)) {
      used.add(rawOrd);
      map.set(m.id, rawOrd);
    } else {
      while (used.has(nextFallback)) nextFallback += 1;
      used.add(nextFallback);
      map.set(m.id, nextFallback);
    }
  });
  return map;
}

export function resequenceSiblingOrders(
  members: FamilyMember[],
  targetId: string,
  desiredOrder?: number,
  nextGen?: GenerationLevel,
  nextParentId?: string
): FamilyMember[] {
  const existing = members.find((m) => m.id === targetId);
  if (!existing) return members;

  const oldGen = existing.generation;
  const oldParentNorm = normalizeParentKey(existing.parentId);
  const newGen = nextGen || oldGen;
  const resolvedNewParent =
    nextParentId !== undefined
      ? nextParentId || 'founders'
      : newGen === '1st Gen' && nextGen && nextGen !== oldGen
        ? 'founders'
        : existing.parentId || 'founders';
  const newParentNorm = normalizeParentKey(resolvedNewParent);

  const updatedBase = members.map((m) =>
    m.id === targetId
      ? {
          ...m,
          generation: newGen,
          parentId: resolvedNewParent,
        }
      : m
  );

  // Build sorted sibling group for destination excluding targetId, preserving sparse explicit siblingOrder
  const otherSiblings = updatedBase
    .filter(
      (m) =>
        m.id !== targetId &&
        m.generation === newGen &&
        normalizeParentKey(m.parentId) === newParentNorm
    )
    .sort((a, b) => {
      const aOrd = typeof a.siblingOrder === 'number' && a.siblingOrder > 0 ? a.siblingOrder : 999999;
      const bOrd = typeof b.siblingOrder === 'number' && b.siblingOrder > 0 ? b.siblingOrder : 999999;
      if (aOrd !== bOrd) return aOrd - bOrd;
      return compareMembersOldestFirst(a, b);
    });

  const resolvedDesired =
    typeof desiredOrder === 'number' && desiredOrder > 0
      ? Math.round(desiredOrder)
      : typeof existing.siblingOrder === 'number' && existing.siblingOrder > 0
        ? Math.round(existing.siblingOrder)
        : otherSiblings.length + 1;

  const newOrderMap = new Map<string, number>();
  const usedOrders = new Set<number>([resolvedDesired]);
  newOrderMap.set(targetId, resolvedDesired);

  // Keep existing non-colliding siblingOrders intact; only bump items colliding with resolvedDesired or duplicates
  otherSiblings.forEach((m) => {
    const rawOrd = typeof m.siblingOrder === 'number' && m.siblingOrder > 0 ? Math.round(m.siblingOrder) : 0;
    if (rawOrd > 0 && !usedOrders.has(rawOrd)) {
      usedOrders.add(rawOrd);
      newOrderMap.set(m.id, rawOrd);
    } else {
      let candidate = rawOrd > 0 ? rawOrd + 1 : 1;
      while (usedOrders.has(candidate)) candidate += 1;
      usedOrders.add(candidate);
      newOrderMap.set(m.id, candidate);
    }
  });

  // If moved out of an old parent/gen group, only resolve duplicates without collapsing intentional sparse numbers
  const oldOrderMap =
    oldGen !== newGen || oldParentNorm !== newParentNorm
      ? resequenceGroupSparseArray(updatedBase, oldGen, oldParentNorm)
      : new Map<string, number>();

  return updatedBase.map((m) => {
    const newOrd = newOrderMap.get(m.id) ?? oldOrderMap.get(m.id);
    if (newOrd === undefined) return m;
    const keepCustomBranch =
      m.branch && !/^Anak ke-\d+$/i.test(m.branch.trim()) && m.branch !== 'Keluarga' && m.branch !== 'Ahli Keluarga';
    return {
      ...m,
      siblingOrder: newOrd,
      branch: keepCustomBranch ? m.branch : `Anak ke-${newOrd}`,
    };
  });
}

export function computeAutoHierarchyNo(
  members: FamilyMember[],
  memberNoMap: Record<string, string>,
  generation: GenerationLevel,
  parentId?: string,
  siblingOrder?: number,
  excludeId?: string
): string {
  const siblings = members.filter(
    (m) =>
      m.id !== excludeId &&
      m.generation === generation &&
      (generation === '1st Gen' || normalizeParentKey(m.parentId) === normalizeParentKey(parentId))
  );
  const ord =
    typeof siblingOrder === 'number' && siblingOrder > 0
      ? Math.round(siblingOrder)
      : siblings.length + 1;

  if (generation === '1st Gen') {
    return `1.${ord}`;
  }
  const pKey = normalizeParentKey(parentId);
  if (pKey && pKey !== 'founders') {
    const pNo = memberNoMap[pKey];
    if (pNo) return `${pNo}.${ord}`;
    const pMember = members.find((m) => normalizeParentKey(m.id) === pKey);
    if (pMember) {
      const pNo2 = memberNoMap[pMember.id];
      if (pNo2) return `${pNo2}.${ord}`;
      if (pMember.siblingOrder && pMember.generation === '1st Gen') {
        return `1.${pMember.siblingOrder}.${ord}`;
      }
    }
  }
  return generation === '2nd Gen' ? `1.1.${ord}` : `1.1.1.${ord}`;
}

export function sortGenerationByOldestAge(
  members: FamilyMember[],
  targetGen?: GenerationLevel
): FamilyMember[] {
  const orderMap = new Map<string, number>();
  const gens: GenerationLevel[] = targetGen ? [targetGen] : ['1st Gen', '2nd Gen', '3rd Gen'];

  gens.forEach((g) => {
    const byParent = new Map<string, FamilyMember[]>();
    members
      .filter((m) => m.generation === g)
      .forEach((m) => {
        const pk = normalizeParentKey(m.parentId);
        const list = byParent.get(pk) || [];
        list.push(m);
        byParent.set(pk, list);
      });
    byParent.forEach((siblings) => {
      const sorted = [...siblings].sort(compareMembersOldestFirst);
      sorted.forEach((m, idx) => orderMap.set(m.id, idx + 1));
    });
  });

  return members.map((m) => {
    const ord = orderMap.get(m.id);
    if (ord === undefined) return m;
    const keepCustomBranch =
      m.branch && !/^Anak ke-\d+$/i.test(m.branch.trim()) && m.branch !== 'Keluarga' && m.branch !== 'Ahli Keluarga';
    return {
      ...m,
      siblingOrder: ord,
      branch: keepCustomBranch ? m.branch : `Anak ke-${ord}`,
    };
  });
}

function findMatchedUnit(member: FamilyMember, familyUnits: FamilyUnit[]): FamilyUnit | undefined {
  const lower = member.name.trim().toLowerCase();
  return familyUnits.find(
    (u) =>
      u.id === `fam-${member.id}` ||
      u.husbandName.trim().toLowerCase() === lower ||
      u.wifeName.trim().toLowerCase() === lower
  );
}

function resolveSpouseDetails(
  member: FamilyMember,
  familyUnits: FamilyUnit[],
  allMembers: FamilyMember[] = []
) {
  const unit = findMatchedUnit(member, familyUnits);
  const mNameLower = member.name.trim().toLowerCase();
  const isWife = unit ? unit.wifeName.trim().toLowerCase() === mNameLower : false;

  const unitSpouseName = unit ? (isWife ? unit.husbandName : unit.wifeName) : '';
  const reverseSpouseMember = allMembers.find(
    (m2) =>
      m2.id !== member.id &&
      (m2.spouse || '').trim().toLowerCase() === mNameLower
  );
  const rawSpouse = (member.spouse || unitSpouseName || reverseSpouseMember?.name || '').trim();
  const spouseName =
    rawSpouse && rawSpouse !== '-' && rawSpouse !== 'Pasangan' ? rawSpouse : '';

  const spouseMemberRecord = spouseName
    ? allMembers.find((m2) => m2.name.trim().toLowerCase() === spouseName.toLowerCase())
    : reverseSpouseMember;

  const spouseBirthDate = (
    member.spouseBirthDate ||
    (unit ? (isWife ? unit.husbandBirthDate : unit.wifeBirthDate) : '') ||
    spouseMemberRecord?.birthDate ||
    ''
  ).trim();
  const spousePassedDate = (
    member.spousePassedDate ||
    (unit ? (isWife ? unit.husbandPassedDate : unit.wifePassedDate) : '') ||
    spouseMemberRecord?.passedDate ||
    ''
  ).trim();
  const spousePhotoUrl =
    (unit ? (isWife ? unit.husbandPhotoUrl : unit.wifePhotoUrl) : undefined) ||
    spouseMemberRecord?.photoUrl;

  return { spouseName, spouseBirthDate, spousePassedDate, spousePhotoUrl, spouseMemberRecord };
}

export interface CompleteMemberFamily {
  headName: string;
  headMember?: FamilyMember;
  spouseName: string;
  spouseMember?: FamilyMember;
  isHeadWife: boolean;
  headPhotoUrl?: string;
  spousePhotoUrl?: string;
  familyPhotoUrl?: string;
  headBirthDate: string;
  headPassedDate: string;
  spouseBirthDate: string;
  spousePassedDate: string;
  generation: GenerationLevel;
  branch: string;
  location: string;
  phone: string;
  hierarchyNo: string;
  maritalStatus: MaritalStatus;
  children: FamilyUnitChild[];
  matchedUnit?: FamilyUnit;
}

export function resolveCompleteMemberFamily(
  target: { memberId?: string; name?: string },
  founders: Founder[],
  members: FamilyMember[],
  familyUnits: FamilyUnit[]
): CompleteMemberFamily | null {
  const cleanName = (target.name || '').trim();
  const lowerName = cleanName.toLowerCase();

  let headMember = target.memberId
    ? members.find((m) => m.id === target.memberId)
    : undefined;
  if (!headMember && lowerName) {
    headMember = members.find((m) => m.name.trim().toLowerCase() === lowerName);
  }

  // Fallback check if user clicked a spouse or child inside a FamilyUnit
  const matchedUnit = familyUnits.find(
    (u) =>
      (headMember && u.id === `fam-${headMember.id}`) ||
      (target.memberId && u.id === target.memberId) ||
      (lowerName &&
        (u.husbandName.trim().toLowerCase() === lowerName ||
          u.wifeName.trim().toLowerCase() === lowerName))
  );

  if (!headMember && lowerName) {
    // Check if the name is stored only as someone's spouse in members
    const reverseHolder = members.find(
      (m) => (m.spouse || '').trim().toLowerCase() === lowerName
    );
    if (reverseHolder) {
      headMember = {
        id: `sp-${reverseHolder.id}`,
        name: cleanName,
        generation: reverseHolder.generation,
        status: reverseHolder.spousePassedDate ? 'Telah Pergi' : 'Hidup',
        maritalStatus: 'Berkahwin',
        birthDate: reverseHolder.spouseBirthDate || '',
        passedDate: reverseHolder.spousePassedDate || '',
        spouse: reverseHolder.name,
        spouseBirthDate: reverseHolder.birthDate,
        spousePassedDate: reverseHolder.passedDate,
        branch: reverseHolder.branch,
        location: reverseHolder.location,
        phone: reverseHolder.phone,
      };
    }
  }

  // Check if founder was clicked
  if (!headMember && !matchedUnit && lowerName) {
    const orderedFounders = normalizeFoundersOrder(founders);
    const matchedFounder = orderedFounders.find(
      (f) => f.name.trim().toLowerCase() === lowerName
    );
    if (matchedFounder) {
      const otherFounder = orderedFounders.find((f) => f !== matchedFounder);
      const gen1Kids = [...members.filter((m) => m.generation === '1st Gen')].sort((a, b) => {
        const aOrd = typeof a.siblingOrder === 'number' && a.siblingOrder > 0 ? a.siblingOrder : 999999;
        const bOrd = typeof b.siblingOrder === 'number' && b.siblingOrder > 0 ? b.siblingOrder : 999999;
        if (aOrd !== bOrd) return aOrd - bOrd;
        return compareMembersOldestFirst(a, b);
      });
      return {
        headName: matchedFounder.name,
        spouseName: otherFounder?.name || '',
        isHeadWife: orderedFounders[1] === matchedFounder,
        headPhotoUrl: matchedFounder.photoUrl,
        spousePhotoUrl: otherFounder?.photoUrl,
        headBirthDate: matchedFounder.birthDate || '',
        headPassedDate: matchedFounder.passedDate || '',
        spouseBirthDate: otherFounder?.birthDate || '',
        spousePassedDate: otherFounder?.passedDate || '',
        generation: '1st Gen',
        branch: 'Kepala Keluarga (Pengasas)',
        location: matchedFounder.location || otherFounder?.location || '',
        phone: '',
        hierarchyNo: '1',
        maritalStatus: otherFounder?.name ? 'Berkahwin' : 'Bujang',
        children: gen1Kids.map((k, idx) => ({
          id: k.id,
          name: k.name,
          generation: k.generation,
          birthDate: k.birthDate,
          passedDate: k.passedDate,
          siblingOrder: k.siblingOrder ?? idx + 1,
          status: k.status,
          maritalStatus: k.maritalStatus || (k.spouse ? 'Berkahwin' : 'Bujang'),
          phone: k.phone,
          location: k.location,
          photoUrl: k.photoUrl,
        })),
      };
    }
  }

  if (!headMember && !matchedUnit) return null;

  const sp = headMember
    ? resolveSpouseDetails(headMember, familyUnits, members)
    : {
        spouseName:
          matchedUnit && matchedUnit.husbandName.trim().toLowerCase() === lowerName
            ? matchedUnit.wifeName
            : matchedUnit?.husbandName || '',
        spouseBirthDate: '',
        spousePassedDate: '',
        spousePhotoUrl: undefined,
        spouseMemberRecord: undefined,
      };

  const headName = headMember?.name || cleanName || matchedUnit?.husbandName || matchedUnit?.wifeName || '';
  const headLower = headName.trim().toLowerCase();
  const isHeadWife = matchedUnit
    ? matchedUnit.wifeName.trim().toLowerCase() === headLower
    : false;

  const spouseName =
    sp.spouseName && sp.spouseName !== '-' ? sp.spouseName : '';
  const spouseLower = spouseName.trim().toLowerCase();

  // Gather all parent IDs/names that could point children to this couple
  const parentKeys = new Set<string>();
  if (headMember) {
    parentKeys.add(headMember.id);
    parentKeys.add(`fam-${headMember.id}`);
    parentKeys.add(normalizeParentKey(headMember.id));
  }
  if (headLower) parentKeys.add(headLower);
  if (sp.spouseMemberRecord) {
    parentKeys.add(sp.spouseMemberRecord.id);
    parentKeys.add(`fam-${sp.spouseMemberRecord.id}`);
    parentKeys.add(normalizeParentKey(sp.spouseMemberRecord.id));
  }
  if (spouseLower) parentKeys.add(spouseLower);
  if (matchedUnit) {
    parentKeys.add(matchedUnit.id);
    parentKeys.add(normalizeParentKey(matchedUnit.id));
    if (matchedUnit.husbandName.trim()) parentKeys.add(matchedUnit.husbandName.trim().toLowerCase());
    if (matchedUnit.wifeName.trim()) parentKeys.add(matchedUnit.wifeName.trim().toLowerCase());
  }

  const childrenById = new Map<string, FamilyUnitChild>();
  const childrenByName = new Set<string>();

  if (matchedUnit) {
    (matchedUnit.children || []).forEach((c, idx) => {
      if (!c.name?.trim()) return;
      const matchedM = members.find(
        (m) => m.id === c.id || m.name.trim().toLowerCase() === c.name.trim().toLowerCase()
      );
      const id = matchedM?.id || c.id || `uc-${idx}`;
      childrenById.set(id, {
        ...c,
        id,
        birthDate: c.birthDate || matchedM?.birthDate || '',
        passedDate: c.passedDate || matchedM?.passedDate,
        siblingOrder: c.siblingOrder ?? matchedM?.siblingOrder ?? idx + 1,
        status: c.passedDate || matchedM?.passedDate ? 'Telah Pergi' : c.status,
        maritalStatus:
          c.maritalStatus || matchedM?.maritalStatus || (matchedM?.spouse ? 'Berkahwin' : 'Bujang'),
        photoUrl: c.photoUrl || matchedM?.photoUrl,
        phone: c.phone || matchedM?.phone,
        location: c.location || matchedM?.location,
      });
      childrenByName.add(c.name.trim().toLowerCase());
    });
  }

  members.forEach((m) => {
    if (headMember && m.id === headMember.id) return;
    const rawPid = (m.parentId || '').trim();
    const normPid = normalizeParentKey(rawPid);
    const pidLower = rawPid.toLowerCase();
    if (parentKeys.has(rawPid) || parentKeys.has(normPid) || parentKeys.has(pidLower)) {
      const mLower = m.name.trim().toLowerCase();
      if (!childrenById.has(m.id) && !childrenByName.has(mLower)) {
        childrenById.set(m.id, {
          id: m.id,
          name: m.name,
          generation: m.generation,
          birthDate: m.birthDate || '',
          passedDate: m.passedDate,
          siblingOrder: m.siblingOrder,
          status: m.passedDate ? 'Telah Pergi' : m.status,
          maritalStatus: m.maritalStatus || (m.spouse ? 'Berkahwin' : 'Bujang'),
          phone: m.phone,
          location: m.location,
          photoUrl: m.photoUrl,
        });
        childrenByName.add(mLower);
      }
    }
  });

  const sortedChildren = Array.from(childrenById.values()).sort((a, b) => {
    const aOrd = typeof a.siblingOrder === 'number' && a.siblingOrder > 0 ? a.siblingOrder : 999999;
    const bOrd = typeof b.siblingOrder === 'number' && b.siblingOrder > 0 ? b.siblingOrder : 999999;
    if (aOrd !== bOrd) return aOrd - bOrd;
    return compareMembersOldestFirst(a, b);
  });

  const hier = buildHierarchyDirectoryData(founders, members, familyUnits);
  const hierarchyNo =
    (headMember && hier.memberNoMap[headMember.id]) ||
    (sp.spouseMemberRecord && hier.memberNoMap[sp.spouseMemberRecord.id]) ||
    '';

  return {
    headName,
    headMember,
    spouseName,
    spouseMember: sp.spouseMemberRecord,
    isHeadWife,
    headPhotoUrl:
      headMember?.photoUrl ||
      (matchedUnit ? (isHeadWife ? matchedUnit.wifePhotoUrl : matchedUnit.husbandPhotoUrl) : undefined),
    spousePhotoUrl: sp.spousePhotoUrl,
    familyPhotoUrl: matchedUnit?.familyPhotoUrl,
    headBirthDate:
      headMember?.birthDate ||
      (matchedUnit ? (isHeadWife ? matchedUnit.wifeBirthDate : matchedUnit.husbandBirthDate) : '') ||
      '',
    headPassedDate:
      headMember?.passedDate ||
      (matchedUnit ? (isHeadWife ? matchedUnit.wifePassedDate : matchedUnit.husbandPassedDate) : '') ||
      '',
    spouseBirthDate: sp.spouseBirthDate,
    spousePassedDate: sp.spousePassedDate,
    generation: headMember?.generation || matchedUnit?.generation || '1st Gen',
    branch: headMember?.branch || matchedUnit?.branch || 'Keluarga',
    location: headMember?.location || matchedUnit?.location || '',
    phone: headMember?.phone || matchedUnit?.phone || '',
    hierarchyNo,
    maritalStatus:
      headMember?.maritalStatus ||
      (spouseName ? 'Berkahwin' : 'Bujang'),
    children: sortedChildren,
    matchedUnit,
  };
}

export function buildHierarchyDirectoryData(
  founders: Founder[],
  members: FamilyMember[],
  familyUnits: FamilyUnit[]
): HierarchyDirectoryResult {
  const rows: HierarchyRow[] = [];
  const memberNoMap: Record<string, string> = {};
  const visitedIds = new Set<string>();

  const orderedFounders = normalizeFoundersOrder(founders);
  const primaryFounder = orderedFounders[0]?.name?.trim() ? orderedFounders[0] : orderedFounders[1];
  const spouseFounder = orderedFounders[0]?.name?.trim() ? orderedFounders[1] : orderedFounders[0];
  const founderAlive =
    Boolean(primaryFounder?.name?.trim()) && !(primaryFounder?.passedDate || '').trim();

  if (primaryFounder?.name?.trim() || spouseFounder?.name?.trim()) {
    rows.push({
      hierarchyNo: '1',
      depth: 0,
      kind: 'founder',
      name: primaryFounder?.name?.trim() || 'Ketua Keluarga',
      birthDate: primaryFounder?.birthDate || '',
      passedDate: primaryFounder?.passedDate || '',
      spouseName: spouseFounder?.name?.trim() || '',
      spouseBirthDate: spouseFounder?.birthDate || '',
      spousePassedDate: spouseFounder?.passedDate || '',
      generationLabel: 'Pengasas',
      isAlive: founderAlive,
      maritalStatus: spouseFounder?.name?.trim() ? 'Berkahwin' : 'Bujang',
      photoUrl: primaryFounder?.photoUrl,
      spousePhotoUrl: spouseFounder?.photoUrl,
      siblingOrder: 1,
    });
  }

  const originalIndexMap = new Map<string, number>();
  members.forEach((m, i) => originalIndexMap.set(m.id, i));

  const sortSiblings = (arr: FamilyMember[]) =>
    [...arr].sort((a, b) => {
      const aOrd = typeof a.siblingOrder === 'number' && a.siblingOrder > 0 ? a.siblingOrder : 999999;
      const bOrd = typeof b.siblingOrder === 'number' && b.siblingOrder > 0 ? b.siblingOrder : 999999;
      if (aOrd !== bOrd) return aOrd - bOrd;
      const ageDiff = parseBirthDateTimestamp(a.birthDate) - parseBirthDateTimestamp(b.birthDate);
      if (ageDiff !== 0) return ageDiff;
      return (originalIndexMap.get(a.id) ?? 0) - (originalIndexMap.get(b.id) ?? 0);
    });

  const isMemberAlive = (m: FamilyMember) =>
    m.status === 'Hidup' && !(m.passedDate || '').trim();

  const gen1Members = sortSiblings(members.filter((m) => m.generation === '1st Gen'));
  const gen2Members = sortSiblings(members.filter((m) => m.generation === '2nd Gen'));
  const gen3Members = sortSiblings(members.filter((m) => m.generation === '3rd Gen'));

  const getChildrenForParent = (pool: FamilyMember[], parent: FamilyMember) => {
    const pNameLower = parent.name.trim().toLowerCase();
    return pool.filter((c) => {
      if (visitedIds.has(c.id)) return false;
      const key = normalizeParentKey(c.parentId);
      return key === parent.id || c.parentId?.trim().toLowerCase() === pNameLower;
    });
  };

  const pickHierarchyNo = (
    prefix: string,
    m: FamilyMember,
    used: Set<string>,
    fallbackIdx: number
  ): { no: string; ord: number } => {
    const custom = (m.customHierarchyNo || '').trim();
    if (custom) {
      used.add(custom);
      const tail = parseInt(custom.split('.').pop() || '', 10);
      return {
        no: custom,
        ord:
          typeof m.siblingOrder === 'number' && m.siblingOrder > 0
            ? m.siblingOrder
            : !Number.isNaN(tail) && tail > 0
              ? tail
              : fallbackIdx + 1,
      };
    }
    let ord =
      typeof m.siblingOrder === 'number' && m.siblingOrder > 0
        ? Math.round(m.siblingOrder)
        : fallbackIdx + 1;
    let candidate = `${prefix}.${ord}`;
    while (used.has(candidate)) {
      ord += 1;
      candidate = `${prefix}.${ord}`;
    }
    used.add(candidate);
    return { no: candidate, ord };
  };

  const usedGen1 = new Set<string>();
  gen1Members.forEach((m1, idx1) => {
    const { no: no1, ord: ord1 } = pickHierarchyNo('1', m1, usedGen1, idx1);
    visitedIds.add(m1.id);
    memberNoMap[m1.id] = no1;
    const sp1 = resolveSpouseDetails(m1, familyUnits, members);
    rows.push({
      hierarchyNo: no1,
      depth: 1,
      kind: 'member',
      memberId: m1.id,
      member: m1,
      name: m1.name,
      birthDate: m1.birthDate || '',
      passedDate: m1.passedDate || '',
      spouseName: sp1.spouseName,
      spouseBirthDate: sp1.spouseBirthDate,
      spousePassedDate: sp1.spousePassedDate,
      generationLabel: '1st Gen',
      isAlive: isMemberAlive(m1),
      maritalStatus: m1.maritalStatus || (sp1.spouseName ? 'Berkahwin' : 'Bujang'),
      photoUrl: m1.photoUrl,
      spousePhotoUrl: sp1.spousePhotoUrl,
      parentId: m1.parentId,
      siblingOrder: ord1,
    });

    const children2 = getChildrenForParent(gen2Members, m1);
    const usedGen2 = new Set<string>();
    children2.forEach((m2, idx2) => {
      const { no: no2, ord: ord2 } = pickHierarchyNo(no1, m2, usedGen2, idx2);
      visitedIds.add(m2.id);
      memberNoMap[m2.id] = no2;
      const sp2 = resolveSpouseDetails(m2, familyUnits, members);
      rows.push({
        hierarchyNo: no2,
        depth: 2,
        kind: 'member',
        memberId: m2.id,
        member: m2,
        name: m2.name,
        birthDate: m2.birthDate || '',
        passedDate: m2.passedDate || '',
        spouseName: sp2.spouseName,
        spouseBirthDate: sp2.spouseBirthDate,
        spousePassedDate: sp2.spousePassedDate,
        generationLabel: '2nd Gen',
        isAlive: isMemberAlive(m2),
        maritalStatus: m2.maritalStatus || (sp2.spouseName ? 'Berkahwin' : 'Bujang'),
        photoUrl: m2.photoUrl,
        spousePhotoUrl: sp2.spousePhotoUrl,
        parentId: m2.parentId,
        siblingOrder: ord2,
      });

      const children3 = getChildrenForParent(gen3Members, m2);
      const usedGen3 = new Set<string>();
      children3.forEach((m3, idx3) => {
        const { no: no3, ord: ord3 } = pickHierarchyNo(no2, m3, usedGen3, idx3);
        visitedIds.add(m3.id);
        memberNoMap[m3.id] = no3;
        const sp3 = resolveSpouseDetails(m3, familyUnits, members);
        rows.push({
          hierarchyNo: no3,
          depth: 3,
          kind: 'member',
          memberId: m3.id,
          member: m3,
          name: m3.name,
          birthDate: m3.birthDate || '',
          passedDate: m3.passedDate || '',
          spouseName: sp3.spouseName,
          spouseBirthDate: sp3.spouseBirthDate,
          spousePassedDate: sp3.spousePassedDate,
          generationLabel: '3rd Gen',
          isAlive: isMemberAlive(m3),
          maritalStatus: m3.maritalStatus || (sp3.spouseName ? 'Berkahwin' : 'Bujang'),
          photoUrl: m3.photoUrl,
          spousePhotoUrl: sp3.spousePhotoUrl,
          parentId: m3.parentId,
          siblingOrder: ord3,
        });
      });
    });
  });

  // Append any unlinked 2nd Gen (and their 3rd Gen children) or unlinked 3rd Gen cleanly
  const unlinkedGen2 = gen2Members.filter((m) => !visitedIds.has(m.id));
  const usedUnlinkedGen2 = new Set<string>();
  unlinkedGen2.forEach((m2, idx2) => {
    const { no: no2, ord: ord2 } = pickHierarchyNo('1.0', m2, usedUnlinkedGen2, idx2);
    visitedIds.add(m2.id);
    memberNoMap[m2.id] = no2;
    const sp2 = resolveSpouseDetails(m2, familyUnits, members);
    rows.push({
      hierarchyNo: no2,
      depth: 2,
      kind: 'member',
      memberId: m2.id,
      member: m2,
      name: m2.name,
      birthDate: m2.birthDate || '',
      passedDate: m2.passedDate || '',
      spouseName: sp2.spouseName,
      spouseBirthDate: sp2.spouseBirthDate,
      spousePassedDate: sp2.spousePassedDate,
      generationLabel: '2nd Gen',
      isAlive: isMemberAlive(m2),
      maritalStatus: m2.maritalStatus || (sp2.spouseName ? 'Berkahwin' : 'Bujang'),
      photoUrl: m2.photoUrl,
      spousePhotoUrl: sp2.spousePhotoUrl,
      parentId: m2.parentId,
      siblingOrder: ord2,
    });

    const children3 = getChildrenForParent(gen3Members, m2);
    const usedGen3 = new Set<string>();
    children3.forEach((m3, idx3) => {
      const { no: no3, ord: ord3 } = pickHierarchyNo(no2, m3, usedGen3, idx3);
      visitedIds.add(m3.id);
      memberNoMap[m3.id] = no3;
      const sp3 = resolveSpouseDetails(m3, familyUnits, members);
      rows.push({
        hierarchyNo: no3,
        depth: 3,
        kind: 'member',
        memberId: m3.id,
        member: m3,
        name: m3.name,
        birthDate: m3.birthDate || '',
        passedDate: m3.passedDate || '',
        spouseName: sp3.spouseName,
        spouseBirthDate: sp3.spouseBirthDate,
        spousePassedDate: sp3.spousePassedDate,
        generationLabel: '3rd Gen',
        isAlive: isMemberAlive(m3),
        maritalStatus: m3.maritalStatus || (sp3.spouseName ? 'Berkahwin' : 'Bujang'),
        photoUrl: m3.photoUrl,
        spousePhotoUrl: sp3.spousePhotoUrl,
        parentId: m3.parentId,
        siblingOrder: ord3,
      });
    });
  });

  const unlinkedGen3 = gen3Members.filter((m) => !visitedIds.has(m.id));
  const usedUnlinkedGen3 = new Set<string>();
  unlinkedGen3.forEach((m3, idx3) => {
    const { no: no3, ord: ord3 } = pickHierarchyNo('1.0.0', m3, usedUnlinkedGen3, idx3);
    visitedIds.add(m3.id);
    memberNoMap[m3.id] = no3;
    const sp3 = resolveSpouseDetails(m3, familyUnits, members);
    rows.push({
      hierarchyNo: no3,
      depth: 3,
      kind: 'member',
      memberId: m3.id,
      member: m3,
      name: m3.name,
      birthDate: m3.birthDate || '',
      passedDate: m3.passedDate || '',
      spouseName: sp3.spouseName,
      spouseBirthDate: sp3.spouseBirthDate,
      spousePassedDate: sp3.spousePassedDate,
      generationLabel: '3rd Gen',
      isAlive: isMemberAlive(m3),
      maritalStatus: m3.maritalStatus || (sp3.spouseName ? 'Berkahwin' : 'Bujang'),
      photoUrl: m3.photoUrl,
      spousePhotoUrl: sp3.spousePhotoUrl,
      parentId: m3.parentId,
      siblingOrder: ord3,
    });
  });

  // Sort final rows keeping founder at top and ordering member rows numerically by hierarchyNo
  rows.sort((a, b) => {
    if (a.kind === 'founder' && b.kind !== 'founder') return -1;
    if (b.kind === 'founder' && a.kind !== 'founder') return 1;
    return compareHierarchyStrings(a.hierarchyNo, b.hierarchyNo);
  });

  // Oldest-first ordering inside each Generation Age Summary Table (paling tua paling atas)
  const buildGenList = (gen: GenerationLevel): GenerationPersonAgeItem[] => {
    return rows
      .filter((r) => r.kind === 'member' && r.generationLabel === gen)
      .sort((a, b) => {
        const ageDiff = parseBirthDateTimestamp(a.birthDate) - parseBirthDateTimestamp(b.birthDate);
        if (ageDiff !== 0) return ageDiff;
        return compareHierarchyStrings(a.hierarchyNo, b.hierarchyNo);
      })
      .map((r, i) => ({
        bil: i + 1,
        hierarchyNo: r.hierarchyNo,
        id: r.memberId || r.hierarchyNo,
        name: r.name,
        birthDate: r.birthDate,
        passedDate: r.passedDate,
        isAlive: r.isAlive,
      }));
  };

  const countGen = (gen: GenerationLevel) => {
    const list = members.filter((m) => m.generation === gen);
    const alive = list.filter((m) => isMemberAlive(m)).length;
    return { alive, departed: list.length - alive };
  };

  const first = countGen('1st Gen');
  const second = countGen('2nd Gen');
  const third = countGen('3rd Gen');

  return {
    rows,
    memberNoMap,
    genSummary: {
      first,
      second,
      third,
      totalAlive: first.alive + second.alive + third.alive,
      totalDeparted: first.departed + second.departed + third.departed,
    },
    firstGenList: buildGenList('1st Gen'),
    secondGenList: buildGenList('2nd Gen'),
    thirdGenList: buildGenList('3rd Gen'),
  };
}

export function parseSiblingOrderNumber(value?: string | number): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 1 && value <= 15) {
    return Math.round(value);
  }
  const raw = String(value || '').trim();
  const match = raw.match(/\d+/);
  if (!match) return undefined;
  const n = parseInt(match[0], 10);
  return n >= 1 && n <= 15 ? n : undefined;
}

export function deduplicateMembersForBirthday(members: FamilyMember[]): FamilyMember[] {
  const map = new Map<string, FamilyMember>();
  members.forEach((m) => {
    const cleanName = (m.name || '').trim().toLowerCase().replace(/\s+/g, ' ');
    const cleanBirth = (m.birthDate || '').trim();
    const key = cleanBirth ? `${cleanName}|${cleanBirth}` : `${cleanName}|${m.id}`;
    const existing = map.get(key);
    if (!existing) {
      map.set(key, { ...m });
    } else {
      map.set(key, {
        ...existing,
        photoUrl: existing.photoUrl || m.photoUrl,
        phone: existing.phone || m.phone,
        location: existing.location || m.location,
        spouse: existing.spouse || m.spouse,
        branch: existing.branch || m.branch,
        passedDate: existing.passedDate || m.passedDate,
      });
    }
  });
  return Array.from(map.values());
}

export function getSignedBirthdayDiffDays(birthDate?: string): number | null {
  const parts = String(birthDate || '').trim().split('/');
  if (parts.length < 2) return null;
  const day = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10);
  if (!day || !month || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const candidates = [today.getFullYear() - 1, today.getFullYear(), today.getFullYear() + 1].map((yr) => {
    const dt = new Date(yr, month - 1, day);
    return Math.round((dt.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  });
  let best = candidates[0];
  candidates.forEach((d) => {
    if (Math.abs(d) < Math.abs(best)) best = d;
  });
  return best;
}

export function collectDatabaseMemberNames(
  founders: Founder[],
  members: FamilyMember[],
  familyUnits: FamilyUnit[]
): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const push = (raw?: string) => {
    const clean = (raw || '').trim();
    if (!clean || clean === '-' || clean.toLowerCase() === 'pasangan') return;
    const key = clean.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    out.push(clean);
  };
  founders.forEach((f) => push(f.name));
  members.forEach((m) => {
    push(m.name);
    push(m.spouse);
  });
  familyUnits.forEach((u) => {
    push(u.husbandName);
    push(u.wifeName);
    (u.children || []).forEach((c) => push(c.name));
  });
  return out.sort((a, b) => a.localeCompare(b));
}

function escapeXml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function calcExcelAge(birthDate?: string, passedDate?: string): string {
  const b = (birthDate || '').trim();
  const parts = b.split('/');
  if (parts.length !== 3) return '-';
  const day = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10);
  const year = parseInt(parts[2], 10);
  if (!year || !month || !day) return '-';

  let endYear = new Date().getFullYear();
  let endMonth = new Date().getMonth() + 1;
  let endDay = new Date().getDate();
  if ((passedDate || '').trim()) {
    const p = passedDate!.trim().split('/');
    if (p.length === 3) {
      endDay = parseInt(p[0], 10) || endDay;
      endMonth = parseInt(p[1], 10) || endMonth;
      endYear = parseInt(p[2], 10) || endYear;
    }
  }
  let age = endYear - year;
  if (endMonth < month || (endMonth === month && endDay < day)) age -= 1;
  return age >= 0 ? String(age) : '-';
}

export function buildHierarchyExcelXml(
  founders: Founder[],
  members: FamilyMember[],
  familyUnits: FamilyUnit[]
): string {
  const hier = buildHierarchyDirectoryData(founders, members, familyUnits);

  const cell = (val: string | number, styleId = 'CellDefault', type: 'String' | 'Number' = 'String') =>
    `<Cell ss:StyleID="${styleId}"><Data ss:Type="${type}">${escapeXml(String(val))}</Data></Cell>`;

  // Sheet 1: Jadual Hierarki & Ringkasan Generasi (side-by-side layout matching family chart template)
  const maxRows = Math.max(
    hier.rows.length + 1,
    5,
    hier.firstGenList.length + 2,
    hier.secondGenList.length + 2,
    hier.thirdGenList.length + 2
  );

  const sheet1Rows: string[] = [];
  for (let rIdx = 0; rIdx < maxRows; rIdx += 1) {
    const cells: string[] = [];
    // Columns A-G: Jadual Hierarki
    if (rIdx === 0) {
      cells.push(
        cell('No.', 'HeaderNavy'),
        cell('Nama', 'HeaderNavy'),
        cell('Tarikh Lahir', 'HeaderNavy'),
        cell('Tarikh Meninggal', 'HeaderNavy'),
        cell('Pasangan', 'HeaderNavy'),
        cell('Tarikh Lahir Pasangan', 'HeaderNavy'),
        cell('Tarikh Meninggal Pasangan', 'HeaderNavy')
      );
    } else {
      const hr = hier.rows[rIdx - 1];
      if (hr) {
        const st =
          hr.kind === 'founder'
            ? 'RowFounder'
            : hr.depth === 1
              ? 'RowGen1'
              : 'CellDefault';
        cells.push(
          cell(hr.hierarchyNo, st),
          cell(hr.name, st),
          cell(hr.birthDate || '-', st),
          cell(hr.passedDate || '-', st),
          cell(hr.spouseName || '', st),
          cell(hr.spouseBirthDate || '', st),
          cell(hr.spousePassedDate || '', st)
        );
      } else {
        for (let k = 0; k < 7; k += 1) cells.push('<Cell/>');
      }
    }

    // Spacer Column H
    cells.push('<Cell/>');

    // Columns I-K: Gen Summary (Alive / Departed)
    if (rIdx === 0) {
      cells.push(cell('Gen.', 'HeaderNavy'), cell('Alive', 'HeaderNavy'), cell('Departed', 'HeaderNavy'));
    } else if (rIdx === 1) {
      cells.push(cell('1st', 'CellCenter'), cell(hier.genSummary.first.alive, 'CellCenter', 'Number'), cell(hier.genSummary.first.departed, 'CellCenter', 'Number'));
    } else if (rIdx === 2) {
      cells.push(cell('2nd', 'CellCenter'), cell(hier.genSummary.second.alive, 'CellCenter', 'Number'), cell(hier.genSummary.second.departed, 'CellCenter', 'Number'));
    } else if (rIdx === 3) {
      cells.push(cell('3rd', 'CellCenter'), cell(hier.genSummary.third.alive, 'CellCenter', 'Number'), cell(hier.genSummary.third.departed, 'CellCenter', 'Number'));
    } else if (rIdx === 4) {
      cells.push(cell('Jumlah', 'HeaderNavy'), cell(hier.genSummary.totalAlive, 'HeaderNavy', 'Number'), cell(hier.genSummary.totalDeparted, 'HeaderNavy', 'Number'));
    } else {
      cells.push('<Cell/><Cell/><Cell/>');
    }

    // Spacer Column L
    cells.push('<Cell/>');

    // Columns M-O: 1st Generation
    if (rIdx === 0) {
      cells.push(`<Cell ss:MergeAcross="2" ss:StyleID="HeaderNavy"><Data ss:Type="String">1st Generation</Data></Cell>`);
    } else if (rIdx === 1) {
      cells.push(cell('Bil.', 'HeaderNavy'), cell('Name', 'HeaderNavy'), cell('Current Age', 'HeaderNavy'));
    } else {
      const p1 = hier.firstGenList[rIdx - 2];
      if (p1) {
        cells.push(
          cell(p1.bil, 'RowSoftBlue', 'Number'),
          cell(p1.name, 'RowSoftBlue'),
          cell(p1.isAlive ? calcExcelAge(p1.birthDate) : `(${calcExcelAge(p1.birthDate, p1.passedDate)})`, 'RowSoftBlue')
        );
      } else {
        cells.push('<Cell/><Cell/><Cell/>');
      }
    }

    // Spacer Column P
    cells.push('<Cell/>');

    // Columns Q-S: 2nd Generation
    if (rIdx === 0) {
      cells.push(`<Cell ss:MergeAcross="2" ss:StyleID="HeaderGreen"><Data ss:Type="String">2nd Generation</Data></Cell>`);
    } else if (rIdx === 1) {
      cells.push(cell('Bil.', 'HeaderGreen'), cell('Name', 'HeaderGreen'), cell('Current Age', 'HeaderGreen'));
    } else {
      const p2 = hier.secondGenList[rIdx - 2];
      if (p2) {
        cells.push(
          cell(p2.bil, 'RowSoftGreen', 'Number'),
          cell(p2.name, 'RowSoftGreen'),
          cell(p2.isAlive ? calcExcelAge(p2.birthDate) : `(${calcExcelAge(p2.birthDate, p2.passedDate)})`, 'RowSoftGreen')
        );
      } else {
        cells.push('<Cell/><Cell/><Cell/>');
      }
    }

    // Spacer Column T
    cells.push('<Cell/>');

    // Columns U-W: 3rd Generation
    if (rIdx === 0) {
      cells.push(`<Cell ss:MergeAcross="2" ss:StyleID="HeaderPurple"><Data ss:Type="String">3rd Generation</Data></Cell>`);
    } else if (rIdx === 1) {
      cells.push(cell('Bil.', 'HeaderPurple'), cell('Name', 'HeaderPurple'), cell('Current Age', 'HeaderPurple'));
    } else {
      const p3 = hier.thirdGenList[rIdx - 2];
      if (p3) {
        cells.push(
          cell(p3.bil, 'RowSoftPurple', 'Number'),
          cell(p3.name, 'RowSoftPurple'),
          cell(p3.isAlive ? calcExcelAge(p3.birthDate) : `(${calcExcelAge(p3.birthDate, p3.passedDate)})`, 'RowSoftPurple')
        );
      } else {
        cells.push('<Cell/><Cell/><Cell/>');
      }
    }

    sheet1Rows.push(`<Row>${cells.join('')}</Row>`);
  }

  // Sheet 2: Template Import Direktori (dengan Senarai Drop-Down & Formula Auto No. Hierarki)
  const parentChoices = buildParentFamilyChoices(founders, members, familyUnits, hier.memberNoMap);
  const parentDropdownMap = new Map<string, string>();
  parentChoices.forEach((pc) => parentDropdownMap.set(normalizeParentKey(pc.parentId), pc.label));

  const parentNameLookup = new Map<string, string>();
  members.forEach((m) => {
    const unit = familyUnits.find(
      (u) =>
        u.id === `fam-${m.id}` ||
        u.husbandName.trim().toLowerCase() === m.name.trim().toLowerCase() ||
        u.wifeName.trim().toLowerCase() === m.name.trim().toLowerCase()
    );
    const noPrefix = hier.memberNoMap[m.id] ? `[${hier.memberNoMap[m.id]}] ` : '';
    parentNameLookup.set(m.id, `${noPrefix}${unit?.familyName || `Keluarga ${m.name}`}`);
  });

  const formulaHierarchyCell = () =>
    `<Cell ss:StyleID="CellAuto" ss:Formula="=IF(RC[-7]=&quot;&quot;,&quot;&quot;,IF(RC[-6]=&quot;1st Gen&quot;,&quot;1.&quot;&amp;IF(RC[-1]=&quot;&quot;,1,RC[-1]),IF(ISNUMBER(FIND(&quot;]&quot;,RC[2])),MID(RC[2],2,FIND(&quot;]&quot;,RC[2])-2)&amp;&quot;.&quot;&amp;IF(RC[-1]=&quot;&quot;,1,RC[-1]),IFERROR(INDEX(C,MATCH(RC[1],C[-8],0)),&quot;1&quot;)&amp;&quot;.&quot;&amp;IF(RC[-1]=&quot;&quot;,1,RC[-1]))))"><Data ss:Type="String"></Data></Cell>`;

  const importHeader = `<Row>${[
    cell('ID', 'HeaderNavy'),
    cell('Nama', 'HeaderNavy'),
    cell('Generasi', 'HeaderNavy'),
    cell('Status', 'HeaderNavy'),
    cell('Status Perkahwinan', 'HeaderNavy'),
    cell('Tarikh Lahir', 'HeaderNavy'),
    cell('Tarikh Meninggal', 'HeaderNavy'),
    cell('Urutan Anak (1-15)', 'HeaderNavy'),
    cell('No. Hierarki (Auto)', 'HeaderGreen'),
    cell('Induk (ID Ibu Bapa)', 'HeaderNavy'),
    cell('Nama Keluarga / Ibu Bapa', 'HeaderNavy'),
    cell('Pasangan', 'HeaderNavy'),
    cell('Tarikh Lahir Pasangan', 'HeaderNavy'),
    cell('Tarikh Meninggal Pasangan', 'HeaderNavy'),
    cell('Lokasi', 'HeaderNavy'),
    cell('Telefon', 'HeaderNavy'),
    cell('Cabang', 'HeaderNavy'),
  ].join('')}</Row>`;

  const importDataRows = hier.rows
    .filter((r) => r.kind === 'member' && r.member)
    .map((r) => {
      const m = r.member!;
      const pKey = normalizeParentKey(m.parentId);
      const pLabel =
        pKey === 'founders'
          ? parentDropdownMap.get('founders') || '[1] Ketua Keluarga / Pengasas'
          : parentDropdownMap.get(pKey) || parentNameLookup.get(pKey) || m.parentId || '';
      const ordVal = r.siblingOrder || 1;
      return `<Row>${[
        cell(m.id),
        cell(m.name),
        cell(m.generation),
        cell(m.status),
        cell(r.maritalStatus || (r.spouseName ? 'Berkahwin' : 'Bujang')),
        cell(m.birthDate || ''),
        cell(m.passedDate || ''),
        cell(ordVal, 'CellCenter', 'Number'),
        cell(r.hierarchyNo, 'CellAuto'),
        cell(m.parentId || 'founders'),
        cell(pLabel),
        cell(r.spouseName || ''),
        cell(r.spouseBirthDate || ''),
        cell(r.spousePassedDate || ''),
        cell(m.location || ''),
        cell(m.phone || ''),
        cell(m.branch || `Anak ke-${ordVal}`),
      ].join('')}</Row>`;
    });

  if (importDataRows.length === 0) {
    importDataRows.push(
      `<Row>${[
        cell('ahli-contoh-1'),
        cell('Contoh Anak Pertama'),
        cell('1st Gen'),
        cell('Hidup'),
        cell('Berkahwin'),
        cell('04/08/1957'),
        cell(''),
        cell(1, 'CellCenter', 'Number'),
        formulaHierarchyCell(),
        cell('founders'),
        cell(parentDropdownMap.get('founders') || '[1] Ketua Keluarga / Pengasas'),
        cell('Nama Pasangan'),
        cell('24/12/1955'),
        cell(''),
        cell('Tambunan'),
        cell('013-0000000'),
        cell('Anak ke-1'),
      ].join('')}</Row>`
    );
  }

  // Tambah 30 baris kosong siap dropdown & formula auto No. Hierarki untuk kemudahan isi ahli baharu
  for (let b = 0; b < 30; b += 1) {
    importDataRows.push(
      `<Row>${[
        cell(''),
        cell(''),
        cell(''),
        cell(''),
        cell(''),
        cell(''),
        cell(''),
        '<Cell ss:StyleID="CellCenter"><Data ss:Type="String"></Data></Cell>',
        formulaHierarchyCell(),
        cell(''),
        cell(''),
        cell(''),
        cell(''),
        cell(''),
        cell(''),
        cell(''),
        cell(''),
      ].join('')}</Row>`
    );
  }

  const totalImportRows = 1 + importDataRows.length;
  const rujukanRows = [
    `<Row>${cell('Pilihan Keluarga / Ibu Bapa (Drop-down)', 'HeaderNavy')}${cell('ID Induk', 'HeaderNavy')}</Row>`,
    ...parentChoices.map(
      (pc) => `<Row>${cell(pc.label)}${cell(pc.parentId)}</Row>`
    ),
  ];
  const rujukanEndRow = Math.max(2, rujukanRows.length);

  return `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:x="urn:schemas-microsoft-com:office:excel"
  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Names>
    <NamedRange ss:Name="SenaraiInduk" ss:RefersTo="='Rujukan Pilihan'!R2C1:R${rujukanEndRow}C1"/>
  </Names>
  <Styles>
    <Style ss:ID="Default" ss:Name="Normal">
      <Font ss:FontName="Calibri" ss:Size="10"/>
    </Style>
    <Style ss:ID="CellDefault">
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/><Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/><Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/></Borders>
    </Style>
    <Style ss:ID="CellCenter">
      <Alignment ss:Horizontal="Center"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/><Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/><Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/></Borders>
    </Style>
    <Style ss:ID="CellAuto">
      <Alignment ss:Horizontal="Center"/>
      <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#14532D"/>
      <Interior ss:Color="#F0FDF4" ss:Pattern="Solid"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#86EFAC"/><Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#86EFAC"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#86EFAC"/><Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#86EFAC"/></Borders>
    </Style>
    <Style ss:ID="HeaderNavy">
      <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#FFFFFF"/>
      <Interior ss:Color="#1E3A5F" ss:Pattern="Solid"/>
      <Alignment ss:Horizontal="Center"/>
    </Style>
    <Style ss:ID="HeaderGreen">
      <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#FFFFFF"/>
      <Interior ss:Color="#14532D" ss:Pattern="Solid"/>
      <Alignment ss:Horizontal="Center"/>
    </Style>
    <Style ss:ID="HeaderPurple">
      <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#FFFFFF"/>
      <Interior ss:Color="#581C87" ss:Pattern="Solid"/>
      <Alignment ss:Horizontal="Center"/>
    </Style>
    <Style ss:ID="RowFounder">
      <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1"/>
      <Interior ss:Color="#CFE2F3" ss:Pattern="Solid"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#94A3B8"/><Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#94A3B8"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#94A3B8"/><Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#94A3B8"/></Borders>
    </Style>
    <Style ss:ID="RowGen1">
      <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1"/>
      <Interior ss:Color="#DCFCE7" ss:Pattern="Solid"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#86EFAC"/><Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#86EFAC"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#86EFAC"/><Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#86EFAC"/></Borders>
    </Style>
    <Style ss:ID="RowSoftBlue">
      <Interior ss:Color="#EFF6FF" ss:Pattern="Solid"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#BFDBFE"/><Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#BFDBFE"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#BFDBFE"/><Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#BFDBFE"/></Borders>
    </Style>
    <Style ss:ID="RowSoftGreen">
      <Interior ss:Color="#F0FDF4" ss:Pattern="Solid"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#BBF7D0"/><Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#BBF7D0"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#BBF7D0"/><Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#BBF7D0"/></Borders>
    </Style>
    <Style ss:ID="RowSoftPurple">
      <Interior ss:Color="#FAF5FF" ss:Pattern="Solid"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E9D5FF"/><Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E9D5FF"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E9D5FF"/><Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E9D5FF"/></Borders>
    </Style>
  </Styles>
  <Worksheet ss:Name="Jadual Hierarki">
    <Table>
      <Column ss:Width="65"/>
      <Column ss:Width="175"/>
      <Column ss:Width="90"/>
      <Column ss:Width="95"/>
      <Column ss:Width="175"/>
      <Column ss:Width="105"/>
      <Column ss:Width="115"/>
      <Column ss:Width="20"/>
      <Column ss:Width="55"/>
      <Column ss:Width="60"/>
      <Column ss:Width="65"/>
      <Column ss:Width="20"/>
      <Column ss:Width="40"/>
      <Column ss:Width="165"/>
      <Column ss:Width="75"/>
      <Column ss:Width="20"/>
      <Column ss:Width="40"/>
      <Column ss:Width="165"/>
      <Column ss:Width="75"/>
      <Column ss:Width="20"/>
      <Column ss:Width="40"/>
      <Column ss:Width="165"/>
      <Column ss:Width="75"/>
      ${sheet1Rows.join('\n      ')}
    </Table>
  </Worksheet>
  <Worksheet ss:Name="Template Import Direktori">
    <Table>
      <Column ss:Width="95"/>
      <Column ss:Width="165"/>
      <Column ss:Width="85"/>
      <Column ss:Width="85"/>
      <Column ss:Width="115"/>
      <Column ss:Width="90"/>
      <Column ss:Width="95"/>
      <Column ss:Width="105"/>
      <Column ss:Width="110"/>
      <Column ss:Width="110"/>
      <Column ss:Width="220"/>
      <Column ss:Width="150"/>
      <Column ss:Width="105"/>
      <Column ss:Width="115"/>
      <Column ss:Width="115"/>
      <Column ss:Width="105"/>
      <Column ss:Width="95"/>
      ${importHeader}
      ${importDataRows.join('\n      ')}
    </Table>
    <DataValidation xmlns="urn:schemas-microsoft-com:office:excel">
      <Range>R2C3:R${totalImportRows}C3</Range>
      <Type>List</Type>
      <CellRangeList/>
      <Value>&quot;1st Gen,2nd Gen,3rd Gen&quot;</Value>
    </DataValidation>
    <DataValidation xmlns="urn:schemas-microsoft-com:office:excel">
      <Range>R2C4:R${totalImportRows}C4</Range>
      <Type>List</Type>
      <CellRangeList/>
      <Value>&quot;Hidup,Telah Pergi&quot;</Value>
    </DataValidation>
    <DataValidation xmlns="urn:schemas-microsoft-com:office:excel">
      <Range>R2C5:R${totalImportRows}C5</Range>
      <Type>List</Type>
      <CellRangeList/>
      <Value>&quot;Berkahwin,Bujang&quot;</Value>
    </DataValidation>
    <DataValidation xmlns="urn:schemas-microsoft-com:office:excel">
      <Range>R2C8:R${totalImportRows}C8</Range>
      <Type>List</Type>
      <CellRangeList/>
      <Value>&quot;1,2,3,4,5,6,7,8,9,10,11,12,13,14,15&quot;</Value>
    </DataValidation>
    <DataValidation xmlns="urn:schemas-microsoft-com:office:excel">
      <Range>R2C11:R${totalImportRows}C11</Range>
      <Type>List</Type>
      <Value>=SenaraiInduk</Value>
    </DataValidation>
  </Worksheet>
  <Worksheet ss:Name="Rujukan Pilihan">
    <Table>
      <Column ss:Width="320"/>
      <Column ss:Width="140"/>
      ${rujukanRows.join('\n      ')}
    </Table>
  </Worksheet>
</Workbook>`;
}

function escapeCsvCell(val: string | number | undefined): string {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function buildCsvTemplateFromMembers(
  founders: Founder[],
  members: FamilyMember[],
  familyUnits: FamilyUnit[]
): string {
  const hier = buildHierarchyDirectoryData(founders, members, familyUnits);
  const parentNameLookup = new Map<string, string>();
  members.forEach((m) => {
    const unit = familyUnits.find(
      (u) =>
        u.id === `fam-${m.id}` ||
        u.husbandName.trim().toLowerCase() === m.name.trim().toLowerCase() ||
        u.wifeName.trim().toLowerCase() === m.name.trim().toLowerCase()
    );
    parentNameLookup.set(m.id, unit?.familyName || `Keluarga ${m.name}`);
  });

  const headers = [
    'ID',
    'Nama',
    'Generasi',
    'Status',
    'Tarikh Lahir',
    'Cabang',
    'Lokasi',
    'Telefon',
    'Tarikh Meninggal',
    'Pasangan',
    'Tarikh Lahir Pasangan',
    'Tarikh Meninggal Pasangan',
    'Urutan Anak (1-15)',
    'No. Hierarki',
    'Induk (ID Ibu Bapa)',
    'Nama Keluarga / Ibu Bapa',
  ];

  const dataLines = hier.rows
    .filter((r) => r.kind === 'member' && r.member)
    .map((r) => {
      const m = r.member!;
      const pKey = normalizeParentKey(m.parentId);
      const pLabel =
        pKey === 'founders'
          ? 'Ketua Keluarga / Pengasas'
          : parentNameLookup.get(pKey) || m.parentId || '';
      return [
        m.id,
        m.name,
        m.generation,
        m.status,
        m.birthDate || '',
        m.branch || `Anak ke-${r.siblingOrder}`,
        m.location || '',
        m.phone || '',
        m.passedDate || '',
        r.spouseName || '',
        r.spouseBirthDate || '',
        r.spousePassedDate || '',
        r.siblingOrder || 1,
        r.hierarchyNo,
        m.parentId || 'founders',
        pLabel,
      ]
        .map(escapeCsvCell)
        .join(',');
    });

  if (dataLines.length === 0) {
    dataLines.push(
      [
        'ahli-contoh-1',
        'Contoh Anak Pertama',
        '1st Gen',
        'Hidup',
        '04/08/1957',
        'Anak ke-1',
        'Tambunan',
        '013-0000000',
        '',
        'Nama Pasangan',
        '24/12/1955',
        '',
        1,
        '1.1',
        'founders',
        'Ketua Keluarga / Pengasas',
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  return [headers.join(','), ...dataLines].join('\n');
}

export interface ParentFamilyChoice {
  id: string;
  parentId: string;
  label: string;
  familyName: string;
  parentGen: GenerationLevel | 'Pengasas';
  childGenSuggestion: GenerationLevel;
  suggestedChildGen: GenerationLevel;
  searchText: string;
}

export function buildParentFamilyChoices(
  founders: Founder[],
  members: FamilyMember[],
  familyUnits: FamilyUnit[],
  memberNoMap: Record<string, string>
): ParentFamilyChoice[] {
  const orderedFounders = normalizeFoundersOrder(founders);
  const fLabel =
    orderedFounders.map((f) => f.name.trim()).filter(Boolean).join(' & ') ||
    'Ketua Keluarga / Pengasas';
  const rootLabel = `[1] ${fLabel} (Kepala Keluarga -> Anak 1st Gen)`;
  const out: ParentFamilyChoice[] = [
    {
      id: 'founders',
      parentId: 'founders',
      label: rootLabel,
      familyName: fLabel,
      parentGen: 'Pengasas',
      childGenSuggestion: '1st Gen',
      suggestedChildGen: '1st Gen',
      searchText: `${rootLabel} ketua keluarga pengasas`.toLowerCase(),
    },
  ];

  const sorted = [...members].sort((a, b) => {
    const noA = memberNoMap[a.id];
    const noB = memberNoMap[b.id];
    if (noA && noB) {
      const cmp = compareHierarchyStrings(noA, noB);
      if (cmp !== 0) return cmp;
    }
    return compareMembersOldestFirst(a, b);
  });

  sorted.forEach((m) => {
    const unit = familyUnits.find(
      (u) =>
        u.id === `fam-${m.id}` ||
        u.husbandName.trim().toLowerCase() === m.name.trim().toLowerCase() ||
        u.wifeName.trim().toLowerCase() === m.name.trim().toLowerCase()
    );
    const famTitle = unit?.familyName || `Keluarga ${m.name}${m.spouse ? ` & ${m.spouse}` : ''}`;
    const no = memberNoMap[m.id] ? `[${memberNoMap[m.id]}] ` : '';
    const childGen: GenerationLevel = m.generation === '1st Gen' ? '2nd Gen' : '3rd Gen';
    const label = `${no}${famTitle} (Anak kepada: ${m.name} · ${m.generation})`;
    out.push({
      id: m.id,
      parentId: m.id,
      label,
      familyName: famTitle,
      parentGen: m.generation,
      childGenSuggestion: childGen,
      suggestedChildGen: childGen,
      searchText: `${label} ${m.name} ${m.spouse || ''}`.toLowerCase(),
    });
  });

  return out;
}

export function syncFamilyUnitsFromMembersPure(
  nextMembers: FamilyMember[],
  existingUnits: FamilyUnit[]
): FamilyUnit[] {
  const memberById = new Map(nextMembers.map((m) => [m.id, m]));
  const updatedExisting = existingUnits.map((u) => {
    const hLower = u.husbandName.trim().toLowerCase();
    const wLower = u.wifeName.trim().toLowerCase();
    const headMember = nextMembers.find(
      (m) =>
        u.id === `fam-${m.id}` ||
        (hLower && m.name.trim().toLowerCase() === hLower) ||
        (wLower && m.name.trim().toLowerCase() === wLower)
    );
    const unitParentNorm = normalizeParentKey(u.id);
    const directChildren = nextMembers.filter((m) => {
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
      }
    });
    directChildren.forEach((m) => {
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

    const isWifeHead =
      headMember && wLower && headMember.name.trim().toLowerCase() === wLower;

    return {
      ...u,
      generation: headMember ? headMember.generation : u.generation,
      siblingOrder: headMember?.siblingOrder ?? u.siblingOrder,
      branch: headMember?.branch || u.branch,
      husbandName:
        headMember && !isWifeHead
          ? headMember.name
          : headMember?.spouse || u.husbandName,
      wifeName:
        headMember && isWifeHead
          ? headMember.name
          : headMember?.spouse || u.wifeName,
      husbandPhotoUrl:
        headMember && !isWifeHead ? headMember.photoUrl || u.husbandPhotoUrl : u.husbandPhotoUrl,
      wifePhotoUrl:
        headMember && isWifeHead ? headMember.photoUrl || u.wifePhotoUrl : u.wifePhotoUrl,
      children: sortedKids,
    };
  });

  // Auto-create FamilyUnits for any member who has a spouse or direct children but no FamilyUnit yet
  const childrenByParent = new Map<string, FamilyMember[]>();
  nextMembers.forEach((m) => {
    const pk = normalizeParentKey(m.parentId);
    if (!pk || pk === 'founders') return;
    const arr = childrenByParent.get(pk) || [];
    arr.push(m);
    childrenByParent.set(pk, arr);
  });

  const extraUnits: FamilyUnit[] = [];
  nextMembers.forEach((m) => {
    const kids = childrenByParent.get(m.id) || [];
    if (!m.spouse && kids.length === 0) return;
    const mLower = m.name.trim().toLowerCase();
    const alreadyExists = updatedExisting.some(
      (u) =>
        u.id === `fam-${m.id}` ||
        u.husbandName.trim().toLowerCase() === mLower ||
        u.wifeName.trim().toLowerCase() === mLower
    );
    if (alreadyExists) return;
    extraUnits.push({
      id: `fam-${m.id}`,
      familyName: `Keluarga ${m.name}${m.spouse ? ` & ${m.spouse}` : ''}`,
      husbandName: m.name,
      wifeName: m.spouse || '-',
      husbandBirthDate: m.birthDate,
      husbandPassedDate: m.passedDate,
      wifeBirthDate: m.spouseBirthDate,
      wifePassedDate: m.spousePassedDate,
      generation: m.generation,
      branch: m.branch || (m.siblingOrder ? `Anak ke-${m.siblingOrder}` : 'Keluarga'),
      siblingOrder: m.siblingOrder,
      location: m.location || 'Kota Kinabalu',
      phone: m.phone,
      husbandPhotoUrl: m.photoUrl,
      children: kids
        .sort((a, b) => (a.siblingOrder ?? 99) - (b.siblingOrder ?? 99))
        .map((c) => ({
          id: c.id,
          name: c.name,
          generation: c.generation,
          birthDate: c.birthDate,
          passedDate: c.passedDate,
          siblingOrder: c.siblingOrder,
          status: c.passedDate ? 'Telah Pergi' : c.status,
          maritalStatus: c.maritalStatus || (c.spouse ? 'Berkahwin' : 'Bujang'),
          phone: c.phone,
          location: c.location,
          photoUrl: c.photoUrl,
        })),
    });
  });

  return [...updatedExisting, ...extraUnits];
}

export function mergeSyncedMembersIntoPortal(
  founders: Founder[],
  existingMembers: FamilyMember[],
  existingUnits: FamilyUnit[],
  rows: PendingImportRowSummary[]
): { members: FamilyMember[]; familyUnits: FamilyUnit[]; addedCount: number; updatedCount: number } {
  const preHier = buildHierarchyDirectoryData(founders, existingMembers, existingUnits);
  const byId = new Map<string, FamilyMember>();
  const byNameLower = new Map<string, string>();
  const byHierNo = new Map<string, string>();

  existingMembers.forEach((m) => {
    byId.set(m.id, { ...m });
    byNameLower.set(m.name.trim().toLowerCase(), m.id);
    const hNo = preHier.memberNoMap[m.id];
    if (hNo) byHierNo.set(hNo, m.id);
  });

  let addedCount = 0;
  let updatedCount = 0;
  const touchedIds: Array<{ id: string; desiredOrder?: number; gen: GenerationLevel; parentId: string }> = [];
  const pendingParentLinks: Array<{ id: string; parentRef?: string; parentNameHint?: string; hierNo?: string; gen: GenerationLevel }> = [];

  rows.forEach((row, idx) => {
    const cleanName = row.name.trim();
    if (!cleanName) return;
    const nameKey = cleanName.toLowerCase();
    const matchedId =
      (row.id && byId.has(row.id) ? row.id : undefined) ||
      byNameLower.get(nameKey);

    if (matchedId) {
      const prev = byId.get(matchedId)!;
      const nextPassed = row.passedDate !== undefined ? row.passedDate : prev.passedDate;
      const updated: FamilyMember = {
        ...prev,
        name: cleanName,
        generation: row.generation || prev.generation,
        status: nextPassed ? 'Telah Pergi' : row.status || prev.status,
        maritalStatus:
          row.maritalStatus || (row.spouse ? 'Berkahwin' : prev.maritalStatus || 'Bujang'),
        birthDate: row.birthDate || prev.birthDate,
        passedDate: nextPassed || undefined,
        spouse: row.spouse !== undefined ? row.spouse : prev.spouse,
        spouseBirthDate:
          row.spouseBirthDate !== undefined ? row.spouseBirthDate : prev.spouseBirthDate,
        spousePassedDate:
          row.spousePassedDate !== undefined ? row.spousePassedDate : prev.spousePassedDate,
        siblingOrder: row.siblingOrder ?? prev.siblingOrder,
        customHierarchyNo: row.customHierarchyNo || prev.customHierarchyNo,
        branch:
          row.branch ||
          (row.siblingOrder ? `Anak ke-${row.siblingOrder}` : prev.branch),
        location: row.location || prev.location,
        phone: row.phone !== undefined ? row.phone : prev.phone,
      };
      byId.set(matchedId, updated);
      if (row.customHierarchyNo) byHierNo.set(row.customHierarchyNo, matchedId);
      pendingParentLinks.push({
        id: matchedId,
        parentRef: row.parentRef,
        parentNameHint: row.parentNameHint,
        hierNo: row.customHierarchyNo,
        gen: updated.generation,
      });
      updatedCount += 1;
    } else {
      const newId =
        row.id && !byId.has(row.id) ? row.id : `imp-${Date.now()}-${idx}`;
      const created: FamilyMember = {
        id: newId,
        name: cleanName,
        generation: row.generation || '3rd Gen',
        status: row.passedDate ? 'Telah Pergi' : row.status || 'Hidup',
        maritalStatus: row.maritalStatus || (row.spouse ? 'Berkahwin' : 'Bujang'),
        birthDate: row.birthDate || '01/01/2000',
        passedDate: row.passedDate || undefined,
        spouse: row.spouse || undefined,
        spouseBirthDate: row.spouseBirthDate || undefined,
        spousePassedDate: row.spousePassedDate || undefined,
        siblingOrder: row.siblingOrder,
        customHierarchyNo: row.customHierarchyNo || undefined,
        parentId: 'founders',
        branch:
          row.branch || (row.siblingOrder ? `Anak ke-${row.siblingOrder}` : 'Keluarga'),
        location: row.location || 'Kota Kinabalu',
        phone: row.phone || undefined,
      };
      byId.set(newId, created);
      byNameLower.set(nameKey, newId);
      if (row.customHierarchyNo) byHierNo.set(row.customHierarchyNo, newId);
      pendingParentLinks.push({
        id: newId,
        parentRef: row.parentRef,
        parentNameHint: row.parentNameHint,
        hierNo: row.customHierarchyNo,
        gen: created.generation,
      });
      addedCount += 1;
    }
  });

  // Resolve parent links using ID, Hierarchy No prefix, or Parent/Family Name
  const allList = Array.from(byId.values());
  pendingParentLinks.forEach((link) => {
    const member = byId.get(link.id);
    if (!member) return;
    let resolvedParent = member.parentId || 'founders';

    if (link.gen === '1st Gen') {
      resolvedParent = 'founders';
    } else {
      const ref = (link.parentRef || '').trim();
      const refNorm = normalizeParentKey(ref);
      const rawHint = (link.parentNameHint || '').trim();
      const bracketMatch = rawHint.match(/^\[([^\]]+)\]/);
      const bracketHier = bracketMatch ? bracketMatch[1].trim() : '';
      const hint = rawHint
        .replace(/^\[[^\]]+\]\s*/, '')
        .replace(/\(Anak kepada:[^)]+\)/i, '')
        .replace(/^keluarga\s+/i, '')
        .split('&')[0]
        .trim()
        .toLowerCase();

      let matchedParent: string | undefined;
      if (ref && byId.has(ref)) matchedParent = ref;
      else if (refNorm && byId.has(refNorm)) matchedParent = refNorm;
      else if (ref && byHierNo.has(ref)) matchedParent = byHierNo.get(ref);
      else if (ref && byNameLower.has(ref.toLowerCase())) matchedParent = byNameLower.get(ref.toLowerCase());

      if (!matchedParent && bracketHier && byHierNo.has(bracketHier)) {
        matchedParent = byHierNo.get(bracketHier);
      }
      if (!matchedParent && link.hierNo) {
        const parts = link.hierNo.trim().split('.').filter(Boolean);
        if (parts.length > 2) {
          const parentHier = parts.slice(0, -1).join('.');
          if (byHierNo.has(parentHier)) matchedParent = byHierNo.get(parentHier);
        }
      }
      if (!matchedParent && hint) {
        const byHint = allList.find(
          (cand) =>
            cand.id !== member.id &&
            (cand.name.trim().toLowerCase() === hint ||
              cand.name.trim().toLowerCase().includes(hint))
        );
        if (byHint) matchedParent = byHint.id;
      }
      if (matchedParent) resolvedParent = matchedParent;
    }

    member.parentId = resolvedParent;
    if (member.siblingOrder) {
      touchedIds.push({
        id: member.id,
        desiredOrder: member.siblingOrder,
        gen: member.generation,
        parentId: resolvedParent,
      });
    }
  });

  let nextMembers = Array.from(byId.values());
  touchedIds.forEach((t) => {
    nextMembers = resequenceSiblingOrders(nextMembers, t.id, t.desiredOrder, t.gen, t.parentId);
  });

  const nextUnits = syncFamilyUnitsFromMembersPure(nextMembers, existingUnits);
  return { members: nextMembers, familyUnits: nextUnits, addedCount, updatedCount };
}

export function applyPendingUpdatesTemporaryOverlay(
  founders: Founder[],
  officialMembers: FamilyMember[],
  officialUnits: FamilyUnit[],
  pendingUpdates: PendingMemberUpdate[]
): {
  members: FamilyMember[];
  familyUnits: FamilyUnit[];
  pendingIds: Set<string>;
} {
  const activePending = [...pendingUpdates]
    .filter((p) => p.status === 'Pending' && p.type !== 'Permohonan Akses Edit')
    .reverse(); // chronological order so newest pending wins

  if (activePending.length === 0) {
    return {
      members: officialMembers,
      familyUnits: officialUnits,
      pendingIds: new Set<string>(),
    };
  }

  let curMembers = officialMembers.map((m) => ({ ...m }));
  let curUnits = officialUnits.map((u) => ({
    ...u,
    children: (u.children || []).map((c) => ({ ...c })),
  }));
  const pendingIds = new Set<string>();

  const patchMemberPure = (memberId: string, patch: Partial<FamilyMember>) => {
    pendingIds.add(memberId);
    const hasHier =
      patch.siblingOrder !== undefined ||
      patch.generation !== undefined ||
      patch.parentId !== undefined;
    curMembers = curMembers.map((m) => (m.id === memberId ? { ...m, ...patch } : m));
    if (hasHier) {
      curMembers = resequenceSiblingOrders(
        curMembers,
        memberId,
        patch.siblingOrder,
        patch.generation,
        patch.parentId
      );
    }
  };

  activePending.forEach((req) => {
    if (req.type === 'Import Template Ahli' && req.importRowsPayload?.length) {
      const merged = mergeSyncedMembersIntoPortal(
        founders,
        curMembers,
        curUnits,
        req.importRowsPayload
      );
      merged.members.forEach((m) => {
        const wasSame = curMembers.find(
          (o) => o.id === m.id && JSON.stringify(o) === JSON.stringify(m)
        );
        if (!wasSame) pendingIds.add(m.id);
      });
      curMembers = merged.members;
      curUnits = merged.familyUnits;
      return;
    }

    if (req.type === 'Padam Ahli' && req.deleteTargetId) {
      curMembers = curMembers
        .filter((m) => m.id !== req.deleteTargetId)
        .map((m) =>
          m.parentId === req.deleteTargetId ? { ...m, parentId: 'founders' } : m
        );
      curUnits = curUnits.filter((u) => u.id !== `fam-${req.deleteTargetId}`);
      return;
    }

    if (req.type === 'Kemas Kini Keluarga & Anak' && req.memberFamilyPayload) {
      const p = req.memberFamilyPayload;
      pendingIds.add(p.memberId);
      const existingM = curMembers.find((m) => m.id === p.memberId);
      const childIds = new Set(p.children.map((c) => c.id));
      curMembers = curMembers.filter(
        (m) => !(m.parentId === p.memberId && !childIds.has(m.id))
      );
      curMembers = curMembers.map((m) => {
        if (m.id === p.memberId) {
          return {
            ...m,
            siblingOrder: p.siblingOrder ?? m.siblingOrder,
            branch: p.siblingOrder ? `Anak ke-${p.siblingOrder}` : m.branch,
            spouse: p.spouseName || undefined,
            spouseBirthDate: p.spouseBirthDate || undefined,
            spousePassedDate: p.spousePassedDate || undefined,
            maritalStatus: p.spouseName ? 'Berkahwin' : m.maritalStatus,
            location: p.location || m.location,
            phone: p.phone ?? m.phone,
          };
        }
        const matchedC = p.children.find((c) => c.id === m.id);
        if (matchedC) {
          pendingIds.add(m.id);
          return {
            ...m,
            name: matchedC.name,
            generation: matchedC.generation,
            status: matchedC.passedDate ? 'Telah Pergi' : matchedC.status,
            maritalStatus: matchedC.maritalStatus ?? m.maritalStatus,
            birthDate: matchedC.birthDate || m.birthDate,
            passedDate: matchedC.passedDate || undefined,
            siblingOrder: matchedC.siblingOrder ?? m.siblingOrder,
            parentId: p.memberId,
            location: matchedC.location || p.location || m.location,
            phone: matchedC.phone ?? m.phone,
            photoUrl: matchedC.photoUrl ?? m.photoUrl,
          };
        }
        return m;
      });
      const existingSet = new Set(curMembers.map((m) => m.id));
      p.children.forEach((c, idx) => {
        if (!existingSet.has(c.id)) {
          pendingIds.add(c.id);
          curMembers.push({
            id: c.id,
            name: c.name,
            generation: c.generation,
            status: c.passedDate ? 'Telah Pergi' : c.status,
            maritalStatus: c.maritalStatus || 'Bujang',
            birthDate: c.birthDate || '01/01/2010',
            passedDate: c.passedDate || undefined,
            siblingOrder: c.siblingOrder ?? idx + 1,
            parentId: p.memberId,
            branch: existingM?.branch || 'Keluarga',
            location: c.location || p.location || existingM?.location || 'Kota Kinabalu',
            phone: c.phone,
            photoUrl: c.photoUrl,
          });
        }
      });
      curUnits = syncFamilyUnitsFromMembersPure(curMembers, curUnits);
      return;
    }

    if (req.type === 'Tambah Keluarga Besar' && req.familyUnitPayload) {
      const { unit, unitId } = req.familyUnitPayload;
      const isHusband = (unit.directChildRole || 'husband') === 'husband';
      const primaryName = isHusband ? unit.husbandName : unit.wifeName;
      const partnerName = isHusband
        ? unit.wifeName === '-'
          ? ''
          : unit.wifeName
        : unit.husbandName === '-'
          ? ''
          : unit.husbandName;
      const existingM = curMembers.find(
        (m) => m.name.trim().toLowerCase() === primaryName.trim().toLowerCase()
      );
      const headId = existingM?.id || `tmp-fam-${req.id}`;
      pendingIds.add(headId);
      const resolvedParent =
        unit.generation === '1st Gen' ? 'founders' : unit.parentId || existingM?.parentId || 'founders';
      if (existingM) {
        patchMemberPure(existingM.id, {
          generation: unit.generation,
          parentId: resolvedParent,
          customHierarchyNo: unit.customHierarchyNo || existingM.customHierarchyNo,
          spouse: partnerName || existingM.spouse,
          maritalStatus: partnerName ? 'Berkahwin' : existingM.maritalStatus,
          siblingOrder: unit.siblingOrder ?? existingM.siblingOrder,
          branch: unit.branch,
          location: unit.location,
          phone: unit.phone,
          photoUrl: (isHusband ? unit.husbandPhotoUrl : unit.wifePhotoUrl) || existingM.photoUrl,
        });
      } else {
        curMembers.unshift({
          id: headId,
          name: primaryName,
          generation: unit.generation,
          status: (isHusband ? unit.husbandPassedDate : unit.wifePassedDate) ? 'Telah Pergi' : 'Hidup',
          maritalStatus: partnerName ? 'Berkahwin' : 'Bujang',
          birthDate: (isHusband ? unit.husbandBirthDate : unit.wifeBirthDate) || '01/01/1980',
          passedDate: (isHusband ? unit.husbandPassedDate : unit.wifePassedDate) || undefined,
          spouse: partnerName || undefined,
          siblingOrder: unit.siblingOrder,
          customHierarchyNo: unit.customHierarchyNo || undefined,
          parentId: resolvedParent,
          branch: unit.branch,
          location: unit.location,
          phone: unit.phone,
          photoUrl: isHusband ? unit.husbandPhotoUrl : unit.wifePhotoUrl,
        });
      }
      (unit.children || []).forEach((c, idx) => {
        const cid = c.id || `tmp-c-${req.id}-${idx}`;
        pendingIds.add(cid);
        if (!curMembers.some((m) => m.id === cid)) {
          curMembers.push({
            id: cid,
            name: c.name,
            generation: c.generation,
            status: c.passedDate ? 'Telah Pergi' : c.status,
            maritalStatus: c.maritalStatus || 'Bujang',
            birthDate: c.birthDate || '01/01/2010',
            passedDate: c.passedDate || undefined,
            siblingOrder: c.siblingOrder ?? idx + 1,
            parentId: headId,
            branch: unit.branch,
            location: c.location || unit.location,
            phone: c.phone,
            photoUrl: c.photoUrl,
          });
        }
      });
      if (unitId) {
        curUnits = curUnits.map((u) => (u.id === unitId ? { ...u, ...unit } : u));
      } else {
        curUnits = syncFamilyUnitsFromMembersPure(curMembers, curUnits);
      }
      return;
    }

    if (req.type === 'Pendaftaran Bayi Baharu') {
      const tmpId = req.memberId || `tmp-${req.id}`;
      pendingIds.add(tmpId);
      const added: FamilyMember = {
        id: tmpId,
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
        branch: req.branch || 'Ahli Baharu (Sementara)',
        location: req.location || 'Kota Kinabalu',
        phone: req.phone,
        address: req.address,
        photoUrl: req.photoUrl,
      };
      curMembers = [added, ...curMembers];
      if (req.siblingOrder) {
        curMembers = resequenceSiblingOrders(
          curMembers,
          tmpId,
          req.siblingOrder,
          added.generation,
          added.parentId
        );
      }
      curUnits = syncFamilyUnitsFromMembersPure(curMembers, curUnits);
      return;
    }

    // Edit Ahli Direktori / Edit Birthday / Foto Profil / Kemas Kini Maklumat
    const targetLower = req.memberName.trim().toLowerCase();
    const matched = curMembers.find(
      (m) => m.id === req.memberId || m.name.trim().toLowerCase() === targetLower
    );
    if (matched) {
      patchMemberPure(matched.id, {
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
          req.spouseBirthDate !== undefined
            ? req.spouseBirthDate
            : matched.spouseBirthDate,
        spousePassedDate:
          req.spousePassedDate !== undefined
            ? req.spousePassedDate
            : matched.spousePassedDate,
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
      curUnits = syncFamilyUnitsFromMembersPure(curMembers, curUnits);
    }
  });

  return {
    members: curMembers,
    familyUnits: curUnits,
    pendingIds,
  };
}

/**
 * Generates ~100 realistic diverse family members:
 * - 2 Founders (No. 1)
 * - 7 First-Generation siblings (1.1 - 1.7)
 * - ~28 Second-Generation children (1.1.1 - 1.7.x)
 * - ~65 Third-Generation grandchildren (1.1.1.1 - 1.7.x.y)
 * Total: 102 records (100 descendants across Gen 1, 2, 3)
 */
export function generateDummyFamilyDataset(): {
  founders: Founder[];
  members: FamilyMember[];
  familyUnits: FamilyUnit[];
} {
  const founders: Founder[] = [
    {
      id: 'founder-husband',
      name: 'Thomas Rungus Anggat',
      birthDate: '12/04/1932',
      passedDate: '18/11/2006',
      role: 'Kepala Keluarga (Suami)',
      location: 'Tambunan, Sabah',
      bio: 'Pengasas salasilah keluarga yang membesarkan tujuh orang anak dalam suasana kasih sayang, pendidikan dan kebersamaan.',
    },
    {
      id: 'founder-wife',
      name: 'Magdalena Binti Lojumin',
      birthDate: '25/08/1936',
      passedDate: '04/03/2014',
      role: 'Ketua Keluarga (Isteri)',
      location: 'Tambunan, Sabah',
      bio: 'Pasangan sejati dan ibu penyayang kepada tujuh orang anak, puluhan cucu serta cicit di seluruh Malaysia.',
    },
  ];

  const dummySpecs: Array<{
    name: string;
    birth: string;
    passed?: string;
    spouse: string;
    spouseBirth: string;
    loc: string;
    phone: string;
    kids: Array<{
      name: string;
      birth: string;
      passed?: string;
      spouse?: string;
      spouseBirth?: string;
      loc: string;
      phone?: string;
      g3: Array<{ name: string; birth: string; loc: string }>;
    }>;
  }> = [
    {
      name: 'Clarence Thomas',
      birth: '04/06/1956',
      spouse: 'Julita Kitingan',
      spouseBirth: '19/09/1958',
      loc: 'Tambunan',
      phone: '013-8101101',
      kids: [
        {
          name: 'Adrian Clarence',
          birth: '11/02/1980',
          spouse: 'Marissa John',
          spouseBirth: '22/05/1982',
          loc: 'Kota Kinabalu',
          phone: '012-8102201',
          g3: [
            { name: 'Ethan Adrian', birth: '14/03/2008', loc: 'Kota Kinabalu' },
            { name: 'Chloe Adrian', birth: '09/11/2011', loc: 'Kota Kinabalu' },
            { name: 'Lucas Adrian', birth: '20/06/2015', loc: 'Kota Kinabalu' },
          ],
        },
        {
          name: 'Evelyn Clarence',
          birth: '18/07/1982',
          spouse: 'Daniel Moin',
          spouseBirth: '03/04/1980',
          loc: 'Penampang',
          phone: '016-8102202',
          g3: [
            { name: 'Hannah Daniel', birth: '27/01/2009', loc: 'Penampang' },
            { name: 'Noah Daniel', birth: '15/08/2013', loc: 'Penampang' },
          ],
        },
        {
          name: 'Brendon Clarence',
          birth: '29/10/1985',
          spouse: 'Sheryl Linus',
          spouseBirth: '12/12/1987',
          loc: 'Tambunan',
          phone: '014-8102203',
          g3: [
            { name: 'Sophia Brendon', birth: '05/04/2016', loc: 'Tambunan' },
            { name: 'Liam Brendon', birth: '19/09/2019', loc: 'Tambunan' },
            { name: 'Aiden Brendon', birth: '02/02/2023', loc: 'Tambunan' },
          ],
        },
        {
          name: 'Melissa Clarence',
          birth: '07/12/1989',
          loc: 'Kota Kinabalu',
          phone: '019-8102204',
          g3: [],
        },
      ],
    },
    {
      name: 'Roseline Thomas',
      birth: '15/09/1958',
      spouse: 'Wilfred Mojuntin',
      spouseBirth: '02/01/1956',
      loc: 'Penampang',
      phone: '013-8101102',
      kids: [
        {
          name: 'Kenneth Wilfred',
          birth: '23/04/1981',
          spouse: 'Diana Paulus',
          spouseBirth: '17/06/1983',
          loc: 'Penampang',
          phone: '012-8102301',
          g3: [
            { name: 'Jared Kenneth', birth: '10/05/2007', loc: 'Penampang' },
            { name: 'Megan Kenneth', birth: '21/10/2010', loc: 'Penampang' },
            { name: 'Dylan Kenneth', birth: '08/03/2014', loc: 'Penampang' },
          ],
        },
        {
          name: 'Vanessa Wilfred',
          birth: '12/08/1983',
          spouse: 'Amos Banting',
          spouseBirth: '29/09/1981',
          loc: 'Kuala Lumpur',
          phone: '017-8102302',
          g3: [
            { name: 'Kayla Amos', birth: '16/11/2012', loc: 'Kuala Lumpur' },
            { name: 'Ryan Amos', birth: '30/07/2016', loc: 'Kuala Lumpur' },
          ],
        },
        {
          name: 'Gavin Wilfred',
          birth: '04/03/1986',
          spouse: 'Farah Aloysius',
          spouseBirth: '08/05/1988',
          loc: 'Kota Kinabalu',
          phone: '013-8102303',
          g3: [
            { name: 'Zara Gavin', birth: '12/01/2018', loc: 'Kota Kinabalu' },
            { name: 'Adam Gavin', birth: '24/06/2021', loc: 'Kota Kinabalu' },
          ],
        },
        {
          name: 'Natalie Wilfred',
          birth: '19/11/1990',
          spouse: 'Kelvin Yong',
          spouseBirth: '11/02/1989',
          loc: 'Penampang',
          phone: '011-8102304',
          g3: [
            { name: 'Aria Kelvin', birth: '09/09/2022', loc: 'Penampang' },
          ],
        },
      ],
    },
    {
      name: 'Haji Azman Thomas',
      birth: '22/01/1961',
      passed: '10/08/2021',
      spouse: 'Hajah Salmah Kassim',
      spouseBirth: '14/03/1963',
      loc: 'Keningau',
      phone: '019-8101103',
      kids: [
        {
          name: 'Farhan Azman',
          birth: '05/06/1984',
          spouse: 'Nadia Razak',
          spouseBirth: '19/04/1986',
          loc: 'Keningau',
          phone: '012-8102401',
          g3: [
            { name: 'Izzat Farhan', birth: '03/02/2011', loc: 'Keningau' },
            { name: 'Dhia Farhan', birth: '22/07/2014', loc: 'Keningau' },
            { name: 'Amsyar Farhan', birth: '15/12/2018', loc: 'Keningau' },
          ],
        },
        {
          name: 'Aina Azman',
          birth: '17/09/1986',
          spouse: 'Hafizuddin Ali',
          spouseBirth: '28/11/1984',
          loc: 'Kota Kinabalu',
          phone: '013-8102402',
          g3: [
            { name: 'Naurah Hafizuddin', birth: '07/04/2013', loc: 'Kota Kinabalu' },
            { name: 'Rayyan Hafizuddin', birth: '29/08/2017', loc: 'Kota Kinabalu' },
            { name: 'Iman Hafizuddin', birth: '11/01/2021', loc: 'Kota Kinabalu' },
          ],
        },
        {
          name: 'Syafiq Azman',
          birth: '01/12/1989',
          spouse: 'Nurul Izzah',
          spouseBirth: '16/05/1991',
          loc: 'Shah Alam',
          phone: '018-8102403',
          g3: [
            { name: 'Aisyah Syafiq', birth: '18/06/2019', loc: 'Shah Alam' },
            { name: 'Umar Syafiq', birth: '04/10/2022', loc: 'Shah Alam' },
          ],
        },
        {
          name: 'Danish Azman',
          birth: '25/03/1994',
          loc: 'Keningau',
          phone: '014-8102404',
          g3: [],
        },
      ],
    },
    {
      name: 'Dominic Thomas',
      birth: '09/05/1963',
      spouse: 'Christina Pius',
      spouseBirth: '21/07/1965',
      loc: 'Kota Kinabalu',
      phone: '012-8101104',
      kids: [
        {
          name: 'Raymond Dominic',
          birth: '14/02/1987',
          spouse: 'Priscilla Siong',
          spouseBirth: '06/08/1988',
          loc: 'Kota Kinabalu',
          phone: '016-8102501',
          g3: [
            { name: 'Caleb Raymond', birth: '19/03/2015', loc: 'Kota Kinabalu' },
            { name: 'Elise Raymond', birth: '25/09/2018', loc: 'Kota Kinabalu' },
            { name: 'Isaac Raymond', birth: '13/05/2021', loc: 'Kota Kinabalu' },
          ],
        },
        {
          name: 'Clarissa Dominic',
          birth: '28/10/1989',
          spouse: 'Jerome Kinsui',
          spouseBirth: '09/12/1987',
          loc: 'Tuaran',
          phone: '013-8102502',
          g3: [
            { name: 'Mia Jerome', birth: '17/07/2017', loc: 'Tuaran' },
            { name: 'Owen Jerome', birth: '22/11/2020', loc: 'Tuaran' },
          ],
        },
        {
          name: 'Derrick Dominic',
          birth: '03/04/1992',
          spouse: 'Beatrice Wong',
          spouseBirth: '15/01/1994',
          loc: 'Kota Kinabalu',
          phone: '019-8102503',
          g3: [
            { name: 'Elena Derrick', birth: '06/08/2022', loc: 'Kota Kinabalu' },
            { name: 'Leo Derrick', birth: '14/02/2025', loc: 'Kota Kinabalu' },
          ],
        },
        {
          name: 'Steffany Dominic',
          birth: '16/08/1996',
          loc: 'Kota Kinabalu',
          phone: '011-8102504',
          g3: [],
        },
      ],
    },
    {
      name: 'Agnes Thomas',
      birth: '30/11/1965',
      spouse: 'Francis Gaim',
      spouseBirth: '18/02/1964',
      loc: 'Tuaran',
      phone: '014-8101105',
      kids: [
        {
          name: 'Leonard Francis',
          birth: '08/05/1988',
          spouse: 'Irene Petrus',
          spouseBirth: '12/09/1990',
          loc: 'Tuaran',
          phone: '012-8102601',
          g3: [
            { name: 'Marcus Leonard', birth: '10/10/2016', loc: 'Tuaran' },
            { name: 'Tessa Leonard', birth: '04/04/2019', loc: 'Tuaran' },
            { name: 'Jude Leonard', birth: '28/07/2022', loc: 'Tuaran' },
          ],
        },
        {
          name: 'Cheryl Francis',
          birth: '21/07/1990',
          spouse: 'Bernard Jumin',
          spouseBirth: '03/03/1989',
          loc: 'Sandakan',
          phone: '013-8102602',
          g3: [
            { name: 'Abigail Bernard', birth: '15/05/2018', loc: 'Sandakan' },
            { name: 'Samuel Bernard', birth: '20/12/2021', loc: 'Sandakan' },
          ],
        },
        {
          name: 'Alvin Francis',
          birth: '12/12/1993',
          spouse: 'Gloria Michael',
          spouseBirth: '25/06/1995',
          loc: 'Tuaran',
          phone: '017-8102603',
          g3: [
            { name: 'Hazel Alvin', birth: '09/03/2023', loc: 'Tuaran' },
          ],
        },
        {
          name: 'Cynthia Francis',
          birth: '04/02/1997',
          loc: 'Kuala Lumpur',
          phone: '018-8102604',
          g3: [],
        },
      ],
    },
    {
      name: 'Lawrence Thomas',
      birth: '18/03/1968',
      spouse: 'Regina Majin',
      spouseBirth: '27/04/1970',
      loc: 'Sandakan',
      phone: '016-8101106',
      kids: [
        {
          name: 'Darren Lawrence',
          birth: '19/08/1991',
          spouse: 'Yvonne Richard',
          spouseBirth: '05/11/1992',
          loc: 'Sandakan',
          phone: '012-8102701',
          g3: [
            { name: 'Gabriel Darren', birth: '11/01/2019', loc: 'Sandakan' },
            { name: 'Olivia Darren', birth: '24/06/2021', loc: 'Sandakan' },
            { name: 'Nolan Darren', birth: '08/09/2024', loc: 'Sandakan' },
          ],
        },
        {
          name: 'Fiona Lawrence',
          birth: '06/01/1994',
          spouse: 'Victor Chin',
          spouseBirth: '14/08/1992',
          loc: 'Kota Kinabalu',
          phone: '013-8102702',
          g3: [
            { name: 'Sophie Victor', birth: '19/11/2020', loc: 'Kota Kinabalu' },
            { name: 'Evan Victor', birth: '07/04/2023', loc: 'Kota Kinabalu' },
          ],
        },
        {
          name: 'Bryan Lawrence',
          birth: '29/05/1996',
          spouse: 'Kimberly Ong',
          spouseBirth: '22/07/1997',
          loc: 'Sandakan',
          phone: '019-8102703',
          g3: [
            { name: 'Mila Bryan', birth: '12/08/2024', loc: 'Sandakan' },
          ],
        },
        {
          name: 'Elaine Lawrence',
          birth: '10/10/1999',
          loc: 'Kota Kinabalu',
          phone: '014-8102704',
          g3: [],
        },
      ],
    },
    {
      name: 'Patricia Thomas',
      birth: '24/07/1971',
      spouse: 'Martin Jikun',
      spouseBirth: '13/09/1969',
      loc: 'Kuala Lumpur',
      phone: '017-8101107',
      kids: [
        {
          name: 'Jason Martin',
          birth: '15/04/1993',
          spouse: 'Michelle Tan',
          spouseBirth: '02/06/1994',
          loc: 'Kuala Lumpur',
          phone: '012-8102801',
          g3: [
            { name: 'Jayden Jason', birth: '21/03/2020', loc: 'Kuala Lumpur' },
            { name: 'Audrey Jason', birth: '14/09/2022', loc: 'Kuala Lumpur' },
            { name: 'Dylan Jason', birth: '05/01/2025', loc: 'Kuala Lumpur' },
          ],
        },
        {
          name: 'Rachel Martin',
          birth: '28/08/1995',
          spouse: 'Steven Lim',
          spouseBirth: '19/12/1993',
          loc: 'Petaling Jaya',
          phone: '016-8102802',
          g3: [
            { name: 'Phoebe Steven', birth: '18/05/2021', loc: 'Petaling Jaya' },
            { name: 'Theo Steven', birth: '29/10/2023', loc: 'Petaling Jaya' },
          ],
        },
        {
          name: 'Kevin Martin',
          birth: '11/12/1998',
          spouse: 'Stephanie Koh',
          spouseBirth: '09/04/1999',
          loc: 'Kuala Lumpur',
          phone: '018-8102803',
          g3: [
            { name: 'Klara Kevin', birth: '16/07/2024', loc: 'Kuala Lumpur' },
          ],
        },
        {
          name: 'Joanne Martin',
          birth: '03/03/2001',
          loc: 'Kuala Lumpur',
          phone: '011-8102804',
          g3: [],
        },
      ],
    },
  ];

  // Add a few extra 3rd Gen entries on elder branches so descendants reach ~100 total members
  dummySpecs[0].kids[0].g3.push({ name: 'Olivia Adrian', birth: '11/04/2018', loc: 'Kota Kinabalu' });
  dummySpecs[1].kids[0].g3.push({ name: 'Clarice Kenneth', birth: '22/09/2017', loc: 'Penampang' });
  dummySpecs[2].kids[0].g3.push({ name: 'Zarif Farhan', birth: '14/05/2022', loc: 'Keningau' });
  dummySpecs[3].kids[0].g3.push({ name: 'Lydia Raymond', birth: '03/11/2023', loc: 'Kota Kinabalu' });
  dummySpecs[4].kids[0].g3.push({ name: 'Victor Leonard', birth: '19/08/2024', loc: 'Tuaran' });
  dummySpecs[5].kids[1].g3.push({ name: 'Lucas Victor', birth: '07/02/2025', loc: 'Kota Kinabalu' });
  dummySpecs[6].kids[1].g3.push({ name: 'Chloe Steven', birth: '12/06/2025', loc: 'Petaling Jaya' });
  dummySpecs[0].kids[1].g3.push({ name: 'Grace Daniel', birth: '17/04/2017', loc: 'Penampang' });
  dummySpecs[1].kids[1].g3.push({ name: 'Liam Amos', birth: '28/12/2019', loc: 'Kuala Lumpur' });
  dummySpecs[2].kids[1].g3.push({ name: 'Hana Hafizuddin', birth: '06/08/2023', loc: 'Kota Kinabalu' });
  dummySpecs[3].kids[1].g3.push({ name: 'Avery Jerome', birth: '15/01/2023', loc: 'Tuaran' });
  dummySpecs[4].kids[1].g3.push({ name: 'Noah Bernard', birth: '21/07/2024', loc: 'Sandakan' });
  dummySpecs[5].kids[0].g3.push({ name: 'Kendra Darren', birth: '04/03/2026', loc: 'Sandakan' });
  dummySpecs[6].kids[0].g3.push({ name: 'Nadia Jason', birth: '19/11/2025', loc: 'Kuala Lumpur' });
  dummySpecs[1].kids[2].g3.push({ name: 'Elena Gavin', birth: '10/09/2024', loc: 'Kota Kinabalu' });
  dummySpecs[2].kids[2].g3.push({ name: 'Zayd Syafiq', birth: '02/02/2025', loc: 'Shah Alam' });
  dummySpecs[4].kids[2].g3.push({ name: 'Elias Alvin', birth: '14/05/2025', loc: 'Tuaran' });
  dummySpecs[6].kids[2].g3.push({ name: 'Maya Kevin', birth: '23/08/2025', loc: 'Kuala Lumpur' });

  const members: FamilyMember[] = [];
  dummySpecs.forEach((g1, idx1) => {
    const id1 = `dum-g1-${idx1 + 1}`;
    members.push({
      id: id1,
      name: g1.name,
      generation: '1st Gen',
      status: g1.passed ? 'Telah Pergi' : 'Hidup',
      maritalStatus: 'Berkahwin',
      birthDate: g1.birth,
      passedDate: g1.passed,
      spouse: g1.spouse,
      spouseBirthDate: g1.spouseBirth,
      siblingOrder: idx1 + 1,
      parentId: 'founders',
      branch: `Anak ke-${idx1 + 1}`,
      location: g1.loc,
      phone: g1.phone,
    });

    g1.kids.forEach((g2, idx2) => {
      const id2 = `dum-g2-${idx1 + 1}-${idx2 + 1}`;
      members.push({
        id: id2,
        name: g2.name,
        generation: '2nd Gen',
        status: g2.passed ? 'Telah Pergi' : 'Hidup',
        maritalStatus: g2.spouse ? 'Berkahwin' : 'Bujang',
        birthDate: g2.birth,
        passedDate: g2.passed,
        spouse: g2.spouse,
        spouseBirthDate: g2.spouseBirth,
        siblingOrder: idx2 + 1,
        parentId: id1,
        branch: `Anak ke-${idx2 + 1}`,
        location: g2.loc,
        phone: g2.phone,
      });

      g2.g3.forEach((g3, idx3) => {
        const id3 = `dum-g3-${idx1 + 1}-${idx2 + 1}-${idx3 + 1}`;
        members.push({
          id: id3,
          name: g3.name,
          generation: '3rd Gen',
          status: 'Hidup',
          maritalStatus: 'Bujang',
          birthDate: g3.birth,
          siblingOrder: idx3 + 1,
          parentId: id2,
          branch: `Anak ke-${idx3 + 1}`,
          location: g3.loc,
        });
      });
    });
  });

  const familyUnits = syncFamilyUnitsFromMembersPure(members, []);
  return { founders, members, familyUnits };
}

export function buildDummyExcelXml(): string {
  const dummy = generateDummyFamilyDataset();
  return buildHierarchyExcelXml(dummy.founders, dummy.members, dummy.familyUnits);
}



