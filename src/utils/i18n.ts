export type AppLang = 'ms' | 'en';

export const LANG_LABELS: Record<AppLang, { short: string; full: string }> = {
  ms: { short: 'BM', full: 'Bahasa Melayu Malaysia' },
  en: { short: 'EN', full: 'English' },
};

const DICT = {
  ms: {
    // Header & Nav
    addToHome: 'Add to Home Screen',
    heroWelcome: 'Selamat datang ke',
    heroDefaultPrefix: 'Portal Warisan',
    tabUtama: 'Utama',
    tabSalasilah: 'Salasilah',
    tabBirthday: 'Birthday',
    tabDirektori: 'Direktori',
    tabMemoir: 'Memoir',
    tabAcara: 'Acara & Tabung',
    tabAdmin: 'Admin',
    adminActiveNotice: 'Akses Pentadbir Aktif',
    logout: 'Log Keluar',

    // Common Actions & Modals
    close: 'Tutup',
    cancel: 'Batal',
    save: 'Simpan',
    clear: 'Kosongkan',
    edit: 'Edit',
    delete: 'Padam',
    add: 'Tambah',
    search: 'Cari...',
    uploadPhoto: 'Muat Naik Foto',
    changePhoto: 'Tukar Foto',
    pendingNoticeToast: 'Cadangan telah dihantar dan menunggu kelulusan Admin sebelum dipaparkan.',
    savedNoticeToast: 'Perubahan berjaya disimpan.',

    // Date & Family Fields
    birthDateLabel: 'Tarikh Lahir',
    deathDateLabel: 'Tarikh Meninggal (jika ada)',
    spouseLabel: 'Nama Pasangan',
    spouseBirthLabel: 'Tarikh Lahir Pasangan',
    spouseDeathLabel: 'Tarikh Meninggal Pasangan (jika ada)',
    siblingOrderLabel: 'Anak ke- berapa (1–15)',
    childNoPrefix: 'Anak ke-',
    directChildLabel: 'Anak kepada Kepala Keluarga (Keluarga Besar)',
    husbandIsChild: 'Suami adalah anak kepada Kepala Keluarga',
    wifeIsChild: 'Isteri adalah anak kepada Kepala Keluarga',
    living: 'Masih Hidup',
    departed: 'Telah Pergi',

    // Home Page
    exploreTree: 'TEROKA SALASILAH',
    checkBirthday: 'Semak Hari Jadi',
    classicPortraitBadge: 'Potret Klasik Kepala Keluarga',
    editFounderDetails: 'Edit Foto, Nama & Tarikh',
    statsTitle: 'Statistik Mengikut Generasi & Rumusan Keseluruhan',
    statsSubtitle: 'Paparan jumlah ahli, masih hidup, dan sudah meninggal bagi Generasi 1, 2 & 3.',
    totalLabel: 'JUMLAH KESELURUHAN',
    includingFounders: 'termasuk pengasas',
    peopleUnit: 'orang',
    upcomingBirthdaysTitle: 'Senarai Hari Jadi Bulan Ini & Terdekat',
    viewAllBirthdays: 'Lihat Semua Hari Jadi',
    noBirthdaysYet: 'Tiada rekod hari jadi didaftarkan lagi. Tambah ahli keluarga melalui Direktori atau Panel Admin.',
    daysLeft: 'hari lagi',
    todayBirthday: 'Hari Ini!',
    featuredMemoirsTitle: 'Album Memoir Unggulan',
    viewGallery: 'Buka Galeri',
    announcementsTitle: 'Papan Kenyataan & Acara Terjadual',
    viewEvents: 'Lihat Acara & RSVP',
    guestbookTitle: 'Buku Ucapan & Doa Keluarga',
    writeWishPlaceholder: 'Tulis ucapan atau doa untuk seluruh keluarga...',
    sendWish: 'Hantar Ucapan',
    yourNamePlaceholder: 'Nama anda',

    // Salasilah
    treeTitle: 'Salasilah Tiga Generasi',
    treeSubtitle: 'Susunan mengikut generasi dan urutan adik-beradik. Klik mana-mana ahli untuk lihat keluarga atau kemas kini.',
    filterAllGen: 'Semua Generasi',
    filterAllBranch: 'Semua Keluarga Kecil',
    allSiblings: 'Semua Adik-Beradik',

    // Birthday
    birthdayEyebrow: 'Sambutan & Ingatan Kasih',
    birthdayTitle: 'Kalendar Hari Jadi Keluarga',
    birthdaySubtitle: 'Setiap hari lahir disusun automatik mengikut tarikh terdekat. Nama bertindih telah digabungkan.',
    senderPlaceholder: 'cth: Deargold Laiwon',
    editBirthDateBtn: 'Edit Tarikh Lahir',
    sendGreetingBtn: 'Hantar Ucapan',

    // Directory
    directoryEyebrow: 'Buku Alamat & Hubungan',
    directoryTitle: 'Direktori & Lokasi Keluarga',
    lockedBannerTitle: 'Direktori Terkunci Sementara',
    unlockButton: 'Buka Kunci Direktori',
    pinPlaceholder: 'Masukkan PIN Keluarga',
    familyProgressTitle: 'Kemajuan Muat Naik Foto Mengikut Generasi',
    clickFamilyHint: 'Klik mana-mana nama keluarga untuk lihat senarai penuh ahli keluarganya.',
    familyMembersModalTitle: 'Senarai Ahli Keluarga',
    noMembersInFamily: 'Belum ada ahli/anak direkodkan di bawah keluarga ini lagi.',
    addEditFamilyBtn: 'Tambah Keluarga Besar',
    hierarchyTabTitle: 'Jadual Hierarki Keluarga',
    cardsTabTitle: 'Senarai Kad Keluarga',

    // Memoir
    memoirEyebrow: 'Kapsul Masa Digital',
    memoirTitle: 'Galeri Memoir & Garis Masa Peristiwa',
    memoirSubtitle: 'Arkib foto, rakaman suara & video pendek (maksimum 10 saat) sejarah keluarga.',
    addMemoirBtn: 'Tambah Memoir / Kapsul Masa',
    uploadFotoBtn: 'Muat Naik Foto',
    uploadAudioBtn: 'Muat Naik Audio',
    recordAudio10s: 'Rakam Suara (10s)',
    stopRecording: 'Henti Rakaman',
    uploadVideo10s: 'Muat Naik Video (Maks 10s)',
    videoTooLongErr: 'Video melebihi had 10 saat. Sila pilih video pendek 10 saat atau kurang.',
    fileTooLargeErr: 'Saiz fail terlalu besar (maks 6MB untuk simpanan pelayar).',
    allGroups: 'Semua',
    allTypes: 'Semua',

    // Admin
    exportExcelTemplate: 'Muat Turun Template Excel (.xls)',
    exportCsvBtn: 'Ekspor CSV',
    importCsvBtn: 'Impor CSV / Template',
    memoirTabsTitle: 'Urus Tab / Kategori Memoir',
    addMemoirTabPlaceholder: 'Nama tab memoir baharu...',
    dirPinTitle: 'PIN Akses Direktori Keluarga',
    currentPinLabel: 'PIN Semasa (Paparan Admin Sahaja)',
    newPinPlaceholder: 'Masukkan PIN direktori baharu (min 4 aksara)',
    updatePinBtn: 'Kemas Kini PIN Direktori',
    maritalStatusLabel: 'Status Perkahwinan',
    married: 'Berkahwin',
    single: 'Bujang',
    waWindowLocked: 'WA dibuka ±3 hari',
    resetAllBtn: 'Reset All (Kosongkan Portal)',
    resetAllWarningTitle: 'Amaran Keras: Kosongkan Semua Data Portal',
    tabungCatManageTitle: 'Urus Pilihan Jenis Majlis / Kategori Tabung',
    zoomHint: 'Klik gambar untuk zoom',
  },
  en: {
    // Header & Nav
    addToHome: 'Add to Home Screen',
    heroWelcome: 'Welcome to',
    heroDefaultPrefix: 'Heritage Portal',
    tabUtama: 'Home',
    tabSalasilah: 'Family Tree',
    tabBirthday: 'Birthdays',
    tabDirektori: 'Directory',
    tabMemoir: 'Memoir',
    tabAcara: 'Events & Fund',
    tabAdmin: 'Admin',
    adminActiveNotice: 'Admin Access Active',
    logout: 'Log Out',

    // Common Actions & Modals
    close: 'Close',
    cancel: 'Cancel',
    save: 'Save',
    clear: 'Clear',
    edit: 'Edit',
    delete: 'Delete',
    add: 'Add',
    search: 'Search...',
    uploadPhoto: 'Upload Photo',
    changePhoto: 'Change Photo',
    pendingNoticeToast: 'Submission sent and awaiting Admin approval before publishing.',
    savedNoticeToast: 'Changes saved successfully.',

    // Date & Family Fields
    birthDateLabel: 'Date of Birth',
    deathDateLabel: 'Date of Passing (if any)',
    spouseLabel: 'Spouse Name',
    spouseBirthLabel: 'Spouse Date of Birth',
    spouseDeathLabel: 'Spouse Date of Passing (if any)',
    siblingOrderLabel: 'Birth Order / Child No. (1–15)',
    childNoPrefix: 'Child #',
    directChildLabel: 'Child of Head of Family (Grand Family)',
    husbandIsChild: 'Husband is the child of Head of Family',
    wifeIsChild: 'Wife is the child of Head of Family',
    living: 'Living',
    departed: 'Departed',

    // Home Page
    exploreTree: 'EXPLORE FAMILY TREE',
    checkBirthday: 'Check Birthdays',
    classicPortraitBadge: 'Classic Portrait of Family Heads',
    editFounderDetails: 'Edit Photo, Names & Dates',
    statsTitle: 'Statistics by Generation & Overall Summary',
    statsSubtitle: 'Overview of total, living, and departed members across Generations 1, 2 & 3.',
    totalLabel: 'TOTAL MEMBERS',
    includingFounders: 'including founders',
    peopleUnit: 'members',
    upcomingBirthdaysTitle: 'This Month & Upcoming Birthdays',
    viewAllBirthdays: 'View All Birthdays',
    noBirthdaysYet: 'No birthday records registered yet. Add members via Directory or Admin Panel.',
    daysLeft: 'days left',
    todayBirthday: 'Today!',
    featuredMemoirsTitle: 'Featured Memoir Albums',
    viewGallery: 'Open Gallery',
    announcementsTitle: 'Notice Board & Scheduled Events',
    viewEvents: 'View Events & RSVP',
    guestbookTitle: 'Family Guestbook & Blessings',
    writeWishPlaceholder: 'Write a blessing or wish for the whole family...',
    sendWish: 'Post Wish',
    yourNamePlaceholder: 'Your name',

    // Salasilah
    treeTitle: 'Three-Generation Family Tree',
    treeSubtitle: 'Ordered by generation and sibling order. Click any member to view their family or update details.',
    filterAllGen: 'All Generations',
    filterAllBranch: 'All Family Units',
    allSiblings: 'All Siblings',

    // Birthday
    birthdayEyebrow: 'Celebrations & Loving Memory',
    birthdayTitle: 'Family Birthday Calendar',
    birthdaySubtitle: 'Automatically sorted by closest upcoming birthday. Duplicate entries are merged.',
    senderPlaceholder: 'e.g. Deargold Laiwon',
    editBirthDateBtn: 'Edit Birth Date',
    sendGreetingBtn: 'Send Wishes',

    // Directory
    directoryEyebrow: 'Address Book & Connections',
    directoryTitle: 'Family Directory & Locations',
    lockedBannerTitle: 'Directory Currently Locked',
    unlockButton: 'Unlock Directory',
    pinPlaceholder: 'Enter Family PIN',
    familyProgressTitle: 'Photo Upload Progress by Generation',
    clickFamilyHint: 'Click any family name to view its full list of members.',
    familyMembersModalTitle: 'Family Members Roster',
    noMembersInFamily: 'No children or members recorded under this family yet.',
    addEditFamilyBtn: 'Add Grand Family',
    hierarchyTabTitle: 'Family Hierarchy Table',
    cardsTabTitle: 'Family Cards List',

    // Memoir
    memoirEyebrow: 'Digital Time Capsule',
    memoirTitle: 'Memoir Gallery & Event Timeline',
    memoirSubtitle: 'Archive of heritage photos, voice recordings & short videos (max 10 seconds).',
    addMemoirBtn: 'Add Memoir / Time Capsule',
    uploadFotoBtn: 'Upload Photo',
    uploadAudioBtn: 'Upload Audio',
    recordAudio10s: 'Record Voice (10s)',
    stopRecording: 'Stop Recording',
    uploadVideo10s: 'Upload Video (Max 10s)',
    videoTooLongErr: 'Video exceeds the 10-second limit. Please choose a clip of 10 seconds or less.',
    fileTooLargeErr: 'File size is too large (max 6MB for browser storage).',
    allGroups: 'All',
    allTypes: 'All',

    // Admin
    exportExcelTemplate: 'Download Excel Template (.xls)',
    exportCsvBtn: 'Export CSV',
    importCsvBtn: 'Import CSV / Template',
    memoirTabsTitle: 'Manage Memoir Tabs / Categories',
    addMemoirTabPlaceholder: 'New memoir tab name...',
    dirPinTitle: 'Family Directory Access PIN',
    currentPinLabel: 'Current PIN (Admin View Only)',
    newPinPlaceholder: 'Enter new directory PIN (min 4 chars)',
    updatePinBtn: 'Update Directory PIN',
    maritalStatusLabel: 'Marital Status',
    married: 'Married',
    single: 'Single',
    waWindowLocked: 'WA open ±3 days',
    resetAllBtn: 'Reset All (Wipe Portal)',
    resetAllWarningTitle: 'Critical Warning: Reset All Portal Data',
    tabungCatManageTitle: 'Manage Event / Fund Categories',
    zoomHint: 'Click photo to zoom',
  },
} as const;

export type TranslationKey = keyof typeof DICT.ms;

export function t(lang: AppLang, key: TranslationKey): string {
  return DICT[lang]?.[key] ?? DICT.ms[key];
}

export function formatGenerationLabel(gen: string, lang: AppLang): string {
  if (lang === 'en') {
    if (gen === 'Pengasas') return 'Founders';
    return gen;
  }
  if (gen === '1st Gen') return 'Generasi 1';
  if (gen === '2nd Gen') return 'Generasi 2';
  if (gen === '3rd Gen') return 'Generasi 3';
  return gen;
}
