export const GAS_CODE_GS = `/**
 * Portal Keluarga - Google Apps Script Backend Lengkap (Code.gs)
 * Merangkumi: Salasilah, Tab Birthday & Tapisan, Admin Auth & Reset Link E-mel,
 * Logo Keluarga, 5 Template Tema Warna + Warna Tersuai, Jenis Tulisan, Layout,
 * Rename Semua Tab Utama & Admin, Add/Clear/Delete Semua Kategori, Approval Queue,
 * Acara/Banner/RSVP, Moderasi Memoir, Tabung + Resit, Audit Log, Trigger & Backup Drive.
 */

var RESET_EMAIL = 'deargold.f.laiwon@gmail.com';

function doGet(e) {
  var names = ['Index', 'index'];
  for (var i = 0; i < names.length; i++) {
    try {
      return HtmlService.createHtmlOutputFromFile(names[i])
        .setTitle('Portal Keluarga — Warisan & Salasilah')
        .addMetaTag('viewport', 'width=device-width, initial-scale=1')
        .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
    } catch (err) {}
  }
  return HtmlService.createHtmlOutput(
    '<div style="font-family:sans-serif;padding:32px;max-width:560px;margin:auto">' +
    '<h2 style="color:#be185d">Fail HTML "Index" Tidak Dijumpai</h2>' +
    '<p>Sila tambah fail HTML bernama tepat <strong>Index</strong> (<code>Index.html</code>) di panel kiri Apps Script, tampal kod dari tab <strong>2. Index.html</strong>, kemudian pilih <strong>Deploy &gt; Manage deployments &gt; Edit &gt; New version</strong>.</p>' +
    '</div>'
  ).setTitle('Portal Keluarga — Ralat Konfigurasi');
}

function getSpreadsheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (ss) return ss;
  var props = PropertiesService.getScriptProperties();
  var savedId = props.getProperty('PORTAL_SHEET_ID');
  if (savedId) {
    try {
      return SpreadsheetApp.openById(savedId);
    } catch (e) {}
  }
  var newSs = SpreadsheetApp.create('Portal Keluarga Database');
  props.setProperty('PORTAL_SHEET_ID', newSs.getId());
  return newSs;
}

function getPortalTitle_() {
  try {
    var rows = getSheetRows_('Settings');
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i].Kunci) === 'familyTitle') {
        var clean = String(rows[i].Nilai || '').trim();
        if (!clean || clean.toLowerCase() === 'portal keluarga') return 'Portal Keluarga';
        if (/^portal\\s+/i.test(clean)) return clean;
        if (/^keluarga\\s+/i.test(clean)) return 'Portal ' + clean;
        return 'Portal Keluarga ' + clean;
      }
    }
  } catch (e) {}
  return 'Portal Keluarga';
}

function hashText_(text, salt) {
  var bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    salt + ':' + text,
    Utilities.Charset.UTF_8
  );
  return bytes.map(function (b) {
    var v = (b < 0 ? b + 256 : b).toString(16);
    return v.length === 1 ? '0' + v : v;
  }).join('');
}

function getSheetConfigs_() {
  return [
    {
      name: 'Pengasas',
      headers: ['Nama', 'Tarikh Lahir', 'Tarikh Pergi', 'Lokasi', 'Foto URL'],
      rows: [
        ['', '', '', '', ''],
        ['', '', '', '', ''],
      ],
    },
    {
      name: 'Ahli',
      headers: ['ID', 'Nama', 'Generasi', 'Status', 'Tarikh Lahir', 'Tarikh Pergi', 'Pasangan', 'ParentID', 'Cabang', 'Lokasi', 'Alamat', 'Telefon', 'FotoURL', 'TarikhLahirPasangan', 'TarikhPergiPasangan', 'Urutan', 'StatusPerkahwinan', 'NoHierarki'],
      rows: [],
    },
    {
      name: 'Acara',
      headers: ['ID', 'Tajuk', 'Kategori', 'Mesej', 'Mula', 'Tamat', 'Lokasi', 'Masa', 'Aktif', 'GambarURL'],
      rows: [],
    },
    {
      name: 'Memoir',
      headers: ['ID', 'Tajuk', 'Penulis', 'Tarikh', 'Tahun', 'Acara', 'Jenis', 'MediaURL', 'Subjek', 'Kisah', 'Unggulan', 'Status'],
      rows: [],
    },
    {
      name: 'PendingUpdates',
      headers: ['ID', 'Jenis', 'Nama', 'Generasi', 'Telefon', 'Lokasi', 'Alamat', 'TarikhLahir', 'Penghantar', 'TarikhHantar', 'Status', 'TarikhPergi', 'Pasangan', 'Urutan', 'StatusAhli', 'Bahagian', 'Catatan', 'MemberID', 'ParentID', 'Cabang', 'FotoURL', 'StatusPerkahwinan', 'NoHierarki'],
      rows: [],
    },
    {
      name: 'RSVP',
      headers: ['ID', 'AcaraID', 'NamaKeluarga', 'Cabang', 'Kehadiran', 'Bilangan', 'Catatan', 'Tarikh'],
      rows: [],
    },
    {
      name: 'Tabung',
      headers: ['ID', 'Tarikh', 'Jenis', 'Kategori', 'Keterangan', 'NamaAhli', 'Jumlah', 'StatusTransfer', 'ResitURL'],
      rows: [],
    },
    {
      name: 'Guestbook',
      headers: ['ID', 'JenisSasaran', 'NamaSasaran', 'Penulis', 'Ucapan', 'Tarikh'],
      rows: [],
    },
    {
      name: 'AuditLog',
      headers: ['Masa', 'Pengguna', 'Peranan', 'Tindakan', 'Perincian'],
      rows: [],
    },
    {
      name: 'Settings',
      headers: ['Kunci', 'Nilai'],
      rows: [
        ['familyTitle', 'Portal Keluarga'],
        ['eyebrowText', 'Selamat datang ke'],
        ['heroIntro', 'Menghimpunkan salasilah tiga generasi, senarai hari jadi, direktori hubungan, galeri memoir, acara tahunan, serta tabung kebajikan keluarga. Sila tetapkan nama keluarga anda di Panel Admin.'],
        ['logoUrl', ''],
        ['classicCouplePhoto', ''],
        ['colorTheme', 'pastel-trio'],
        ['customColorEnabled', 'FALSE'],
        ['customPrimary', '#0284C7'],
        ['customSecondary', '#15803D'],
        ['customAccent', '#DB2777'],
        ['fontStyle', 'playfair-jakarta'],
        ['containerWidth', 'standard'],
        ['heroAlign', 'split-left'],
        ['blockOrder', 'hero,birthdays,generations,announcements,memoirs,guestbook'],
        ['hiddenBlocks', ''],
        ['presetMode', 'normal'],
        ['heroPhoto1', ''],
        ['heroPhoto2', ''],
        ['heroPhoto3', ''],
        ['tab_utama', 'Utama'],
        ['tab_salasilah', 'Salasilah'],
        ['tab_birthday', 'Birthday'],
        ['tab_direktori', 'Direktori'],
        ['tab_memoir', 'Memoir'],
        ['tab_acara', 'Acara & Tabung'],
        ['tab_admin', 'Admin'],
        ['admtab_penampilan', 'Tema, Tulisan & Layout'],
        ['admtab_ahli', 'Ahli & Kelulusan'],
        ['admtab_direktori', 'Direktori Keluarga'],
        ['admtab_acara', 'Acara, Banner & RSVP'],
        ['admtab_memoir', 'Moderasi Memoir'],
        ['admtab_tabung', 'Tabung Keluarga'],
        ['admtab_keselamatan', 'Keselamatan & Log'],
        ['admtab_sistem', 'Backup & Sistem'],
        ['googleSheetUrl', ''],
        ['lockDirektori', 'FALSE'],
        ['lockBirthday', 'FALSE'],
        ['lockSalasilah', 'FALSE'],
        ['allowThirdGenAddFamily', 'TRUE'],
        ['memoirTabs', 'Annual Family Gathering||Pesta Kaamatan||Lamin Toboh||Kisah Generasi 1'],
        ['tabungCategories', 'Majlis Keluarga||Yuran Tahunan||Khairat Kematian'],
      ],
    },
    {
      name: 'KeluargaBesar',
      headers: ['ID', 'NamaKeluarga', 'Suami', 'Isteri', 'Generasi', 'Cabang', 'Lokasi', 'Telefon', 'AnakJSON', 'FotoKeluarga', 'FotoSuami', 'FotoIsteri', 'Urutan', 'AnakKepada', 'ParentID', 'NoHierarki'],
      rows: [],
    },
    {
      name: 'Jadual Hierarki Excel',
      headers: ['No. Hierarki', 'Nama', 'Generasi', 'Anak Ke-', 'Nama Keluarga / Ibu Bapa', 'Tarikh Lahir (DD/MM/YYYY)', 'Tarikh Meninggal (DD/MM/YYYY)', 'Status', 'Status Perkahwinan', 'Pasangan', 'Cabang', 'Lokasi', 'Telefon', 'MemberID'],
      rows: [],
    },
  ];
}

function initSheetWithConfig_(sheet, cfg) {
  sheet.appendRow(cfg.headers);
  cfg.rows.forEach(function (r) { sheet.appendRow(r); });
  sheet.getRange(1, 1, 1, cfg.headers.length).setFontWeight('bold');
  sheet.setFrozenRows(1);
}

function ensureSheetHeaders_(sheet, expectedHeaders) {
  if (!sheet || !expectedHeaders || sheet.getLastRow() === 0) return;
  var lastCol = Math.max(1, sheet.getLastColumn());
  var curHeaders = sheet.getRange(1, 1, 1, lastCol).getDisplayValues()[0];
  for (var i = 0; i < expectedHeaders.length; i++) {
    if (curHeaders.indexOf(expectedHeaders[i]) === -1) {
      var nextCol = sheet.getLastColumn() + 1;
      sheet.getRange(1, nextCol).setValue(expectedHeaders[i]).setFontWeight('bold');
      curHeaders.push(expectedHeaders[i]);
    }
  }
}

function setupSheets() {
  var ss = getSpreadsheet_();
  getSheetConfigs_().forEach(function (cfg) {
    var sheet = ss.getSheetByName(cfg.name);
    if (!sheet) {
      sheet = ss.insertSheet(cfg.name);
      initSheetWithConfig_(sheet, cfg);
    } else if (sheet.getLastRow() === 0) {
      initSheetWithConfig_(sheet, cfg);
    } else {
      ensureSheetHeaders_(sheet, cfg.headers);
    }
  });
}

function getOrCreateSheet_(name) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(name);
  var cfg = getSheetConfigs_().filter(function (c) { return c.name === name; })[0];
  if (!sheet) {
    sheet = ss.insertSheet(name);
    if (cfg) initSheetWithConfig_(sheet, cfg);
  } else if (sheet.getLastRow() === 0) {
    if (cfg) initSheetWithConfig_(sheet, cfg);
  } else if (cfg) {
    ensureSheetHeaders_(sheet, cfg.headers);
  }
  return sheet;
}

function clearSheetDataRows_(sheetName) {
  var sheet = getOrCreateSheet_(sheetName);
  if (sheet && sheet.getLastRow() > 1) {
    sheet.deleteRows(2, sheet.getLastRow() - 1);
  }
}

function logAudit_(actor, role, action, detail) {
  var sheet = getOrCreateSheet_('AuditLog');
  if (!sheet) return;
  var ts = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm:ss');
  sheet.insertRowAfter(1);
  sheet.getRange(2, 1, 1, 5).setValues([[ts, actor, role, action, detail]]);
}

function claimFirstAdminPassword(password) {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('ADMIN_HASH')) {
    throw new Error('Kata laluan admin sudah ditetapkan. Sila log masuk.');
  }
  if (!password || password.length < 6) {
    throw new Error('Kata laluan mestilah sekurang-kurangnya 6 aksara.');
  }
  var salt = Utilities.getUuid();
  props.setProperty('ADMIN_SALT', salt);
  props.setProperty('ADMIN_HASH', hashText_(password, salt));
  props.setProperty('SESSION_VER', '1');
  logAudit_('Admin Utama', 'Super Admin', 'Aktifkan Akaun', 'Kata laluan admin pertama diaktifkan.');
  return { ok: true, token: createSessionToken_('Admin Utama', 'Super Admin') };
}

function createSessionToken_(actor, role) {
  var props = PropertiesService.getScriptProperties();
  var ver = props.getProperty('SESSION_VER') || '1';
  var secret = props.getProperty('TOKEN_SECRET');
  if (!secret) {
    secret = Utilities.getUuid();
    props.setProperty('TOKEN_SECRET', secret);
  }
  var payload = Utilities.base64Encode(JSON.stringify({
    actor: actor,
    role: role,
    ver: ver,
    exp: new Date().getTime() + 8 * 3600 * 1000
  }));
  var sig = hashText_(payload, secret);
  return payload + '.' + sig;
}

function verifyAdminToken_(token) {
  if (!token) throw new Error('Akses ditolak. Sila log masuk sebagai Admin.');
  var props = PropertiesService.getScriptProperties();
  var secret = props.getProperty('TOKEN_SECRET') || '';
  var ver = props.getProperty('SESSION_VER') || '1';
  var parts = String(token).split('.');
  if (parts.length !== 2) throw new Error('Token sesi tidak sah.');
  if (hashText_(parts[0], secret) !== parts[1]) throw new Error('Tandatangan sesi tidak sah.');
  var decoded = JSON.parse(Utilities.newBlob(Utilities.base64Decode(parts[0])).getDataAsString());
  if (decoded.ver !== ver || new Date().getTime() > decoded.exp) {
    throw new Error('Sesi telah tamat. Sila log masuk semula.');
  }
  return decoded;
}

function getCoAdminsList_() {
  var props = PropertiesService.getScriptProperties();
  var raw = props.getProperty('COADMINS_JSON');
  if (!raw) return [];
  try {
    var arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    return [];
  }
}

function saveCoAdminsList_(list) {
  PropertiesService.getScriptProperties().setProperty('COADMINS_JSON', JSON.stringify(list || []));
}

function getDirectoryPin_() {
  var props = PropertiesService.getScriptProperties();
  var pin = props.getProperty('DIRECTORY_PIN');
  if (!pin || pin === 'KELUARGA2026') {
    pin = 'emin2026';
    props.setProperty('DIRECTORY_PIN', pin);
  }
  return pin;
}

function verifyDirectoryPin(pin) {
  return { ok: String(pin || '').trim() === getDirectoryPin_() };
}

function getDirectoryPinAdmin(token) {
  verifyAdminToken_(token);
  return { ok: true, pin: getDirectoryPin_() };
}

function updateDirectoryPin(token, newPin) {
  var user = verifyAdminToken_(token);
  var clean = String(newPin || '').trim();
  if (clean.length < 4) throw new Error('PIN direktori mestilah sekurang-kurangnya 4 aksara.');
  PropertiesService.getScriptProperties().setProperty('DIRECTORY_PIN', clean);
  logAudit_(user.actor, user.role, 'PIN Direktori', 'PIN direktori keluarga dikemas kini.');
  return { ok: true, pin: clean };
}

function loginAdmin(password, username) {
  var props = PropertiesService.getScriptProperties();
  var lockedUntil = Number(props.getProperty('LOCKED_UNTIL') || '0');
  if (lockedUntil > new Date().getTime()) {
    throw new Error('Akaun dikunci sementara kerana 5 percubaan gagal.');
  }
  var uname = String(username || 'admin').trim().toLowerCase() || 'admin';
  var salt = props.getProperty('ADMIN_SALT') || '';
  var hash = props.getProperty('ADMIN_HASH') || '';
  if (!hash) throw new Error('Akaun admin belum diaktifkan.');

  var ok = false;
  var actor = 'Admin Utama';
  var role = 'Super Admin';
  if (uname === 'admin') {
    ok = hashText_(password, salt) === hash;
  } else {
    var list = getCoAdminsList_();
    var found = list.filter(function (c) { return c.username === uname && c.active !== false; })[0];
    if (found && hashText_(password, found.salt) === found.hash) {
      ok = true;
      actor = found.displayName;
      role = found.role;
    }
  }

  if (!ok) {
    var fails = Number(props.getProperty('FAIL_COUNT') || '0') + 1;
    if (fails >= 5) {
      props.setProperty('LOCKED_UNTIL', String(new Date().getTime() + 15 * 60 * 1000));
      props.setProperty('FAIL_COUNT', '0');
      throw new Error('5 percubaan gagal. Akaun dikunci selama 15 minit.');
    }
    props.setProperty('FAIL_COUNT', String(fails));
    throw new Error('ID atau kata laluan salah (' + fails + '/5).');
  }
  props.deleteProperty('FAIL_COUNT');
  props.deleteProperty('LOCKED_UNTIL');
  return { ok: true, token: createSessionToken_(actor, role), role: role, displayName: actor, directoryPin: getDirectoryPin_() };
}

function addCoAdmin(token, payload) {
  var user = verifyAdminToken_(token);
  if (user.role !== 'Super Admin') throw new Error('Hanya Super Admin boleh menambah Co-Admin.');
  var uname = String(payload.username || '').trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
  var dname = String(payload.displayName || '').trim();
  var role = String(payload.role || 'Moderator Memoir');
  var pw = String(payload.password || '');
  if (!uname || !dname || pw.length < 6) {
    throw new Error('Lengkapkan ID pengguna, nama paparan dan kata laluan (min 6 aksara).');
  }
  if (uname === 'admin') throw new Error('ID "admin" dikhaskan untuk Admin Utama.');
  var list = getCoAdminsList_();
  if (list.some(function (c) { return c.username === uname; })) {
    throw new Error('ID pengguna Co-Admin sudah wujud.');
  }
  var salt = Utilities.getUuid();
  list.push({
    username: uname,
    displayName: dname,
    role: role,
    salt: salt,
    hash: hashText_(pw, salt),
    active: true
  });
  saveCoAdminsList_(list);
  logAudit_(user.actor, user.role, 'Tambah Co-Admin', 'Menambah ' + dname + ' (' + uname + ' - ' + role + ')');
  return getDashboardData();
}

function deleteCoAdmin(token, username) {
  var user = verifyAdminToken_(token);
  if (user.role !== 'Super Admin') throw new Error('Hanya Super Admin boleh memadam Co-Admin.');
  var target = String(username || '').trim().toLowerCase();
  if (!target || target === 'admin') throw new Error('Akaun Admin Utama tidak boleh dipadam.');
  var list = getCoAdminsList_().filter(function (c) { return c.username !== target; });
  saveCoAdminsList_(list);
  logAudit_(user.actor, user.role, 'Padam Co-Admin', 'Memadam Co-Admin: ' + target);
  return getDashboardData();
}

function changeAdminPassword(token, currentPw, newPw) {
  var user = verifyAdminToken_(token);
  var props = PropertiesService.getScriptProperties();
  var salt = props.getProperty('ADMIN_SALT') || '';
  var hash = props.getProperty('ADMIN_HASH') || '';
  if (hashText_(currentPw, salt) !== hash) throw new Error('Kata laluan semasa salah.');
  if (!newPw || newPw.length < 6) throw new Error('Kata laluan baharu minimum 6 aksara.');

  var newSalt = Utilities.getUuid();
  var nextVer = String(Number(props.getProperty('SESSION_VER') || '1') + 1);
  props.setProperty('ADMIN_SALT', newSalt);
  props.setProperty('ADMIN_HASH', hashText_(newPw, newSalt));
  props.setProperty('SESSION_VER', nextVer);
  logAudit_(user.actor, user.role, 'Tukar Kata Laluan', 'Kata laluan ditukar & semua sesi lain dilog keluar.');
  return { ok: true, token: createSessionToken_(user.actor, user.role) };
}

function sendPasswordResetEmail() {
  var props = PropertiesService.getScriptProperties();
  var portalTitle = getPortalTitle_();
  var token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 12);
  var code = String(Math.floor(100000 + Math.random() * 900000));
  var expires = new Date().getTime() + 15 * 60 * 1000;
  props.setProperty('RESET_TOKEN', token);
  props.setProperty('RESET_CODE', code);
  props.setProperty('RESET_EXP', String(expires));

  var serviceUrl = '';
  try {
    serviceUrl = ScriptApp.getService().getUrl() || '';
  } catch (e) {}
  var resetLink = serviceUrl ? (serviceUrl + '?resetToken=' + encodeURIComponent(token)) : '';

  var bodyText = 'Permintaan tetapan semula kata laluan Admin ' + portalTitle + '.\\n\\n' +
    (resetLink ? ('Klik pautan reset ini untuk menetapkan kata laluan baharu:\\n' + resetLink + '\\n\\n') : '') +
    'Atau masukkan kod pengesahan 6-digit: ' + code + '\\n\\n' +
    'Pautan & kod ini sah selama 15 minit sahaja.';

  MailApp.sendEmail({
    to: RESET_EMAIL,
    subject: portalTitle + ' - Pautan Tetapan Semula Kata Laluan Admin',
    body: bodyText
  });
  logAudit_('Sistem', 'Keselamatan', 'Lupa Kata Laluan', 'Pautan reset dihantar ke ' + RESET_EMAIL);
  return { ok: true, email: RESET_EMAIL, hasLink: Boolean(resetLink) };
}

function resetPasswordWithCode(tokenOrCode, newPw) {
  var props = PropertiesService.getScriptProperties();
  var savedToken = props.getProperty('RESET_TOKEN') || '';
  var savedCode = props.getProperty('RESET_CODE') || '';
  var exp = Number(props.getProperty('RESET_EXP') || '0');
  var clean = String(tokenOrCode || '').trim();
  if (!exp || new Date().getTime() > exp || (clean !== savedToken && clean !== savedCode)) {
    throw new Error('Pautan atau kod reset tidak sah atau telah tamat tempoh.');
  }
  if (!newPw || newPw.length < 6) throw new Error('Kata laluan baharu minimum 6 aksara.');

  var newSalt = Utilities.getUuid();
  var nextVer = String(Number(props.getProperty('SESSION_VER') || '1') + 1);
  props.setProperty('ADMIN_SALT', newSalt);
  props.setProperty('ADMIN_HASH', hashText_(newPw, newSalt));
  props.setProperty('SESSION_VER', nextVer);
  props.deleteProperty('RESET_TOKEN');
  props.deleteProperty('RESET_CODE');
  props.deleteProperty('RESET_EXP');
  props.deleteProperty('FAIL_COUNT');
  props.deleteProperty('LOCKED_UNTIL');
  logAudit_('Admin Reset', 'Super Admin', 'Reset Kata Laluan', 'Kata laluan berjaya ditetapkan semula melalui pautan e-mel.');
  return { ok: true };
}

function saveSettings(token, settingsObj, auditDesc) {
  var user = verifyAdminToken_(token);
  var sheet = getOrCreateSheet_('Settings');
  var rows = sheet.getDataRange().getValues();
  Object.keys(settingsObj || {}).forEach(function (k) {
    var val = settingsObj[k] === undefined || settingsObj[k] === null ? '' : String(settingsObj[k]);
    if (val.length > 48000) {
      throw new Error('Saiz gambar/teks melebihi had Google Sheets (50,000 aksara). Sila guna gambar lebih kecil atau tampal URL.');
    }
    var found = false;
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === k) {
        sheet.getRange(i + 1, 2).setValue(val);
        found = true;
        break;
      }
    }
    if (!found) {
      sheet.appendRow([k, val]);
      rows.push([k, val]);
    }
  });
  logAudit_(user.actor, user.role, 'Penampilan & Tetapan', auditDesc || 'Mengemas kini tetapan portal.');
  return getDashboardData();
}

function getSettingValue_(key, fallback) {
  var rows = getSheetRows_('Settings');
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i].Kunci) === String(key)) {
      return (rows[i].Nilai !== undefined && rows[i].Nilai !== '') ? String(rows[i].Nilai) : (fallback || '');
    }
  }
  return fallback || '';
}

function verifyAdminPassword_(password) {
  var props = PropertiesService.getScriptProperties();
  var salt = props.getProperty('ADMIN_SALT') || '';
  var hash = props.getProperty('ADMIN_HASH') || '';
  if (!hash) return false;
  return hashText_(String(password || ''), salt) === hash;
}

function setSettingKey_(key, val) {
  var sSheet = getOrCreateSheet_('Settings');
  var sRows = sSheet.getDataRange().getValues();
  var strVal = val === undefined || val === null ? '' : String(val);
  for (var i = 1; i < sRows.length; i++) {
    if (String(sRows[i][0]) === key) {
      sSheet.getRange(i + 1, 2).setValue(strVal);
      return;
    }
  }
  sSheet.appendRow([key, strVal]);
}

function normalizeParentIdServer_(p) {
  var s = String(p || '').trim();
  if (!s || s === 'founders' || s === 'pengasas') return 'founders';
  return s.indexOf('fam-') === 0 ? s.slice(4) : s;
}

function parseDobMsServer_(dob) {
  var s = String(dob || '').trim();
  if (!s) return 9999999999999;
  var iso = s.match(/^(\\d{4})-(\\d{1,2})-(\\d{1,2})$/);
  if (iso) return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])).getTime();
  var parts = s.split('/');
  if (parts.length === 3) {
    var d = Number(parts[0]), m = Number(parts[1]), y = Number(parts[2]);
    if (y) return new Date(y, (m || 1) - 1, d || 1).getTime();
  }
  return 9999999999999;
}

function resequenceSiblingsGas_(targetId, desiredOrder, targetGen, targetParentId) {
  var sheet = getOrCreateSheet_('Ahli');
  var rows = sheet.getDataRange().getValues();
  if (rows.length < 2) return;

  var pKey = normalizeParentIdServer_(targetParentId);
  var siblings = [];
  for (var i = 1; i < rows.length; i++) {
    var rowParent = normalizeParentIdServer_(rows[i][7]);
    var rowGen = String(rows[i][2] || '');
    var sameParent = pKey === 'founders'
      ? (rowParent === 'founders' && (!targetGen || rowGen === targetGen || String(rows[i][0]) === String(targetId)))
      : (rowParent === pKey);
    if (sameParent || String(rows[i][0]) === String(targetId)) {
      if (sameParent) {
        siblings.push({
          rowIdx: i + 1,
          id: String(rows[i][0]),
          name: String(rows[i][1] || ''),
          dob: String(rows[i][4] || ''),
          branch: String(rows[i][8] || ''),
          order: rows[i][15] !== '' && rows[i][15] !== undefined ? Number(rows[i][15]) : 9999
        });
      }
    }
  }
  if (!siblings.length) return;

  siblings.sort(function (a, b) {
    if (a.order !== b.order) return a.order - b.order;
    var da = parseDobMsServer_(a.dob), db = parseDobMsServer_(b.dob);
    if (da !== db) return da - db;
    return a.name.localeCompare(b.name);
  });

  if (targetId && desiredOrder !== undefined && desiredOrder !== '' && !isNaN(Number(desiredOrder))) {
    var desiredNum = Math.max(1, Math.round(Number(desiredOrder)));
    var tIdx = -1;
    for (var k = 0; k < siblings.length; k++) {
      if (siblings[k].id === String(targetId)) { tIdx = k; break; }
    }
    if (tIdx !== -1) {
      var prevNum = siblings[tIdx].order < 9999 ? siblings[tIdx].order : null;
      var conflictIdx = -1;
      for (var c = 0; c < siblings.length; c++) {
        if (c !== tIdx && siblings[c].order === desiredNum) { conflictIdx = c; break; }
      }
      if (conflictIdx !== -1) {
        if (prevNum !== null) {
          siblings[conflictIdx].order = prevNum;
        } else {
          siblings[conflictIdx].order = desiredNum + 1;
        }
      }
      siblings[tIdx].order = desiredNum;
    }
  }

  siblings.sort(function (a, b) {
    if (a.order !== b.order) return a.order - b.order;
    var da = parseDobMsServer_(a.dob), db = parseDobMsServer_(b.dob);
    if (da !== db) return da - db;
    return a.name.localeCompare(b.name);
  });

  var usedOrders = {};
  for (var s = 0; s < siblings.length; s++) {
    var cand = (siblings[s].order < 9999 && siblings[s].order >= 1) ? Math.floor(siblings[s].order) : (s + 1);
    while (usedOrders[cand]) cand++;
    usedOrders[cand] = true;
    sheet.getRange(siblings[s].rowIdx, 16).setValue(cand);
    if (!siblings[s].branch || /^Anak\\s*ke-\\d+$/i.test(siblings[s].branch) || siblings[s].branch === 'Ahli Keluarga') {
      sheet.getRange(siblings[s].rowIdx, 9).setValue('Anak ke-' + cand);
    }
  }
}

function syncKeluargaBesarForMove_(memberId, memberName, oldParentId, newParentId, patch) {
  var famSheet = getOrCreateSheet_('KeluargaBesar');
  var fRows = famSheet.getDataRange().getValues();
  if (fRows.length < 2) return;

  var mLow = String(memberName || '').trim().toLowerCase();
  var oldKey = normalizeParentIdServer_(oldParentId);
  var newKey = normalizeParentIdServer_(newParentId);
  var childPayload = null;

  for (var f = 1; f < fRows.length; f++) {
    var uid = String(fRows[f][0] || '');
    var rawUid = uid.indexOf('fam-') === 0 ? uid.slice(4) : uid;

    // Update member's own unit metadata if promoted/demoted or order changed
    if (uid === ('fam-' + memberId)) {
      if (patch.generation) famSheet.getRange(f + 1, 5).setValue(patch.generation);
      if (patch.branch) famSheet.getRange(f + 1, 6).setValue(patch.branch);
      else if (patch.siblingOrder) famSheet.getRange(f + 1, 6).setValue('Anak ke-' + patch.siblingOrder);
      if (patch.siblingOrder !== undefined && patch.siblingOrder !== '') famSheet.getRange(f + 1, 13).setValue(Number(patch.siblingOrder));
    }

    var list = [];
    try { list = JSON.parse(fRows[f][8] || '[]'); } catch (e) { list = []; }
    if (!Array.isArray(list)) list = [];

    if (oldKey !== newKey && rawUid !== newKey) {
      var nextList = [];
      for (var c = 0; c < list.length; c++) {
        var ch = list[c];
        if (String(ch.id) === String(memberId) || (mLow && String(ch.name || '').trim().toLowerCase() === mLow)) {
          childPayload = ch;
        } else {
          nextList.push(ch);
        }
      }
      if (nextList.length !== list.length) {
        famSheet.getRange(f + 1, 9).setValue(JSON.stringify(nextList));
      }
    }
  }

  if (oldKey !== newKey && newKey !== 'founders') {
    for (var f2 = 1; f2 < fRows.length; f2++) {
      var uid2 = String(fRows[f2][0] || '');
      var rawUid2 = uid2.indexOf('fam-') === 0 ? uid2.slice(4) : uid2;
      if (rawUid2 === newKey) {
        var list2 = [];
        try { list2 = JSON.parse(fRows[f2][8] || '[]'); } catch (e2) { list2 = []; }
        if (!Array.isArray(list2)) list2 = [];
        var exists = list2.some(function (ch) {
          return String(ch.id) === String(memberId) || (mLow && String(ch.name || '').trim().toLowerCase() === mLow);
        });
        if (!exists) {
          var newEntry = childPayload || {
            id: String(memberId),
            name: String(patch.name || memberName || ''),
            generation: String(patch.generation || '2nd Gen'),
            birthDate: String(patch.birthDate || ''),
            passedDate: String(patch.passedDate || ''),
            photoUrl: String(patch.photoUrl || ''),
            maritalStatus: String(patch.maritalStatus || 'Bujang'),
            siblingOrder: patch.siblingOrder ? Number(patch.siblingOrder) : (list2.length + 1)
          };
          if (patch.generation) newEntry.generation = patch.generation;
          if (patch.siblingOrder) newEntry.siblingOrder = Number(patch.siblingOrder);
          list2.push(newEntry);
          list2.sort(function (a, b) { return (Number(a.siblingOrder) || 999) - (Number(b.siblingOrder) || 999); });
          famSheet.getRange(f2 + 1, 9).setValue(JSON.stringify(list2));
        }
        break;
      }
    }
  }
}

function addMember(token, payload) {
  var user = verifyAdminToken_(token);
  var sheet = getOrCreateSheet_('Ahli');
  var id = 'ahli-' + new Date().getTime();
  var gen = payload.generasi || '3rd Gen';
  var dob = payload.tarikhLahir || '';
  var dod = payload.tarikhPergi || '';
  var status = dod ? 'Telah Pergi' : (payload.status || 'Hidup');
  var parentId = normalizeParentIdServer_(payload.parentId || 'founders');
  var urutan = payload.urutan !== undefined && payload.urutan !== '' ? Number(payload.urutan) : '';
  var maritalStatus = payload.statusPerkahwinan || (payload.pasangan ? 'Berkahwin' : 'Bujang');
  var customNo = String(payload.noHierarki || payload.customHierarchyNo || '').trim();
  sheet.appendRow([
    id,
    payload.nama || '',
    gen,
    status,
    dob,
    dod,
    payload.pasangan || '',
    parentId,
    payload.cabang || (urutan ? ('Anak ke-' + urutan) : 'Ahli Keluarga'),
    payload.lokasi || '',
    payload.alamat || '',
    payload.telefon || '',
    '',
    payload.tarikhLahirPasangan || '',
    payload.tarikhPergiPasangan || '',
    urutan,
    maritalStatus,
    customNo
  ]);
  if (urutan !== '' && !isNaN(Number(urutan))) {
    resequenceSiblingsGas_(id, urutan, gen, parentId);
  }
  logAudit_(user.actor, user.role, 'Tambah Ahli', 'Menambah ' + (payload.nama || id));
  return getDashboardData();
}

function updateMemberField(token, memberId, generasi, status) {
  var user = verifyAdminToken_(token);
  var sheet = getOrCreateSheet_('Ahli');
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(memberId)) {
      if (generasi) sheet.getRange(i + 1, 3).setValue(generasi);
      if (status) sheet.getRange(i + 1, 4).setValue(status);
      logAudit_(user.actor, user.role, 'Kemas Kini Ahli', 'Mengubah status/generasi ' + rows[i][1]);
      break;
    }
  }
  return getDashboardData();
}

function updateMemberHierarchyGas(token, memberId, patch) {
  var user = verifyAdminToken_(token);
  var p = patch || {};
  var ok = applyMemberPatchByIdOrName_(memberId, p.name || '', p);
  if (!ok) throw new Error('Ahli tidak ditemui.');
  logAudit_(user.actor, user.role, 'Susun Hierarki', 'Mengemas kini hierarki/urutan ' + (p.name || memberId));
  return getDashboardData();
}

function moveMemberOrderGas(token, memberId, dirDelta) {
  var user = verifyAdminToken_(token);
  var sheet = getOrCreateSheet_('Ahli');
  var rows = sheet.getDataRange().getValues();
  var targetRow = -1;
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(memberId)) { targetRow = i + 1; break; }
  }
  if (targetRow === -1) throw new Error('Ahli tidak ditemui.');
  var cur = rows[targetRow - 1];
  var targetGen = String(cur[2] || '3rd Gen');
  var targetParent = normalizeParentIdServer_(cur[7]);

  var sibs = [];
  for (var k = 1; k < rows.length; k++) {
    var rp = normalizeParentIdServer_(rows[k][7]);
    var rg = String(rows[k][2] || '');
    var same = targetParent === 'founders' ? (rp === 'founders' && rg === targetGen) : (rp === targetParent);
    if (same) {
      sibs.push({
        id: String(rows[k][0]),
        name: String(rows[k][1] || ''),
        dob: String(rows[k][4] || ''),
        order: rows[k][15] !== '' && rows[k][15] !== undefined ? Number(rows[k][15]) : 9999
      });
    }
  }
  sibs.sort(function (a, b) {
    if (a.order !== b.order) return a.order - b.order;
    var da = parseDobMsServer_(a.dob), db = parseDobMsServer_(b.dob);
    if (da !== db) return da - db;
    return a.name.localeCompare(b.name);
  });
  var pos = -1;
  for (var x = 0; x < sibs.length; x++) {
    if (sibs[x].id === String(memberId)) { pos = x; break; }
  }
  if (pos !== -1) {
    var nextPos = Math.max(0, Math.min(sibs.length - 1, pos + Number(dirDelta || 0)));
    resequenceSiblingsGas_(String(memberId), nextPos + 1, targetGen, targetParent);
  }
  logAudit_(user.actor, user.role, 'Ubah Kedudukan', 'Menukar kedudukan ' + String(cur[1] || memberId));
  return getDashboardData();
}

function sortMembersByAgeGas(token, genScope) {
  var user = verifyAdminToken_(token);
  var sheet = getOrCreateSheet_('Ahli');
  var rows = sheet.getDataRange().getValues();
  if (rows.length < 2) return getDashboardData();

  var groups = {};
  for (var i = 1; i < rows.length; i++) {
    var rGen = String(rows[i][2] || '3rd Gen');
    if (genScope && genScope !== 'Semua' && rGen !== genScope) continue;
    var pk = normalizeParentIdServer_(rows[i][7]) + '||' + (normalizeParentIdServer_(rows[i][7]) === 'founders' ? rGen : '*');
    if (!groups[pk]) groups[pk] = [];
    groups[pk].push({
      rowIdx: i + 1,
      id: String(rows[i][0]),
      name: String(rows[i][1] || ''),
      dob: String(rows[i][4] || ''),
      branch: String(rows[i][8] || '')
    });
  }

  Object.keys(groups).forEach(function (gk) {
    var arr = groups[gk];
    arr.sort(function (a, b) {
      var da = parseDobMsServer_(a.dob), db = parseDobMsServer_(b.dob);
      if (da !== db) return da - db;
      return a.name.localeCompare(b.name);
    });
    for (var s = 0; s < arr.length; s++) {
      var ord = s + 1;
      sheet.getRange(arr[s].rowIdx, 16).setValue(ord);
      if (!arr[s].branch || /^Anak\\s*ke-\\d+$/i.test(arr[s].branch) || arr[s].branch === 'Ahli Keluarga') {
        sheet.getRange(arr[s].rowIdx, 9).setValue('Anak ke-' + ord);
      }
    }
  });

  logAudit_(user.actor, user.role, 'Susun Ikut Umur', 'Menyusun urutan anak paling tua ke muda (' + (genScope || 'Semua') + ')');
  return getDashboardData();
}

function applyMemberPatchByIdOrName_(memberId, memberName, patch) {
  var ahliSheet = getOrCreateSheet_('Ahli');
  var rows = ahliSheet.getDataRange().getValues();
  var targetRow = -1;
  for (var i = 1; i < rows.length; i++) {
    if (memberId && String(rows[i][0]) === String(memberId)) { targetRow = i + 1; break; }
  }
  if (targetRow === -1 && memberName) {
    var lower = String(memberName).trim().toLowerCase();
    for (var j = 1; j < rows.length; j++) {
      if (String(rows[j][1] || '').trim().toLowerCase() === lower) { targetRow = j + 1; break; }
    }
  }
  if (targetRow === -1) return false;
  var cur = rows[targetRow - 1];
  var actualId = String(cur[0]);
  var oldParentId = normalizeParentIdServer_(cur[7]);
  var nextGen = patch.generation || String(cur[2] || '3rd Gen');
  var nextParent = patch.parentId !== undefined ? normalizeParentIdServer_(patch.parentId) : oldParentId;
  var nextDob = patch.birthDate !== undefined ? patch.birthDate : cur[4];
  var nextDod = patch.passedDate !== undefined ? patch.passedDate : cur[5];
  var nextStatus = patch.status || (nextDod ? 'Telah Pergi' : (cur[3] || 'Hidup'));

  if (patch.name !== undefined && patch.name !== '') ahliSheet.getRange(targetRow, 2).setValue(patch.name);
  if (patch.generation) ahliSheet.getRange(targetRow, 3).setValue(patch.generation);
  ahliSheet.getRange(targetRow, 4).setValue(nextStatus);
  if (patch.birthDate !== undefined) ahliSheet.getRange(targetRow, 5).setValue(nextDob);
  if (patch.passedDate !== undefined) ahliSheet.getRange(targetRow, 6).setValue(nextDod);
  if (patch.spouse !== undefined) ahliSheet.getRange(targetRow, 7).setValue(patch.spouse);
  if (patch.parentId !== undefined) ahliSheet.getRange(targetRow, 8).setValue(nextParent);
  if (patch.branch !== undefined && patch.branch !== '') {
    ahliSheet.getRange(targetRow, 9).setValue(patch.branch);
  } else if (patch.siblingOrder !== undefined && patch.siblingOrder !== '') {
    ahliSheet.getRange(targetRow, 9).setValue('Anak ke-' + Number(patch.siblingOrder));
  }
  if (patch.location !== undefined) ahliSheet.getRange(targetRow, 10).setValue(patch.location);
  if (patch.address !== undefined) ahliSheet.getRange(targetRow, 11).setValue(patch.address);
  if (patch.phone !== undefined) ahliSheet.getRange(targetRow, 12).setValue(patch.phone);
  if (patch.photoUrl !== undefined && patch.photoUrl !== '') ahliSheet.getRange(targetRow, 13).setValue(patch.photoUrl);
  if (patch.spouseBirthDate !== undefined) ahliSheet.getRange(targetRow, 14).setValue(patch.spouseBirthDate);
  if (patch.spousePassedDate !== undefined) ahliSheet.getRange(targetRow, 15).setValue(patch.spousePassedDate);
  if (patch.siblingOrder !== undefined && patch.siblingOrder !== '') {
    ahliSheet.getRange(targetRow, 16).setValue(Number(patch.siblingOrder));
  }
  if (patch.maritalStatus !== undefined && patch.maritalStatus !== '') {
    ahliSheet.getRange(targetRow, 17).setValue(patch.maritalStatus);
  } else if (patch.spouse !== undefined && String(patch.spouse || '').trim() !== '') {
    ahliSheet.getRange(targetRow, 17).setValue('Berkahwin');
  }
  if (patch.customHierarchyNo !== undefined) {
    ahliSheet.getRange(targetRow, 18).setValue(String(patch.customHierarchyNo || '').trim());
  }

  if (patch.siblingOrder !== undefined || patch.parentId !== undefined || patch.generation !== undefined) {
    var desired = patch.siblingOrder !== undefined && patch.siblingOrder !== '' ? Number(patch.siblingOrder) : (cur[15] || '');
    resequenceSiblingsGas_(actualId, desired, nextGen, nextParent);
  }
  if (patch.parentId !== undefined || patch.generation !== undefined || patch.siblingOrder !== undefined) {
    syncKeluargaBesarForMove_(actualId, patch.name || cur[1], oldParentId, nextParent, patch);
  }
  if (patch.photoUrl) {
    syncUnitPhotosForMember_(actualId, patch.name || cur[1], patch.photoUrl);
  }
  return true;
}

function syncUnitPhotosForMember_(memberId, memberName, pVal) {
  var famSheet = getOrCreateSheet_('KeluargaBesar');
  var fRows = famSheet.getDataRange().getValues();
  for (var j = 1; j < fRows.length; j++) {
    var changed = false;
    if (String(fRows[j][0]) === ('fam-' + memberId) || (memberName && String(fRows[j][2]).toLowerCase() === String(memberName).toLowerCase())) {
      famSheet.getRange(j + 1, 11).setValue(pVal);
    } else if (memberName && String(fRows[j][3]).toLowerCase() === String(memberName).toLowerCase()) {
      famSheet.getRange(j + 1, 12).setValue(pVal);
    }
    var list = [];
    try { list = JSON.parse(fRows[j][8] || '[]'); } catch (e) { list = []; }
    list = list.map(function (c) {
      if (String(c.id) === String(memberId)) {
        changed = true;
        c.photoUrl = pVal;
      }
      return c;
    });
    if (changed) {
      famSheet.getRange(j + 1, 9).setValue(JSON.stringify(list));
    }
  }
}

function saveMemberEdit(token, payload) {
  var p = payload || {};
  if (p.photoUrl && String(p.photoUrl).length > 48000) {
    throw new Error('Saiz gambar melebihi had Google Sheets (50,000 aksara). Sila guna gambar lebih kecil.');
  }
  var mStatus = p.maritalStatus || (p.spouse ? 'Berkahwin' : 'Bujang');
  var customNo = p.customHierarchyNo !== undefined ? String(p.customHierarchyNo || '').trim() : '';
  if (token) {
    var user = verifyAdminToken_(token);
    var ok = applyMemberPatchByIdOrName_(p.memberId, p.name, p);
    if (!ok) {
      var sheet = getOrCreateSheet_('Ahli');
      var newId = p.memberId || ('ahli-' + new Date().getTime());
      var newParent = normalizeParentIdServer_(p.parentId || 'founders');
      var newGen = p.generation || '3rd Gen';
      sheet.appendRow([
        newId,
        p.name || '',
        newGen,
        p.passedDate ? 'Telah Pergi' : (p.status || 'Hidup'),
        p.birthDate || '',
        p.passedDate || '',
        p.spouse || '',
        newParent,
        p.branch || (p.siblingOrder ? ('Anak ke-' + p.siblingOrder) : 'Ahli Keluarga'),
        p.location || '',
        p.address || '',
        p.phone || '',
        p.photoUrl || '',
        p.spouseBirthDate || '',
        p.spousePassedDate || '',
        p.siblingOrder !== undefined && p.siblingOrder !== '' ? Number(p.siblingOrder) : '',
        mStatus,
        customNo
      ]);
      if (p.siblingOrder !== undefined && p.siblingOrder !== '') {
        resequenceSiblingsGas_(newId, Number(p.siblingOrder), newGen, newParent);
      }
    }
    logAudit_(user.actor, user.role, 'Edit Ahli', 'Mengemas kini ' + (p.name || p.memberId));
    return { dashboard: getDashboardData(), queued: false };
  }
  submitPendingUpdate({
    type: p.updateType || 'Edit Ahli Direktori',
    memberId: p.memberId || '',
    memberName: p.name || '',
    generation: p.generation || '3rd Gen',
    phone: p.phone || '',
    location: p.location || '',
    address: p.address || '',
    birthDate: p.birthDate || '',
    passedDate: p.passedDate || '',
    spouse: p.spouse || '',
    siblingOrder: p.siblingOrder !== undefined ? p.siblingOrder : '',
    memberStatus: p.passedDate ? 'Telah Pergi' : (p.status || 'Hidup'),
    targetSection: p.targetSection || 'direktori',
    notes: p.notes || '',
    parentId: p.parentId || '',
    branch: p.branch || '',
    photoUrl: p.photoUrl || '',
    maritalStatus: mStatus,
    customHierarchyNo: customNo,
    submittedBy: p.submittedBy || 'Ahli Keluarga'
  });
  return { dashboard: getDashboardData(), queued: true };
}

function requestEditAccess(payload) {
  var p = payload || {};
  return submitPendingUpdate({
    type: 'Permohonan Akses Edit',
    memberName: p.applicantName || 'Ahli Keluarga',
    generation: '-',
    phone: '',
    location: '',
    address: '',
    birthDate: '',
    targetSection: p.section || 'direktori',
    notes: p.reason || 'Memohon akses sementara untuk kemas kini data.',
    submittedBy: p.applicantName || 'Ahli Keluarga'
  });
}

function deleteMember(token, memberId) {
  var actor = 'Ahli Keluarga';
  var role = 'Direktori';
  if (token) {
    var user = verifyAdminToken_(token);
    actor = user.actor;
    role = user.role;
  } else if (getSettingValue_('lockDirektori', 'FALSE') === 'TRUE') {
    throw new Error('Bahagian Direktori dikunci oleh Admin.');
  }
  var sheet = getOrCreateSheet_('Ahli');
  var rows = sheet.getDataRange().getValues();
  var deletedName = '';
  for (var i = rows.length - 1; i >= 1; i--) {
    if (String(rows[i][0]) === String(memberId)) {
      deletedName = String(rows[i][1] || '');
      sheet.deleteRow(i + 1);
    } else if (String(rows[i][7]) === String(memberId)) {
      sheet.getRange(i + 1, 8).setValue('founders');
    }
  }
  // Sync KeluargaBesar: remove matching unit or child entry
  var famSheet = getOrCreateSheet_('KeluargaBesar');
  var fRows = famSheet.getDataRange().getValues();
  var delLow = deletedName.trim().toLowerCase();
  for (var f = fRows.length - 1; f >= 1; f--) {
    var uid = String(fRows[f][0] || '');
    var hus = String(fRows[f][2] || '').trim().toLowerCase();
    var wife = String(fRows[f][3] || '').trim().toLowerCase();
    var direct = String(fRows[f][13] || '') === 'wife' ? wife : hus;
    if (uid === ('fam-' + memberId) || (delLow && direct === delLow)) {
      famSheet.deleteRow(f + 1);
      continue;
    }
    var list = [];
    try { list = JSON.parse(fRows[f][8] || '[]'); } catch (e) { list = []; }
    if (Array.isArray(list) && list.length) {
      var filtered = list.filter(function (c) {
        return String(c.id) !== String(memberId) && (!delLow || String(c.name || '').trim().toLowerCase() !== delLow);
      });
      if (filtered.length !== list.length) {
        famSheet.getRange(f + 1, 9).setValue(JSON.stringify(filtered));
      }
    }
  }
  logAudit_(actor, role, 'Padam Ahli', 'Memadam rekod ' + (deletedName || memberId) + ' & menyelaraskan salasilah.');
  return getDashboardData();
}

function submitPendingUpdate(payload) {
  if (payload.photoUrl && String(payload.photoUrl).length > 48000) {
    throw new Error('Saiz gambar melebihi had Google Sheets (50,000 aksara).');
  }
  var sheet = getOrCreateSheet_('PendingUpdates');
  var today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm');
  sheet.appendRow([
    'REQ-' + new Date().getTime().toString().slice(-6),
    payload.type || 'Kemas Kini Maklumat',
    payload.memberName || '',
    payload.generation || '3rd Gen',
    payload.phone || '',
    payload.location || '',
    payload.address || '',
    payload.birthDate || '',
    payload.submittedBy || 'Ahli Keluarga',
    today,
    'Pending',
    payload.passedDate || '',
    payload.spouse || '',
    payload.siblingOrder !== undefined ? String(payload.siblingOrder) : '',
    payload.memberStatus || '',
    payload.targetSection || '',
    payload.notes || '',
    payload.memberId || '',
    payload.parentId || '',
    payload.branch || '',
    payload.photoUrl || '',
    payload.maritalStatus || '',
    payload.customHierarchyNo || ''
  ]);
  return getDashboardData();
}

function processPendingUpdate(token, reqId, decision) {
  var user = verifyAdminToken_(token);
  var sheet = getOrCreateSheet_('PendingUpdates');
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(reqId)) {
      sheet.getRange(i + 1, 11).setValue(decision);
      if (decision === 'Approved') {
        var rType = String(rows[i][1] || '');
        var rName = String(rows[i][2] || '');
        var rGen = String(rows[i][3] || '3rd Gen');
        var rPhone = String(rows[i][4] || '');
        var rLoc = String(rows[i][5] || '');
        var rAddr = String(rows[i][6] || '');
        var rDob = String(rows[i][7] || '');
        var rDod = String(rows[i][11] || '');
        var rSpouse = String(rows[i][12] || '');
        var rOrder = String(rows[i][13] || '');
        var rStatusAhli = String(rows[i][14] || '');
        var rSection = String(rows[i][15] || '');
        var rMemberId = String(rows[i][17] || '');
        var rParentId = String(rows[i][18] || '');
        var rBranch = String(rows[i][19] || '');
        var rPhoto = String(rows[i][20] || '');
        var rMarital = String(rows[i][21] || '') || (rSpouse ? 'Berkahwin' : 'Bujang');
        var rCustomNo = String(rows[i][22] || '').trim();

        if (rType === 'Permohonan Akses Edit') {
          var lockKey = rSection === 'birthday' ? 'lockBirthday' : (rSection === 'salasilah' ? 'lockSalasilah' : 'lockDirektori');
          setSettingKey_(lockKey, 'FALSE');
          logAudit_(user.actor, user.role, 'Buka Kunci Edit', 'Meluluskan permohonan akses edit bahagian ' + rSection + ' oleh ' + rName);
        } else if (rType === 'Padam Ahli') {
          if (rMemberId) {
            deleteMember(token, rMemberId);
          }
          logAudit_(user.actor, user.role, 'Kelulusan Padam', 'Padam ahli diluluskan untuk ' + rName);
        } else if (rType === 'Import Template Ahli') {
          var notesRaw = String(rows[i][16] || '');
          var jsonStr = notesRaw.indexOf('ROWS_JSON:') === 0 ? notesRaw.slice(10) : '';
          if (jsonStr) {
            try {
              var parsedRows = JSON.parse(jsonStr);
              applyImportedRowsServer_(parsedRows, 'Template Diluluskan (' + rName + ')');
            } catch (errImp) {}
          }
          logAudit_(user.actor, user.role, 'Kelulusan Import Template', 'Import template diluluskan: ' + rName);
        } else if (rType === 'Kemas Kini Keluarga & Anak' || rType === 'Tambah Keluarga Besar') {
          var uNotes = String(rows[i][16] || '');
          var uJson = uNotes.indexOf('UNIT_JSON:') === 0 ? uNotes.slice(10) : '';
          if (uJson) {
            try {
              var uPayload = JSON.parse(uJson);
              if (rType === 'Kemas Kini Keluarga & Anak') saveMemberFamily(uPayload);
              else saveFamilyUnit(uPayload);
            } catch (errU) {}
          }
          logAudit_(user.actor, user.role, 'Kelulusan Keluarga', rType + ' diluluskan untuk ' + rName);
        } else if (rType === 'Edit Ahli Direktori' || rType === 'Edit Birthday' || rType === 'Kemas Kini Maklumat' || rType === 'Foto Profil') {
          var patched = applyMemberPatchByIdOrName_(rMemberId, rName, {
            name: rName,
            generation: rGen !== '-' ? rGen : undefined,
            phone: rPhone || undefined,
            location: rLoc || undefined,
            address: rAddr || undefined,
            birthDate: rDob || undefined,
            passedDate: rDod,
            spouse: rSpouse || undefined,
            siblingOrder: rOrder !== '' ? Number(rOrder) : undefined,
            status: rStatusAhli || (rDod ? 'Telah Pergi' : undefined),
            parentId: rParentId || undefined,
            branch: rBranch || undefined,
            photoUrl: rPhoto || undefined,
            maritalStatus: rMarital,
            customHierarchyNo: rCustomNo || undefined
          });
          if (!patched && rType !== 'Foto Profil') {
            var ahliSheet = getOrCreateSheet_('Ahli');
            var newIdP = rMemberId || ('ahli-' + new Date().getTime());
            var pNormP = normalizeParentIdServer_(rParentId || 'founders');
            ahliSheet.appendRow([
              newIdP,
              rName, rGen || '3rd Gen', rDod ? 'Telah Pergi' : (rStatusAhli || 'Hidup'),
              rDob, rDod, rSpouse, pNormP, rBranch || 'Ahli Diluluskan',
              rLoc || 'Kota Kinabalu', rAddr, rPhone, rPhoto, '', '', rOrder !== '' ? Number(rOrder) : '', rMarital, rCustomNo
            ]);
            if (rOrder !== '' && !isNaN(Number(rOrder))) {
              resequenceSiblingsGas_(newIdP, Number(rOrder), rGen || '3rd Gen', pNormP);
            }
          }
          logAudit_(user.actor, user.role, 'Kelulusan Edit', rType + ' diluluskan untuk ' + rName);
        } else {
          var ahliSheet2 = getOrCreateSheet_('Ahli');
          var newIdA = 'ahli-' + new Date().getTime();
          var pNormA = normalizeParentIdServer_(rParentId || 'founders');
          ahliSheet2.appendRow([
            newIdA,
            rName,
            rGen || '3rd Gen',
            rDod ? 'Telah Pergi' : 'Hidup',
            rDob || '01/01/2026',
            rDod,
            rSpouse,
            pNormA,
            rBranch || 'Ahli Diluluskan',
            rLoc || 'Kota Kinabalu',
            rAddr,
            rPhone,
            rPhoto,
            '', '', rOrder !== '' ? Number(rOrder) : '', rMarital, rCustomNo
          ]);
          if (rOrder !== '' && !isNaN(Number(rOrder))) {
            resequenceSiblingsGas_(newIdA, Number(rOrder), rGen || '3rd Gen', pNormA);
          }
          logAudit_(user.actor, user.role, 'Kelulusan Ahli', 'Approved: ' + rName);
        }
        try { syncPortalToExcelSheetInternal_(); } catch (errSync) {}
      } else {
        logAudit_(user.actor, user.role, 'Kelulusan Ahli', decision + ': ' + rows[i][2]);
      }
      break;
    }
  }
  return getDashboardData();
}

function clearProcessedPending(token) {
  var user = verifyAdminToken_(token);
  var sheet = getOrCreateSheet_('PendingUpdates');
  var rows = sheet.getDataRange().getValues();
  for (var i = rows.length - 1; i >= 1; i--) {
    if (String(rows[i][10]) !== 'Pending') {
      sheet.deleteRow(i + 1);
    }
  }
  logAudit_(user.actor, user.role, 'Kelulusan Ahli', 'Membersihkan permohonan selesai.');
  return getDashboardData();
}

function addBanner(token, payload) {
  var user = verifyAdminToken_(token);
  var imgUrl = String(payload.gambarUrl || '');
  if (imgUrl.length > 48000) {
    throw new Error('Saiz gambar acara melebihi had Google Sheets (50,000 aksara). Sila guna gambar lebih kecil atau tampal URL.');
  }
  var sheet = getOrCreateSheet_('Acara');
  sheet.appendRow([
    'evt-' + new Date().getTime().toString().slice(-6),
    payload.tajuk || '',
    payload.kategori || 'Gathering',
    payload.mesej || '',
    payload.mula || '',
    payload.tamat || '',
    payload.lokasi || '',
    payload.masa || '',
    'TRUE',
    imgUrl
  ]);
  logAudit_(user.actor, user.role, 'Jadual Banner', 'Menambah banner: ' + payload.tajuk);
  return getDashboardData();
}

function updateBannerImage(bannerId, gambarUrl) {
  var gVal = String(gambarUrl || '');
  if (gVal.length > 48000) {
    throw new Error('Saiz gambar acara melebihi had Google Sheets (50,000 aksara).');
  }
  var sheet = getOrCreateSheet_('Acara');
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(bannerId)) {
      sheet.getRange(i + 1, 10).setValue(gVal);
      break;
    }
  }
  return getDashboardData();
}

function deleteBanner(token, bannerId) {
  var user = verifyAdminToken_(token);
  var sheet = getOrCreateSheet_('Acara');
  var rows = sheet.getDataRange().getValues();
  for (var i = rows.length - 1; i >= 1; i--) {
    if (String(rows[i][0]) === String(bannerId)) {
      sheet.deleteRow(i + 1);
      logAudit_(user.actor, user.role, 'Padam Banner', 'Memadam banner ' + bannerId);
      break;
    }
  }
  return getDashboardData();
}

function addMemoir(payload, token) {
  var mUrl = String(payload.mediaUrl || '');
  if (mUrl.length > 48000) {
    throw new Error('Fail audio/video/foto melebihi had sel Google Sheets (50,000 aksara). Sila tampal pautan Google Drive / URL media.');
  }
  var status = 'Pending';
  if (token) {
    verifyAdminToken_(token);
    status = 'Approved';
  }
  var sheet = getOrCreateSheet_('Memoir');
  var today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy');
  sheet.appendRow([
    'mem-' + new Date().getTime().toString().slice(-6),
    payload.tajuk || '',
    payload.penulis || 'Ahli Keluarga',
    today,
    payload.tahun || '2026',
    payload.acara || 'Annual Family Gathering',
    payload.jenis || 'Foto',
    mUrl,
    payload.subjek || getPortalTitle_(),
    payload.kisah || '',
    'FALSE',
    status
  ]);
  return getDashboardData();
}

function moderateMemoir(token, memId, action) {
  var user = verifyAdminToken_(token);
  var sheet = getOrCreateSheet_('Memoir');
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(memId)) {
      if (action === 'toggleFeatured') {
        var cur = String(rows[i][10]).toUpperCase() === 'TRUE';
        sheet.getRange(i + 1, 11).setValue(cur ? 'FALSE' : 'TRUE');
      } else {
        sheet.getRange(i + 1, 12).setValue(action);
      }
      logAudit_(user.actor, user.role, 'Moderasi Memoir', action + ' pada ' + rows[i][1]);
      break;
    }
  }
  return getDashboardData();
}

function deleteMemoir(token, memId) {
  var user = verifyAdminToken_(token);
  var sheet = getOrCreateSheet_('Memoir');
  var rows = sheet.getDataRange().getValues();
  for (var i = rows.length - 1; i >= 1; i--) {
    if (String(rows[i][0]) === String(memId)) {
      sheet.deleteRow(i + 1);
      logAudit_(user.actor, user.role, 'Padam Memoir', 'Memadam memoir ' + memId);
      break;
    }
  }
  return getDashboardData();
}

function submitRsvp(payload) {
  var sheet = getOrCreateSheet_('RSVP');
  var today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy');
  sheet.appendRow([
    'RSVP-' + new Date().getTime().toString().slice(-5),
    payload.eventId || 'evt-1',
    payload.familyName || '',
    payload.branch || '',
    payload.attending || 'Hadir',
    Number(payload.guestCount || 1),
    payload.notes || '',
    today
  ]);
  return getDashboardData();
}

function deleteRsvp(token, rsvpId) {
  var user = verifyAdminToken_(token);
  var sheet = getOrCreateSheet_('RSVP');
  var rows = sheet.getDataRange().getValues();
  for (var i = rows.length - 1; i >= 1; i--) {
    if (String(rows[i][0]) === String(rsvpId)) {
      sheet.deleteRow(i + 1);
      logAudit_(user.actor, user.role, 'Padam RSVP', 'Memadam RSVP ' + rsvpId);
      break;
    }
  }
  return getDashboardData();
}

function addTabung(tokenOrPayload, maybePayload) {
  var payload = typeof tokenOrPayload === 'object' ? tokenOrPayload : (maybePayload || {});
  var token = typeof tokenOrPayload === 'string' ? tokenOrPayload : '';
  var transferStatus = 'Menunggu';
  var actorName = payload.namaAhli || 'Ahli Keluarga';
  var actorRole = 'Ahli';
  if (token) {
    var user = verifyAdminToken_(token);
    transferStatus = 'Disahkan';
    actorName = user.actor;
    actorRole = user.role;
  }
  var resitUrl = String(payload.resitUrl || '');
  if (resitUrl.length > 48000) {
    throw new Error('Saiz gambar resit melebihi had Google Sheets (50,000 aksara). Sila guna gambar lebih kecil atau tampal URL.');
  }
  var sheet = getOrCreateSheet_('Tabung');
  var today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy');
  sheet.appendRow([
    'tab-' + new Date().getTime().toString().slice(-6),
    today,
    payload.jenis || 'Masuk',
    payload.kategori || 'Majlis Keluarga',
    payload.keterangan || '',
    payload.namaAhli || 'Ahli Keluarga',
    Number(payload.jumlah || 0),
    transferStatus,
    resitUrl
  ]);
  logAudit_(actorName, actorRole, 'Tabung Keluarga', 'Merekod ' + (payload.jenis || 'Masuk') + ' RM' + Number(payload.jumlah || 0));
  return getDashboardData();
}

function updateTabungReceipt(tabId, resitUrl) {
  var rVal = String(resitUrl || '');
  if (rVal.length > 48000) {
    throw new Error('Saiz gambar resit melebihi had Google Sheets (50,000 aksara).');
  }
  var sheet = getOrCreateSheet_('Tabung');
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(tabId)) {
      sheet.getRange(i + 1, 9).setValue(rVal);
      break;
    }
  }
  return getDashboardData();
}

function confirmTabung(token, tabId) {
  var user = verifyAdminToken_(token);
  var sheet = getOrCreateSheet_('Tabung');
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(tabId)) {
      sheet.getRange(i + 1, 8).setValue('Disahkan');
      logAudit_(user.actor, user.role, 'Tabung Keluarga', 'Mengesahkan transfer ' + tabId);
      break;
    }
  }
  return getDashboardData();
}

function deleteTabung(token, tabId) {
  var user = verifyAdminToken_(token);
  var sheet = getOrCreateSheet_('Tabung');
  var rows = sheet.getDataRange().getValues();
  for (var i = rows.length - 1; i >= 1; i--) {
    if (String(rows[i][0]) === String(tabId)) {
      sheet.deleteRow(i + 1);
      logAudit_(user.actor, user.role, 'Padam Tabung', 'Memadam transaksi ' + tabId);
      break;
    }
  }
  return getDashboardData();
}

function addGuestbook(payload) {
  var sheet = getOrCreateSheet_('Guestbook');
  var today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy');
  sheet.appendRow([
    'GB-' + new Date().getTime().toString().slice(-5),
    payload.targetType || 'Umum',
    payload.targetName || getPortalTitle_(),
    payload.author || 'Ahli Keluarga',
    payload.message || '',
    today
  ]);
  return getDashboardData();
}

function clearAuditLogs(token) {
  verifyAdminToken_(token);
  clearSheetDataRows_('AuditLog');
  return getDashboardData();
}

function deleteAuditLogRow(token, rowOffset) {
  verifyAdminToken_(token);
  var sheet = getOrCreateSheet_('AuditLog');
  var rIdx = Number(rowOffset) + 2;
  if (sheet && rIdx >= 2 && rIdx <= sheet.getLastRow()) {
    sheet.deleteRow(rIdx);
  }
  return getDashboardData();
}

function clearCategoryData(token, category) {
  var user = verifyAdminToken_(token);
  if (category === 'ahli') {
    clearSheetDataRows_('Ahli');
    clearSheetDataRows_('KeluargaBesar');
    logAudit_(user.actor, user.role, 'Clear Data', 'Mengosongkan semua rekod Ahli & Keluarga Besar.');
  } else if (category === 'pending') {
    clearSheetDataRows_('PendingUpdates');
    logAudit_(user.actor, user.role, 'Clear Data', 'Mengosongkan semua rekod kelulusan ahli.');
  } else if (category === 'acara') {
    clearSheetDataRows_('Acara');
    logAudit_(user.actor, user.role, 'Clear Data', 'Mengosongkan semua rekod Acara & Banner.');
  } else if (category === 'rsvp') {
    clearSheetDataRows_('RSVP');
    logAudit_(user.actor, user.role, 'Clear Data', 'Mengosongkan semua rekod RSVP.');
  } else if (category === 'memoir') {
    clearSheetDataRows_('Memoir');
    logAudit_(user.actor, user.role, 'Clear Data', 'Mengosongkan semua rekod Memoir.');
  } else if (category === 'tabung') {
    clearSheetDataRows_('Tabung');
    logAudit_(user.actor, user.role, 'Clear Data', 'Mengosongkan semua rekod Tabung.');
  } else if (category === 'coadmins') {
    if (user.role !== 'Super Admin') throw new Error('Hanya Super Admin boleh memadam semua Co-Admin.');
    saveCoAdminsList_([]);
    logAudit_(user.actor, user.role, 'Clear Data', 'Memadam semua Co-Admin.');
  } else if (category === 'audit') {
    clearSheetDataRows_('AuditLog');
  }
  return getDashboardData();
}

function clearAllFamilyData(token, confirmPassword) {
  var user = verifyAdminToken_(token);
  if (user.role !== 'Super Admin') throw new Error('Hanya Super Admin boleh mengosongkan semua data keluarga.');
  if (!confirmPassword || !verifyAdminPassword_(confirmPassword)) {
    throw new Error('Kata laluan Admin tidak sah. Proses Reset All dibatalkan.');
  }
  clearSheetDataRows_('Pengasas');
  var pSheet = getOrCreateSheet_('Pengasas');
  pSheet.appendRow(['', '', '', '', '']);
  pSheet.appendRow(['', '', '', '', '']);
  clearSheetDataRows_('Ahli');
  clearSheetDataRows_('KeluargaBesar');
  clearSheetDataRows_('Jadual Hierarki Excel');
  clearSheetDataRows_('Acara');
  clearSheetDataRows_('Memoir');
  clearSheetDataRows_('PendingUpdates');
  clearSheetDataRows_('RSVP');
  clearSheetDataRows_('Tabung');
  clearSheetDataRows_('Guestbook');
  clearSheetDataRows_('AuditLog');

  var sSheet = getOrCreateSheet_('Settings');
  var sRows = sSheet.getDataRange().getValues();
  ['classicCouplePhoto', 'heroPhoto1', 'heroPhoto2', 'heroPhoto3'].forEach(function (key) {
    for (var i = 1; i < sRows.length; i++) {
      if (String(sRows[i][0]) === key) {
        sSheet.getRange(i + 1, 2).setValue('');
      }
    }
  });
  setSettingKey_('lockDirektori', 'FALSE');
  setSettingKey_('lockBirthday', 'FALSE');
  setSettingKey_('lockSalasilah', 'FALSE');
  setSettingKey_('allowThirdGenAddFamily', 'TRUE');
  return getDashboardData();
}

function checkImageUrls(token, urls) {
  verifyAdminToken_(token);
  return (urls || []).slice(0, 12).map(function (u) {
    var s = String(u || '').trim();
    if (!s) return { url: '(Kosong)', ok: false, status: 'Tiada URL' };
    if (s.indexOf('data:image/') === 0) return { url: 'Gambar Dimuat Naik (Data URL)', ok: true, status: 'Sah (Data URL)' };
    if (!/^https?:\\/\\//i.test(s)) return { url: s, ok: false, status: 'Format URL tidak sah' };
    try {
      var res = UrlFetchApp.fetch(s, { muteHttpExceptions: true, followRedirects: true });
      var code = res.getResponseCode();
      return { url: s, ok: code >= 200 && code < 400, status: 'HTTP ' + code };
    } catch (e) {
      return { url: s, ok: false, status: 'Gagal dicapai' };
    }
  });
}

function installBirthdayTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'sendUpcomingBirthdayReminders') {
      ScriptApp.deleteTrigger(t);
    }
  });
  ScriptApp.newTrigger('sendUpcomingBirthdayReminders')
    .timeBased()
    .everyDays(1)
    .atHour(8)
    .create();
  return { ok: true };
}

function getUpcomingBirthdaysList_() {
  var data = getSheetRows_('Ahli');
  var now = new Date();
  var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  var upcoming = [];
  data.forEach(function (m) {
    if (String(m.Status).toLowerCase().indexOf('pergi') !== -1 || String(m['Tarikh Pergi'] || '').trim() !== '') return;
    var parts = String(m['Tarikh Lahir'] || '').split('/');
    if (parts.length < 2) return;
    var day = Number(parts[0]);
    var month = Number(parts[1]) - 1;
    if (!day || month < 0) return;
    var target = new Date(today.getFullYear(), month, day);
    if (target.getTime() < today.getTime() - 3 * 86400000) {
      target = new Date(today.getFullYear() + 1, month, day);
    }
    var diff = Math.round((target.getTime() - today.getTime()) / 86400000);
    if (diff >= -3 && diff <= 3) {
      var tag = diff === 0 ? 'Hari Ini!' : (diff > 0 ? ('+' + diff + ' hari lagi') : (diff + ' hari lalu'));
      upcoming.push(m.Nama + ' (' + m['Tarikh Lahir'] + ' — ' + tag + ')');
    }
  });
  return upcoming;
}

function sendUpcomingBirthdayReminders() {
  var upcoming = getUpcomingBirthdaysList_();
  if (upcoming.length > 0) {
    var portalTitle = getPortalTitle_();
    MailApp.sendEmail({
      to: RESET_EMAIL,
      subject: 'Peringatan Hari Jadi ' + portalTitle,
      body: 'Ahli keluarga yang menyambut hari jadi dalam julat ±3 hari terdekat:\\n\\n- ' + upcoming.join('\\n- ')
    });
  }
}

function testSendBirthdayReminder(token) {
  var user = verifyAdminToken_(token);
  var portalTitle = getPortalTitle_();
  var upcoming = getUpcomingBirthdaysList_();
  var body = upcoming.length
    ? ('[UJIAN SISTEM] Peringatan hari jadi (±3 hari terdekat) bagi ' + portalTitle + ':\\n\\n- ' + upcoming.join('\\n- '))
    : ('[UJIAN SISTEM] Sambungan e-mel peringatan hari jadi untuk ' + portalTitle + ' berfungsi dengan baik. Tiada ahli menyambut hari jadi dalam julat ±3 hari ini.');
  MailApp.sendEmail({
    to: RESET_EMAIL,
    subject: '[Ujian] Peringatan Hari Jadi ' + portalTitle,
    body: body
  });
  logAudit_(user.actor, user.role, 'Ujian E-mel Hari Jadi', 'Ujian peringatan hari jadi dihantar ke ' + RESET_EMAIL + ' (' + upcoming.length + ' rekod).');
  return { ok: true, email: RESET_EMAIL, count: upcoming.length };
}

function backupToDrive(token) {
  verifyAdminToken_(token);
  var ss = getSpreadsheet_();
  syncPortalToExcelSheetInternal_();
  var folders = DriveApp.getFoldersByName('Portal Keluarga Backups');
  var folder = folders.hasNext() ? folders.next() : DriveApp.createFolder('Portal Keluarga Backups');
  var dateStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd_HHmm');
  var copyFile = DriveApp.getFileById(ss.getId()).makeCopy('Backup_Portal_Keluarga_' + dateStr, folder);
  var copyUrl = copyFile.getUrl();
  var props = PropertiesService.getScriptProperties();
  props.setProperty('DRIVE_BACKUP_SHEET_ID', copyFile.getId());
  props.setProperty('DRIVE_BACKUP_LAST_SYNC_MS', String(copyFile.getLastUpdated().getTime()));
  setSettingKey_('googleSheetUrl', copyUrl);
  logAudit_('Admin', 'Super Admin', 'Backup Drive', 'Salinan Google Sheet dicipta: ' + copyFile.getName());
  return { ok: true, fileName: copyFile.getName(), url: copyUrl };
}

function getSheetRows_(sheetName) {
  var sheet = getOrCreateSheet_(sheetName);
  if (!sheet || sheet.getLastRow() <= 1) return [];
  var data = sheet.getDataRange().getDisplayValues();
  if (data.length <= 1) return [];
  var headers = data[0];
  return data.slice(1).filter(function (row) {
    return row.join('').trim() !== '';
  }).map(function (row) {
    var obj = {};
    headers.forEach(function (h, i) { obj[h] = row[i] || ''; });
    return obj;
  });
}

function updateFounders(token, payload) {
  var user = verifyAdminToken_(token);
  var sheet = getOrCreateSheet_('Pengasas');
  var rows = sheet.getDataRange().getValues();
  var list = (payload && payload.founders) || [];
  for (var i = 0; i < list.length; i++) {
    var r = i + 2;
    var f = list[i];
    if (r <= rows.length) {
      sheet.getRange(r, 1, 1, 3).setValues([[f.Nama || '', f['Tarikh Lahir'] || '', f['Tarikh Pergi'] || '']]);
    } else {
      sheet.appendRow([f.Nama || '', f['Tarikh Lahir'] || '', f['Tarikh Pergi'] || '', '', '']);
    }
  }
  if (payload && payload.classicCouplePhoto !== undefined) {
    var sSheet = getOrCreateSheet_('Settings');
    var sRows = sSheet.getDataRange().getValues();
    var photoVal = String(payload.classicCouplePhoto || '');
    if (photoVal.length > 48000) {
      throw new Error('Saiz gambar melebihi had Google Sheets (50,000 aksara). Sila guna gambar lebih kecil atau tampal URL.');
    }
    var found = false;
    for (var j = 1; j < sRows.length; j++) {
      if (String(sRows[j][0]) === 'classicCouplePhoto') {
        sSheet.getRange(j + 1, 2).setValue(photoVal);
        found = true;
        break;
      }
    }
    if (!found) sSheet.appendRow(['classicCouplePhoto', photoVal]);
  }
  logAudit_(user.actor, user.role, 'Kemas Kini Pengasas', 'Mengemas kini foto klasik, nama & tarikh pasangan kepala keluarga.');
  return getDashboardData();
}

function saveFamilyUnit(payload) {
  var sheet = getOrCreateSheet_('KeluargaBesar');
  var rows = sheet.getDataRange().getValues();
  var id = payload.id || ('fam-' + new Date().getTime());
  var childrenArr = Array.isArray(payload.children) ? payload.children : [];
  var childrenJson = JSON.stringify(childrenArr);
  var famPhoto = String(payload.familyPhotoUrl || '');
  var husPhoto = String(payload.husbandPhotoUrl || '');
  var wifePhoto = String(payload.wifePhotoUrl || '');
  if (childrenJson.length > 48000 || famPhoto.length > 48000 || husPhoto.length > 48000 || wifePhoto.length > 48000) {
    throw new Error('Saiz gambar terlalu besar untuk sel Google Sheets (had 50,000 aksara). Sila guna gambar lebih kecil atau tampal URL.');
  }
  var foundRow = -1;
  if (payload.id) {
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(payload.id)) {
        foundRow = i + 1;
        break;
      }
    }
  }
  var sibOrd = payload.siblingOrder ? Number(payload.siblingOrder) : null;
  if (!sibOrd && payload.branch) {
    var mOrd = String(payload.branch).match(/anak\\s*ke[-\\s]*(\\d+)/i);
    if (mOrd) sibOrd = Number(mOrd[1]);
  }
  var defBranch = payload.branch || (sibOrd ? ('Anak ke-' + sibOrd) : getPortalTitle_());
  var directRole = payload.directChildRole === 'wife' ? 'wife' : 'husband';
  var unitGen = payload.generation || '1st Gen';
  var unitParentId = unitGen === '1st Gen' ? 'founders' : normalizeParentIdServer_(payload.parentId || 'founders');
  var unitCustomNo = String(payload.customHierarchyNo || '').trim();
  var rowVals = [
    id,
    payload.familyName || '',
    payload.husbandName || '',
    payload.wifeName || '',
    unitGen,
    defBranch,
    payload.location || 'Kota Kinabalu',
    payload.phone || '',
    childrenJson,
    famPhoto,
    husPhoto,
    wifePhoto,
    sibOrd || '',
    directRole,
    unitParentId,
    unitCustomNo
  ];

  var directName = directRole === 'wife' ? (payload.wifeName || payload.husbandName || payload.familyName || '') : (payload.husbandName || payload.wifeName || payload.familyName || '');
  var partnerName = directRole === 'wife' ? (payload.husbandName || '') : (payload.wifeName || '');
  var directPhoto = directRole === 'wife' ? wifePhoto : husPhoto;
  var directDob = directRole === 'wife' ? (payload.wifeBirthDate || '01/01/1980') : (payload.husbandBirthDate || '01/01/1980');
  var directDod = directRole === 'wife' ? (payload.wifePassedDate || '') : (payload.husbandPassedDate || '');
  var partnerDob = directRole === 'wife' ? (payload.husbandBirthDate || '') : (payload.wifeBirthDate || '');
  var partnerDod = directRole === 'wife' ? (payload.husbandPassedDate || '') : (payload.wifePassedDate || '');

  var ahliSheet = getOrCreateSheet_('Ahli');
  var ahliRows = ahliSheet.getDataRange().getValues();
  if (foundRow > 0) {
    sheet.getRange(foundRow, 1, 1, 16).setValues([rowVals]);
  } else {
    sheet.appendRow(rowVals);
  }

  // Upsert primary head member without creating duplicates
  var directLower = String(directName || '').trim().toLowerCase();
  var partnerLower = String(partnerName || '').trim().toLowerCase();
  var existingHeadRow = -1;
  var headMemberId = 'head-' + new Date().getTime();
  for (var h = 1; h < ahliRows.length; h++) {
    var aid = String(ahliRows[h][0]);
    var aname = String(ahliRows[h][1] || '').trim().toLowerCase();
    if (aid === ('fam-' + id) || aid === id.replace(/^fam-/, '') || (directLower && aname === directLower) || (partnerLower && aname === partnerLower)) {
      existingHeadRow = h + 1;
      headMemberId = aid;
      break;
    }
  }
  var directMarital = partnerName ? 'Berkahwin' : 'Bujang';
  if (directName) {
    if (existingHeadRow > 0) {
      ahliSheet.getRange(existingHeadRow, 2).setValue(directName);
      ahliSheet.getRange(existingHeadRow, 3).setValue(unitGen);
      ahliSheet.getRange(existingHeadRow, 4).setValue(directDod ? 'Telah Pergi' : 'Hidup');
      if (directDob) ahliSheet.getRange(existingHeadRow, 5).setValue(directDob);
      ahliSheet.getRange(existingHeadRow, 6).setValue(directDod);
      ahliSheet.getRange(existingHeadRow, 7).setValue(partnerName);
      ahliSheet.getRange(existingHeadRow, 8).setValue(unitParentId);
      ahliSheet.getRange(existingHeadRow, 9).setValue(defBranch);
      ahliSheet.getRange(existingHeadRow, 10).setValue(payload.location || 'Kota Kinabalu');
      if (payload.phone) ahliSheet.getRange(existingHeadRow, 12).setValue(payload.phone);
      if (directPhoto) ahliSheet.getRange(existingHeadRow, 13).setValue(directPhoto);
      if (partnerDob) ahliSheet.getRange(existingHeadRow, 14).setValue(partnerDob);
      if (partnerDod) ahliSheet.getRange(existingHeadRow, 15).setValue(partnerDod);
      if (sibOrd) ahliSheet.getRange(existingHeadRow, 16).setValue(sibOrd);
      ahliSheet.getRange(existingHeadRow, 17).setValue(directMarital);
      if (unitCustomNo) ahliSheet.getRange(existingHeadRow, 18).setValue(unitCustomNo);
    } else {
      ahliSheet.appendRow([
        headMemberId, directName, unitGen, directDod ? 'Telah Pergi' : 'Hidup',
        directDob, directDod, partnerName, unitParentId, defBranch, payload.location || 'Kota Kinabalu',
        '', payload.phone || '', directPhoto, partnerDob, partnerDod, sibOrd || '', directMarital, unitCustomNo
      ]);
    }
  }

  ahliRows = ahliSheet.getDataRange().getValues();
  childrenArr.forEach(function (c, idx) {
    if (!c || !c.name) return;
    var cNameLower = String(c.name).trim().toLowerCase();
    var cOrder = c.siblingOrder ? Number(c.siblingOrder) : (idx + 1);
    var cDod = c.passedDate || '';
    var cStatus = cDod ? 'Telah Pergi' : (c.status || 'Hidup');
    var cMarital = c.maritalStatus || 'Bujang';
    var matchRow = -1;
    for (var k = 1; k < ahliRows.length; k++) {
      if (String(ahliRows[k][0]) === String(c.id || '') || (cNameLower && String(ahliRows[k][1] || '').trim().toLowerCase() === cNameLower)) {
        matchRow = k + 1;
        break;
      }
    }
    if (matchRow > 0) {
      ahliSheet.getRange(matchRow, 2).setValue(c.name);
      if (c.generation) ahliSheet.getRange(matchRow, 3).setValue(c.generation);
      ahliSheet.getRange(matchRow, 4).setValue(cStatus);
      if (c.birthDate) ahliSheet.getRange(matchRow, 5).setValue(c.birthDate);
      ahliSheet.getRange(matchRow, 6).setValue(cDod);
      if (c.photoUrl) ahliSheet.getRange(matchRow, 13).setValue(c.photoUrl);
      ahliSheet.getRange(matchRow, 16).setValue(cOrder);
      ahliSheet.getRange(matchRow, 17).setValue(cMarital);
    } else {
      ahliSheet.appendRow([
        c.id || ('child-' + new Date().getTime() + '-' + idx),
        c.name, c.generation || '2nd Gen', cStatus, c.birthDate || '01/01/2010',
        cDod, '', headMemberId, defBranch, payload.location || 'Kota Kinabalu',
        '', c.phone || '', c.photoUrl || '', '', '', cOrder, cMarital
      ]);
    }
  });
  return getDashboardData();
}

function updateMemberPhoto(memberId, photoUrl, tokenOrSubmitter) {
  var pVal = String(photoUrl || '');
  if (pVal.length > 48000) {
    throw new Error('Saiz gambar melebihi had Google Sheets (50,000 aksara). Sila guna gambar lebih kecil.');
  }
  var ahliSheet = getOrCreateSheet_('Ahli');
  var rows = ahliSheet.getDataRange().getValues();
  var memberName = '';
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(memberId)) {
      memberName = String(rows[i][1] || '');
      break;
    }
  }
  var hasAdmin = false;
  if (tokenOrSubmitter && String(tokenOrSubmitter).indexOf('.') !== -1) {
    try {
      verifyAdminToken_(tokenOrSubmitter);
      hasAdmin = true;
    } catch (e) {}
  }
  if (!hasAdmin) {
    submitPendingUpdate({
      type: 'Foto Profil',
      memberId: String(memberId),
      memberName: memberName || String(memberId),
      generation: '-',
      targetSection: 'direktori',
      notes: 'Kemas kini gambar profil ahli.',
      photoUrl: pVal,
      submittedBy: (tokenOrSubmitter && !hasAdmin) ? String(tokenOrSubmitter) : 'Ahli Keluarga'
    });
    return { dashboard: getDashboardData(), queued: true };
  }
  for (var r = 1; r < rows.length; r++) {
    if (String(rows[r][0]) === String(memberId)) {
      ahliSheet.getRange(r + 1, 13).setValue(pVal);
      break;
    }
  }
  syncUnitPhotosForMember_(memberId, memberName, pVal);
  return { dashboard: getDashboardData(), queued: false };
}

function deleteFamilyUnit(unitId) {
  var sheet = getOrCreateSheet_('KeluargaBesar');
  var rows = sheet.getDataRange().getValues();
  for (var i = rows.length - 1; i >= 1; i--) {
    if (String(rows[i][0]) === String(unitId)) {
      sheet.deleteRow(i + 1);
      break;
    }
  }
  return getDashboardData();
}

function addChildToFamilyUnit(unitId, child) {
  var sheet = getOrCreateSheet_('KeluargaBesar');
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(unitId)) {
      var list = [];
      try { list = JSON.parse(rows[i][8] || '[]'); } catch (e) { list = []; }
      var cid = 'child-' + new Date().getTime();
      list.push({
        id: cid,
        name: child.name || '',
        generation: child.generation || '2nd Gen',
        birthDate: child.birthDate || '01/01/2010',
        status: child.status || 'Hidup',
        maritalStatus: child.maritalStatus || 'Bujang',
        phone: child.phone || '',
        photoUrl: child.photoUrl || ''
      });
      var nextJson = JSON.stringify(list);
      if (nextJson.length > 48000) {
        throw new Error('Had storan sel dicapai. Sila gunakan URL gambar untuk ahli tambahan.');
      }
      sheet.getRange(i + 1, 9).setValue(nextJson);
      var ahliSheet = getOrCreateSheet_('Ahli');
      ahliSheet.appendRow([
        cid,
        child.name || '',
        child.generation || '2nd Gen',
        child.status || 'Hidup',
        child.birthDate || '01/01/2010',
        '',
        '',
        unitId.replace(/^fam-/, ''),
        rows[i][5] || getPortalTitle_(),
        rows[i][6] || 'Kota Kinabalu',
        '',
        child.phone || '',
        child.photoUrl || '',
        '', '', list.length, child.maritalStatus || 'Bujang'
      ]);
      break;
    }
  }
  return getDashboardData();
}

function deleteChildFromFamilyUnit(unitId, childId) {
  var sheet = getOrCreateSheet_('KeluargaBesar');
  var rows = sheet.getDataRange().getValues();
  var removedName = '';
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(unitId)) {
      var list = [];
      try { list = JSON.parse(rows[i][8] || '[]'); } catch (e) { list = []; }
      var next = list.filter(function (c) {
        if (String(c.id) === String(childId)) {
          removedName = String(c.name || '');
          return false;
        }
        return true;
      });
      sheet.getRange(i + 1, 9).setValue(JSON.stringify(next));
      break;
    }
  }
  var ahliSheet = getOrCreateSheet_('Ahli');
  var aRows = ahliSheet.getDataRange().getValues();
  var remLow = removedName.trim().toLowerCase();
  for (var a = aRows.length - 1; a >= 1; a--) {
    if (String(aRows[a][0]) === String(childId) || (remLow && String(aRows[a][1] || '').trim().toLowerCase() === remLow)) {
      ahliSheet.deleteRow(a + 1);
      break;
    }
  }
  return getDashboardData();
}

function saveMemberFamily(payload) {
  var memberId = String(payload.memberId || '');
  if (!memberId) throw new Error('ID ahli diperlukan.');
  var childrenArr = Array.isArray(payload.children) ? payload.children : [];
  var childrenJson = JSON.stringify(childrenArr);
  var spousePhoto = String(payload.spousePhotoUrl || '');
  var famPhoto = String(payload.familyPhotoUrl || '');
  if (childrenJson.length > 48000 || spousePhoto.length > 48000 || famPhoto.length > 48000) {
    throw new Error('Saiz gambar/data terlalu besar untuk sel Google Sheets (had 50,000 aksara).');
  }

  var ahliSheet = getOrCreateSheet_('Ahli');
  var aRows = ahliSheet.getDataRange().getValues();
  var memberName = payload.memberName || 'Ahli Keluarga';
  var memberGen = payload.memberGen || '2nd Gen';
  var memberBranch = payload.memberBranch || getPortalTitle_();
  var memberPhoto = '';
  var memberRowIdx = -1;

  for (var i = 1; i < aRows.length; i++) {
    if (String(aRows[i][0]) === memberId) {
      memberRowIdx = i + 1;
      memberName = String(aRows[i][1] || memberName);
      memberGen = String(aRows[i][2] || memberGen);
      memberBranch = String(aRows[i][8] || memberBranch);
      memberPhoto = String(aRows[i][12] || '');
      break;
    }
  }

  var loc = payload.location || 'Kota Kinabalu';
  var phone = payload.phone || '';
  var spouseName = String(payload.spouseName || '').trim();
  var spDob = String(payload.spouseBirthDate || '').trim();
  var spDod = String(payload.spousePassedDate || '').trim();
  var memberMarital = spouseName ? 'Berkahwin' : (payload.maritalStatus || 'Bujang');
  var sibOrd = (payload.siblingOrder !== undefined && payload.siblingOrder !== '') ? Number(payload.siblingOrder) : null;
  if (sibOrd && !isNaN(sibOrd) && sibOrd >= 1) {
    memberBranch = 'Anak ke-' + sibOrd;
  }

  if (memberRowIdx > 0) {
    ahliSheet.getRange(memberRowIdx, 7).setValue(spouseName);
    ahliSheet.getRange(memberRowIdx, 9).setValue(memberBranch);
    ahliSheet.getRange(memberRowIdx, 10).setValue(loc);
    ahliSheet.getRange(memberRowIdx, 12).setValue(phone);
    ahliSheet.getRange(memberRowIdx, 14).setValue(spDob);
    ahliSheet.getRange(memberRowIdx, 15).setValue(spDod);
    if (sibOrd && !isNaN(sibOrd)) ahliSheet.getRange(memberRowIdx, 16).setValue(sibOrd);
    ahliSheet.getRange(memberRowIdx, 17).setValue(memberMarital);
  } else {
    ahliSheet.appendRow([
      memberId, memberName, memberGen, 'Hidup', payload.memberBirth || '01/01/1990', '',
      spouseName, 'founders', memberBranch, loc, '', phone, '', spDob, spDod, sibOrd || '', memberMarital
    ]);
  }

  aRows = ahliSheet.getDataRange().getValues();
  var keepIds = childrenArr.map(function (c) { return String(c.id); });
  for (var r = aRows.length - 1; r >= 1; r--) {
    if (String(aRows[r][7]) === memberId && keepIds.indexOf(String(aRows[r][0])) === -1) {
      ahliSheet.deleteRow(r + 1);
    }
  }

  aRows = ahliSheet.getDataRange().getValues();
  childrenArr.forEach(function (c, idx) {
    if (!c || !c.name) return;
    var cid = String(c.id || ('child-' + new Date().getTime() + '-' + idx));
    var cDod = c.passedDate || '';
    var cStatus = cDod ? 'Telah Pergi' : (c.status || 'Hidup');
    var cMarital = c.maritalStatus || 'Bujang';
    var cOrder = c.siblingOrder !== undefined && c.siblingOrder !== '' ? Number(c.siblingOrder) : (idx + 1);
    var foundC = -1;
    for (var j = 1; j < aRows.length; j++) {
      if (String(aRows[j][0]) === cid) {
        foundC = j + 1;
        break;
      }
    }
    if (foundC > 0) {
      ahliSheet.getRange(foundC, 2).setValue(c.name);
      ahliSheet.getRange(foundC, 3).setValue(c.generation || '3rd Gen');
      ahliSheet.getRange(foundC, 4).setValue(cStatus);
      ahliSheet.getRange(foundC, 5).setValue(c.birthDate || '01/01/2010');
      ahliSheet.getRange(foundC, 6).setValue(cDod);
      ahliSheet.getRange(foundC, 8).setValue(memberId);
      ahliSheet.getRange(foundC, 16).setValue(cOrder);
      ahliSheet.getRange(foundC, 17).setValue(cMarital);
      if (c.photoUrl) ahliSheet.getRange(foundC, 13).setValue(c.photoUrl);
    } else {
      ahliSheet.appendRow([
        cid, c.name, c.generation || '3rd Gen', cStatus, c.birthDate || '01/01/2010',
        cDod, '', memberId, memberBranch, c.location || loc, '', c.phone || '', c.photoUrl || '', '', '', cOrder, cMarital
      ]);
    }
  });

  var famSheet = getOrCreateSheet_('KeluargaBesar');
  var fRows = famSheet.getDataRange().getValues();
  var isHus = payload.memberRole !== 'Isteri';
  var husName = isHus ? memberName : (spouseName || '-');
  var wifeName = isHus ? (spouseName || '-') : memberName;
  var husPhoto = isHus ? memberPhoto : spousePhoto;
  var wifePhoto = isHus ? spousePhoto : memberPhoto;
  var famName = 'Keluarga ' + memberName + (spouseName ? (' & ' + spouseName) : '');

  var fRowIdx = -1;
  var mLower = memberName.toLowerCase();
  for (var k = 1; k < fRows.length; k++) {
    if (String(fRows[k][0]) === ('fam-' + memberId) || String(fRows[k][2]).toLowerCase() === mLower || String(fRows[k][3]).toLowerCase() === mLower) {
      fRowIdx = k + 1;
      break;
    }
  }

  if (fRowIdx > 0) {
    famSheet.getRange(fRowIdx, 3).setValue(husName);
    famSheet.getRange(fRowIdx, 4).setValue(wifeName);
    famSheet.getRange(fRowIdx, 6).setValue(memberBranch);
    famSheet.getRange(fRowIdx, 7).setValue(loc);
    famSheet.getRange(fRowIdx, 8).setValue(phone);
    famSheet.getRange(fRowIdx, 9).setValue(childrenJson);
    if (famPhoto) famSheet.getRange(fRowIdx, 10).setValue(famPhoto);
    if (husPhoto) famSheet.getRange(fRowIdx, 11).setValue(husPhoto);
    if (wifePhoto) famSheet.getRange(fRowIdx, 12).setValue(wifePhoto);
    if (sibOrd && !isNaN(sibOrd)) famSheet.getRange(fRowIdx, 13).setValue(sibOrd);
    famSheet.getRange(fRowIdx, 14).setValue(isHus ? 'husband' : 'wife');
  } else if (spouseName || childrenArr.length > 0) {
    famSheet.appendRow([
      'fam-' + memberId, famName, husName, wifeName, memberGen, memberBranch,
      loc, phone, childrenJson, famPhoto, husPhoto, wifePhoto, sibOrd || '', isHus ? 'husband' : 'wife'
    ]);
  }
  return getDashboardData();
}

function compareHierarchyNoServer_(a, b) {
  var pa = String(a || '').split('.').map(function (x) { return Number(x) || 0; });
  var pb = String(b || '').split('.').map(function (x) { return Number(x) || 0; });
  var len = Math.max(pa.length, pb.length);
  for (var i = 0; i < len; i++) {
    var na = pa[i] !== undefined ? pa[i] : -1;
    var nb = pb[i] !== undefined ? pb[i] : -1;
    if (na !== nb) return na - nb;
  }
  return 0;
}

function computeMemberNoMapServer_() {
  var rows = getSheetRows_('Ahli');
  var byParent = {};
  var byId = {};
  rows.forEach(function (m) {
    byId[String(m.ID)] = m;
    var pk = normalizeParentIdServer_(m.ParentID);
    if (!byParent[pk]) byParent[pk] = [];
    byParent[pk].push(m);
  });
  var noMap = {};
  function sortArr(arr) {
    return (arr || []).slice().sort(function (a, b) {
      var oa = a.Urutan !== undefined && a.Urutan !== '' ? Number(a.Urutan) : 9999;
      var ob = b.Urutan !== undefined && b.Urutan !== '' ? Number(b.Urutan) : 9999;
      if (oa !== ob) return oa - ob;
      var da = parseDobMsServer_(a['Tarikh Lahir']), db = parseDobMsServer_(b['Tarikh Lahir']);
      if (da !== db) return da - db;
      return String(a.Nama || '').localeCompare(String(b.Nama || ''));
    });
  }
  function walk(pk, prefix, depth) {
    var used = {};
    sortArr(byParent[pk] || []).forEach(function (m, idx) {
      var custom = String(m.NoHierarki || '').trim();
      var explicitOrd = (m.Urutan !== undefined && m.Urutan !== '' && !isNaN(Number(m.Urutan)) && Number(m.Urutan) >= 1)
        ? Math.floor(Number(m.Urutan)) : null;
      var seg = explicitOrd !== null ? explicitOrd : (idx + 1);
      while (used[seg]) seg++;
      used[seg] = true;
      var no = custom || (prefix + '.' + seg);
      noMap[String(m.ID)] = no;
      if (depth < 4) walk(String(m.ID), no, depth + 1);
    });
  }
  walk('founders', '1', 1);
  return { noMap: noMap, byId: byId, rows: rows };
}

function applySheetDataValidations_(sheet, parentLabels) {
  try {
    var maxRows = Math.max(sheet.getLastRow() + 30, 50);
    var genRule = SpreadsheetApp.newDataValidation().requireValueInList(['1st Gen', '2nd Gen', '3rd Gen'], true).setAllowInvalid(true).build();
    var ordRule = SpreadsheetApp.newDataValidation().requireValueInList(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15'], true).setAllowInvalid(true).build();
    var statRule = SpreadsheetApp.newDataValidation().requireValueInList(['Hidup', 'Telah Pergi'], true).setAllowInvalid(true).build();
    var marRule = SpreadsheetApp.newDataValidation().requireValueInList(['Berkahwin', 'Bujang'], true).setAllowInvalid(true).build();
    sheet.getRange(2, 3, maxRows, 1).setDataValidation(genRule);
    sheet.getRange(2, 4, maxRows, 1).setDataValidation(ordRule);
    sheet.getRange(2, 8, maxRows, 1).setDataValidation(statRule);
    sheet.getRange(2, 9, maxRows, 1).setDataValidation(marRule);
    if (parentLabels && parentLabels.length) {
      var pRule = SpreadsheetApp.newDataValidation().requireValueInList(parentLabels.slice(0, 200), true).setAllowInvalid(true).build();
      sheet.getRange(2, 5, maxRows, 1).setDataValidation(pRule);
    }
  } catch (err) {}
}

function syncPortalToExcelSheetInternal_() {
  var sheet = getOrCreateSheet_('Jadual Hierarki Excel');
  clearSheetDataRows_('Jadual Hierarki Excel');
  var info = computeMemberNoMapServer_();
  var noMap = info.noMap;
  var byId = info.byId;
  var sorted = info.rows.slice().sort(function (a, b) {
    var na = noMap[String(a.ID)] || '';
    var nb = noMap[String(b.ID)] || '';
    if (na && nb) {
      var c = compareHierarchyNoServer_(na, nb);
      if (c !== 0) return c;
    }
    return parseDobMsServer_(a['Tarikh Lahir']) - parseDobMsServer_(b['Tarikh Lahir']);
  });
  var values = [];
  var bgColors = [];
  var parentLabels = ['Ketua Keluarga'];
  sorted.forEach(function (m) {
    var pk = normalizeParentIdServer_(m.ParentID);
    var parentObj = pk === 'founders' ? null : byId[pk];
    var parentLabel = parentObj ? String(parentObj.Nama || '') : 'Ketua Keluarga';
    if (m.Generasi === '1st Gen' || m.Generasi === '2nd Gen') {
      var lblWithNo = (noMap[String(m.ID)] ? ('[' + noMap[String(m.ID)] + '] ') : '') + String(m.Nama || '');
      if (parentLabels.indexOf(lblWithNo) === -1) parentLabels.push(lblWithNo);
    }
    var mStat = String(m.StatusPerkahwinan || '').trim() || (String(m.Pasangan || '').trim() ? 'Berkahwin' : 'Bujang');
    values.push([
      noMap[String(m.ID)] || String(m.NoHierarki || ''),
      String(m.Nama || ''),
      String(m.Generasi || '3rd Gen'),
      m.Urutan !== undefined && m.Urutan !== '' ? Number(m.Urutan) : '',
      parentLabel,
      String(m['Tarikh Lahir'] || ''),
      String(m['Tarikh Pergi'] || ''),
      String(m['Tarikh Pergi'] || '').trim() ? 'Telah Pergi' : (String(m.Status || '') || 'Hidup'),
      mStat,
      String(m.Pasangan || ''),
      String(m.Cabang || ''),
      String(m.Lokasi || ''),
      String(m.Telefon || ''),
      String(m.ID || '')
    ]);
    var genColor = m.Generasi === '1st Gen' ? '#ECFDF5' : (m.Generasi === '2nd Gen' ? '#F0F9FF' : '#F5F3FF');
    bgColors.push([genColor, genColor, genColor, genColor, genColor, genColor, genColor, genColor, genColor, genColor, genColor, genColor, genColor, genColor]);
  });
  if (values.length > 0) {
    var rng = sheet.getRange(2, 1, values.length, 14);
    rng.setValues(values);
    rng.setBackgrounds(bgColors);
  }
  var extraStart = values.length + 2;
  for (var er = 0; er < 15; er++) {
    var rNum = extraStart + er;
    sheet.getRange(rNum, 1).setFormula('=IF(B' + rNum + '="","",IF(C' + rNum + '="1st Gen","1."&IF(D' + rNum + '="",1,D' + rNum + '),IF(LEFT(E' + rNum + ',1)="[",MID(E' + rNum + ',2,FIND("]",E' + rNum + ')-2)&"."&IF(D' + rNum + '="",1,D' + rNum + '),"1."&IF(D' + rNum + '="",1,D' + rNum + '))))');
  }
  applySheetDataValidations_(sheet, parentLabels);
  return values.length;
}

function syncPortalToExcelSheetGas(token) {
  var user = verifyAdminToken_(token);
  var count = syncPortalToExcelSheetInternal_();
  logAudit_(user.actor, user.role, 'Sync ke Google Excel', 'Menyegerakkan ' + count + ' ahli ke tab Jadual Hierarki Excel.');
  return getDashboardData();
}

function applyImportedRowsServer_(rows, sourceLabel) {
  if (!Array.isArray(rows) || rows.length === 0) return { updated: 0, added: 0 };
  var ahliSheet = getOrCreateSheet_('Ahli');
  var existing = ahliSheet.getDataRange().getValues();
  var noToId = {};
  var nameToId = {};
  for (var i = 1; i < existing.length; i++) {
    var eid = String(existing[i][0] || '');
    var ename = String(existing[i][1] || '').trim().toLowerCase();
    var eno = String(existing[i][17] || '').trim();
    if (ename) nameToId[ename] = eid;
    if (eno) noToId[eno] = eid;
  }

  var sortedRows = rows.slice().sort(function (a, b) {
    var na = String(a.hierarchyNo || a.no || '').trim();
    var nb = String(b.hierarchyNo || b.no || '').trim();
    if (na && nb) return compareHierarchyNoServer_(na, nb);
    return 0;
  });

  var updated = 0, added = 0;
  sortedRows.forEach(function (r, idx) {
    var name = String(r.name || r.Nama || '').trim();
    if (!name) return;
    var hNo = String(r.hierarchyNo || r.no || '').trim();
    var parentRaw = String(r.parentName || '').trim();
    var parentBracket = parentRaw.match(/^\\[([^\\]]+)\\]\\s*(.+)$/);
    var parentNoFromBracket = parentBracket ? String(parentBracket[1]).trim() : '';
    var parentName = (parentBracket ? String(parentBracket[2]) : parentRaw).trim().toLowerCase();
    var resolvedParent = 'founders';
    if (r.parentId && r.parentId !== 'founders') {
      resolvedParent = normalizeParentIdServer_(r.parentId);
    } else if (parentName && parentName.indexOf('ketua') === -1 && parentName.indexOf('pengasas') === -1 && nameToId[parentName]) {
      resolvedParent = nameToId[parentName];
    } else if (parentNoFromBracket && noToId[parentNoFromBracket]) {
      resolvedParent = noToId[parentNoFromBracket];
    } else if (hNo && hNo.indexOf('.') !== -1) {
      var parts = hNo.split('.');
      if (parts.length > 2) {
        var prefix = parts.slice(0, parts.length - 1).join('.');
        if (noToId[prefix]) resolvedParent = noToId[prefix];
      }
    }
    var ord = r.siblingOrder !== undefined && r.siblingOrder !== '' ? Number(r.siblingOrder) : (hNo && hNo.indexOf('.') !== -1 ? Number(hNo.split('.').pop()) : '');
    var gen = String(r.generation || (hNo ? (hNo.split('.').length === 2 ? '1st Gen' : (hNo.split('.').length === 3 ? '2nd Gen' : '3rd Gen')) : '3rd Gen'));
    if (gen !== '1st Gen' && gen !== '2nd Gen' && gen !== '3rd Gen') gen = '3rd Gen';
    var dob = String(r.birthDate || '').trim();
    var dod = String(r.passedDate || '').trim();
    var spouse = String(r.spouse || '').trim();
    var mStat = String(r.maritalStatus || (spouse ? 'Berkahwin' : 'Bujang')).trim();
    var status = dod ? 'Telah Pergi' : (String(r.status || 'Hidup'));
    var branch = String(r.branch || (ord ? ('Anak ke-' + ord) : 'Ahli Keluarga'));
    var loc = String(r.location || 'Kota Kinabalu');
    var phone = String(r.phone || '');

    var targetId = (r.memberId && String(r.memberId)) || nameToId[name.toLowerCase()] || '';
    var rowIdx = -1;
    if (targetId) {
      for (var j = 1; j < existing.length; j++) {
        if (String(existing[j][0]) === targetId) { rowIdx = j + 1; break; }
      }
    }
    if (rowIdx > 0) {
      ahliSheet.getRange(rowIdx, 2, 1, 9).setValues([[name, gen, status, dob, dod, spouse, resolvedParent, branch, loc]]);
      ahliSheet.getRange(rowIdx, 12).setValue(phone);
      if (ord !== '') ahliSheet.getRange(rowIdx, 16).setValue(ord);
      ahliSheet.getRange(rowIdx, 17).setValue(mStat);
      if (hNo) ahliSheet.getRange(rowIdx, 18).setValue(hNo);
      updated++;
    } else {
      targetId = targetId || ('imp-' + new Date().getTime() + '-' + idx);
      ahliSheet.appendRow([
        targetId, name, gen, status, dob, dod, spouse, resolvedParent, branch, loc,
        '', phone, '', '', '', ord, mStat, hNo
      ]);
      existing = ahliSheet.getDataRange().getValues();
      added++;
    }
    nameToId[name.toLowerCase()] = targetId;
    if (hNo) noToId[hNo] = targetId;
  });

  syncPortalToExcelSheetInternal_();
  return { updated: updated, added: added, source: sourceLabel || 'Import' };
}

function readBackupSheetRowsIfNewer_() {
  try {
    var props = PropertiesService.getScriptProperties();
    var backupId = props.getProperty('DRIVE_BACKUP_SHEET_ID');
    if (!backupId) return 0;
    var f = DriveApp.getFileById(backupId);
    var updatedMs = f.getLastUpdated().getTime();
    var lastSyncMs = Number(props.getProperty('DRIVE_BACKUP_LAST_SYNC_MS') || '0');
    if (updatedMs <= lastSyncMs) return 0;
    var extSs = SpreadsheetApp.openById(backupId);
    var sh = extSs.getSheetByName('Jadual Hierarki Excel') || extSs.getSheetByName('Template Import') || extSs.getSheets()[0];
    if (!sh || sh.getLastRow() <= 1) return 0;
    var disp = sh.getDataRange().getDisplayValues();
    var hdr = disp[0];
    var mapped = [];
    for (var i = 1; i < disp.length; i++) {
      var obj = {};
      hdr.forEach(function (h, c) { obj[h] = disp[i][c] || ''; });
      var nm = String(obj['Nama'] || '').trim();
      if (!nm) continue;
      mapped.push({
        hierarchyNo: obj['No. Hierarki'] || obj['No. Hierarki (Auto)'] || '',
        name: nm,
        generation: obj['Generasi'] || '3rd Gen',
        siblingOrder: obj['Anak Ke-'] || '',
        parentName: obj['Nama Keluarga / Ibu Bapa'] || '',
        birthDate: obj['Tarikh Lahir (DD/MM/YYYY)'] || '',
        passedDate: obj['Tarikh Meninggal (DD/MM/YYYY)'] || '',
        status: obj['Status'] || 'Hidup',
        maritalStatus: obj['Status Perkahwinan'] || '',
        spouse: obj['Pasangan'] || '',
        branch: obj['Cabang'] || '',
        location: obj['Lokasi'] || '',
        phone: obj['Telefon'] || '',
        memberId: obj['MemberID'] || ''
      });
    }
    if (mapped.length > 0) {
      applyImportedRowsServer_(mapped, 'Backup Google Sheet Auto-Sync');
      props.setProperty('DRIVE_BACKUP_LAST_SYNC_MS', String(updatedMs));
      return mapped.length;
    }
  } catch (e) {}
  return 0;
}

function syncExcelSheetToPortalGas(token) {
  var user = verifyAdminToken_(token);
  var extSynced = readBackupSheetRowsIfNewer_();
  var rows = getSheetRows_('Jadual Hierarki Excel');
  if (!rows.length && !extSynced) throw new Error('Tab Jadual Hierarki Excel kosong.');
  if (rows.length) {
    var mapped = rows.map(function (r) {
      return {
        hierarchyNo: r['No. Hierarki'] || '',
        name: r['Nama'] || '',
        generation: r['Generasi'] || '3rd Gen',
        siblingOrder: r['Anak Ke-'] || '',
        parentName: r['Nama Keluarga / Ibu Bapa'] || '',
        birthDate: r['Tarikh Lahir (DD/MM/YYYY)'] || '',
        passedDate: r['Tarikh Meninggal (DD/MM/YYYY)'] || '',
        status: r['Status'] || 'Hidup',
        maritalStatus: r['Status Perkahwinan'] || '',
        spouse: r['Pasangan'] || '',
        branch: r['Cabang'] || '',
        location: r['Lokasi'] || '',
        phone: r['Telefon'] || '',
        memberId: r['MemberID'] || ''
      };
    });
    var res = applyImportedRowsServer_(mapped, 'Jadual Hierarki Excel');
    logAudit_(user.actor, user.role, 'Sync dari Google Excel', 'Mengemas kini ' + res.updated + ' & menambah ' + res.added + ' ahli dari Jadual Hierarki Excel.');
  }
  return getDashboardData();
}

function importTemplateRowsGas(tokenOrActor, rows) {
  var hasAdmin = false;
  var actorName = 'Ahli Keluarga';
  if (tokenOrActor && String(tokenOrActor).indexOf('.') !== -1) {
    try {
      var u = verifyAdminToken_(tokenOrActor);
      hasAdmin = true;
      actorName = u.actor;
    } catch (e) {}
  } else if (tokenOrActor) {
    actorName = String(tokenOrActor);
  }
  if (!hasAdmin) {
    var payloadJson = JSON.stringify(rows || []);
    if (payloadJson.length > 47000) {
      throw new Error('Bilangan baris terlalu besar untuk giliran kelulusan Google Sheets. Sila pecahkan kepada 2 fail.');
    }
    submitPendingUpdate({
      type: 'Import Template Ahli',
      memberName: (rows && rows.length ? (rows.length + ' Ahli Template (' + (rows[0].name || 'Import') + ')') : 'Import Template'),
      generation: '-',
      targetSection: 'direktori',
      notes: 'ROWS_JSON:' + payloadJson,
      submittedBy: actorName
    });
    return { dashboard: getDashboardData(), queued: true };
  }
  var res = applyImportedRowsServer_(rows, 'Import Template');
  logAudit_(actorName, 'Admin', 'Import Template Ahli', 'Mengemas kini ' + res.updated + ' & menambah ' + res.added + ' ahli.');
  return { dashboard: getDashboardData(), queued: false };
}

function requestDeleteMemberGas(token, memberId, actorName) {
  if (token) {
    return { dashboard: deleteMember(token, memberId), queued: false };
  }
  var rows = getSheetRows_('Ahli');
  var found = rows.filter(function (m) { return String(m.ID) === String(memberId); })[0];
  submitPendingUpdate({
    type: 'Padam Ahli',
    memberId: String(memberId),
    memberName: found ? String(found.Nama || memberId) : String(memberId),
    generation: found ? String(found.Generasi || '-') : '-',
    targetSection: 'direktori',
    notes: 'Permohonan pemadaman rekod ahli oleh ahli keluarga.',
    submittedBy: actorName || 'Ahli Keluarga'
  });
  return { dashboard: getDashboardData(), queued: true };
}

function saveFamilyUnitGas(token, payload) {
  if (token) {
    verifyAdminToken_(token);
    return { dashboard: saveFamilyUnit(payload), queued: false };
  }
  submitPendingUpdate({
    type: 'Tambah Keluarga Besar',
    memberId: payload.id || '',
    memberName: payload.familyName || payload.husbandName || 'Keluarga Besar',
    generation: payload.generation || '1st Gen',
    phone: payload.phone || '',
    location: payload.location || '',
    spouse: payload.wifeName || '',
    siblingOrder: payload.siblingOrder || '',
    targetSection: 'direktori',
    notes: 'UNIT_JSON:' + JSON.stringify(payload || {}),
    submittedBy: payload.submittedBy || payload.husbandName || 'Ahli Keluarga'
  });
  return { dashboard: getDashboardData(), queued: true };
}

function saveMemberFamilyGas(token, payload) {
  if (token) {
    verifyAdminToken_(token);
    return { dashboard: saveMemberFamily(payload), queued: false };
  }
  submitPendingUpdate({
    type: 'Kemas Kini Keluarga & Anak',
    memberId: payload.memberId || '',
    memberName: payload.memberName || 'Ahli Keluarga',
    generation: payload.memberGen || '2nd Gen',
    phone: payload.phone || '',
    location: payload.location || '',
    spouse: payload.spouseName || '',
    siblingOrder: payload.siblingOrder || '',
    targetSection: 'salasilah',
    notes: 'UNIT_JSON:' + JSON.stringify(payload || {}),
    submittedBy: payload.submittedBy || payload.memberName || 'Ahli Keluarga'
  });
  return { dashboard: getDashboardData(), queued: true };
}

function generateDummyDataGas(token) {
  var user = verifyAdminToken_(token);
  var pSheet = getOrCreateSheet_('Pengasas');
  var pRows = pSheet.getDataRange().getValues();
  if (pRows.length < 3 || !String(pRows[1][0] || '').trim()) {
    clearSheetDataRows_('Pengasas');
    pSheet.appendRow(['Datuk Anggat bin Dalus', '14/03/1935', '28/12/2008', 'Penampang, Sabah', '']);
    pSheet.appendRow(['Nenek Mintod binti Kiot', '22/07/1938', '', 'Penampang, Sabah', '']);
  }

  clearSheetDataRows_('Ahli');
  clearSheetDataRows_('KeluargaBesar');
  var ahliSheet = getOrCreateSheet_('Ahli');
  var famSheet = getOrCreateSheet_('KeluargaBesar');

  var g1Names = ['Atianah Noemi', 'Nursuhana Helena', 'Flavian Laiwon', 'Didymus Peter', 'Placidus Francis', 'Leberie Marcus', 'Abdon Alponsus'];
  var g1Spouses = ['Abel Majain', 'Haji Roslan', 'Mary Ann Sikul', 'Christina Onggok', 'Beatrice Lajim', 'Roseline Sipin', 'Magdalene John'];
  var g2Firsts = ['Aron', 'Rosemary', 'Darlene', 'Juachim', 'Deargold', 'Gabriel', 'Melissa', 'Farisha', 'Daniel', 'Natasha'];
  var g3Firsts = ['Joshua', 'Hayden', 'Izz', 'Jeremy', 'Naurah', 'Nathaniel', 'McLeroy', 'Dhia', 'Firas', 'Dexter', 'Roxanne', 'Avery'];
  var locs = ['Penampang', 'Kota Kinabalu', 'Tambunan', 'Keningau', 'Papar', 'Tuaran', 'Kuala Lumpur'];

  var totalAdded = 0;
  for (var i = 0; i < 7; i++) {
    var g1No = '1.' + (i + 1);
    var g1Id = 'dum-g1-' + (i + 1);
    var g1Dob = ('0' + ((i * 3 + 4) % 27 + 1)).slice(-2) + '/' + ('0' + ((i * 2 + 1) % 12 + 1)).slice(-2) + '/' + (1957 + i * 2);
    var g1Dod = i === 1 ? '11/09/2021' : '';
    var g1Loc = locs[i % locs.length];
    ahliSheet.appendRow([g1Id, g1Names[i], '1st Gen', g1Dod ? 'Telah Pergi' : 'Hidup', g1Dob, g1Dod, g1Spouses[i], 'founders', 'Anak ke-' + (i + 1), g1Loc, '', '+6013800' + (1000 + i), '', '', '', i + 1, 'Berkahwin', g1No]);
    totalAdded++;

    var g2Count = (i < 4) ? 4 : 3; // 4*4 + 3*3 = 25 Gen-2 members
    var famKids = [];
    for (var j = 0; j < g2Count; j++) {
      var g2No = g1No + '.' + (j + 1);
      var g2Id = 'dum-g2-' + (i + 1) + '-' + (j + 1);
      var g2Name = g2Firsts[(i * 3 + j) % g2Firsts.length] + ' ' + g1Names[i].split(' ')[0];
      var g2Dob = ('0' + ((j * 5 + 3) % 27 + 1)).slice(-2) + '/' + ('0' + ((i + j + 2) % 12 + 1)).slice(-2) + '/' + (1980 + i + j * 2);
      var g2Spouse = j < 3 ? ('Pasangan ' + g2Name.split(' ')[0]) : '';
      ahliSheet.appendRow([g2Id, g2Name, '2nd Gen', 'Hidup', g2Dob, '', g2Spouse, g1Id, 'Anak ke-' + (j + 1), g1Loc, '', '+6019800' + (2000 + totalAdded), '', '', '', j + 1, g2Spouse ? 'Berkahwin' : 'Bujang', g2No]);
      totalAdded++;
      famKids.push({ id: g2Id, name: g2Name, generation: '2nd Gen', birthDate: g2Dob, status: 'Hidup', maritalStatus: g2Spouse ? 'Berkahwin' : 'Bujang', siblingOrder: j + 1, photoUrl: '' });

      var g3Count = j < 3 ? 3 : 2; // ~68 Gen-3 members -> total 7 + 25 + 68 = 100 members!
      for (var k = 0; k < g3Count; k++) {
        var g3No = g2No + '.' + (k + 1);
        var g3Id = 'dum-g3-' + (i + 1) + '-' + (j + 1) + '-' + (k + 1);
        var g3Name = g3Firsts[(i * 5 + j * 3 + k) % g3Firsts.length] + ' ' + g2Firsts[(i + j) % g2Firsts.length];
        var g3Dob = ('0' + ((k * 7 + 2) % 27 + 1)).slice(-2) + '/' + ('0' + ((i + k + 4) % 12 + 1)).slice(-2) + '/' + (2007 + (i + j + k) % 18);
        ahliSheet.appendRow([g3Id, g3Name, '3rd Gen', 'Hidup', g3Dob, '', '', g2Id, 'Anak ke-' + (k + 1), locs[(i + k) % locs.length], '', '', '', '', '', k + 1, 'Bujang', g3No]);
        totalAdded++;
      }
    }
    famSheet.appendRow(['fam-' + g1Id, 'Keluarga ' + g1Names[i] + ' & ' + g1Spouses[i], g1Names[i], g1Spouses[i], '1st Gen', 'Anak ke-' + (i + 1), g1Loc, '+6013800' + (1000 + i), JSON.stringify(famKids), '', '', '', i + 1, 'husband']);
  }

  syncPortalToExcelSheetInternal_();
  logAudit_(user.actor, user.role, 'Jana Data Dummy', 'Menjana ' + totalAdded + ' ahli dummy (7 cabang 1st Gen + Gen 2 & Gen 3).');
  return getDashboardData();
}

function onEdit(e) {
  try {
    if (!e || !e.range) return;
    var sheet = e.range.getSheet();
    if (!sheet || sheet.getName() !== 'Jadual Hierarki Excel') return;
    var r = e.range.getRow();
    if (r < 2) return;
    var vals = sheet.getRange(r, 1, 1, 14).getDisplayValues()[0];
    if (!vals[1]) return;
    applyImportedRowsServer_([{
      hierarchyNo: vals[0],
      name: vals[1],
      generation: vals[2],
      siblingOrder: vals[3],
      parentName: vals[4],
      birthDate: vals[5],
      passedDate: vals[6],
      status: vals[7],
      maritalStatus: vals[8],
      spouse: vals[9],
      branch: vals[10],
      location: vals[11],
      phone: vals[12],
      memberId: vals[13]
    }], 'Google Sheet onEdit');
  } catch (err) {}
}

function getDashboardData() {
  setupSheets();
  readBackupSheetRowsIfNewer_();
  var ssUrl = '';
  try { ssUrl = getSpreadsheet_().getUrl() || ''; } catch (e) {}
  var coadmins = getCoAdminsList_().map(function (c) {
    return { username: c.username, displayName: c.displayName, role: c.role, active: c.active !== false };
  });
  return {
    adminClaimed: Boolean(PropertiesService.getScriptProperties().getProperty('ADMIN_HASH')),
    coadmins: coadmins,
    spreadsheetUrl: ssUrl,
    founders: getSheetRows_('Pengasas'),
    members: getSheetRows_('Ahli'),
    familyUnits: getSheetRows_('KeluargaBesar'),
    banners: getSheetRows_('Acara'),
    memoirs: getSheetRows_('Memoir'),
    pending: getSheetRows_('PendingUpdates'),
    rsvps: getSheetRows_('RSVP'),
    tabung: getSheetRows_('Tabung'),
    guestbook: getSheetRows_('Guestbook'),
    auditLogs: getSheetRows_('AuditLog'),
    settings: getSheetRows_('Settings'),
  };
}
`;

export const GAS_INDEX_HTML = `<!DOCTYPE html>
<html lang="ms">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Portal Keluarga — Warisan &amp; Salasilah</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <script src="https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700&family=Cormorant+Garamond:ital,wght@0,600;0,700;1,600;1,700&family=DM+Sans:wght@400;500;600;700&family=Dancing+Script:wght@600;700&family=Lora:ital,wght@0,400;0,600;1,400&family=Manrope:wght@400;500;600;700&family=Outfit:wght@500;600;700&family=Playfair+Display:ital,wght@0,600;0,700;1,600;1,700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    :root {
      --t-primary: #0284C7;
      --t-secondary: #15803D;
      --t-accent: #DB2777;
      --t-border: #CBE6F7;
      --t-soft1: #E8F4FC;
      --t-soft2: #ECF8EE;
      --t-soft3: #FDF0F5;
      --t-bg: linear-gradient(135deg, #F0F8FE 0%, #F7FBF8 52%, #FEF4F8 100%);
      --font-serif: 'Playfair Display', Georgia, serif;
      --font-sans: 'Plus Jakarta Sans', system-ui, sans-serif;
    }
    body { font-family: var(--font-sans); background: var(--t-bg); color: #1E293B; min-height: 100vh; }
    .font-editorial { font-family: var(--font-serif); }
    .font-script { font-family: 'Dancing Script', cursive; }
    .tabular-nums { font-variant-numeric: tabular-nums; }
  </style>
</head>
<body class="min-h-screen">
  <header class="bg-white/90 backdrop-blur-md border-b sticky top-0 z-30" style="border-color: var(--t-border)">
    <div id="header-inner" class="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3">
      <button onclick="setTab('utama')" class="flex items-center gap-2.5 text-left cursor-pointer shrink-0">
        <span id="brand-logo-wrap" class="flex items-center justify-center"></span>
        <span id="brand-title" class="font-bold text-base sm:text-lg text-[#1E293B] whitespace-nowrap">Portal Keluarga</span>
      </button>
      <nav id="main-nav" class="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-medium overflow-x-auto">
        <button onclick="setTab('utama')" data-nav="utama" class="nav-link px-3 py-1.5 rounded-lg whitespace-nowrap cursor-pointer">Utama</button>
        <button onclick="setTab('salasilah')" data-nav="salasilah" class="nav-link px-3 py-1.5 rounded-lg whitespace-nowrap cursor-pointer">Salasilah</button>
        <button onclick="setTab('birthday')" data-nav="birthday" class="nav-link px-3 py-1.5 rounded-lg whitespace-nowrap cursor-pointer">Birthday</button>
        <button onclick="setTab('direktori')" data-nav="direktori" class="nav-link px-3 py-1.5 rounded-lg whitespace-nowrap cursor-pointer">Direktori</button>
        <button onclick="setTab('memoir')" data-nav="memoir" class="nav-link px-3 py-1.5 rounded-lg whitespace-nowrap cursor-pointer">Memoir</button>
        <button onclick="setTab('acara')" data-nav="acara" class="nav-link px-3 py-1.5 rounded-lg whitespace-nowrap cursor-pointer">Acara &amp; Tabung</button>
      </nav>
      <div class="flex flex-col items-end gap-1.5 shrink-0">
        <div class="inline-flex rounded-lg border p-0.5 bg-white text-[10px] font-bold" style="border-color:var(--t-border)">
          <button onclick="setLangGas('ms')" id="lang-ms" class="px-2 py-0.5 rounded cursor-pointer">BM</button>
          <button onclick="setLangGas('en')" id="lang-en" class="px-2 py-0.5 rounded cursor-pointer">EN</button>
        </div>
        <button onclick="setTab('admin')" data-nav="admin" class="nav-link px-3 py-1 rounded-lg text-xs sm:text-sm whitespace-nowrap cursor-pointer">Admin</button>
        <button onclick="STATE.showTutorial=true;render()" id="btn-home-screen" class="mt-1 px-2.5 py-0.5 rounded-md border text-[10px] font-semibold whitespace-nowrap cursor-pointer" style="border-color:var(--t-border);background:var(--t-soft1);color:var(--t-primary)">Add to Home Screen</button>
      </div>
    </div>
  </header>

  <main id="app" class="max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-10">
    <div class="py-16 text-center text-sm text-slate-500">Memuatkan Portal Keluarga...</div>
  </main>
  <div id="toast-root" class="fixed bottom-5 right-5 z-[70] flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0 pointer-events-none"></div>
  <div id="forgot-root"></div>
  <datalist id="gas-member-names"></datalist>
  <datalist id="gas-parent-family-choices"></datalist>

  <script>
    var THEMES = {
      'pastel-trio': {
        name: 'Biru Muda · Hijau Muda · Pink',
        primary: '#0284C7', secondary: '#15803D', accent: '#DB2777',
        border: '#CBE6F7', soft1: '#E8F4FC', soft2: '#ECF8EE', soft3: '#FDF0F5',
        bg: 'linear-gradient(135deg, #F0F8FE 0%, #F7FBF8 52%, #FEF4F8 100%)'
      },
      'ocean-breeze': {
        name: 'Biru Samudera & Turquoise',
        primary: '#1D4ED8', secondary: '#0F766E', accent: '#0284C7',
        border: '#BFDBFE', soft1: '#DBEAFE', soft2: '#CCFBF1', soft3: '#E0F2FE',
        bg: 'linear-gradient(135deg, #EFF6FF 0%, #F0FDFA 55%, #E0F2FE 100%)'
      },
      'emerald-heritage': {
        name: 'Zamrud & Krim Warisan',
        primary: '#15803D', secondary: '#0369A1', accent: '#0F766E',
        border: '#BBF7D0', soft1: '#DCFCE7', soft2: '#E0F2FE', soft3: '#F0FDF4',
        bg: 'linear-gradient(135deg, #F3FBF5 0%, #FCFBF8 55%, #EEF6FA 100%)'
      },
      'rose-lavender': {
        name: 'Rose Pink & Lavender',
        primary: '#BE185D', secondary: '#7C3AED', accent: '#0284C7',
        border: '#FBCFE8', soft1: '#FCE7F3', soft2: '#F3E8FF', soft3: '#E0F2FE',
        bg: 'linear-gradient(135deg, #FFF1F7 0%, #FAF5FF 55%, #F0F9FF 100%)'
      },
      'sunset-amber': {
        name: 'Senja Emas Kinabalu',
        primary: '#B45309', secondary: '#15803D', accent: '#DB2777',
        border: '#FDE68A', soft1: '#FEF3C7', soft2: '#ECF8EE', soft3: '#FDF0F5',
        bg: 'linear-gradient(135deg, #FFFBEB 0%, #F7FBF8 55%, #FEF2F2 100%)'
      }
    };

    var FONTS = {
      'playfair-jakarta': { name: 'Editorial Klasik (Playfair + Jakarta)', h: "'Playfair Display', Georgia, serif", b: "'Plus Jakarta Sans', system-ui, sans-serif" },
      'cormorant-lora': { name: 'Warisan Tradisi (Cormorant + Lora)', h: "'Cormorant Garamond', Georgia, serif", b: "'Lora', Georgia, serif" },
      'outfit-dm': { name: 'Moden Minimalis (Outfit + DM Sans)', h: "'Outfit', system-ui, sans-serif", b: "'DM Sans', system-ui, sans-serif" },
      'cinzel-manrope': { name: 'Diraja & Kontemporari (Cinzel + Manrope)', h: "'Cinzel', Georgia, serif", b: "'Manrope', system-ui, sans-serif" }
    };

    var STATE = {
      lang: (function () { try { return localStorage.getItem('portal_gas_lang') === 'en' ? 'en' : 'ms'; } catch (e) { return 'ms'; } })(),
      tab: 'utama',
      adminSub: 'penampilan',
      data: null,
      adminToken: null,
      adminRole: 'Super Admin',
      dirPinAdmin: '',
      dirUnlocked: false,
      dirPinInput: '',
      dirPinErr: '',
      resetToken: '',
      editFounders: false,
      showTutorial: false,
      dirMode: 'hierarchy',
      dirSort: 'hierarchy',
      bdaySort: 'upcoming',
      viewUnitId: null,
      viewRosterTarget: null,
      salDrillStack: [],
      showFlowchartModal: false,
      flowchartFocusId: 'ALL',
      dirLocation: '',
      salGen: 'Semua',
      salBranch: 'Semua',
      salSmallFam: 'Semua',
      salSiblingGrp: 'Semua',
      editingMember: null,
      editingBirthday: null,
      reqAccessSection: '',
      reqAccessName: '',
      reqAccessReason: '',
      editFamilyId: null,
      editFamilyDraft: null,
      editFamilyChildren: [],
      addChildUnitId: null,
      addChildPhoto: '',
      dirProgFilter: 'Semua',
      previewPhotoUrl: '',
      previewPhotoTitle: '',
      previewZoom: 1,
      confirmDelId: '',
      resetAllModalOpen: false,
      resetAllPw: '',
      testEmailStatus: '',
      mfMemberId: null,
      mfMemberName: '',
      mfMemberGen: '2nd Gen',
      mfMemberBranch: 'Portal Keluarga',
      mfMemberBirth: '',
      mfSiblingOrder: '',
      mfRole: 'Suami',
      mfSpouse: '',
      mfSpouseBirth: '',
      mfSpousePassed: '',
      mfSpousePhoto: '',
      mfFamilyPhoto: '',
      mfLoc: 'Kota Kinabalu',
      mfPhone: '',
      mfChildren: [],
      memFilter: 'Semua',
      memFormType: 'Foto',
      memFormUrl: '',
      memRecActive: false,
      admMemType: 'Foto',
      admMemUrl: '',
      txReceiptUrl: '',
      admTxReceiptUrl: '',
      admBnImgUrl: '',
      bdayGen: 'Semua', bdayYear: 'Semua', bdayMonth: 'Semua', bdayFamily: '',
      dirQuery: '',
      linkResults: [],
      classicPhotoDraft: null,
      forgotEmailSent: '',
      forgotOpen: false,
      confirmClear: ''
    };

    (function checkResetParam() {
      try {
        var sp = new URLSearchParams(window.location.search || '');
        var rt = sp.get('resetToken');
        if (rt) {
          STATE.resetToken = rt;
          STATE.tab = 'admin';
        }
      } catch (e) {}
      if (window.google && google.script && google.script.url) {
        google.script.url.getLocation(function (loc) {
          if (loc && loc.parameter && loc.parameter.resetToken) {
            STATE.resetToken = loc.parameter.resetToken;
            STATE.tab = 'admin';
            render();
          }
        });
      }
    })();

    function tr(msText, enText) {
      return STATE.lang === 'en' ? enText : msText;
    }

    function setLangGas(l) {
      STATE.lang = l === 'en' ? 'en' : 'ms';
      try { localStorage.setItem('portal_gas_lang', STATE.lang); } catch (e) {}
      render();
    }

    function anakKeSelectHtml(id, val, onChangeJs, includeAuto) {
      var cur = val !== undefined && val !== null ? String(val) : '';
      var opts = includeAuto ? ('<option value=""' + (!cur ? ' selected' : '') + '>' + tr('Auto / Ikut Senarai', 'Auto / By List') + '</option>') : '';
      for (var i = 1; i <= 15; i++) {
        opts += '<option value="' + i + '"' + (cur === String(i) ? ' selected' : '') + '>' + tr('Anak ke-' + i, 'Child #' + i) + '</option>';
      }
      return '<select ' + (id ? ('id="' + id + '" ') : '') + (onChangeJs ? ('onchange="' + onChangeJs + '" ') : '') + 'class="w-full px-2.5 py-1.5 rounded-xl border text-xs bg-white" style="border-color:var(--t-border)">' + opts + '</select>';
    }

    function dedupeLivingMembersGas(list) {
      var seen = {};
      var out = [];
      (list || []).forEach(function (m) {
        if (String(m.Status || '').toLowerCase().indexOf('pergi') !== -1) return;
        if (String(m['Tarikh Pergi'] || '').trim() !== '') return;
        var key = String(m.Nama || '').trim().toLowerCase() + '|' + String(m['Tarikh Lahir'] || '').trim();
        if (!String(m.Nama || '').trim() || seen[key]) return;
        seen[key] = true;
        out.push(m);
      });
      return out;
    }

    function getMemoirTabsGas() {
      var raw = getSetting('memoirTabs', 'Annual Family Gathering||Pesta Kaamatan||Lamin Toboh||Kisah Generasi 1');
      var arr = String(raw || '').split('||').map(function (s) { return s.trim(); }).filter(Boolean);
      return arr.length ? arr : ['Annual Family Gathering', 'Pesta Kaamatan', 'Lamin Toboh', 'Kisah Generasi 1'];
    }

    function getTabungCategoriesGas() {
      var raw = getSetting('tabungCategories', 'Majlis Keluarga||Yuran Tahunan||Khairat Kematian');
      var arr = String(raw || '').split('||').map(function (s) { return s.trim(); }).filter(Boolean);
      return arr.length ? arr : ['Majlis Keluarga', 'Yuran Tahunan', 'Khairat Kematian'];
    }

    function getMaritalStatusGas(m) {
      if (!m) return 'Bujang';
      var s = String(m.StatusPerkahwinan || m.maritalStatus || '').trim();
      if (s === 'Berkahwin' || s === 'Bujang') return s;
      return String(m.Pasangan || m.spouse || '').trim() ? 'Berkahwin' : 'Bujang';
    }

    function isLikelyWifeGas(name) {
      var low = String(name || '').toLowerCase();
      return low.indexOf('binti') !== -1 || low.indexOf('laura') !== -1 || low.indexOf('hjh') !== -1 || low.indexOf('hajjah') !== -1 || low.indexOf('bonda') !== -1 || low.indexOf('isteri') !== -1;
    }

    function getOrderedFoundersGas() {
      var f = (STATE.data && STATE.data.founders) ? STATE.data.founders : [];
      var a = f[0] || { Nama: '', 'Tarikh Lahir': '', 'Tarikh Pergi': '' };
      var b = f[1] || { Nama: '', 'Tarikh Lahir': '', 'Tarikh Pergi': '' };
      if ((isLikelyWifeGas(a.Nama) && !isLikelyWifeGas(b.Nama)) && (a.Nama || b.Nama)) {
        return [b, a];
      }
      return [a, b];
    }

    function getAllDatabaseNamesGas() {
      var seen = {};
      var out = [];
      function addN(n) {
        var c = String(n || '').trim();
        if (!c || c === '-') return;
        var k = c.toLowerCase();
        if (seen[k]) return;
        seen[k] = true;
        out.push(c);
      }
      var d = STATE.data || {};
      (d.founders || []).forEach(function (f) { addN(f.Nama); });
      (d.members || []).forEach(function (m) { addN(m.Nama); addN(m.Pasangan); });
      (d.familyUnits || []).forEach(function (u) {
        addN(u.Suami); addN(u.Isteri);
        parseUnitChildren(u.AnakJSON).forEach(function (c) { addN(c.name); });
      });
      return out.sort(function (a, b) { return a.localeCompare(b); });
    }

    function renderMemberDatalistGas() {
      var dl = document.getElementById('gas-member-names');
      if (!dl || !STATE.data) return;
      dl.innerHTML = getAllDatabaseNamesGas().map(function (n) {
        return '<option value="' + esc(n) + '"></option>';
      }).join('');
    }

    function esc(s) {
      return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function setTab(t) { STATE.tab = t; STATE.confirmClear = ''; render(); }
    function setAdminSub(s) { STATE.adminSub = s; STATE.confirmClear = ''; render(); }

    function getSetting(key, fallback) {
      if (!STATE.data || !STATE.data.settings) return fallback;
      var found = STATE.data.settings.find(function (s) { return s.Kunci === key; });
      return (found && found.Nilai !== undefined && found.Nilai !== '') ? found.Nilai : fallback;
    }

    function getPortalTitle() {
      var clean = String(getSetting('familyTitle', 'Portal Keluarga') || '').trim();
      if (!clean || clean.toLowerCase() === 'portal keluarga') return 'Portal Keluarga';
      if (/^portal\\s+/i.test(clean)) return clean;
      if (/^keluarga\\s+/i.test(clean)) return 'Portal ' + clean;
      return 'Portal Keluarga ' + clean;
    }

    function applyTheme() {
      var tid = getSetting('colorTheme', 'pastel-trio');
      var base = THEMES[tid] || THEMES['pastel-trio'];
      var useCustom = getSetting('customColorEnabled', 'FALSE') === 'TRUE';
      var t = {
        name: base.name,
        primary: useCustom ? getSetting('customPrimary', base.primary) : base.primary,
        secondary: useCustom ? getSetting('customSecondary', base.secondary) : base.secondary,
        accent: useCustom ? getSetting('customAccent', base.accent) : base.accent,
        border: base.border, soft1: base.soft1, soft2: base.soft2, soft3: base.soft3, bg: base.bg
      };
      var fId = getSetting('fontStyle', 'playfair-jakarta');
      var f = FONTS[fId] || FONTS['playfair-jakarta'];
      var root = document.documentElement;
      root.style.setProperty('--t-primary', t.primary);
      root.style.setProperty('--t-secondary', t.secondary);
      root.style.setProperty('--t-accent', t.accent);
      root.style.setProperty('--t-border', t.border);
      root.style.setProperty('--t-soft1', t.soft1);
      root.style.setProperty('--t-soft2', t.soft2);
      root.style.setProperty('--t-soft3', t.soft3);
      root.style.setProperty('--t-bg', t.bg);
      root.style.setProperty('--font-serif', f.h);
      root.style.setProperty('--font-sans', f.b);
      document.body.style.background = t.bg;
      document.body.style.fontFamily = f.b;

      var cw = getSetting('containerWidth', 'standard');
      var cwCls = cw === 'compact' ? 'max-w-4xl' : (cw === 'wide' ? 'max-w-7xl' : 'max-w-6xl');
      var appEl = document.getElementById('app');
      var hdrEl = document.getElementById('header-inner');
      if (appEl) appEl.className = cwCls + ' mx-auto px-4 sm:px-8 py-8 sm:py-10';
      if (hdrEl) hdrEl.className = cwCls + ' mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3';
      return t;
    }

    var toastTimer = null;
    function showToast(msg, isError) {
      var root = document.getElementById('toast-root');
      if (!root) return;
      var bg = isError ? '#FDF0F5' : '#ECF8EE';
      var border = isError ? '#F9A8D4' : '#86EFAC';
      var col = isError ? '#BE185D' : '#15803D';
      root.innerHTML = '<div class="pointer-events-auto rounded-2xl border shadow-lg px-4 py-3 flex items-start justify-between gap-3 text-xs font-semibold" style="background:' + bg + ';border-color:' + border + ';color:' + col + '">' +
        '<span>' + esc(msg) + '</span>' +
        '<button onclick="document.getElementById(\\'toast-root\\').innerHTML=\\'\\'" class="opacity-70 hover:opacity-100 cursor-pointer shrink-0">' + tr('Tutup', 'Close') + '</button>' +
      '</div>';
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(function () {
        var r = document.getElementById('toast-root');
        if (r) r.innerHTML = '';
      }, 4500);
    }

    function showErr(err) {
      showToast('Ralat: ' + (err && err.message ? err.message : String(err)), true);
    }

    function renderForgotModal() {
      var root = document.getElementById('forgot-root');
      if (!root) return;
      if (!STATE.forgotOpen) { root.innerHTML = ''; return; }
      root.innerHTML = '<div class="fixed inset-0 z-[65] bg-black/50 flex items-center justify-center p-4">' +
        '<div class="bg-white rounded-3xl max-w-md w-full p-6 border space-y-3" style="border-color:var(--t-border)">' +
          '<div class="flex justify-between items-center"><h3 class="font-editorial text-lg font-bold">Tetapkan Semula Kata Laluan</h3>' +
          '<button onclick="STATE.forgotOpen=false;renderForgotModal()" class="px-2.5 py-1 rounded-full border text-xs cursor-pointer">' + tr('Tutup', 'Close') + '</button></div>' +
          '<p class="text-xs text-slate-600">Pautan reset &amp; kod pengesahan 6-digit telah dihantar ke <strong>' + esc(STATE.forgotEmailSent || 'deargold.f.laiwon@gmail.com') + '</strong>.</p>' +
          '<input id="fg-code" placeholder="Masukkan kod 6-digit dari e-mel" class="w-full px-3 py-2 rounded-xl border text-xs" />' +
          '<input id="fg-newpw" type="password" placeholder="Kata laluan baharu (min 6 aksara)" class="w-full px-3 py-2 rounded-xl border text-xs" />' +
          '<div class="flex justify-end gap-2">' +
            '<button onclick="STATE.forgotOpen=false;renderForgotModal()" class="px-3.5 py-2 rounded-xl border text-xs cursor-pointer">Batal</button>' +
            '<button onclick="doSubmitForgotCode()" class="px-4 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer" style="background:var(--t-primary)">Simpan Kata Laluan</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    }

    function load() {
      google.script.run
        .withSuccessHandler(function (res) { STATE.data = res; render(); })
        .withFailureHandler(showErr)
        .getDashboardData();
    }

    function render() {
      var theme = applyTheme();
      var portalTitle = getPortalTitle();
      var logo = getSetting('logoUrl', '');
      document.title = portalTitle + ' — Warisan & Salasilah';
      document.getElementById('brand-title').textContent = portalTitle;
      document.getElementById('brand-logo-wrap').innerHTML = logo
        ? '<img src="' + esc(logo) + '" class="w-9 h-9 rounded-xl object-cover border" style="border-color:var(--t-border)" />'
        : '<span class="text-xl" style="color:var(--t-primary)">&#127796;</span>';

      var msBtn = document.getElementById('lang-ms');
      var enBtn = document.getElementById('lang-en');
      if (msBtn && enBtn) {
        msBtn.style.backgroundColor = STATE.lang === 'ms' ? theme.primary : 'transparent';
        msBtn.style.color = STATE.lang === 'ms' ? '#FFFFFF' : '#475569';
        enBtn.style.backgroundColor = STATE.lang === 'en' ? theme.primary : 'transparent';
        enBtn.style.color = STATE.lang === 'en' ? '#FFFFFF' : '#475569';
      }
      var homeBtn = document.getElementById('btn-home-screen');
      if (homeBtn) homeBtn.textContent = tr('Add to Home Screen', 'Add to Home Screen');

      var defaultsMs = {
        utama: 'Utama', salasilah: 'Salasilah', birthday: 'Birthday',
        direktori: 'Direktori', memoir: 'Memoir', acara: 'Acara & Tabung', admin: 'Admin'
      };
      var defaultsEn = {
        utama: 'Home', salasilah: 'Family Tree', birthday: 'Birthdays',
        direktori: 'Directory', memoir: 'Memoirs', acara: 'Events & Fund', admin: 'Admin'
      };
      document.querySelectorAll('.nav-link').forEach(function (el) {
        var key = el.getAttribute('data-nav');
        if (STATE.data) {
          var customLbl = getSetting('tab_' + key, defaultsMs[key]);
          el.textContent = (STATE.lang === 'en' && customLbl === defaultsMs[key]) ? defaultsEn[key] : customLbl;
        }
        var active = key === STATE.tab;
        el.style.backgroundColor = active ? theme.primary : 'transparent';
        el.style.color = active ? '#FFFFFF' : '#475569';
        el.className = 'nav-link px-3 py-1.5 rounded-lg whitespace-nowrap cursor-pointer transition ' + (active ? 'font-semibold shadow-sm' : 'hover:bg-slate-100');
      });

      if (!STATE.data) return;
      renderMemberDatalistGas();
      renderParentDatalistGas();
      var app = document.getElementById('app');
      if (STATE.tab === 'utama') app.innerHTML = renderUtama(theme);
      else if (STATE.tab === 'salasilah') app.innerHTML = renderSalasilah();
      else if (STATE.tab === 'birthday') app.innerHTML = renderBirthday();
      else if (STATE.tab === 'direktori') app.innerHTML = renderDirektori();
      else if (STATE.tab === 'memoir') app.innerHTML = renderMemoir();
      else if (STATE.tab === 'acara') app.innerHTML = renderAcara();
      else app.innerHTML = renderAdmin(theme);
    }

    function getGenColorGas(gen) {
      if (gen === 'Pengasas') return { bg: '#FFF1F2', border: '#FECDD3', badgeBg: '#FFE4E6', badgeText: '#BE123C', dot: '#E11D48', rowBg: '#FFF1F2', label: 'Ketua Keluarga / Pengasas' };
      if (gen === '1st Gen') return { bg: '#ECFDF5', border: '#A7F3D0', badgeBg: '#D1FAE5', badgeText: '#047857', dot: '#10B981', rowBg: '#ECFDF5', label: 'Generasi 1 (1st Gen)' };
      if (gen === '2nd Gen') return { bg: '#F0F9FF', border: '#BAE6FD', badgeBg: '#E0F2FE', badgeText: '#0369A1', dot: '#0284C7', rowBg: '#F0F9FF', label: 'Generasi 2 (2nd Gen)' };
      return { bg: '#F5F3FF', border: '#DDD6FE', badgeBg: '#EDE9FE', badgeText: '#6D28D9', dot: '#7C3AED', rowBg: '#F5F3FF', label: 'Generasi 3 (3rd Gen)' };
    }

    function genLegendHtmlGas() {
      var gens = ['Pengasas', '1st Gen', '2nd Gen', '3rd Gen'];
      return '<div class="flex flex-wrap items-center gap-2 text-[11px] bg-white px-3.5 py-2 rounded-2xl border" style="border-color:var(--t-border)">' +
        '<span class="font-bold text-slate-500 mr-1">' + tr('Warna Generasi:', 'Generation Colors:') + '</span>' +
        gens.map(function (g) {
          var gc = getGenColorGas(g);
          return '<span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-semibold border" style="background:' + gc.badgeBg + ';color:' + gc.badgeText + ';border-color:' + gc.border + '">' +
            '<span class="w-2 h-2 rounded-full inline-block" style="background:' + gc.dot + '"></span>' + esc(gc.label) + '</span>';
        }).join('') +
      '</div>';
    }

    function getEffectiveGasData() {
      var base = STATE.data || { founders: [], members: [], familyUnits: [], pending: [] };
      var pendList = (base.pending || []).filter(function (p) { return p.Status === 'Pending'; });
      var clonedMembers = (base.members || []).map(function (m) {
        var copy = {};
        Object.keys(m).forEach(function (k) { copy[k] = m[k]; });
        return copy;
      });
      var clonedUnits = (base.familyUnits || []).map(function (u) {
        var copy = {};
        Object.keys(u).forEach(function (k) { copy[k] = u[k]; });
        return copy;
      });
      var tempIds = {};

      pendList.forEach(function (req) {
        var rType = String(req.Jenis || '');
        if (rType === 'Permohonan Akses Edit') return;

        if (rType === 'Padam Ahli') {
          var delId = String(req.MemberID || '');
          if (delId) {
            clonedMembers = clonedMembers.filter(function (m) { return String(m.ID) !== delId; });
          }
          return;
        }

        if (rType === 'Import Template Ahli') {
          var notesRaw = String(req.Catatan || '');
          if (notesRaw.indexOf('ROWS_JSON:') === 0) {
            try {
              var impRows = JSON.parse(notesRaw.slice(10));
              if (Array.isArray(impRows)) {
                impRows.forEach(function (ir, idx) {
                  var nm = String(ir.name || ir.Nama || '').trim();
                  if (!nm) return;
                  var matched = clonedMembers.filter(function (x) {
                    return (ir.memberId && String(x.ID) === String(ir.memberId)) || String(x.Nama || '').trim().toLowerCase() === nm.toLowerCase();
                  })[0];
                  if (matched) {
                    if (ir.generation) matched.Generasi = ir.generation;
                    if (ir.birthDate) matched['Tarikh Lahir'] = ir.birthDate;
                    if (ir.passedDate !== undefined) matched['Tarikh Pergi'] = ir.passedDate;
                    if (ir.spouse !== undefined) matched.Pasangan = ir.spouse;
                    if (ir.siblingOrder) matched.Urutan = ir.siblingOrder;
                    if (ir.hierarchyNo) matched.NoHierarki = ir.hierarchyNo;
                    matched._isTemporary = true;
                    tempIds[String(matched.ID)] = true;
                  } else {
                    var tid = 'tmp-imp-' + req.ID + '-' + idx;
                    clonedMembers.push({
                      ID: tid, Nama: nm, Generasi: ir.generation || '3rd Gen',
                      Status: ir.passedDate ? 'Telah Pergi' : 'Hidup',
                      'Tarikh Lahir': ir.birthDate || '', 'Tarikh Pergi': ir.passedDate || '',
                      Pasangan: ir.spouse || '', ParentID: ir.parentId || 'founders',
                      Cabang: ir.branch || (ir.siblingOrder ? ('Anak ke-' + ir.siblingOrder) : 'Import'),
                      Lokasi: ir.location || 'Kota Kinabalu', Telefon: ir.phone || '',
                      FotoURL: '', Urutan: ir.siblingOrder || '', StatusPerkahwinan: ir.maritalStatus || (ir.spouse ? 'Berkahwin' : 'Bujang'),
                      NoHierarki: ir.hierarchyNo || '', _isTemporary: true
                    });
                    tempIds[tid] = true;
                  }
                });
              }
            } catch (e) {}
          }
          return;
        }

        if (rType === 'Kemas Kini Keluarga & Anak' || rType === 'Tambah Keluarga Besar') {
          var uRaw = String(req.Catatan || '');
          if (uRaw.indexOf('UNIT_JSON:') === 0) {
            try {
              var up = JSON.parse(uRaw.slice(10));
              var uid = up.id || ('tmp-fam-' + req.ID);
              var uMatch = clonedUnits.filter(function (u) { return String(u.ID) === String(uid) || (up.memberId && String(u.ID) === ('fam-' + up.memberId)); })[0];
              var unitObj = {
                ID: uMatch ? uMatch.ID : uid,
                NamaKeluarga: up.familyName || ('Keluarga ' + (up.memberName || up.husbandName || 'Baharu')),
                Suami: up.husbandName || up.memberName || '-',
                Isteri: up.wifeName || up.spouseName || '-',
                Generasi: up.generation || up.memberGen || '1st Gen',
                Cabang: up.branch || up.memberBranch || 'Anak ke-1',
                Lokasi: up.location || 'Kota Kinabalu',
                Telefon: up.phone || '',
                AnakJSON: JSON.stringify(up.children || []),
                FotoKeluarga: up.familyPhotoUrl || '',
                FotoSuami: up.husbandPhotoUrl || '',
                FotoIsteri: up.wifePhotoUrl || up.spousePhotoUrl || '',
                Urutan: up.siblingOrder || '',
                AnakKepada: up.directChildRole || 'husband',
                _isTemporary: true
              };
              if (uMatch) {
                Object.keys(unitObj).forEach(function (k) { uMatch[k] = unitObj[k]; });
              } else {
                clonedUnits.push(unitObj);
              }
              tempIds[String(unitObj.ID)] = true;
            } catch (e2) {}
          }
          return;
        }

        var targetM = clonedMembers.filter(function (m) {
          return (req.MemberID && String(m.ID) === String(req.MemberID)) ||
            (req.Nama && String(m.Nama || '').trim().toLowerCase() === String(req.Nama).trim().toLowerCase());
        })[0];
        if (targetM) {
          if (req.Nama && rType !== 'Foto Profil') targetM.Nama = req.Nama;
          if (req.Generasi && req.Generasi !== '-') targetM.Generasi = req.Generasi;
          if (req.TarikhLahir) targetM['Tarikh Lahir'] = req.TarikhLahir;
          if (req.TarikhPergi) { targetM['Tarikh Pergi'] = req.TarikhPergi; targetM.Status = 'Telah Pergi'; }
          if (req.Pasangan) targetM.Pasangan = req.Pasangan;
          if (req.Telefon) targetM.Telefon = req.Telefon;
          if (req.Lokasi) targetM.Lokasi = req.Lokasi;
          if (req.ParentID) targetM.ParentID = req.ParentID;
          if (req.Urutan) targetM.Urutan = req.Urutan;
          if (req.FotoURL) targetM.FotoURL = req.FotoURL;
          if (req.StatusPerkahwinan) targetM.StatusPerkahwinan = req.StatusPerkahwinan;
          if (req.NoHierarki) targetM.NoHierarki = req.NoHierarki;
          targetM._isTemporary = true;
          tempIds[String(targetM.ID)] = true;
        } else if (req.Nama && rType !== 'Foto Profil') {
          var newTid = req.MemberID || ('tmp-' + req.ID);
          clonedMembers.push({
            ID: newTid, Nama: req.Nama, Generasi: req.Generasi !== '-' ? req.Generasi : '3rd Gen',
            Status: req.TarikhPergi ? 'Telah Pergi' : (req.StatusAhli || 'Hidup'),
            'Tarikh Lahir': req.TarikhLahir || '', 'Tarikh Pergi': req.TarikhPergi || '',
            Pasangan: req.Pasangan || '', ParentID: req.ParentID || 'founders',
            Cabang: req.Cabang || (req.Urutan ? ('Anak ke-' + req.Urutan) : 'Sementara'),
            Lokasi: req.Lokasi || 'Kota Kinabalu', Telefon: req.Telefon || '',
            FotoURL: req.FotoURL || '', Urutan: req.Urutan || '',
            StatusPerkahwinan: req.StatusPerkahwinan || (req.Pasangan ? 'Berkahwin' : 'Bujang'),
            NoHierarki: req.NoHierarki || '', _isTemporary: true
          });
          tempIds[newTid] = true;
        }
      });

      var copyAll = {};
      Object.keys(base).forEach(function (k) { copyAll[k] = base[k]; });
      copyAll.members = clonedMembers;
      copyAll.familyUnits = clonedUnits;
      copyAll._tempIds = tempIds;
      copyAll._pendingCount = pendList.length;
      return copyAll;
    }

    function getGasParentFamilyChoices(effData, noMap) {
      var choices = [{ id: 'founders', label: '[1] Ketua Keluarga / Kepala Keluarga (1st Gen)', suggestedGen: '1st Gen' }];
      var members = (effData && effData.members) || [];
      members.forEach(function (m) {
        var no = (noMap && noMap[String(m.ID)]) ? ('[' + noMap[String(m.ID)] + '] ') : '';
        var sp = m.Pasangan ? (' & ' + m.Pasangan) : '';
        var nextGen = m.Generasi === '1st Gen' ? '2nd Gen' : '3rd Gen';
        choices.push({
          id: String(m.ID),
          label: no + 'Keluarga ' + m.Nama + sp + ' (' + m.Generasi + ')',
          suggestedGen: nextGen
        });
      });
      return choices;
    }

    function renderParentDatalistGas() {
      var dl = document.getElementById('gas-parent-family-choices');
      if (!dl || !STATE.data) return;
      var eff = getEffectiveGasData();
      var hier = buildGasHierarchyData(eff);
      var choices = getGasParentFamilyChoices(eff, hier.memberNoMap);
      dl.innerHTML = choices.map(function (c) {
        return '<option value="' + esc(c.label) + '"></option>';
      }).join('');
    }

    function daysUntilBday(dob) {
      var p = String(dob || '').split('/');
      if (p.length < 2) return 999;
      var d = Number(p[0]), m = Number(p[1]);
      if (!d || !m) return 999;
      var now = new Date();
      var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      var next = new Date(now.getFullYear(), m - 1, d);
      if (next.getTime() < today.getTime()) next = new Date(now.getFullYear() + 1, m - 1, d);
      return Math.round((next.getTime() - today.getTime()) / 86400000);
    }

    function getSignedBdayDiffGas(dob) {
      var p = String(dob || '').split('/');
      if (p.length < 2) return null;
      var d = Number(p[0]), m = Number(p[1]);
      if (!d || !m) return null;
      var now = new Date();
      var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      var cands = [
        new Date(now.getFullYear() - 1, m - 1, d),
        new Date(now.getFullYear(), m - 1, d),
        new Date(now.getFullYear() + 1, m - 1, d)
      ];
      var best = null;
      cands.forEach(function (dt) {
        var diff = Math.round((dt.getTime() - today.getTime()) / 86400000);
        if (best === null || Math.abs(diff) < Math.abs(best)) best = diff;
      });
      return best;
    }

    function renderUtama(theme) {
      var d = STATE.data;
      var portalTitle = getPortalTitle();
      var eyebrow = getSetting('eyebrowText', 'Selamat datang ke');
      var intro = getSetting('heroIntro', 'Menghimpunkan salasilah tiga generasi, senarai hari jadi, direktori hubungan, galeri memoir, acara tahunan, serta tabung kebajikan keluarga.');
      var classicPhoto = getSetting('classicCouplePhoto', '');
      var heroAlign = getSetting('heroAlign', 'split-left');
      var orderStr = getSetting('blockOrder', 'hero,birthdays,generations,announcements,memoirs,guestbook');
      var hiddenStr = getSetting('hiddenBlocks', '');
      var order = orderStr.split(',').filter(Boolean);
      var hidden = hiddenStr.split(',').filter(Boolean);

      var byGen = {
        '1st Gen': { total: 0, hidup: 0, pergi: 0 },
        '2nd Gen': { total: 0, hidup: 0, pergi: 0 },
        '3rd Gen': { total: 0, hidup: 0, pergi: 0 }
      };
      var totalHidup = 0;
      var totalPergi = 0;
      var orderedF = getOrderedFoundersGas();
      orderedF.forEach(function (f) {
        if (!String(f.Nama || '').trim()) return;
        if (String(f['Tarikh Pergi'] || '').trim()) totalPergi += 1;
        else totalHidup += 1;
      });
      var seenNames = {};
      (d.members || []).forEach(function (m) {
        var nm = String(m.Nama || '').trim().toLowerCase();
        if (nm) seenNames[nm] = true;
        var g = byGen[m.Generasi] ? m.Generasi : '3rd Gen';
        byGen[g].total += 1;
        if (String(m.Status).toLowerCase().indexOf('pergi') === -1 && !String(m['Tarikh Pergi'] || '').trim()) {
          byGen[g].hidup += 1;
          totalHidup += 1;
        } else {
          byGen[g].pergi += 1;
          totalPergi += 1;
        }
      });
      (d.familyUnits || []).forEach(function (u) {
        var ug = byGen[u.Generasi] ? u.Generasi : '1st Gen';
        var directN = String((u.AnakKepada === 'wife' ? u.Isteri : u.Suami) || '').trim();
        if (directN && directN !== '-' && !seenNames[directN.toLowerCase()]) {
          seenNames[directN.toLowerCase()] = true;
          byGen[ug].total += 1;
          byGen[ug].hidup += 1;
          totalHidup += 1;
        }
        parseUnitChildren(u.AnakJSON).forEach(function (c) {
          var cn = String(c.name || '').trim();
          if (!cn || seenNames[cn.toLowerCase()]) return;
          seenNames[cn.toLowerCase()] = true;
          var cg = byGen[c.generation] ? c.generation : '2nd Gen';
          byGen[cg].total += 1;
          if (c.passedDate || String(c.status || '').toLowerCase().indexOf('pergi') !== -1) {
            byGen[cg].pergi += 1;
            totalPergi += 1;
          } else {
            byGen[cg].hidup += 1;
            totalHidup += 1;
          }
        });
      });
      var totalAll = totalHidup + totalPergi;

      var p1 = getSetting('heroPhoto1', '');
      var p2 = getSetting('heroPhoto2', '');
      var p3 = getSetting('heroPhoto3', '');

      var f0 = orderedF[0] || { Nama: '', 'Tarikh Lahir': '', 'Tarikh Pergi': '' };
      var f1 = orderedF[1] || { Nama: '', 'Tarikh Lahir': '', 'Tarikh Pergi': '' };
      var coupleLabel = (f0.Nama || f1.Nama) ? ((f0.Nama || 'Suami') + ' & ' + (f1.Nama || 'Isteri')) : 'Kepala Keluarga (Belum Diisi)';

      var founderSection = '<div class="grid grid-cols-2 divide-x text-center bg-white rounded-2xl py-3 border" style="border-color:#F9C6DC">' +
        '<div class="px-2"><div class="text-[10px] font-bold uppercase" style="color:var(--t-primary)">' + tr('Suami (Ayahanda)', 'Husband (Patriarch)') + '</div><div class="font-editorial font-bold text-sm">' + esc(f0.Nama || 'Suami (Ayahanda)') + '</div><div class="text-[11px] mt-0.5" style="color:var(--t-accent)">Lahir: ' + esc(f0['Tarikh Lahir'] || '-') + '</div><div class="text-[11px] text-slate-500">Meninggal: ' + esc(f0['Tarikh Pergi'] || '-') + '</div></div>' +
        '<div class="px-2"><div class="text-[10px] font-bold uppercase" style="color:var(--t-accent)">' + tr('Isteri (Bonda)', 'Wife (Matriarch)') + '</div><div class="font-editorial font-bold text-sm">' + esc(f1.Nama || 'Isteri (Bonda)') + '</div><div class="text-[11px] mt-0.5" style="color:var(--t-accent)">Lahir: ' + esc(f1['Tarikh Lahir'] || '-') + '</div><div class="text-[11px] text-slate-500">Meninggal: ' + esc(f1['Tarikh Pergi'] || '-') + '</div></div>' +
      '</div>';

      var genCards = [
        { k: '1st Gen', t: 'Generasi 1', bg: 'var(--t-soft1)', c: 'var(--t-primary)' },
        { k: '2nd Gen', t: 'Generasi 2', bg: 'var(--t-soft2)', c: 'var(--t-secondary)' },
        { k: '3rd Gen', t: 'Generasi 3', bg: 'var(--t-soft3)', c: 'var(--t-accent)' }
      ].map(function (it) {
        var st = byGen[it.k];
        return '<div onclick="setTab(\\'salasilah\\')" class="rounded-2xl border p-4 cursor-pointer" style="background:' + it.bg + ';border-color:var(--t-border)">' +
          '<div class="font-editorial font-bold text-base">' + it.t + '</div>' +
          '<div class="text-lg font-bold mt-1 tabular-nums" style="color:' + it.c + '">' + st.total + ' orang</div>' +
          '<div class="mt-2 pt-2 border-t border-white/70 text-xs space-y-0.5 tabular-nums">' +
            '<div class="font-semibold" style="color:var(--t-secondary)">' + st.hidup + ' masih hidup</div>' +
            '<div style="color:var(--t-accent)">' + st.pergi + ' sudah meninggal</div>' +
          '</div>' +
        '</div>';
      }).join('');

      var bdays = dedupeLivingMembersGas(d.members || []).filter(function (m) {
        return String(m['Tarikh Lahir'] || '').trim() !== '';
      }).map(function (m) {
        var sdiff = getSignedBdayDiffGas(m['Tarikh Lahir']);
        return { m: m, days: daysUntilBday(m['Tarikh Lahir']), signedDiff: sdiff };
      }).sort(function (a, b) {
        var aIn = a.signedDiff !== null && a.signedDiff >= -3 && a.signedDiff <= 3;
        var bIn = b.signedDiff !== null && b.signedDiff >= -3 && b.signedDiff <= 3;
        if (aIn && !bIn) return -1;
        if (!aIn && bIn) return 1;
        if (a.days !== b.days) return a.days - b.days;
        return compareMembersOldestFirstGas(a.m, b.m);
      }).slice(0, 8);

      var bdayCards = bdays.map(function (it) {
        var m = it.m;
        var sdiff = it.signedDiff;
        var isNear = sdiff !== null && sdiff >= -3 && sdiff <= 3;
        var badge = sdiff === 0 ? 'Hari Ini!' : (sdiff === 1 ? 'Esok' : (sdiff !== null && sdiff < 0 && sdiff >= -3 ? (Math.abs(sdiff) + ' hari lalu') : (it.days + ' hari lagi')));
        var phone = String(m.Telefon || '').replace(/[^0-9]/g, '');
        var waMsg = encodeURIComponent('Selamat Hari Jadi ' + m.Nama + '! Semoga dipanjangkan umur, dimurahkan rezeki dan sentiasa dalam rahmat Tuhan.');
        var wa = '<a href="' + (phone ? ('https://wa.me/' + phone + '?text=' + waMsg) : ('https://wa.me/?text=' + waMsg)) + '" target="_blank" class="px-2 py-1 rounded-lg text-white text-[10px] font-semibold" style="background:var(--t-secondary)">WA</a>';
        return '<div class="p-3 rounded-2xl border flex items-center justify-between gap-2 bg-[#F9FCFE]" style="border-color:var(--t-border)">' +
          '<div class="min-w-0">' +
            '<div class="font-semibold text-xs truncate">' + esc(m.Nama) + '</div>' +
            '<div class="text-[11px] text-slate-500">' + esc(m.Generasi) + ' &middot; ' + esc(m['Tarikh Lahir']) + '</div>' +
          '</div>' +
          '<div class="flex items-center gap-1.5 shrink-0">' +
            '<span class="px-2 py-0.5 rounded-md text-[10px] font-bold" style="background:' + (isNear ? 'var(--t-soft3)' : 'var(--t-soft1)') + ';color:' + (isNear ? 'var(--t-accent)' : 'var(--t-primary)') + '">' + badge + '</span>' +
            wa +
          '</div>' +
        '</div>';
      }).join('');

      var bdayBlock = '<section class="bg-white rounded-3xl border p-6 space-y-4 shadow-sm" style="border-color:var(--t-border)">' +
        '<div class="flex flex-wrap items-center justify-between gap-2">' +
          '<div><h2 class="font-editorial text-xl font-bold">Senarai Hari Jadi Akan Datang</h2>' +
          '<p class="text-xs text-slate-500">Paparan ahli keluarga yang menyambut ulang tahun kelahiran terdekat.</p></div>' +
          '<button onclick="setTab(\\'birthday\\')" class="px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer" style="border-color:var(--t-border);background:var(--t-soft3);color:var(--t-accent)">Lihat Semua &rarr;</button>' +
        '</div>' +
        (bdays.length ? '<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">' + bdayCards + '</div>' : '<div class="p-4 rounded-2xl border border-dashed text-xs text-slate-500 text-center" style="border-color:var(--t-border);background:var(--t-soft1)">Tiada rekod hari jadi lagi. Tambah ahli keluarga melalui tab Admin untuk memaparkan senarai hari jadi di sini.</div>') +
      '</section>';

      var textColCls = heroAlign === 'centered' ? 'lg:col-span-12 text-center items-center flex flex-col' : (heroAlign === 'split-right' ? 'lg:col-span-5 lg:order-2' : 'lg:col-span-5');
      var photoColCls = heroAlign === 'centered' ? 'lg:col-span-12' : (heroAlign === 'split-right' ? 'lg:col-span-7 lg:order-1' : 'lg:col-span-7');

      var heroBlock = '<section class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">' +
        '<div class="' + textColCls + ' space-y-4">' +
          '<p class="font-script text-3xl" style="color:var(--t-primary)">' + esc(eyebrow) + '</p>' +
          '<h1 class="font-editorial text-4xl sm:text-5xl font-bold leading-tight text-[#1E293B]">Selamat Datang ke <span class="italic block mt-1" style="color:var(--t-accent)">' + esc(portalTitle) + '</span></h1>' +
          '<div class="flex items-center gap-3 py-1 ' + (heroAlign === 'centered' ? 'justify-center' : '') + '"><div class="w-14 h-px" style="background:var(--t-border)"></div><span style="color:var(--t-secondary)">&#127807;</span><div class="w-14 h-px" style="background:var(--t-soft3)"></div></div>' +
          '<p class="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">' + esc(intro) + '</p>' +
          '<div class="flex flex-wrap items-center gap-2.5 pt-2 ' + (heroAlign === 'centered' ? 'justify-center' : '') + '">' +
            '<button onclick="setTab(\\'salasilah\\')" class="px-6 py-3 border-2 rounded-xl text-xs font-semibold tracking-widest uppercase cursor-pointer" style="border-color:var(--t-secondary);background:var(--t-soft2);color:var(--t-secondary)">Teroka Salasilah</button>' +
            '<button onclick="setTab(\\'birthday\\')" class="px-3 py-2 text-xs font-semibold hover:underline cursor-pointer" style="color:var(--t-accent)">Semak Hari Jadi &rarr;</button>' +
          '</div>' +
        '</div>' +
        '<div class="' + photoColCls + ' grid grid-cols-2 gap-4">' +
          '<div class="row-span-2 rounded-2xl overflow-hidden min-h-[280px] border flex flex-col justify-end p-6" style="background:var(--t-soft1);border-color:var(--t-border)">' +
            (p1 ? '<img src="' + esc(p1) + '" class="w-full h-52 object-cover rounded-xl mb-3" />' : '') +
            '<div class="font-editorial font-bold text-lg">' + esc(coupleLabel) + '</div>' +
            '<div class="text-xs font-semibold mt-1" style="color:var(--t-primary)">' + totalAll + ' keseluruhan &middot; ' + totalHidup + ' hidup</div>' +
          '</div>' +
          '<div class="rounded-2xl p-5 min-h-[132px] border" style="background:var(--t-soft2);border-color:var(--t-border)">' +
            (p2 ? '<img src="' + esc(p2) + '" class="w-full h-24 object-cover rounded-xl mb-2" />' : '') +
            '<div class="text-xs font-semibold" style="color:var(--t-secondary)">Acara Akan Datang</div>' +
            '<div class="font-editorial font-bold text-base mt-1">' + esc((d.banners[0] || {}).Tajuk || 'Belum Ada Acara') + '</div>' +
          '</div>' +
          '<div class="rounded-2xl p-5 min-h-[132px] border" style="background:var(--t-soft3);border-color:var(--t-border)">' +
            (p3 ? '<img src="' + esc(p3) + '" class="w-full h-24 object-cover rounded-xl mb-2" />' : '') +
            '<div class="text-xs font-semibold" style="color:var(--t-accent)">Memoir Unggulan</div>' +
            '<div class="font-editorial font-bold text-base mt-1">' + esc((d.memoirs[0] || {}).Tajuk || 'Belum Ada Memoir') + '</div>' +
          '</div>' +
        '</div>' +
      '</section>';

      var genBlock = '<section class="bg-white rounded-3xl border p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start shadow-sm" style="border-color:var(--t-border)">' +
        '<div class="lg:col-span-5 rounded-3xl border overflow-hidden shadow-sm" style="background:var(--t-soft3);border-color:#F9C6DC">' +
          '<div class="relative h-56 sm:h-64 border-b flex items-center justify-center overflow-hidden bg-[#F7E8EF]" style="border-color:#F9C6DC">' +
            (classicPhoto
              ? '<img src="' + esc(classicPhoto) + '" onclick="openZoomGas(\\'' + esc(classicPhoto) + '\\', \\'' + esc(coupleLabel) + '\\')" class="w-full h-full object-cover object-top cursor-zoom-in" style="filter:sepia(0.18)" />'
              : '<div class="flex flex-col items-center justify-center text-center px-6 gap-2 text-slate-500">' +
                  '<svg width="72" height="72" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="22" cy="20" r="9.5" fill="#93C5FD"/><path d="M9 50c0-8 5.8-13.5 13-13.5s13 5.5 13 13.5" fill="#93C5FD"/><circle cx="42" cy="22" r="9" fill="#E2B4C8"/><path d="M29 50c0-7.5 5.8-13 13-13s13 5.5 13 13" fill="#E2B4C8"/></svg>' +
                  '<span class="text-xs font-medium text-slate-600">Ruang Foto Klasik Suami &amp; Isteri Kepala Keluarga</span>' +
                  '<span class="text-[11px] text-slate-400">Boleh diedit oleh Admin di tab Admin</span>' +
                '</div>') +
            '<div class="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-white/90 text-[11px] font-semibold border" style="color:#BE185D;border-color:#F9C6DC">Potret Klasik Kepala Keluarga</div>' +
          '</div>' +
          '<div class="p-4">' + founderSection + '</div>' +
        '</div>' +
        '<div class="lg:col-span-7 space-y-4">' +
          '<div>' +
            '<h2 class="font-editorial text-xl font-bold">Statistik Mengikut Generasi &amp; Rumusan Keseluruhan</h2>' +
            '<p class="text-xs text-slate-500">Paparan jumlah ahli, masih hidup, dan sudah meninggal bagi Generasi 1, 2 &amp; 3.</p>' +
          '</div>' +
          '<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">' + genCards + '</div>' +
          '<div class="rounded-2xl border p-4 grid grid-cols-3 divide-x text-center" style="background:var(--t-soft2);border-color:#B7E4C0">' +
            '<div><div class="text-[11px] font-semibold text-slate-600 uppercase">Jumlah Keseluruhan</div><strong class="text-2xl tabular-nums" style="color:var(--t-primary)">' + totalAll + '</strong><div class="text-[11px] text-slate-500">termasuk pengasas</div></div>' +
            '<div><div class="text-[11px] font-semibold text-slate-600 uppercase">Masih Hidup</div><strong class="text-2xl tabular-nums" style="color:var(--t-secondary)">' + totalHidup + '</strong><div class="text-[11px] text-slate-500">orang</div></div>' +
            '<div><div class="text-[11px] font-semibold text-slate-600 uppercase">Sudah Meninggal</div><strong class="text-2xl tabular-nums" style="color:var(--t-accent)">' + totalPergi + '</strong><div class="text-[11px] text-slate-500">orang</div></div>' +
          '</div>' +
        '</div>' +
      '</section>';

      var annBlock = (d.banners && d.banners.length)
        ? '<section class="bg-white rounded-3xl border p-5 space-y-3" style="border-color:var(--t-border)"><h2 class="font-editorial text-lg font-bold">Pengumuman &amp; Acara Keluarga</h2><div class="grid grid-cols-1 md:grid-cols-2 gap-3">' +
          d.banners.slice(0, 4).map(function (b) {
            return '<div onclick="setTab(\\'acara\\')" class="p-4 rounded-2xl border cursor-pointer" style="background:var(--t-soft2);border-color:var(--t-border)">' +
              '<div class="text-[11px] font-semibold" style="color:var(--t-secondary)">' + esc(b.Kategori) + ' &middot; ' + esc(b.Mula) + '</div>' +
              '<div class="font-editorial font-bold text-base mt-0.5">' + esc(b.Tajuk) + '</div>' +
              '<div class="text-xs text-slate-600 mt-1">' + esc(b.Mesej) + '</div>' +
            '</div>';
          }).join('') + '</div></section>'
        : '';

      var memBlock = (d.memoirs && d.memoirs.length)
        ? '<section class="bg-white rounded-3xl border p-5 space-y-3" style="border-color:var(--t-border)"><h2 class="font-editorial text-lg font-bold">Sorotan Memoir</h2><div class="grid grid-cols-1 md:grid-cols-2 gap-3">' +
          d.memoirs.filter(function (m) { return m.Status === 'Approved'; }).slice(0, 2).map(function (m) {
            return '<div onclick="setTab(\\'memoir\\')" class="p-4 rounded-2xl border cursor-pointer" style="background:var(--t-soft3);border-color:var(--t-border)">' +
              '<div class="text-[11px] font-semibold" style="color:var(--t-accent)">' + esc(m.Acara) + ' &middot; ' + esc(m.Tahun) + '</div>' +
              '<div class="font-editorial font-bold text-base mt-0.5">' + esc(m.Tajuk) + '</div>' +
              '<div class="text-xs text-slate-600 mt-1 line-clamp-2">' + esc(m.Kisah) + '</div>' +
            '</div>';
          }).join('') + '</div></section>'
        : '';

      var gbRows = d.guestbook.map(function (g) {
        return '<div class="p-3 rounded-xl border text-xs" style="background:var(--t-soft1);border-color:var(--t-border)">' +
          '<div class="flex justify-between"><strong>' + esc(g.Penulis) + '</strong><span class="text-slate-400">' + esc(g.Tarikh) + '</span></div>' +
          '<p class="text-slate-600 mt-1">' + esc(g.Ucapan) + '</p></div>';
      }).join('');

      var gbBlock = '<section class="bg-white rounded-3xl border p-6 grid grid-cols-1 lg:grid-cols-12 gap-6" style="border-color:var(--t-border)">' +
        '<div class="lg:col-span-5 space-y-2.5">' +
          '<h2 class="font-editorial text-xl font-bold">Buku Ucapan &amp; Doa Keluarga</h2>' +
          '<input id="gb-author" list="gas-member-names" placeholder="Nama anda (pilih atau taip)" class="w-full px-3 py-2 rounded-xl border text-xs" style="border-color:var(--t-border)" />' +
          '<textarea id="gb-msg" rows="3" placeholder="Tulis doa atau ucapan..." class="w-full px-3 py-2 rounded-xl border text-xs" style="border-color:var(--t-border)"></textarea>' +
          '<div class="flex gap-2">' +
            '<button onclick="doAddGuestbook()" class="px-4 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer" style="background:var(--t-primary)">Siarkan Ucapan</button>' +
            '<button onclick="document.getElementById(\\'gb-author\\').value=\\'\\';document.getElementById(\\'gb-msg\\').value=\\'\\';showToast(\\'Ruangan ucapan dikosongkan.\\')" class="px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer" style="background:var(--t-soft3);color:var(--t-accent)">Clear</button>' +
          '</div>' +
        '</div>' +
        '<div class="lg:col-span-7 space-y-2 max-h-60 overflow-y-auto">' + (gbRows || '<div class="text-xs text-slate-400">Belum ada ucapan lagi.</div>') + '</div>' +
      '</section>';

      var tutModal = STATE.showTutorial
        ? '<div class="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">' +
            '<div class="bg-white rounded-3xl max-w-lg w-full p-6 border space-y-3 max-h-[90vh] overflow-y-auto" style="border-color:var(--t-border)">' +
              '<div class="flex justify-between items-center"><h3 class="font-editorial text-xl font-bold">Tutorial Add to Home Screen &amp; Bookmark</h3>' +
              '<button onclick="STATE.showTutorial=false;render()" class="px-2.5 py-1 rounded-full border text-xs cursor-pointer">Tutup</button></div>' +
              '<div class="p-3.5 rounded-2xl border text-xs space-y-1" style="background:var(--t-soft1);border-color:var(--t-border)"><strong>1. Telefon Android (Chrome):</strong><br/>Tekan ikon tiga titik (&vellip;) di kanan atas &rarr; pilih <strong>Add to Home screen</strong> / <strong>Install app</strong> &rarr; tekan <strong>Add</strong>.</div>' +
              '<div class="p-3.5 rounded-2xl border text-xs space-y-1" style="background:var(--t-soft3);border-color:var(--t-border)"><strong>2. iPhone / iPad (Safari):</strong><br/>Tekan ikon <strong>Share</strong> di bawah &rarr; pilih <strong>Add to Home Screen</strong> &rarr; tekan <strong>Add</strong>.</div>' +
              '<div class="p-3.5 rounded-2xl border text-xs space-y-1" style="background:var(--t-soft2);border-color:var(--t-border)"><strong>3. Laptop / Komputer:</strong><br/>Bookmark: Tekan <strong>Ctrl+D</strong> (Windows) atau <strong>Cmd+D</strong> (Mac). Untuk shortcut Chrome: Menu (&vellip;) &rarr; <em>Cast, save, and share</em> &rarr; <strong>Create shortcut...</strong></div>' +
            '</div>' +
          '</div>'
        : '';

      var blocksMap = { hero: heroBlock, birthdays: bdayBlock, generations: genBlock, announcements: annBlock, memoirs: memBlock, guestbook: gbBlock };
      var bodyHtml = order.filter(function (k) { return hidden.indexOf(k) === -1 && blocksMap[k]; }).map(function (k) { return blocksMap[k]; }).join('');
      return previewModalHtml() + tutModal + '<div class="space-y-8">' + bodyHtml + '</div>';
    }

    function toIsoDateGas(val) {
      var s = String(val || '').trim();
      if (!s) return '';
      if (/^\\d{4}-\\d{2}-\\d{2}$/.test(s)) return s;
      var p = s.split('/');
      if (p.length === 3) {
        var d = p[0].padStart(2, '0');
        var m = p[1].padStart(2, '0');
        var y = p[2].length === 2 ? ('19' + p[2]) : p[2];
        if (y.length === 4) return y + '-' + m + '-' + d;
      }
      return '';
    }

    function fromIsoDateGas(iso) {
      var s = String(iso || '').trim();
      if (!s) return '';
      var p = s.split('-');
      if (p.length === 3) return p[2] + '/' + p[1] + '/' + p[0];
      return s;
    }

    function datePickerHtml(id, label, ddmmyyyy, onChangeJs, extraCls) {
      var iso = toIsoDateGas(ddmmyyyy);
      return '<div class="' + (extraCls || '') + '">' +
        (label ? '<label class="block text-[11px] font-bold mb-1 text-slate-600">' + esc(label) + '</label>' : '') +
        '<div class="flex items-center gap-1">' +
          '<input ' + (id ? ('id="' + id + '"') : '') + ' type="date" value="' + esc(iso) + '" onclick="try{if(this.showPicker)this.showPicker();}catch(e){}" onfocus="try{if(this.showPicker)this.showPicker();}catch(e){}" onchange="' + onChangeJs + '" class="w-full px-2.5 py-1.5 rounded-lg border text-xs bg-white cursor-pointer" style="border-color:var(--t-border)" />' +
          (iso ? '<button type="button" title="Kosongkan tarikh" onclick="var el=this.previousElementSibling;el.value=\\'\\';el.dispatchEvent(new Event(\\'change\\'));" class="px-2 py-1.5 rounded-lg border text-[10px] font-bold bg-white cursor-pointer" style="color:var(--t-accent);border-color:var(--t-border)">X</button>' : '') +
        '</div>' +
        (ddmmyyyy ? '<div class="text-[10px] text-slate-400 mt-0.5 tabular-nums">' + esc(ddmmyyyy) + '</div>' : '') +
      '</div>';
    }

    function calcAgeGas(birthDate, passedDate) {
      var p = String(birthDate || '').trim().split('/');
      if (p.length < 3) return '-';
      var d = Number(p[0]), m = Number(p[1]), y = Number(p[2]);
      if (!y || isNaN(y)) return '-';
      var end = new Date();
      if (passedDate && String(passedDate).trim()) {
        var dp = String(passedDate).trim().split('/');
        if (dp.length === 3 && Number(dp[2])) {
          end = new Date(Number(dp[2]), (Number(dp[1]) || 1) - 1, Number(dp[0]) || 1);
        }
      }
      var age = end.getFullYear() - y;
      var mDiff = (end.getMonth() + 1) - (m || 1);
      if (mDiff < 0 || (mDiff === 0 && end.getDate() < (d || 1))) age--;
      return age >= 0 ? String(age) : '-';
    }

    function isSectionLockedGas(sec) {
      var k = sec === 'birthday' ? 'lockBirthday' : (sec === 'salasilah' ? 'lockSalasilah' : 'lockDirektori');
      return getSetting(k, 'FALSE') === 'TRUE' && !STATE.adminToken;
    }

    function isThirdGenAddEnabledGas() {
      return getSetting('allowThirdGenAddFamily', 'TRUE') !== 'FALSE';
    }

    function parseBirthTimestampGas(dob) {
      var s = String(dob || '').trim();
      if (!s) return 9999999999999;
      var iso = s.match(/^(\\d{4})-(\\d{1,2})-(\\d{1,2})$/);
      if (iso) return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])).getTime();
      var p = s.split('/');
      if (p.length === 3 && Number(p[2])) {
        return new Date(Number(p[2]), (Number(p[1]) || 1) - 1, Number(p[0]) || 1).getTime();
      }
      return 9999999999999;
    }

    function compareMembersOldestFirstGas(a, b) {
      var ta = parseBirthTimestampGas(a && (a['Tarikh Lahir'] || a.birthDate));
      var tb = parseBirthTimestampGas(b && (b['Tarikh Lahir'] || b.birthDate));
      if (ta !== tb) return ta - tb;
      return String((a && (a.Nama || a.name)) || '').localeCompare(String((b && (b.Nama || b.name)) || ''));
    }

    function normalizeParentKeyGas(parentId) {
      var p = String(parentId || '').trim();
      if (!p || p === 'founders' || p === 'pengasas') return 'founders';
      return p.indexOf('fam-') === 0 ? p.slice(4) : p;
    }

    function compareHierarchyStringsGas(a, b) {
      var pa = String(a || '').split('.').map(function (x) { return Number(x) || 0; });
      var pb = String(b || '').split('.').map(function (x) { return Number(x) || 0; });
      var len = Math.max(pa.length, pb.length);
      for (var i = 0; i < len; i++) {
        var na = pa[i] !== undefined ? pa[i] : -1;
        var nb = pb[i] !== undefined ? pb[i] : -1;
        if (na !== nb) return na - nb;
      }
      return 0;
    }

    function sortSiblingsGas(list) {
      return (list || []).slice().sort(function (a, b) {
        var oa = a.Urutan !== undefined && a.Urutan !== '' ? Number(a.Urutan) : 9999;
        var ob = b.Urutan !== undefined && b.Urutan !== '' ? Number(b.Urutan) : 9999;
        if (oa !== ob) return oa - ob;
        return compareMembersOldestFirstGas(a, b);
      });
    }

    function buildGasHierarchyData(effData) {
      var d = effData || getEffectiveGasData() || { founders: [], members: [] };
      var founders = getOrderedFoundersGas();
      var f0 = founders[0] || {};
      var f1 = founders[1] || {};
      var members = d.members || [];
      var byParent = {};
      var memberNoMap = {};
      var rows = [];

      members.forEach(function (m) {
        var pk = normalizeParentKeyGas(m.ParentID);
        if (!byParent[pk]) byParent[pk] = [];
        byParent[pk].push(m);
      });

      if (f0.Nama || f1.Nama) {
        rows.push({
          no: '1',
          level: 0,
          generation: 'Pengasas',
          memberId: 'founders',
          name: f0.Nama || f1.Nama || 'Kepala Keluarga',
          birthDate: f0['Tarikh Lahir'] || '',
          passedDate: f0['Tarikh Pergi'] || '',
          spouse: f1.Nama || '',
          spouseBirthDate: f1['Tarikh Lahir'] || '',
          spousePassedDate: f1['Tarikh Pergi'] || '',
          raw: null
        });
      }

      var firstGenList = [], secondGenList = [], thirdGenList = [];
      var genSummary = {
        '1st Gen': { alive: 0, departed: 0 },
        '2nd Gen': { alive: 0, departed: 0 },
        '3rd Gen': { alive: 0, departed: 0 }
      };

      var fAlive = 0, fDep = 0;
      founders.forEach(function (f) {
        if (!String(f.Nama || '').trim()) return;
        if (String(f['Tarikh Pergi'] || '').trim()) fDep++;
        else fAlive++;
      });

      function walk(parentKey, prefix, depth) {
        var kids = sortSiblingsGas(byParent[parentKey] || []);
        var usedSegs = {};
        kids.forEach(function (m, idx) {
          var customNo = String(m.NoHierarki || '').trim();
          var explicitOrd = (m.Urutan !== undefined && m.Urutan !== '' && !isNaN(Number(m.Urutan)) && Number(m.Urutan) >= 1)
            ? Math.floor(Number(m.Urutan)) : null;
          var seg = explicitOrd !== null ? explicitOrd : (idx + 1);
          while (usedSegs[seg]) seg++;
          usedSegs[seg] = true;
          var no = customNo || (prefix + '.' + seg);
          memberNoMap[String(m.ID)] = no;
          var isDep = Boolean(String(m['Tarikh Pergi'] || '').trim()) || String(m.Status).toLowerCase().indexOf('pergi') !== -1;
          var gKey = m.Generasi === '1st Gen' ? '1st Gen' : (m.Generasi === '2nd Gen' ? '2nd Gen' : '3rd Gen');
          if (genSummary[gKey]) {
            if (isDep) genSummary[gKey].departed++;
            else genSummary[gKey].alive++;
          }
          var rowObj = {
            no: no,
            level: depth,
            generation: m.Generasi || gKey,
            memberId: m.ID,
            name: m.Nama || '',
            birthDate: m['Tarikh Lahir'] || '',
            passedDate: m['Tarikh Pergi'] || '',
            spouse: m.Pasangan || '',
            spouseBirthDate: m.TarikhLahirPasangan || '',
            spousePassedDate: m.TarikhPergiPasangan || '',
            raw: m
          };
          rows.push(rowObj);
          var ageItem = { id: m.ID, no: no, name: m.Nama || '', birthDate: m['Tarikh Lahir'] || '', age: calcAgeGas(m['Tarikh Lahir'], m['Tarikh Pergi']), departed: isDep };
          if (gKey === '1st Gen') firstGenList.push(ageItem);
          else if (gKey === '2nd Gen') secondGenList.push(ageItem);
          else thirdGenList.push(ageItem);

          if (depth < 4) walk(String(m.ID), no, depth + 1);
        });
      }

      walk('founders', '1', 1);

      members.forEach(function (m) {
        if (!memberNoMap[String(m.ID)]) {
          var fallbackPrefix = m.Generasi === '1st Gen' ? '1' : (m.Generasi === '2nd Gen' ? '1.0' : '1.0.0');
          var no = String(m.NoHierarki || '').trim() || (fallbackPrefix + '.99');
          memberNoMap[String(m.ID)] = no;
          var isDep = Boolean(String(m['Tarikh Pergi'] || '').trim()) || String(m.Status).toLowerCase().indexOf('pergi') !== -1;
          var gKey = genSummary[m.Generasi] ? m.Generasi : '3rd Gen';
          if (isDep) genSummary[gKey].departed++;
          else genSummary[gKey].alive++;
          rows.push({
            no: no, level: 3, generation: gKey, memberId: m.ID, name: m.Nama || '',
            birthDate: m['Tarikh Lahir'] || '', passedDate: m['Tarikh Pergi'] || '',
            spouse: m.Pasangan || '', spouseBirthDate: m.TarikhLahirPasangan || '',
            spousePassedDate: m.TarikhPergiPasangan || '', raw: m
          });
          var ageItem2 = { id: m.ID, no: no, name: m.Nama || '', birthDate: m['Tarikh Lahir'] || '', age: calcAgeGas(m['Tarikh Lahir'], m['Tarikh Pergi']), departed: isDep };
          if (gKey === '1st Gen') firstGenList.push(ageItem2);
          else if (gKey === '2nd Gen') secondGenList.push(ageItem2);
          else thirdGenList.push(ageItem2);
        }
      });

      rows.sort(function (a, b) {
        var c = compareHierarchyStringsGas(a.no, b.no);
        if (c !== 0) return c;
        return compareMembersOldestFirstGas(a, b);
      });

      function sortAgeListOldestFirstGas(arr) {
        return arr.slice().sort(function (a, b) {
          var c = compareMembersOldestFirstGas(a, b);
          if (c !== 0) return c;
          return compareHierarchyStringsGas(a.no, b.no);
        });
      }

      return {
        rows: rows,
        memberNoMap: memberNoMap,
        genSummary: genSummary,
        foundersAlive: fAlive,
        foundersDeparted: fDep,
        firstGenList: sortAgeListOldestFirstGas(firstGenList),
        secondGenList: sortAgeListOldestFirstGas(secondGenList),
        thirdGenList: sortAgeListOldestFirstGas(thirdGenList)
      };
    }

    function pendingNotifyBannerHtml() {
      var pend = (STATE.data && STATE.data.pending ? STATE.data.pending : []).filter(function (p) { return p.Status === 'Pending'; });
      if (!pend.length) return '';
      return '<div class="rounded-2xl border px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs" style="background:var(--t-soft1);border-color:var(--t-border)">' +
        '<div class="font-semibold" style="color:var(--t-primary)">Notifikasi Keluarga: Terdapat <strong>' + pend.length + '</strong> kemas kini / permohonan baharu yang sedang menunggu kelulusan Admin sebelum dipaparkan secara rasmi.</div>' +
        (STATE.adminToken ? '<button onclick="setTab(\\'admin\\');setAdminSub(\\'ahli\\')" class="px-3 py-1 rounded-lg text-white font-semibold cursor-pointer" style="background:var(--t-primary)">Semak Queue Admin &rarr;</button>' : '') +
      '</div>';
    }

    function lockBannerHtml(section, label) {
      if (!isSectionLockedGas(section)) return '';
      return '<div class="rounded-2xl border px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs" style="background:var(--t-soft3);border-color:#F9A8D4">' +
        '<div><strong style="color:var(--t-accent)">Bahagian ' + esc(label) + ' Dikunci oleh Admin:</strong> Edit dan tambah data ditutup sementara. Ahli boleh memohon akses jika perlu membuat pembetulan.</div>' +
        '<button onclick="STATE.reqAccessSection=\\'' + esc(section) + '\\';STATE.reqAccessName=\\'\\';STATE.reqAccessReason=\\'\\';render()" class="px-3 py-1.5 rounded-xl text-white font-semibold cursor-pointer shrink-0" style="background:var(--t-accent)">Mohon Akses Edit</button>' +
      '</div>';
    }

    function reqAccessModalHtml() {
      if (!STATE.reqAccessSection) return '';
      var lbl = STATE.reqAccessSection === 'birthday' ? 'Birthday' : (STATE.reqAccessSection === 'salasilah' ? 'Salasilah' : 'Direktori');
      return '<div class="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">' +
        '<div class="bg-white rounded-3xl max-w-md w-full p-6 border space-y-3" style="border-color:var(--t-border)">' +
          '<div class="flex justify-between items-center"><h3 class="font-editorial text-lg font-bold">Mohon Akses Edit (' + esc(lbl) + ')</h3>' +
          '<button onclick="STATE.reqAccessSection=\\'\\';render()" class="px-2.5 py-1 rounded-full border text-xs cursor-pointer">Tutup</button></div>' +
          '<p class="text-xs text-slate-600">Nyatakan nama anda dan sebab pembetulan supaya Admin boleh membuka kunci bahagian ' + esc(lbl) + '.</p>' +
          '<input id="ra-name" list="gas-member-names" value="' + esc(STATE.reqAccessName) + '" oninput="STATE.reqAccessName=this.value" placeholder="Nama ahli yang memohon" class="w-full px-3 py-2 rounded-xl border text-xs" />' +
          '<textarea id="ra-reason" rows="3" oninput="STATE.reqAccessReason=this.value" placeholder="Cth: Ingin betulkan tarikh lahir / tambah ahli keluarga..." class="w-full px-3 py-2 rounded-xl border text-xs">' + esc(STATE.reqAccessReason) + '</textarea>' +
          '<div class="flex justify-end gap-2">' +
            '<button onclick="STATE.reqAccessSection=\\'\\';render()" class="px-3.5 py-2 rounded-xl border text-xs cursor-pointer">Batal</button>' +
            '<button onclick="doSubmitAccessRequest()" class="px-4 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer" style="background:var(--t-accent)">Hantar Permohonan</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    }

    function editMemberModalHtml() {
      var em = STATE.editingMember;
      if (!em) return '';
      var parents = (STATE.data.members || []).filter(function (x) { return String(x.ID) !== String(em.memberId); });
      var parentOpts = '<option value="founders"' + (em.parentId === 'founders' ? ' selected' : '') + '>' + tr('Pengasas (Kepala Keluarga)', 'Founders (Head of Family)') + '</option>' +
        parents.map(function (p) {
          return '<option value="' + esc(p.ID) + '"' + (String(em.parentId) === String(p.ID) ? ' selected' : '') + '>' + esc(p.Nama) + ' (' + esc(p.Generasi) + ')</option>';
        }).join('');
      return '<div class="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">' +
        '<div class="bg-white rounded-3xl max-w-xl w-full p-6 border space-y-3.5 max-h-[90vh] overflow-y-auto" style="border-color:var(--t-border)">' +
          '<div class="flex justify-between items-center">' +
            '<div><h3 class="font-editorial text-xl font-bold">' + tr('Edit &amp; Simpan Butiran Ahli', 'Edit &amp; Save Member Details') + '</h3>' +
            '<p class="text-[11px] text-slate-500">' + (STATE.adminToken ? tr('Disimpan terus sebagai Admin.', 'Saved directly as Admin.') : tr('Perubahan ahli akan dihantar ke Kelulusan Admin terlebih dahulu.', 'Member changes will be submitted for Admin Approval first.')) + '</p></div>' +
            '<button onclick="STATE.editingMember=null;render()" class="px-3 py-1 rounded-full border text-xs font-semibold cursor-pointer" style="border-color:var(--t-border)">' + tr('Tutup', 'Close') + '</button>' +
          '</div>' +
          '<div class="flex items-center gap-3 p-3 rounded-2xl border" style="background:var(--t-soft1);border-color:var(--t-border)">' +
            avatarHtml(em.photoUrl, em.name, 'lg') +
            '<div class="space-y-1 flex-1"><div class="text-xs font-bold">' + tr('Gambar Profil Ahli (HD)', 'Member Profile Photo (HD)') + '</div>' +
            '<input type="file" accept="image/*" onchange="compressGasFile(this, 900, 0.92, function(u){STATE.editingMember.photoUrl=u;render();})" class="text-[11px]" /></div>' +
          '</div>' +
          '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">' +
            '<div><label class="block text-[11px] font-bold mb-1">' + tr('Nama Penuh', 'Full Name') + '</label><input value="' + esc(em.name) + '" oninput="STATE.editingMember.name=this.value" class="w-full px-3 py-1.5 rounded-xl border text-xs" /></div>' +
            '<div><label class="block text-[11px] font-bold mb-1">' + tr('Generasi', 'Generation') + '</label><select onchange="STATE.editingMember.generation=this.value" class="w-full px-3 py-1.5 rounded-xl border text-xs bg-white"><option' + (em.generation==='1st Gen'?' selected':'') + '>1st Gen</option><option' + (em.generation==='2nd Gen'?' selected':'') + '>2nd Gen</option><option' + (em.generation==='3rd Gen'?' selected':'') + '>3rd Gen</option></select></div>' +
            '<div><label class="block text-[11px] font-bold mb-1">' + tr('Status Perkahwinan', 'Marital Status') + '</label><select onchange="STATE.editingMember.maritalStatus=this.value" class="w-full px-3 py-1.5 rounded-xl border text-xs bg-white"><option value="Berkahwin"' + (em.maritalStatus==='Berkahwin'?' selected':'') + '>' + tr('Berkahwin', 'Married') + '</option><option value="Bujang"' + (em.maritalStatus!=='Berkahwin'?' selected':'') + '>' + tr('Bujang', 'Single') + '</option></select></div>' +
            '<div><label class="block text-[11px] font-bold mb-1">' + tr('Nama Pasangan', 'Spouse Name') + '</label><input list="gas-member-names" value="' + esc(em.spouse) + '" oninput="STATE.editingMember.spouse=this.value;if(this.value.trim())STATE.editingMember.maritalStatus=\\'Berkahwin\\';" placeholder="' + tr('Nama suami / isteri', 'Husband / wife name') + '" class="w-full px-3 py-1.5 rounded-xl border text-xs" /></div>' +
            datePickerHtml('', tr('Tarikh Lahir', 'Birth Date'), em.birthDate, 'STATE.editingMember.birthDate=fromIsoDateGas(this.value);render()') +
            datePickerHtml('', tr('Tarikh Meninggal (jika ada)', 'Date of Passing (if any)'), em.passedDate, 'STATE.editingMember.passedDate=fromIsoDateGas(this.value);render()') +
            '<div><label class="block text-[11px] font-bold mb-1">' + tr('Anak ke- (1–15, Auto-laras Hierarki)', 'Child # (1–15, Auto-Align Hierarchy)') + '</label>' + anakKeSelectHtml('', em.siblingOrder, 'STATE.editingMember.siblingOrder=this.value', true) + '</div>' +
            '<div><label class="block text-[11px] font-bold mb-1">' + tr('Carian Keluarga / Ibu Bapa (Auto Keluar)', 'Family / Parent Search') + '</label>' +
              '<input list="gas-parent-family-choices" value="' + esc(em.familySearch || '') + '" oninput="onPickEditMemberFamilyGas(this.value)" placeholder="' + tr('Taip nama keluarga / ibu bapa...', 'Type family / parent name...') + '" class="w-full px-3 py-1.5 rounded-xl border text-xs bg-[#F8FCFF] mb-1" />' +
              '<select onchange="STATE.editingMember.parentId=this.value" class="w-full px-3 py-1.5 rounded-xl border text-xs bg-white">' + parentOpts + '</select></div>' +
            '<div><label class="block text-[11px] font-bold mb-1">' + tr('No. Hierarki Tersuai (pilihan, cth 1.2.1)', 'Custom Hierarchy No. (optional)') + '</label><input value="' + esc(em.customHierarchyNo || '') + '" oninput="STATE.editingMember.customHierarchyNo=this.value" placeholder="' + tr('Kosong = Auto', 'Empty = Auto') + '" class="w-full px-3 py-1.5 rounded-xl border text-xs" /></div>' +
            '<div><label class="block text-[11px] font-bold mb-1">' + tr('Lokasi / Telefon', 'Location / Phone') + '</label><div class="grid grid-cols-2 gap-1.5"><input value="' + esc(em.location) + '" oninput="STATE.editingMember.location=this.value" placeholder="Lokasi" class="px-2.5 py-1.5 rounded-xl border text-xs" /><input value="' + esc(em.phone) + '" oninput="STATE.editingMember.phone=this.value" placeholder="Telefon" class="px-2.5 py-1.5 rounded-xl border text-xs" /></div></div>' +
          '</div>' +
          (!STATE.adminToken ? '<input list="gas-member-names" value="' + esc(em.submittedBy) + '" oninput="STATE.editingMember.submittedBy=this.value" placeholder="' + tr('Nama anda (cth: Deargold Laiwon)', 'Your name (e.g. Deargold Laiwon)') + '" class="w-full px-3 py-2 rounded-xl border text-xs" />' : '') +
          '<div class="flex justify-end gap-2 pt-2">' +
            '<button onclick="STATE.editingMember=null;render()" class="px-4 py-2 rounded-xl border text-xs cursor-pointer">' + tr('Tutup', 'Close') + '</button>' +
            '<button onclick="doSaveEditedMember()" class="px-5 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer" style="background:var(--t-primary)">' + (STATE.adminToken ? tr('Simpan Terus', 'Save Directly') : tr('Simpan &amp; Hantar Kelulusan', 'Save &amp; Submit Approval')) + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    }

    function editBirthdayModalHtml() {
      var eb = STATE.editingBirthday;
      if (!eb) return '';
      return '<div class="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">' +
        '<div class="bg-white rounded-3xl max-w-md w-full p-6 border space-y-3" style="border-color:var(--t-border)">' +
          '<div class="flex justify-between items-center"><h3 class="font-editorial text-lg font-bold">' + tr('Edit Tarikh Lahir / Meninggal', 'Edit Birth / Passing Date') + '</h3>' +
          '<button onclick="STATE.editingBirthday=null;render()" class="px-2.5 py-1 rounded-full border text-xs font-semibold cursor-pointer">' + tr('Tutup', 'Close') + '</button></div>' +
          '<div class="text-xs font-bold" style="color:var(--t-primary)">' + esc(eb.name) + ' (' + esc(eb.generation) + ')</div>' +
          datePickerHtml('', tr('Tarikh Lahir', 'Birth Date'), eb.birthDate, 'STATE.editingBirthday.birthDate=fromIsoDateGas(this.value);render()') +
          datePickerHtml('', tr('Tarikh Meninggal (jika ada)', 'Date of Passing (if any)'), eb.passedDate, 'STATE.editingBirthday.passedDate=fromIsoDateGas(this.value);render()') +
          (!STATE.adminToken ? '<input list="gas-member-names" value="' + esc(eb.submittedBy) + '" oninput="STATE.editingBirthday.submittedBy=this.value" placeholder="cth: Deargold Laiwon" class="w-full px-3 py-2 rounded-xl border text-xs" />' : '') +
          '<div class="flex justify-end gap-2">' +
            '<button onclick="STATE.editingBirthday=null;render()" class="px-3.5 py-2 rounded-xl border text-xs cursor-pointer">' + tr('Tutup', 'Close') + '</button>' +
            '<button onclick="doSaveBirthdayEdit()" class="px-4 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer" style="background:var(--t-secondary)">' + (STATE.adminToken ? tr('Simpan Terus', 'Save Directly') : tr('Hantar Kelulusan', 'Submit Approval')) + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    }

    function openZoomGas(url, title) {
      STATE.previewPhotoUrl = url || '';
      STATE.previewPhotoTitle = title || 'Foto Keluarga';
      STATE.previewZoom = 1;
      render();
    }

    function avatarHtml(url, name, sz) {
      var cls = sz === 'sm' ? 'w-7 h-7 text-[10px]' : (sz === 'lg' ? 'w-12 h-12 text-sm' : 'w-9 h-9 text-xs');
      if (url) {
        return '<img src="' + esc(url) + '" onclick="openZoomGas(\\'' + esc(url) + '\\', \\'' + esc(name) + '\\')" class="' + cls + ' rounded-full object-cover object-top border shrink-0 cursor-zoom-in" style="border-color:var(--t-border)" />';
      }
      var init = String(name || '?').trim().slice(0, 2).toUpperCase();
      return '<div class="' + cls + ' rounded-full border font-bold flex items-center justify-center shrink-0" style="background:var(--t-soft1);border-color:var(--t-border);color:var(--t-primary)">' + esc(init) + '</div>';
    }

    function previewModalHtml() {
      if (!STATE.previewPhotoUrl) return '';
      var z = STATE.previewZoom || 1;
      return '<div onclick="STATE.previewPhotoUrl=\\'\\';STATE.previewZoom=1;render()" class="fixed inset-0 z-[80] bg-black/85 flex items-center justify-center p-4">' +
        '<div onclick="event.stopPropagation()" class="bg-white rounded-3xl max-w-3xl w-full p-4 space-y-3">' +
          '<div class="flex flex-wrap justify-between items-center gap-2">' +
            '<strong class="text-sm truncate flex-1">' + esc(STATE.previewPhotoTitle) + '</strong>' +
            '<div class="flex items-center gap-1.5">' +
              '<button onclick="STATE.previewZoom=Math.max(1,+(STATE.previewZoom-0.5).toFixed(1));render()" class="px-2.5 py-1 border rounded-lg text-xs font-bold cursor-pointer">-</button>' +
              '<span class="text-xs font-bold tabular-nums px-1">' + Math.round(z * 100) + '%</span>' +
              '<button onclick="STATE.previewZoom=Math.min(3,+(STATE.previewZoom+0.5).toFixed(1));render()" class="px-2.5 py-1 border rounded-lg text-xs font-bold cursor-pointer">+</button>' +
              '<button onclick="STATE.previewZoom=1;render()" class="px-2.5 py-1 border rounded-lg text-xs font-semibold cursor-pointer">Reset</button>' +
              '<button onclick="STATE.previewPhotoUrl=\\'\\';STATE.previewZoom=1;render()" class="px-3 py-1 rounded-full text-white text-xs font-semibold cursor-pointer" style="background:var(--t-accent)">' + tr('Tutup', 'Close') + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="overflow-auto max-h-[75vh] flex items-center justify-center bg-slate-950 rounded-2xl p-2">' +
            '<img src="' + esc(STATE.previewPhotoUrl) + '" onclick="STATE.previewZoom=(STATE.previewZoom>=2?1:2);render()" style="transform:scale(' + z + ');transform-origin:center center;transition:transform 0.2s ease;" class="max-h-[70vh] object-contain rounded-xl cursor-zoom-in" />' +
          '</div>' +
        '</div>' +
      '</div>';
    }

    function moveMfChild(idx, dir) {
      var arr = STATE.mfChildren;
      var target = idx + dir;
      if (target < 0 || target >= arr.length) return;
      var tmp = arr[idx]; arr[idx] = arr[target]; arr[target] = tmp;
      arr.forEach(function (c, i) { c.siblingOrder = i + 1; });
      render();
    }

    function mfModalHtml() {
      if (!STATE.mfMemberId) return '';
      var childRows = STATE.mfChildren.map(function (c, idx) {
        return '<div class="space-y-1.5 bg-white p-2.5 rounded-xl border" style="border-color:var(--t-border)">' +
          '<div class="grid grid-cols-12 gap-1.5 items-center">' +
            '<div class="col-span-2 flex items-center gap-1">' + avatarHtml(c.photoUrl, c.name || ('#' + (idx+1)), 'sm') +
            '<label class="px-1.5 py-0.5 rounded bg-slate-100 text-[10px] font-semibold cursor-pointer">Foto<input type="file" accept="image/*" class="hidden" onchange="compressGasFile(this, 900, 0.92, function(u){STATE.mfChildren[' + idx + '].photoUrl=u;render();})" /></label></div>' +
            '<input value="' + esc(c.name) + '" onchange="STATE.mfChildren[' + idx + '].name=this.value" placeholder="' + tr('Nama Anak', 'Child Name') + '" class="col-span-4 px-2 py-1 rounded border text-xs" />' +
            '<div class="col-span-2">' + anakKeSelectHtml('', c.siblingOrder || String(idx + 1), 'STATE.mfChildren[' + idx + '].siblingOrder=this.value', false) + '</div>' +
            '<select onchange="STATE.mfChildren[' + idx + '].generation=this.value" class="col-span-2 px-1 py-1 rounded border text-xs bg-white"><option' + (c.generation==='2nd Gen'?' selected':'') + '>2nd Gen</option><option' + (c.generation==='3rd Gen'?' selected':'') + '>3rd Gen</option><option' + (c.generation==='1st Gen'?' selected':'') + '>1st Gen</option></select>' +
            '<div class="col-span-2 flex items-center justify-end gap-1">' +
              '<button type="button" onclick="moveMfChild(' + idx + ',-1)" class="px-1.5 py-0.5 rounded border text-[10px] cursor-pointer">&uarr;</button>' +
              '<button type="button" onclick="moveMfChild(' + idx + ',1)" class="px-1.5 py-0.5 rounded border text-[10px] cursor-pointer">&darr;</button>' +
              '<button type="button" onclick="STATE.mfChildren.splice(' + idx + ',1);render()" class="text-xs font-bold cursor-pointer px-1" style="color:var(--t-accent)">X</button>' +
            '</div>' +
          '</div>' +
          '<div class="grid grid-cols-1 sm:grid-cols-3 gap-2">' +
            datePickerHtml('', tr('Tarikh Lahir Anak', 'Child Birth Date'), c.birthDate || '', 'STATE.mfChildren[' + idx + '].birthDate=fromIsoDateGas(this.value);render()') +
            datePickerHtml('', tr('Tarikh Meninggal Anak (jika ada)', 'Child Date of Passing (if any)'), c.passedDate || '', 'STATE.mfChildren[' + idx + '].passedDate=fromIsoDateGas(this.value);render()') +
            '<div><label class="block text-[11px] font-bold mb-1 text-slate-600">' + tr('Status', 'Status') + '</label><select onchange="STATE.mfChildren[' + idx + '].maritalStatus=this.value" class="w-full px-2 py-1.5 rounded-lg border text-xs bg-white"><option value="Bujang"' + (c.maritalStatus!=='Berkahwin'?' selected':'') + '>Bujang</option><option value="Berkahwin"' + (c.maritalStatus==='Berkahwin'?' selected':'') + '>Berkahwin</option></select></div>' +
          '</div>' +
        '</div>';
      }).join('');

      return '<div class="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">' +
        '<div class="bg-white rounded-3xl max-w-2xl w-full p-6 border space-y-4 max-h-[90vh] overflow-y-auto" style="border-color:var(--t-border)">' +
          '<div class="flex justify-between items-start gap-2">' +
            '<div><div class="text-xs font-semibold" style="color:var(--t-primary)">' + esc(STATE.mfMemberGen) + ' &middot; ' + esc(STATE.mfMemberBranch) + '</div>' +
            '<h3 class="font-editorial text-xl font-bold">' + tr('Pasangan &amp; Anak-Anak bagi ', 'Spouse &amp; Children of ') + esc(STATE.mfMemberName) + '</h3></div>' +
            '<button onclick="STATE.mfMemberId=null;render()" class="px-3 py-1 rounded-full border text-xs font-semibold cursor-pointer">' + tr('Tutup', 'Close') + '</button>' +
          '</div>' +
          '<div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">' +
            '<div><label class="block text-[11px] font-bold mb-1">' + tr('Peranan Ahli Ini', 'Role') + '</label>' +
            '<select onchange="STATE.mfRole=this.value" class="w-full px-3 py-2 rounded-xl border text-xs bg-white"><option value="Suami"' + (STATE.mfRole==='Suami'?' selected':'') + '>Suami</option><option value="Isteri"' + (STATE.mfRole==='Isteri'?' selected':'') + '>Isteri</option></select></div>' +
            '<div><label class="block text-[11px] font-bold mb-1">' + tr('Anak ke- (1–15, Auto-laras)', 'Child # (1–15, Auto-Align)') + '</label>' +
            anakKeSelectHtml('', STATE.mfSiblingOrder, 'STATE.mfSiblingOrder=this.value', true) + '</div>' +
            '<div><label class="block text-[11px] font-bold mb-1">' + tr('Nama Pasangan (Suami / Isteri)', 'Spouse Name') + '</label>' +
            '<input id="mf-spouse" list="gas-member-names" value="' + esc(STATE.mfSpouse) + '" oninput="STATE.mfSpouse=this.value" placeholder="' + tr('Masukkan nama suami atau isteri', 'Enter husband or wife name') + '" class="w-full px-3 py-2 rounded-xl border text-xs" /></div>' +
          '</div>' +
          '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">' +
            datePickerHtml('', tr('Tarikh Lahir Pasangan', 'Spouse Birth Date'), STATE.mfSpouseBirth || '', 'STATE.mfSpouseBirth=fromIsoDateGas(this.value);render()') +
            datePickerHtml('', tr('Tarikh Meninggal Pasangan (jika ada)', 'Spouse Date of Passing (if any)'), STATE.mfSpousePassed || '', 'STATE.mfSpousePassed=fromIsoDateGas(this.value);render()') +
          '</div>' +
          '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">' +
            '<div class="p-3 rounded-xl border space-y-1.5" style="background:var(--t-soft3);border-color:var(--t-border)">' +
              '<div class="flex items-center justify-between"><span class="text-xs font-bold">Foto Pasangan (HD)</span><input type="file" accept="image/*" onchange="compressGasFile(this, 900, 0.92, function(u){STATE.mfSpousePhoto=u;render();})" class="text-[10px]" /></div>' +
              '<input value="' + esc(STATE.mfSpousePhoto) + '" onchange="STATE.mfSpousePhoto=this.value" placeholder="URL Foto Pasangan (pilihan)" class="w-full px-2.5 py-1 rounded border text-[11px] bg-white" />' +
            '</div>' +
            '<div class="p-3 rounded-xl border space-y-1.5" style="background:var(--t-soft2);border-color:var(--t-border)">' +
              '<div class="flex items-center justify-between"><span class="text-xs font-bold">Foto Keluarga (HD)</span><input type="file" accept="image/*" onchange="compressGasFile(this, 1200, 0.92, function(u){STATE.mfFamilyPhoto=u;render();})" class="text-[10px]" /></div>' +
              '<input value="' + esc(STATE.mfFamilyPhoto) + '" onchange="STATE.mfFamilyPhoto=this.value" placeholder="URL Foto Keluarga (pilihan)" class="w-full px-2.5 py-1 rounded border text-[11px] bg-white" />' +
            '</div>' +
          '</div>' +
          '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">' +
            '<input value="' + esc(STATE.mfLoc) + '" onchange="STATE.mfLoc=this.value" placeholder="Lokasi / Daerah" class="px-3 py-2 rounded-xl border text-xs" />' +
            '<input value="' + esc(STATE.mfPhone) + '" onchange="STATE.mfPhone=this.value" placeholder="No. Telefon (+601...)" class="px-3 py-2 rounded-xl border text-xs" />' +
          '</div>' +
          '<div class="p-3 rounded-2xl border space-y-2" style="background:var(--t-soft1);border-color:var(--t-border)">' +
            '<div class="flex justify-between items-center"><span class="text-xs font-bold">' + tr('Senarai Anak-Anak', 'Children List') + ' (' + STATE.mfChildren.length + ')</span>' +
            '<button onclick="addMfChildRow()" class="px-2.5 py-1 rounded-lg text-white text-xs font-semibold cursor-pointer" style="background:var(--t-secondary)">+ ' + tr('Tambah Anak', 'Add Child') + '</button></div>' +
            childRows +
          '</div>' +
          '<div class="flex justify-end gap-2">' +
            '<button onclick="STATE.mfMemberId=null;render()" class="px-4 py-2 rounded-xl border text-xs cursor-pointer">' + tr('Tutup', 'Close') + '</button>' +
            '<button onclick="doSaveMemberFamily()" class="px-5 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer" style="background:var(--t-primary)">' + tr('Simpan Pasangan &amp; Anak', 'Save Spouse &amp; Children') + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    }

    function getUnitOrderGas(u) {
      if (u.Urutan !== undefined && u.Urutan !== '' && !isNaN(Number(u.Urutan))) return Number(u.Urutan);
      var m = String(u.Cabang || '').match(/anak\\s*ke[-\\s]*(\\d+)/i);
      return m ? Number(m[1]) : 9999;
    }

    function openFamilyRoster(unitId) {
      STATE.viewUnitId = unitId;
      STATE.viewRosterTarget = null;
      STATE.salDrillStack = [{ id: unitId, name: 'Keluarga', unitId: unitId }];
      render();
    }

    function openMemberRosterGas(memberId, name, isDrillPush) {
      STATE.viewUnitId = null;
      var entry = { id: memberId || '', name: name || '' };
      STATE.viewRosterTarget = entry;
      if (isDrillPush && STATE.salDrillStack && STATE.salDrillStack.length > 0) {
        STATE.salDrillStack.push(entry);
      } else {
        STATE.salDrillStack = [entry];
      }
      render();
    }

    function stepBackMemberRosterGas() {
      if (!STATE.salDrillStack || STATE.salDrillStack.length <= 1) {
        STATE.salDrillStack = [];
        STATE.viewUnitId = null;
        STATE.viewRosterTarget = null;
        render();
        return;
      }
      STATE.salDrillStack.pop();
      var prev = STATE.salDrillStack[STATE.salDrillStack.length - 1];
      STATE.viewUnitId = prev.unitId || null;
      STATE.viewRosterTarget = prev.unitId ? null : { id: prev.id, name: prev.name };
      render();
    }

    function jumpDrillBreadcrumbGas(idx) {
      if (!STATE.salDrillStack || idx < 0 || idx >= STATE.salDrillStack.length) return;
      STATE.salDrillStack = STATE.salDrillStack.slice(0, idx + 1);
      var target = STATE.salDrillStack[STATE.salDrillStack.length - 1];
      STATE.viewUnitId = target.unitId || null;
      STATE.viewRosterTarget = target.unitId ? null : { id: target.id, name: target.name };
      render();
    }

    function resolveMemberFamilyGas(targetId, targetName, hier) {
      var d = getEffectiveGasData();
      var members = d.members || [];
      var units = d.familyUnits || [];
      var noMap = (hier && hier.memberNoMap) || {};
      var qId = String(targetId || '').replace(/^fam-/, '').trim();
      var qName = String(targetName || '').trim().toLowerCase();

      function getGrandkidsList(childId) {
        if (!childId) return [];
        return sortSiblingsGas(members.filter(function (x) {
          return normalizeParentKeyGas(x.ParentID) === String(childId);
        })).map(function (gk) {
          return {
            id: gk.ID,
            no: noMap[String(gk.ID)] || '',
            name: gk.Nama || '',
            generation: gk.Generasi || '3rd Gen',
            photoUrl: gk.FotoURL || ''
          };
        });
      }

      if (qId === 'founders' || qId === 'pengasas') {
        var founders = getOrderedFoundersGas();
        var f0 = founders[0] || {};
        var f1 = founders[1] || {};
        var fKids = sortSiblingsGas(members.filter(function (m) {
          return normalizeParentKeyGas(m.ParentID) === 'founders' && m.Generasi === '1st Gen';
        })).map(function (mk) {
          return {
            id: mk.ID, no: noMap[String(mk.ID)] || '', name: mk.Nama, generation: mk.Generasi,
            birthDate: mk['Tarikh Lahir'] || '', passedDate: mk['Tarikh Pergi'] || '',
            spouse: mk.Pasangan || '', maritalStatus: getMaritalStatusGas(mk),
            photoUrl: mk.FotoURL || '', order: mk.Urutan || ''
          };
        });
        return {
          title: (f0.Nama || 'Suami') + (f1.Nama ? (' & ' + f1.Nama) : ''),
          generation: 'Pengasas (No. 1)',
          branch: 'Kepala Keluarga',
          location: f0.Lokasi || f1.Lokasi || '',
          maritalStatus: f1.Nama ? 'Berkahwin' : 'Bujang',
          familyPhoto: getSetting('classicCouplePhoto', ''),
          husband: { name: f0.Nama || '-', photo: f0['Foto URL'] || '', dob: f0['Tarikh Lahir'] || '', dod: f0['Tarikh Pergi'] || '', isDirectChild: false },
          wife: { name: f1.Nama || '-', photo: f1['Foto URL'] || '', dob: f1['Tarikh Lahir'] || '', dod: f1['Tarikh Pergi'] || '', isDirectChild: false },
          children: fKids,
          linkedMemberId: '',
          linkedUnitId: ''
        };
      }

      var m = members.filter(function (x) {
        if (qId && String(x.ID) === qId) return true;
        if (qName && String(x.Nama || '').trim().toLowerCase() === qName) return true;
        return false;
      })[0];

      if (!m && qName) {
        m = members.filter(function (x) {
          return String(x.Pasangan || '').trim().toLowerCase() === qName;
        })[0];
      }

      var u = null;
      if (STATE.viewUnitId) {
        u = units.filter(function (x) { return String(x.ID) === String(STATE.viewUnitId); })[0];
      }
      if (!u && m) {
        var ml = String(m.Nama || '').trim().toLowerCase();
        u = units.filter(function (x) {
          return String(x.ID) === ('fam-' + m.ID) ||
            (ml && (String(x.Suami || '').trim().toLowerCase() === ml || String(x.Isteri || '').trim().toLowerCase() === ml));
        })[0];
      }
      if (!u && qName) {
        u = units.filter(function (x) {
          return String(x.Suami || '').trim().toLowerCase() === qName || String(x.Isteri || '').trim().toLowerCase() === qName;
        })[0];
      }
      if (!m && u) {
        var dName = String((u.AnakKepada === 'wife' ? u.Isteri : u.Suami) || '').trim().toLowerCase();
        m = members.filter(function (x) {
          return String(x.ID) === String(u.ID).replace(/^fam-/, '') ||
            (dName && String(x.Nama || '').trim().toLowerCase() === dName);
        })[0];
      }

      var mergedKids = [];
      var seenNames = {};
      var parentMemberId = m ? String(m.ID) : (u ? String(u.ID).replace(/^fam-/, '') : '');
      var directChildren = parentMemberId ? members.filter(function (x) { return normalizeParentKeyGas(x.ParentID) === parentMemberId; }) : [];
      var unitKids = u ? parseUnitChildren(u.AnakJSON) : [];

      unitKids.forEach(function (c, idx) {
        if (!c || !c.name) return;
        seenNames[String(c.name).trim().toLowerCase()] = true;
        var mk = directChildren.concat(members).filter(function (x) {
          return String(x.ID) === String(c.id) || String(x.Nama || '').trim().toLowerCase() === String(c.name).trim().toLowerCase();
        })[0];
          mergedKids.push({
            id: mk ? mk.ID : c.id,
            no: (mk && noMap[String(mk.ID)]) ? noMap[String(mk.ID)] : '',
            name: c.name,
            generation: c.generation || (mk ? mk.Generasi : '2nd Gen'),
            birthDate: c.birthDate || (mk ? mk['Tarikh Lahir'] : ''),
            passedDate: c.passedDate || (mk ? mk['Tarikh Pergi'] : ''),
            spouse: mk ? mk.Pasangan : '',
            maritalStatus: c.maritalStatus || (mk ? getMaritalStatusGas(mk) : 'Bujang'),
            photoUrl: c.photoUrl || (mk ? mk.FotoURL : ''),
            order: c.siblingOrder || (mk && mk.Urutan ? Number(mk.Urutan) : (idx + 1)),
            grandchildren: getGrandkidsList(mk ? mk.ID : c.id)
          });
      });

      directChildren.forEach(function (mk, idx) {
        var kl = String(mk.Nama || '').trim().toLowerCase();
        if (!kl || seenNames[kl]) return;
        seenNames[kl] = true;
        mergedKids.push({
          id: mk.ID,
          no: noMap[String(mk.ID)] || '',
          name: mk.Nama,
          generation: mk.Generasi,
          birthDate: mk['Tarikh Lahir'] || '',
          passedDate: mk['Tarikh Pergi'] || '',
          spouse: mk.Pasangan || '',
          maritalStatus: getMaritalStatusGas(mk),
          photoUrl: mk.FotoURL || '',
          order: mk.Urutan ? Number(mk.Urutan) : (mergedKids.length + idx + 1),
          grandchildren: getGrandkidsList(mk.ID)
        });
      });

      mergedKids.sort(function (a, b) {
        var oa = Number(a.order) || 9999, ob = Number(b.order) || 9999;
        if (oa !== ob) return oa - ob;
        return compareMembersOldestFirstGas(a, b);
      });

      var directRole = u && u.AnakKepada === 'wife' ? 'wife' : 'husband';
      var hName = (u && u.Suami && u.Suami !== '-') ? u.Suami : (m ? m.Nama : (targetName || '-'));
      var wName = (u && u.Isteri && u.Isteri !== '-') ? u.Isteri : (m ? (m.Pasangan || '-') : '-');
      var hDob = (u && u.TarikhLahirSuami) || (m ? m['Tarikh Lahir'] : '');
      var wDob = (u && u.TarikhLahirIsteri) || (m ? m.TarikhLahirPasangan : '');
      var hPhoto = (u && u.FotoSuami) || (m ? m.FotoURL : '');
      var wPhoto = (u && u.FotoIsteri) || '';

      if (m && u && u.Isteri && String(u.Isteri).trim().toLowerCase() === String(m.Nama || '').trim().toLowerCase()) {
        wPhoto = wPhoto || m.FotoURL || '';
        wDob = wDob || m['Tarikh Lahir'] || '';
        directRole = 'wife';
      }

      return {
        title: (u && u.NamaKeluarga) ? u.NamaKeluarga : ('Keluarga ' + (m ? m.Nama : (targetName || 'Ahli'))),
        generation: (m ? ((noMap[String(m.ID)] ? ('No. ' + noMap[String(m.ID)] + ' · ') : '') + m.Generasi) : (u ? u.Generasi : '-')),
        branch: (m && m.Cabang) || (u && u.Cabang) || '',
        location: (m && m.Lokasi) || (u && u.Lokasi) || '',
        maritalStatus: (wName && wName !== '-' && hName && hName !== '-') ? 'Berkahwin' : (m ? getMaritalStatusGas(m) : 'Bujang'),
        familyPhoto: (u && u.FotoKeluarga) || '',
        husband: { name: hName || '-', photo: hPhoto, dob: hDob, dod: (u && u.TarikhPergiSuami) || '', isDirectChild: directRole === 'husband' },
        wife: { name: wName || '-', photo: wPhoto, dob: wDob, dod: (u && u.TarikhPergiIsteri) || '', isDirectChild: directRole === 'wife' },
        children: mergedKids,
        linkedMemberId: m ? String(m.ID) : '',
        linkedUnitId: u ? String(u.ID) : ''
      };
    }

    function unitRosterModalHtml(hier, locked) {
      if (!STATE.viewUnitId && !STATE.viewRosterTarget) return '';
      var fam = resolveMemberFamilyGas(
        STATE.viewUnitId || (STATE.viewRosterTarget && STATE.viewRosterTarget.id),
        STATE.viewRosterTarget && STATE.viewRosterTarget.name,
        hier
      );
      if (!fam) return '';

      var stack = STATE.salDrillStack || [];
      var backNavHtml = stack.length > 1
        ? '<div class="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl border text-xs" style="background:var(--t-soft1);border-color:var(--t-border)">' +
            '<button type="button" onclick="stepBackMemberRosterGas()" class="px-3 py-1 rounded-lg bg-white border font-bold cursor-pointer" style="color:var(--t-primary);border-color:var(--t-border)">&larr; ' + tr('Back (Generasi Sebelumnya)', 'Back (Previous Gen)') + '</button>' +
            '<div class="flex flex-wrap items-center gap-1 text-[11px]">' +
              stack.map(function (st, idx) {
                var isLast = idx === stack.length - 1;
                return (idx > 0 ? '<span class="text-slate-400">&rsaquo;</span>' : '') +
                  '<button type="button" onclick="jumpDrillBreadcrumbGas(' + idx + ')" class="' + (isLast ? 'font-bold underline' : 'text-slate-600 hover:underline') + ' cursor-pointer">' + esc(st.name || 'Ahli') + '</button>';
              }).join(' ') +
            '</div>' +
          '</div>'
        : '';

      var kidListHtml = fam.children.length
        ? fam.children.map(function (k) {
            var kgc = getGenColorGas(k.generation);
            var cucuList = k.grandchildren || [];
            var cucuHtml = cucuList.length
              ? '<div class="mt-2 pt-2 border-t flex flex-wrap gap-1.5" style="border-color:' + kgc.border + '">' +
                  '<span class="text-[10px] font-bold text-slate-500 mr-1">' + tr('Cucu:', 'Grandchildren:') + '</span>' +
                  cucuList.map(function (ck) {
                    return '<button type="button" onclick="openMemberRosterGas(\\'' + esc(ck.id) + '\\', \\'' + esc(ck.name) + '\\', true)" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border text-[10px] font-semibold cursor-pointer hover:shadow-sm" style="border-color:#DDD6FE;color:#6D28D9">' +
                      avatarHtml(ck.photoUrl, ck.name, 'sm') +
                      '<span>' + (ck.no ? ('[' + esc(ck.no) + '] ') : '') + esc(ck.name) + '</span>' +
                    '</button>';
                  }).join('') +
                '</div>'
              : '';
            return '<div class="p-2.5 rounded-xl border text-xs" style="background:' + kgc.bg + ';border-color:' + kgc.border + '">' +
              '<div class="flex items-center justify-between gap-2">' +
                '<div class="flex items-center gap-2.5 min-w-0">' + avatarHtml(k.photoUrl, k.name, 'md') +
                '<div class="min-w-0">' +
                  '<button type="button" onclick="openMemberRosterGas(\\'' + esc(k.id) + '\\', \\'' + esc(k.name) + '\\', true)" class="font-bold truncate text-left hover:underline cursor-pointer">' + (k.no ? ('[' + esc(k.no) + '] ') : ('#' + esc(k.order) + ' ')) + esc(k.name) + '</button>' +
                  ' <span class="ml-1 px-1.5 py-0.5 rounded text-[9px] font-bold" style="background:' + kgc.badgeBg + ';color:' + kgc.badgeText + '">' + esc(k.generation) + '</span>' +
                  ' <span class="ml-1 px-1.5 py-0.5 rounded bg-white border text-[9px] font-semibold" style="color:' + (k.maritalStatus==='Berkahwin'?'var(--t-secondary)':'#64748B') + ';border-color:var(--t-border)">' + esc(k.maritalStatus) + '</span>' +
                  '<div class="text-[11px] text-slate-600">' + tr('Lahir:', 'Born:') + ' ' + esc(k.birthDate || '-') + (k.passedDate ? (' &middot; ' + tr('Meninggal:', 'Passed:') + ' ' + esc(k.passedDate)) : '') + '</div>' +
                  (k.spouse ? '<div class="text-[10px] font-semibold" style="color:var(--t-accent)">' + tr('Pasangan:', 'Spouse:') + ' ' + esc(k.spouse) + '</div>' : '') +
                '</div></div>' +
                '<button type="button" onclick="openMemberRosterGas(\\'' + esc(k.id) + '\\', \\'' + esc(k.name) + '\\', true)" class="px-2.5 py-1 rounded-lg bg-white border text-[10px] font-bold cursor-pointer shrink-0" style="color:var(--t-primary);border-color:var(--t-border)">' + (cucuList.length ? ('Cucu (' + cucuList.length + ') &rarr;') : 'Lihat &rarr;') + '</button>' +
              '</div>' +
              cucuHtml +
            '</div>';
          }).join('')
        : '<div class="text-xs text-slate-400 p-3 text-center">' + tr('Belum ada anak didaftarkan.', 'No children registered yet.') + '</div>';

      return '<div class="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4" onclick="STATE.viewUnitId=null;STATE.viewRosterTarget=null;STATE.salDrillStack=[];render()">' +
        '<div onclick="event.stopPropagation()" class="bg-white rounded-3xl max-w-xl w-full p-6 border space-y-4 max-h-[90vh] overflow-y-auto" style="border-color:var(--t-border)">' +
          '<div class="flex justify-between items-start gap-2">' +
            '<div><div class="text-xs font-semibold" style="color:var(--t-primary)">' + esc(fam.generation) + (fam.branch ? (' &middot; ' + esc(fam.branch)) : '') + (fam.location ? (' &middot; ' + esc(fam.location)) : '') + ' &middot; <span style="color:var(--t-secondary)">' + esc(fam.maritalStatus) + '</span></div>' +
            '<h3 class="font-editorial text-xl font-bold">' + esc(fam.title) + '</h3></div>' +
            '<button onclick="STATE.viewUnitId=null;STATE.viewRosterTarget=null;STATE.salDrillStack=[];render()" class="px-3 py-1 rounded-full border text-xs font-semibold cursor-pointer">' + tr('Tutup', 'Close') + '</button>' +
          '</div>' +
          backNavHtml +
          (fam.familyPhoto ? '<img src="' + esc(fam.familyPhoto) + '" onclick="openZoomGas(\\'' + esc(fam.familyPhoto) + '\\', \\'' + esc(fam.title) + '\\')" class="w-full h-44 object-cover rounded-2xl border cursor-zoom-in" style="border-color:var(--t-border)" />' : '') +
          '<div class="grid grid-cols-2 gap-2.5">' +
            '<div class="p-3 rounded-2xl border flex items-center gap-2.5" style="background:var(--t-soft1);border-color:var(--t-border)">' +
              avatarHtml(fam.husband.photo, fam.husband.name, 'lg') +
              '<div class="min-w-0"><div class="text-[10px] font-bold uppercase text-slate-500">Suami' + (fam.husband.isDirectChild ? ' &middot; Ahli Utama' : '') + '</div>' +
              '<div class="font-bold text-xs truncate">' + esc(fam.husband.name || '-') + '</div>' +
              (fam.husband.dob ? '<div class="text-[10px] text-slate-500">Lahir: ' + esc(fam.husband.dob) + '</div>' : '') + '</div>' +
            '</div>' +
            '<div class="p-3 rounded-2xl border flex items-center gap-2.5" style="background:var(--t-soft3);border-color:var(--t-border)">' +
              avatarHtml(fam.wife.photo, fam.wife.name, 'lg') +
              '<div class="min-w-0"><div class="text-[10px] font-bold uppercase text-slate-500">Isteri' + (fam.wife.isDirectChild ? ' &middot; Ahli Utama' : '') + '</div>' +
              '<div class="font-bold text-xs truncate">' + esc(fam.wife.name || '-') + '</div>' +
              (fam.wife.dob ? '<div class="text-[10px] text-slate-500">Lahir: ' + esc(fam.wife.dob) + '</div>' : '') + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="space-y-2"><div class="text-xs font-bold">' + tr('Senarai Anak &amp; Cucu', 'Children &amp; Grandchildren List') + ' (' + fam.children.length + ')</div>' + kidListHtml + '</div>' +
          '<div class="flex flex-wrap justify-between gap-2 pt-2 border-t">' +
            (stack.length > 1 ? '<button type="button" onclick="stepBackMemberRosterGas()" class="px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer bg-white" style="color:var(--t-primary);border-color:var(--t-border)">&larr; ' + tr('Back', 'Back') + '</button>' : '<span></span>') +
            '<div class="flex flex-wrap gap-2">' +
              (fam.linkedMemberId ? '<button type="button" onclick="var fid=\\'' + esc(fam.linkedMemberId) + '\\';STATE.viewUnitId=null;STATE.viewRosterTarget=null;STATE.salDrillStack=[];openGasFlowchartFor(fid)" class="px-3.5 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer" style="background:var(--t-secondary)">' + tr('Jana Carta Alir Keluarga Ini', 'Generate This Family Flowchart') + '</button>' : '') +
              (!locked && fam.linkedMemberId ? '<button onclick="var mid=\\'' + esc(fam.linkedMemberId) + '\\';STATE.viewUnitId=null;STATE.viewRosterTarget=null;STATE.salDrillStack=[];openEditMember(mid)" class="px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer bg-white" style="color:var(--t-primary);border-color:var(--t-border)">' + tr('Edit Butiran', 'Edit Details') + '</button>' : '') +
              (!locked && fam.linkedUnitId ? '<button onclick="var uid=\\'' + esc(fam.linkedUnitId) + '\\';STATE.viewUnitId=null;STATE.viewRosterTarget=null;STATE.salDrillStack=[];STATE.tab=\\'direktori\\';STATE.dirMode=\\'families\\';openEditFamily(uid)" class="px-4 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer" style="background:var(--t-primary)">' + tr('Edit Keluarga', 'Edit Family') + '</button>' : '') +
              '<button onclick="STATE.viewUnitId=null;STATE.viewRosterTarget=null;STATE.salDrillStack=[];render()" class="px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer">' + tr('Tutup', 'Close') + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    }

    function openGasFlowchartFor(memberId) {
      STATE.flowchartFocusId = memberId || 'ALL';
      STATE.showFlowchartModal = true;
      render();
    }

    function flowchartModalHtml() {
      if (!STATE.showFlowchartModal) return '';
      var hier = buildGasHierarchyData();
      var focusOpts = '<option value="ALL"' + (STATE.flowchartFocusId === 'ALL' ? ' selected' : '') + '>' + tr('Keseluruhan Keluarga (No. 1 — Semua Generasi)', 'Whole Family (No. 1 — All Generations)') + '</option>' +
        (hier.rows || []).filter(function (r) { return Boolean(r.raw); }).map(function (r) {
          var sel = String(STATE.flowchartFocusId) === String(r.memberId) ? ' selected' : '';
          return '<option value="' + esc(r.memberId) + '"' + sel + '>[' + esc(r.no) + '] ' + esc(r.name) + ' (' + esc(r.generation) + ')</option>';
        }).join('');
      setTimeout(drawGasFlowchart, 40);
      return '<div class="fixed inset-0 z-[75] bg-black/65 flex items-center justify-center p-4" onclick="STATE.showFlowchartModal=false;render()">' +
        '<div onclick="event.stopPropagation()" class="bg-white rounded-3xl max-w-5xl w-full p-5 border space-y-3 max-h-[92vh] overflow-y-auto" style="border-color:var(--t-border)">' +
          '<div class="flex flex-wrap items-center justify-between gap-2">' +
            '<div><h3 class="font-editorial text-xl font-bold">' + tr('Carta Alir Hierarki Keluarga', 'Family Hierarchy Flowchart') + '</h3>' +
            '<p class="text-[11px] text-slate-500">' + tr('Pilih keluarga (Gen 1, Gen 2, atau Gen 3) untuk jana carta alir khusus cabang tersebut sahaja berserta PNG/PDF.', 'Select any family branch (Gen 1, 2, or 3) to generate its scoped flowchart as PNG/PDF.') + '</p></div>' +
            '<div class="flex flex-wrap items-center gap-2">' +
              '<select id="gas-flowchart-focus" onchange="STATE.flowchartFocusId=this.value;drawGasFlowchart()" class="px-3 py-2 rounded-xl border text-xs bg-white font-semibold max-w-[260px]" style="border-color:var(--t-border)">' + focusOpts + '</select>' +
              '<button type="button" onclick="downloadGasFlowchartPng()" class="px-3.5 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer" style="background:var(--t-primary)">Muat Turun PNG</button>' +
              '<button type="button" onclick="downloadGasFlowchartPdf()" class="px-3.5 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer" style="background:var(--t-accent)">Muat Turun PDF</button>' +
              '<button type="button" onclick="STATE.showFlowchartModal=false;render()" class="px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer">' + tr('Tutup', 'Close') + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="overflow-auto bg-slate-50 rounded-2xl border p-3 max-h-[70vh]" style="border-color:var(--t-border)">' +
            '<canvas id="gas-flowchart-canvas" class="mx-auto rounded-xl bg-white shadow-sm"></canvas>' +
          '</div>' +
        '</div>' +
      '</div>';
    }

    function renderSalasilah() {
      var eff = getEffectiveGasData();
      var locked = isSectionLockedGas('salasilah');
      var thirdGenAddOk = isThirdGenAddEnabledGas();
      var hier = buildGasHierarchyData(eff);
      var noMap = hier.memberNoMap;
      var members = (eff.members || []).slice();
      var genRank = { '1st Gen': 1, '2nd Gen': 2, '3rd Gen': 3 };

      var sorted = members.sort(function (a, b) {
        var na = noMap[String(a.ID)] || '';
        var nb = noMap[String(b.ID)] || '';
        if (na && nb) {
          var cmp = compareHierarchyStringsGas(na, nb);
          if (cmp !== 0) return cmp;
        }
        var ga = genRank[a.Generasi] || 9;
        var gb = genRank[b.Generasi] || 9;
        if (ga !== gb) return ga - gb;
        var oa = a.Urutan !== undefined && a.Urutan !== '' ? Number(a.Urutan) : 9999;
        var ob = b.Urutan !== undefined && b.Urutan !== '' ? Number(b.Urutan) : 9999;
        if (oa !== ob) return oa - ob;
        return compareMembersOldestFirstGas(a, b);
      });

      var branchOpts = [];
      members.forEach(function (m) {
        if (m.Cabang && branchOpts.indexOf(m.Cabang) === -1) branchOpts.push(m.Cabang);
      });
      var parentChoices = members.filter(function (m) {
        return members.some(function (x) { return String(x.ParentID) === String(m.ID); }) || m.Generasi !== '3rd Gen';
      });

      var hasSalFilter = STATE.salGen !== 'Semua' || STATE.salBranch !== 'Semua' || STATE.salSmallFam !== 'Semua' || STATE.salSiblingGrp !== 'Semua';
      var filtered = sorted.filter(function (m) {
        if (!hasSalFilter) return m.Generasi === '1st Gen';
        if (STATE.salGen !== 'Semua' && m.Generasi !== STATE.salGen) return false;
        if (STATE.salBranch !== 'Semua' && m.Cabang !== STATE.salBranch) return false;
        if (STATE.salSmallFam !== 'Semua') {
          var sf = STATE.salSmallFam;
          var mNameLower = String(m.Nama || '').toLowerCase();
          var targetMember = members.filter(function (x) { return String(x.ID) === sf; })[0];
          var matchSelf = String(m.ID) === sf;
          var matchChild = String(m.ParentID) === sf;
          var matchSpouse = targetMember && m.Pasangan && String(m.Pasangan).toLowerCase() === String(targetMember.Nama || '').toLowerCase();
          if (!matchSelf && !matchChild && !matchSpouse && mNameLower !== (targetMember ? String(targetMember.Pasangan || '').toLowerCase() : '')) return false;
        }
        if (STATE.salSiblingGrp !== 'Semua') {
          if (normalizeParentKeyGas(m.ParentID) !== STATE.salSiblingGrp) return false;
        }
        return true;
      });

      function countDescendantsGas(rootId) {
        var c2 = members.filter(function (x) { return normalizeParentKeyGas(x.ParentID) === String(rootId); });
        var c3 = 0;
        c2.forEach(function (k) {
          c3 += members.filter(function (y) { return normalizeParentKeyGas(y.ParentID) === String(k.ID); }).length;
        });
        return { anak: c2.length, cucu: c3 };
      }

      var orderedFoundersSal = getOrderedFoundersGas();
      var sf0 = orderedFoundersSal[0] || {};
      var sf1 = orderedFoundersSal[1] || {};
      var founderSalCard = !hasSalFilter && (sf0.Nama || sf1.Nama)
        ? '<div class="rounded-2xl p-4 border bg-[#FFF1F2] flex flex-wrap items-center justify-between gap-3" style="border-color:#FECDD3">' +
            '<div class="space-y-1">' +
              '<div class="text-[11px] font-bold text-rose-700">No. 1 &middot; Ketua Keluarga / Pengasas</div>' +
              '<div class="grid grid-cols-2 gap-3 pt-1">' +
                '<div class="flex items-center gap-2">' + avatarHtml(sf0['Foto URL'] || '', sf0.Nama || 'Suami', 'md') + '<div><div class="text-[10px] font-bold text-slate-500">SUAMI</div><button type="button" onclick="openMemberRosterGas(\\'founders\\', \\'' + esc(sf0.Nama || 'Pengasas') + '\\')" class="font-bold text-xs hover:underline cursor-pointer">' + esc(sf0.Nama || '-') + '</button></div></div>' +
                '<div class="flex items-center gap-2">' + avatarHtml(sf1['Foto URL'] || '', sf1.Nama || 'Isteri', 'md') + '<div><div class="text-[10px] font-bold text-slate-500">ISTERI</div><button type="button" onclick="openMemberRosterGas(\\'founders\\', \\'' + esc(sf1.Nama || 'Pengasas') + '\\')" class="font-bold text-xs hover:underline cursor-pointer">' + esc(sf1.Nama || '-') + '</button></div></div>' +
              '</div>' +
            '</div>' +
            '<div class="flex flex-wrap gap-2">' +
              '<button type="button" onclick="openMemberRosterGas(\\'founders\\', \\'' + esc(sf0.Nama || 'Pengasas') + '\\')" class="px-3 py-1.5 rounded-xl border bg-white text-xs font-semibold cursor-pointer text-rose-700" style="border-color:#FECDD3">Lihat Keluarga Pengasas</button>' +
              '<button type="button" onclick="openGasFlowchartFor(\\'ALL\\')" class="px-3 py-1.5 rounded-xl text-white text-xs font-semibold cursor-pointer" style="background:var(--t-primary)">Carta Alir Penuh</button>' +
            '</div>' +
          '</div>'
        : '';

      var rows = filtered.map(function (m) {
        var isThirdGen = m.Generasi === '3rd Gen';
        var canAddFam = !locked && (!isThirdGen || thirdGenAddOk);
        var noStr = noMap[String(m.ID)] ? ('No. ' + noMap[String(m.ID)] + ' &middot; ') : '';
        var mStat = getMaritalStatusGas(m);
        var isTemp = Boolean(m._isTemporary);
        var gc = getGenColorGas(m.Generasi);
        var isLiving = String(m.Status || '').toLowerCase().indexOf('pergi') === -1 && !String(m['Tarikh Pergi'] || '').trim();
        var phone = String(m.Telefon || '').replace(/[^0-9]/g, '');
        var waMsg = encodeURIComponent('Selamat Hari Jadi ' + m.Nama + '! Semoga sentiasa sihat, diberkati dan dirahmati selalu.');
        var waBtn = isLiving ? ('<a href="' + (phone ? ('https://wa.me/' + phone + '?text=' + waMsg) : ('https://wa.me/?text=' + waMsg)) + '" target="_blank" class="py-1.5 px-2.5 rounded-xl text-white text-[11px] font-semibold" style="background:var(--t-secondary)">WhatsApp</a>') : '';
        var desc = countDescendantsGas(m.ID);
        var matchedU = (eff.familyUnits || []).filter(function (u) {
          return String(u.ID) === ('fam-' + m.ID) || String(u.Suami || '').trim().toLowerCase() === String(m.Nama || '').trim().toLowerCase() || String(u.Isteri || '').trim().toLowerCase() === String(m.Nama || '').trim().toLowerCase();
        })[0];
        var isWifeMain = matchedU && matchedU.AnakKepada === 'wife';
        var husName = isWifeMain ? (m.Pasangan || (matchedU ? matchedU.Suami : '') || '-') : m.Nama;
        var wifeName = isWifeMain ? m.Nama : (m.Pasangan || (matchedU ? matchedU.Isteri : '') || '-');
        var husPhoto = isWifeMain ? (matchedU ? matchedU.FotoSuami : '') : (m.FotoURL || (matchedU ? matchedU.FotoSuami : ''));
        var wifePhoto = isWifeMain ? (m.FotoURL || (matchedU ? matchedU.FotoIsteri : '')) : (matchedU ? matchedU.FotoIsteri : '');
        return '<div class="rounded-2xl p-4 border flex flex-col justify-between gap-3" style="background:' + gc.bg + ';border-color:' + gc.border + '">' +
          '<div class="space-y-2.5">' +
            '<div class="text-[11px] font-semibold flex flex-wrap items-center gap-1" style="color:' + gc.badgeText + '"><span>' + esc(noStr) + esc(m.Generasi) + ' &middot; ' + esc(m.Cabang) + '</span>' +
            '<span class="px-1.5 py-0.5 rounded bg-white text-[9px] font-bold" style="color:' + (mStat==='Berkahwin'?'var(--t-primary)':'#64748B') + '">' + esc(mStat) + '</span>' +
            (isTemp ? '<span class="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold">Sementara</span>' : '') + '</div>' +
            '<div class="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-white/85 border" style="border-color:' + gc.border + '">' +
              '<div class="flex items-center gap-2 min-w-0">' + avatarHtml(husPhoto, husName, 'md') + '<div class="min-w-0"><div class="text-[9px] font-bold text-slate-400">SUAMI' + (!isWifeMain ? ' &middot; UTAMA' : '') + '</div><button type="button" onclick="openMemberRosterGas(\\'' + esc(m.ID) + '\\', \\'' + esc(m.Nama) + '\\')" class="font-bold text-xs truncate block max-w-full text-left hover:underline cursor-pointer text-[#1E293B]">' + esc(husName) + '</button></div></div>' +
              '<div class="flex items-center gap-2 min-w-0">' + avatarHtml(wifePhoto, wifeName, 'md') + '<div class="min-w-0"><div class="text-[9px] font-bold text-slate-400">ISTERI' + (isWifeMain ? ' &middot; UTAMA' : '') + '</div><button type="button" onclick="openMemberRosterGas(\\'' + esc(m.ID) + '\\', \\'' + esc(m.Pasangan || wifeName) + '\\')" class="font-bold text-xs truncate block max-w-full text-left hover:underline cursor-pointer" style="color:var(--t-accent)">' + esc(wifeName) + '</button></div></div>' +
            '</div>' +
            '<div class="text-xs text-slate-600 flex flex-wrap items-center justify-between gap-1">' +
              '<span>' + esc(m.Status) + ' &middot; ' + esc(m.Lokasi) + ' &middot; Lahir ' + esc(m['Tarikh Lahir'] || '-') + (m['Tarikh Pergi'] ? (' &middot; Pergi ' + esc(m['Tarikh Pergi'])) : '') + '</span>' +
              '<span class="font-bold text-[11px]" style="color:' + gc.badgeText + '">' + desc.anak + ' Anak &middot; ' + desc.cucu + ' Cucu</span>' +
            '</div>' +
          '</div>' +
          '<div class="flex flex-wrap gap-1.5">' +
            '<button type="button" onclick="openMemberRosterGas(\\'' + esc(m.ID) + '\\', \\'' + esc(m.Nama) + '\\')" class="py-1.5 px-2.5 rounded-xl text-white text-[11px] font-semibold cursor-pointer" style="background:' + gc.dot + '">Lihat Keluarga (' + desc.anak + ' Anak &middot; ' + desc.cucu + ' Cucu)</button>' +
            '<button type="button" onclick="openGasFlowchartFor(\\'' + esc(m.ID) + '\\')" class="py-1.5 px-2.5 rounded-xl border text-[11px] font-semibold cursor-pointer bg-white" style="border-color:var(--t-border);color:var(--t-secondary)">Carta Alir</button>' +
            waBtn +
            (canAddFam ? '<button onclick="openMemberFamily(\\'' + esc(m.ID) + '\\')" class="py-1.5 px-2 rounded-xl border text-[11px] font-semibold cursor-pointer bg-white" style="border-color:var(--t-border);color:var(--t-primary)">+ Pasangan &amp; Anak</button>' : '') +
            (!locked ? '<label class="py-1.5 px-2.5 rounded-xl border text-[11px] font-semibold cursor-pointer text-center bg-white" style="border-color:var(--t-border);color:var(--t-accent)">Update Foto<input type="file" accept="image/*" class="hidden" onchange="doUploadMemberAvatar(\\'' + esc(m.ID) + '\\', this)" /></label>' : '') +
            (!locked ? '<button onclick="openEditMember(\\'' + esc(m.ID) + '\\')" class="py-1.5 px-2.5 rounded-xl border text-[11px] font-semibold cursor-pointer bg-white" style="border-color:var(--t-border)">Edit</button>' : '') +
          '</div>' +
        '</div>';
      }).join('');

      var filterBar = '<div class="bg-white rounded-2xl border p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5" style="border-color:var(--t-border)">' +
        '<select onchange="STATE.salGen=this.value;render()" class="px-3 py-2 rounded-xl border text-xs bg-white">' +
          '<option value="Semua"' + (STATE.salGen==='Semua'?' selected':'') + '>Semua Generasi (Lalai: Gen 1)</option>' +
          '<option value="1st Gen"' + (STATE.salGen==='1st Gen'?' selected':'') + '>1st Gen</option>' +
          '<option value="2nd Gen"' + (STATE.salGen==='2nd Gen'?' selected':'') + '>2nd Gen</option>' +
          '<option value="3rd Gen"' + (STATE.salGen==='3rd Gen'?' selected':'') + '>3rd Gen</option>' +
        '</select>' +
        '<select onchange="STATE.salBranch=this.value;render()" class="px-3 py-2 rounded-xl border text-xs bg-white"><option value="Semua">Semua Cabang</option>' +
          branchOpts.map(function (b) { return '<option value="' + esc(b) + '"' + (STATE.salBranch===b?' selected':'') + '>' + esc(b) + '</option>'; }).join('') +
        '</select>' +
        '<select onchange="STATE.salSmallFam=this.value;render()" class="px-3 py-2 rounded-xl border text-xs bg-white"><option value="Semua">Keluarga Kecil Ahli (Semua)</option>' +
          parentChoices.map(function (p) { return '<option value="' + esc(p.ID) + '"' + (STATE.salSmallFam===String(p.ID)?' selected':'') + '>Keluarga ' + esc(p.Nama) + '</option>'; }).join('') +
        '</select>' +
        '<select onchange="STATE.salSiblingGrp=this.value;render()" class="px-3 py-2 rounded-xl border text-xs bg-white"><option value="Semua">Susunan Adik-Beradik (Semua)</option>' +
          '<option value="founders"' + (STATE.salSiblingGrp==='founders'?' selected':'') + '>Adik-Beradik 1st Gen (Anak Pengasas)</option>' +
          parentChoices.map(function (p) { return '<option value="' + esc(p.ID) + '"' + (STATE.salSiblingGrp===String(p.ID)?' selected':'') + '>Anak-anak ' + esc(p.Nama) + '</option>'; }).join('') +
        '</select>' +
        '<button onclick="STATE.salGen=\\'Semua\\';STATE.salBranch=\\'Semua\\';STATE.salSmallFam=\\'Semua\\';STATE.salSiblingGrp=\\'Semua\\';render()" class="px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer" style="background:var(--t-soft3);color:var(--t-accent)">Clear Tapisan</button>' +
      '</div>';

      return previewModalHtml() + flowchartModalHtml() + reqAccessModalHtml() + editMemberModalHtml() + mfModalHtml() + unitRosterModalHtml(hier, locked) + '<div class="space-y-4">' +
        '<div class="flex flex-wrap items-center justify-between gap-2">' +
          '<div><h2 class="font-editorial text-2xl font-bold">Salasilah Keluarga (Adik-Beradik Generasi 1 &amp; Drill-Down)</h2>' +
          '<span class="text-xs font-semibold text-slate-500">' + (!hasSalFilter ? ('Menunjukkan ' + filtered.length + ' keluarga adik-beradik Generasi 1. Klik nama keluarga untuk lihat semua anak &amp; cucu berserta foto.') : ('Menunjukkan ' + filtered.length + ' daripada ' + sorted.length + ' ahli.')) + '</span></div>' +
          '<div class="flex flex-wrap items-center gap-2">' +
            '<button type="button" onclick="doRefreshPortalGas()" class="px-3 py-2 rounded-xl border bg-white text-xs font-semibold cursor-pointer" style="border-color:var(--t-border)">Refresh</button>' +
            '<button type="button" onclick="openGasFlowchartFor(\\'ALL\\')" class="px-3.5 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer" style="background:var(--t-primary)">Jana Carta Alir (Gambar &amp; PDF)</button>' +
          '</div>' +
        '</div>' +
        genLegendHtmlGas() +
        pendingNotifyBannerHtml() +
        lockBannerHtml('salasilah', 'Salasilah') +
        filterBar +
        founderSalCard +
        '<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">' + (rows || '<div class="text-xs text-slate-500">Tiada ahli sepadan dengan tapisan dipilih.</div>') + '</div>' +
      '</div>';
    }

    function renderBirthday() {
      var locked = isSectionLockedGas('birthday');
      var hidup = dedupeLivingMembersGas(STATE.data.members || []);
      var years = [];
      hidup.forEach(function (m) {
        var yr = String(m['Tarikh Lahir'] || '').split('/')[2];
        if (yr && years.indexOf(yr) === -1) years.push(yr);
      });
      years.sort();

      var filtered = hidup.filter(function (m) {
        var parts = String(m['Tarikh Lahir'] || '').split('/');
        var mMonth = String(Number(parts[1] || 0));
        var mYear = parts[2] || '';
        if (STATE.bdayGen !== 'Semua' && m.Generasi !== STATE.bdayGen) return false;
        if (STATE.bdayYear !== 'Semua' && mYear !== STATE.bdayYear) return false;
        if (STATE.bdayMonth !== 'Semua' && mMonth !== STATE.bdayMonth) return false;
        if (STATE.bdayFamily) {
          var q = STATE.bdayFamily.toLowerCase();
          if ((m.Nama + ' ' + m.Cabang).toLowerCase().indexOf(q) === -1) return false;
        }
        return true;
      }).sort(function (a, b) {
        if (STATE.bdaySort === 'oldest') return compareMembersOldestFirstGas(a, b);
        var da = daysUntilBday(a['Tarikh Lahir']);
        var db = daysUntilBday(b['Tarikh Lahir']);
        if (da !== db) return da - db;
        return compareMembersOldestFirstGas(a, b);
      });

      var cards = filtered.map(function (m) {
        var phone = String(m.Telefon || '').replace(/[^0-9]/g, '');
        var age = calcAgeGas(m['Tarikh Lahir'], m['Tarikh Pergi']);
        var waMsg = encodeURIComponent('Selamat Hari Jadi ' + m.Nama + '! Semoga panjang umur, sihat selalu dan sentiasa dalam rahmat Tuhan.');
        var waBtn = '<a href="' + (phone ? ('https://wa.me/' + phone + '?text=' + waMsg) : ('https://wa.me/?text=' + waMsg)) + '" target="_blank" class="px-2.5 py-1 rounded-lg text-white text-[11px] font-semibold" style="background:var(--t-secondary)">WhatsApp</a>';
        var editBtn = !locked ? '<button onclick="openEditBirthday(\\'' + esc(m.ID) + '\\')" class="px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer bg-white" style="border-color:var(--t-border);color:var(--t-primary)">Edit</button>' : '';
        return '<div class="bg-white rounded-2xl p-4 border flex items-center justify-between gap-2" style="border-color:var(--t-border)">' +
          '<div><div class="font-bold text-sm">' + esc(m.Nama) + (age !== '-' ? (' <span class="text-xs font-semibold text-slate-400">(' + age + ' thn)</span>') : '') + '</div>' +
          '<div class="text-xs text-slate-500">' + esc(m.Generasi) + ' &middot; ' + esc(m.Cabang) + ' &middot; ' + esc(m['Tarikh Lahir'] || '-') + '</div></div>' +
          '<div class="flex items-center gap-1.5">' + editBtn + waBtn + '</div>' +
        '</div>';
      }).join('');

      var yearOpts = '<option value="Semua">Semua Tahun</option>' + years.map(function (y) {
        return '<option value="' + y + '" ' + (STATE.bdayYear === y ? 'selected' : '') + '>' + y + '</option>';
      }).join('');

      return reqAccessModalHtml() + editBirthdayModalHtml() + '<div class="space-y-5">' +
        '<div class="flex flex-wrap items-center justify-between gap-2">' +
          '<h2 class="font-editorial text-3xl font-bold">Kalendar <span class="italic" style="color:var(--t-accent)">Hari Jadi Keluarga</span></h2>' +
          '<div class="inline-flex rounded-xl border bg-white p-0.5 text-xs" style="border-color:var(--t-border)">' +
            '<button onclick="STATE.bdaySort=\\'upcoming\\';render()" class="px-3 py-1.5 rounded-lg font-semibold cursor-pointer" style="background:' + (STATE.bdaySort!=='oldest'?'var(--t-primary)':'transparent') + ';color:' + (STATE.bdaySort!=='oldest'?'#fff':'#475569') + '">Terdekat</button>' +
            '<button onclick="STATE.bdaySort=\\'oldest\\';render()" class="px-3 py-1.5 rounded-lg font-semibold cursor-pointer" style="background:' + (STATE.bdaySort==='oldest'?'var(--t-primary)':'transparent') + ';color:' + (STATE.bdaySort==='oldest'?'#fff':'#475569') + '">Umur (Paling Tua Atas)</button>' +
          '</div>' +
        '</div>' +
        pendingNotifyBannerHtml() +
        lockBannerHtml('birthday', 'Birthday') +
        '<div class="bg-white rounded-2xl border p-4 grid grid-cols-1 md:grid-cols-5 gap-3" style="border-color:var(--t-border)">' +
          '<select onchange="STATE.bdayGen=this.value;render()" class="px-3 py-2 rounded-xl border text-xs"><option value="Semua"' + (STATE.bdayGen==='Semua'?' selected':'') + '>Semua Generasi</option><option value="1st Gen"' + (STATE.bdayGen==='1st Gen'?' selected':'') + '>1st Gen</option><option value="2nd Gen"' + (STATE.bdayGen==='2nd Gen'?' selected':'') + '>2nd Gen</option><option value="3rd Gen"' + (STATE.bdayGen==='3rd Gen'?' selected':'') + '>3rd Gen</option></select>' +
          '<select onchange="STATE.bdayYear=this.value;render()" class="px-3 py-2 rounded-xl border text-xs">' + yearOpts + '</select>' +
          '<select onchange="STATE.bdayMonth=this.value;render()" class="px-3 py-2 rounded-xl border text-xs"><option value="Semua">Semua Bulan</option>' + [1,2,3,4,5,6,7,8,9,10,11,12].map(function (mm) { return '<option value="' + mm + '"' + (STATE.bdayMonth===String(mm)?' selected':'') + '>Bulan ' + mm + '</option>'; }).join('') + '</select>' +
          '<input value="' + esc(STATE.bdayFamily) + '" oninput="STATE.bdayFamily=this.value;render()" placeholder="Cari nama / keluarga..." class="px-3 py-2 rounded-xl border text-xs" />' +
          '<button onclick="STATE.bdayGen=\\'Semua\\';STATE.bdayYear=\\'Semua\\';STATE.bdayMonth=\\'Semua\\';STATE.bdayFamily=\\'\\';render()" class="px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer" style="background:var(--t-soft3);color:var(--t-accent)">Clear</button>' +
        '</div>' +
        '<div class="grid grid-cols-1 md:grid-cols-2 gap-3">' + (cards || '<div class="text-xs text-slate-500">Tiada rekod sepadan.</div>') + '</div>' +
      '</div>';
    }

    function parseUnitChildren(raw) {
      try { var arr = JSON.parse(raw || '[]'); return Array.isArray(arr) ? arr : []; } catch (e) { return []; }
    }

    function calcUnitProgress(u) {
      var children = parseUnitChildren(u.AnakJSON);
      var hasH = Boolean(u.Suami && u.Suami !== '-');
      var hasW = Boolean(u.Isteri && u.Isteri !== '-');
      var total = 1 + (hasH ? 1 : 0) + (hasW ? 1 : 0) + children.length;
      var uploaded = 0;
      if (u.FotoKeluarga) uploaded++;
      if (hasH && u.FotoSuami) uploaded++;
      if (hasW && u.FotoIsteri) uploaded++;
      children.forEach(function (c) { if (c.photoUrl) uploaded++; });
      var pct = total > 0 ? Math.round((uploaded / total) * 100) : 0;
      return { uploaded: uploaded, total: total, pct: pct, children: children };
    }

    function renderAgeBoxGas(title, headerBg, items) {
      var rowsHtml = items.length
        ? items.map(function (it, idx) {
            return '<tr class="border-t" style="border-color:#E2E8F0;background:' + (idx % 2 === 1 ? '#F8FAFC' : '#FFFFFF') + '">' +
              '<td class="px-2 py-1 text-center font-semibold">' + (idx + 1) + '</td>' +
              '<td class="px-2 py-1 truncate max-w-[140px]">' +
                '<button type="button" onclick="openMemberRosterGas(\\'' + esc(it.id) + '\\', \\'' + esc(it.name) + '\\')" class="text-left hover:underline cursor-pointer truncate max-w-full">' + esc(it.name) + '</button>' +
                (it.departed ? ' <span class="text-[10px] text-rose-600">(Pergi)</span>' : '') +
              '</td>' +
              '<td class="px-2 py-1 text-center font-bold tabular-nums">' + esc(it.age) + '</td>' +
            '</tr>';
          }).join('')
        : '<tr><td colspan="3" class="px-2 py-3 text-center text-slate-400">Tiada rekod</td></tr>';
      return '<div class="rounded-2xl border overflow-hidden bg-white shadow-sm" style="border-color:var(--t-border)">' +
        '<div class="px-3 py-2 text-center font-bold text-xs text-white" style="background:' + headerBg + '">' + esc(title) + '</div>' +
        '<div class="max-h-72 overflow-y-auto"><table class="w-full text-[11px]"><thead class="bg-slate-100 text-slate-700"><tr><th class="px-2 py-1 w-10">Bil.</th><th class="px-2 py-1 text-left">Name</th><th class="px-2 py-1 w-20">Current Age</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div>' +
      '</div>';
    }

    function computeAutoHierarchyNoGas(gen, parentId, siblingOrder, customNo, noMap) {
      var custom = String(customNo || '').trim();
      if (custom) return custom;
      var ord = Number(siblingOrder) >= 1 ? Math.floor(Number(siblingOrder)) : 1;
      if (gen === '1st Gen') return '1.' + ord;
      var pk = normalizeParentKeyGas(parentId);
      if (pk && pk !== 'founders' && noMap && noMap[pk]) {
        return noMap[pk] + '.' + ord;
      }
      return (gen === '2nd Gen' ? '1.x.' : '1.x.x.') + ord;
    }

    function renderDirektoriBodyGas(isAdminEmbed) {
      if (!isAdminEmbed && !STATE.adminToken && !STATE.dirUnlocked) {
        return '<div class="max-w-md mx-auto bg-white rounded-3xl border p-6 space-y-4 my-6 shadow-sm" style="border-color:var(--t-border)">' +
          '<div class="text-center space-y-1">' +
            '<div class="text-xs font-bold uppercase tracking-wider" style="color:var(--t-primary)">' + tr('Capaian Terhad Keluarga', 'Family Restricted Access') + '</div>' +
            '<h2 class="font-editorial text-2xl font-bold">' + tr('Masukkan PIN Direktori Keluarga', 'Enter Family Directory PIN') + '</h2>' +
            '<p class="text-xs text-slate-500">' + tr('Sila masukkan PIN keselamatan keluarga untuk membuka direktori. Hubungi Admin jika anda memerlukan PIN.', 'Please enter the family security PIN to unlock the directory. Contact Admin if you need the PIN.') + '</p>' +
          '</div>' +
          '<input id="dir-pin-inp" type="password" value="' + esc(STATE.dirPinInput) + '" oninput="STATE.dirPinInput=this.value" onkeydown="if(event.key===\\'Enter\\')doVerifyDirPin()" placeholder="' + tr('Masukkan PIN Keluarga...', 'Enter Family PIN...') + '" class="w-full px-4 py-2.5 rounded-xl border text-sm text-center tracking-widest" style="border-color:var(--t-border)" />' +
          (STATE.dirPinErr ? '<div class="text-xs font-semibold text-center" style="color:var(--t-accent)">' + esc(STATE.dirPinErr) + '</div>' : '') +
          '<button onclick="doVerifyDirPin()" class="w-full py-2.5 rounded-xl text-white text-xs font-semibold cursor-pointer" style="background:var(--t-primary)">' + tr('Buka Direktori Keluarga', 'Unlock Family Directory') + '</button>' +
        '</div>';
      }

      var eff = getEffectiveGasData();
      var q = STATE.dirQuery.toLowerCase();
      var locked = isAdminEmbed ? false : isSectionLockedGas('direktori');
      var thirdGenAddOk = isThirdGenAddEnabledGas();
      var hier = buildGasHierarchyData(eff);
      var allUnitsRaw = (eff.familyUnits || []).slice();
      var unitGenRank = { '1st Gen': 1, '2nd Gen': 2, '3rd Gen': 3 };
      var gSheetUrl = getSetting('googleSheetUrl', '') || (STATE.data && STATE.data.spreadsheetUrl) || '';

      function findUnitMemberMatch(u) {
        var dirName = String((u.AnakKepada === 'wife' ? u.Isteri : u.Suami) || '').trim().toLowerCase();
        return (eff.members || []).filter(function (m) {
          return String(m.ID) === String(u.ID).replace(/^fam-/, '') || (dirName && String(m.Nama || '').trim().toLowerCase() === dirName);
        })[0] || null;
      }
      function getUnitHierNo(u) {
        if (u.NoHierarki) return String(u.NoHierarki);
        var mMatch = findUnitMemberMatch(u);
        if (mMatch && hier.memberNoMap[String(mMatch.ID)]) return hier.memberNoMap[String(mMatch.ID)];
        return computeAutoHierarchyNoGas(u.Generasi || '1st Gen', u.ParentID || 'founders', getUnitOrderGas(u) < 9999 ? getUnitOrderGas(u) : 1, u.NoHierarki || '', hier.memberNoMap);
      }
      var allUnits = allUnitsRaw.sort(function (a, b) {
        var ha = getUnitHierNo(a);
        var hb = getUnitHierNo(b);
        if (ha && hb) {
          var hc = compareHierarchyStringsGas(ha, hb);
          if (hc !== 0) return hc;
        }
        var ga = unitGenRank[a.Generasi] || 9;
        var gb = unitGenRank[b.Generasi] || 9;
        if (ga !== gb) return ga - gb;
        var oa = getUnitOrderGas(a);
        var ob = getUnitOrderGas(b);
        if (oa !== ob) return oa - ob;
        return String(a.NamaKeluarga || '').localeCompare(String(b.NamaKeluarga || ''));
      });

      var locCounts = {};
      (eff.members || []).forEach(function (m) {
        var loc = String(m.Lokasi || 'Tidak Dinyatakan').trim() || 'Tidak Dinyatakan';
        locCounts[loc] = (locCounts[loc] || 0) + 1;
      });
      var locEntries = Object.keys(locCounts).sort(function (a, b) { return locCounts[b] - locCounts[a]; });
      var activeLoc = STATE.dirLocation || '';
      var locMembers = activeLoc ? (eff.members || []).filter(function (m) {
        return (String(m.Lokasi || 'Tidak Dinyatakan').trim() || 'Tidak Dinyatakan') === activeLoc;
      }).sort(function (a, b) {
        var na = hier.memberNoMap[String(a.ID)] || '';
        var nb = hier.memberNoMap[String(b.ID)] || '';
        if (na && nb) {
          var hc = compareHierarchyStringsGas(na, nb);
          if (hc !== 0) return hc;
        }
        return compareMembersOldestFirstGas(a, b);
      }) : [];

      var locationCardHtml = locEntries.length
        ? '<div class="bg-white rounded-2xl border p-4 space-y-3" style="border-color:var(--t-border)">' +
            '<div class="flex flex-wrap items-center justify-between gap-2">' +
              '<div><h3 class="font-editorial text-base font-bold">' + tr('Taburan Lokasi Ahli Keluarga', 'Family Location Distribution') + '</h3>' +
              '<p class="text-[11px] text-slate-500">' + tr('Klik mana-mana daerah/lokasi untuk memaparkan senarai ahli keluarga yang menetap di lokasi tersebut.', 'Click any location to display the list of family members living there.') + '</p></div>' +
              (activeLoc ? '<button type="button" onclick="STATE.dirLocation=\\'\\';render()" class="px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer" style="color:var(--t-accent);border-color:var(--t-border)">' + tr('Papar Semua Lokasi', 'Show All Locations') + '</button>' : '') +
            '</div>' +
            '<div class="flex flex-wrap gap-1.5">' +
              '<button type="button" onclick="STATE.dirLocation=\\'\\';render()" class="px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer" style="background:' + (!activeLoc ? 'var(--t-primary)' : '#F8FAFC') + ';color:' + (!activeLoc ? '#fff' : '#334155') + ';border-color:var(--t-border)">Semua (' + (eff.members || []).length + ')</button>' +
              locEntries.map(function (loc) {
                var on = activeLoc === loc;
                return '<button type="button" onclick="STATE.dirLocation=(STATE.dirLocation===\\'' + esc(loc) + '\\'?\\'\\':\\'' + esc(loc) + '\\');render()" class="px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer" style="background:' + (on ? 'var(--t-primary)' : '#FFFFFF') + ';color:' + (on ? '#fff' : '#334155') + ';border-color:var(--t-border)">' + esc(loc) + ' (' + locCounts[loc] + ')</button>';
              }).join('') +
            '</div>' +
            (activeLoc ? '<div class="p-3 rounded-xl border space-y-2" style="background:var(--t-soft1);border-color:var(--t-border)">' +
              '<div class="text-xs font-bold" style="color:var(--t-primary)">' + tr('Senarai Ahli di Lokasi: ', 'Members in Location: ') + esc(activeLoc) + ' (' + locMembers.length + ')</div>' +
              '<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-60 overflow-y-auto">' +
                locMembers.map(function (lm) {
                  var lno = hier.memberNoMap[String(lm.ID)] ? ('[' + hier.memberNoMap[String(lm.ID)] + '] ') : '';
                  return '<button type="button" onclick="openMemberRosterGas(\\'' + esc(lm.ID) + '\\', \\'' + esc(lm.Nama) + '\\')" class="flex items-center gap-2 p-2 rounded-xl bg-white border text-left hover:shadow-sm cursor-pointer" style="border-color:var(--t-border)">' +
                    avatarHtml(lm.FotoURL, lm.Nama, 'sm') +
                    '<div class="min-w-0 flex-1"><div class="text-xs font-bold truncate">' + esc(lno + lm.Nama) + '</div>' +
                    '<div class="text-[10px] text-slate-500 truncate">' + esc(lm.Generasi) + (lm.Pasangan ? (' &middot; Pasangan: ' + esc(lm.Pasangan)) : '') + '</div></div>' +
                  '</button>';
                }).join('') +
              '</div>' +
            '</div>' : '') +
          '</div>'
        : '';

      function delMemberBtnHtml(mid, keyPrefix) {
        var dk = keyPrefix + '-' + mid;
        if (STATE.confirmDelId === dk) {
          return '<span class="inline-flex items-center gap-1">' +
            '<button onclick="doDeleteMemberDirGas(\\'' + esc(mid) + '\\')" class="px-2 py-0.5 rounded text-white text-[10px] font-bold cursor-pointer" style="background:#BE185D">Sahkan</button>' +
            '<button onclick="STATE.confirmDelId=\\'\\';render()" class="px-1.5 py-0.5 rounded border text-[10px] bg-white cursor-pointer">Batal</button>' +
          '</span>';
        }
        return '<button onclick="STATE.confirmDelId=\\'' + esc(dk) + '\\';render()" class="px-2 py-0.5 rounded border text-[10px] font-semibold cursor-pointer bg-white" style="color:var(--t-accent);border-color:var(--t-border)">Padam</button>';
      }

      var hierRowsFiltered = hier.rows.filter(function (r) {
        if (activeLoc && r.raw) {
          var rLoc = String(r.raw.Lokasi || 'Tidak Dinyatakan').trim() || 'Tidak Dinyatakan';
          if (rLoc !== activeLoc) return false;
        }
        if (!q) return true;
        return (r.no + ' ' + r.name + ' ' + r.spouse + ' ' + r.generation).toLowerCase().indexOf(q) !== -1;
      });

      var hierTableRows = hierRowsFiltered.map(function (r) {
        var gc = getGenColorGas(r.generation);
        var isTemp = Boolean(r.raw && r.raw._isTemporary);
        var noCls = r.level <= 1 ? 'font-bold text-slate-900' : 'text-slate-700';
        var actionCell = r.raw
          ? '<div class="flex items-center justify-center gap-1 flex-wrap">' +
              '<button onclick="openMemberRosterGas(\\'' + esc(r.memberId) + '\\', \\'' + esc(r.name) + '\\')" class="px-2 py-0.5 rounded border text-[10px] font-semibold bg-white cursor-pointer" style="color:var(--t-secondary);border-color:var(--t-border)">' + tr('Keluarga', 'Family') + '</button>' +
              '<button onclick="openGasFlowchartFor(\\'' + esc(r.memberId) + '\\')" class="px-2 py-0.5 rounded border text-[10px] font-semibold bg-white cursor-pointer" style="color:var(--t-primary);border-color:var(--t-border)">Carta</button>' +
              (!locked ? '<button onclick="openEditMember(\\'' + esc(r.memberId) + '\\')" class="px-2 py-0.5 rounded border text-[10px] font-semibold bg-white cursor-pointer" style="color:var(--t-primary);border-color:var(--t-border)">Edit</button>' : '') +
              (!locked ? '<label class="px-2 py-0.5 rounded border text-[10px] font-semibold bg-white cursor-pointer" style="color:var(--t-accent);border-color:var(--t-border)">Foto<input type="file" accept="image/*" class="hidden" onchange="doUploadMemberAvatar(\\'' + esc(r.memberId) + '\\', this)" /></label>' : '') +
              (!locked ? delMemberBtnHtml(r.memberId, 'hier') : '') +
            '</div>'
          : '<button onclick="openMemberRosterGas(\\'founders\\', \\'' + esc(r.name) + '\\')" class="px-2 py-0.5 rounded border text-[10px] font-semibold bg-white cursor-pointer" style="color:var(--t-secondary);border-color:var(--t-border)">' + tr('Pengasas', 'Founders') + '</button>';
        return '<tr class="border-t" style="border-color:#CBD5E1;background:' + gc.rowBg + '">' +
          '<td class="px-2.5 py-1.5 border-r tabular-nums ' + noCls + '" style="border-color:#E2E8F0">' + esc(r.no) + '</td>' +
          '<td class="px-2.5 py-1.5 border-r ' + noCls + '" style="border-color:#E2E8F0">' +
            '<div class="flex items-center gap-1.5 flex-wrap">' + (r.raw ? avatarHtml(r.raw.FotoURL, r.name, 'sm') : '') +
            '<button type="button" onclick="openMemberRosterGas(\\'' + esc(r.memberId) + '\\', \\'' + esc(r.name) + '\\')" class="text-left hover:underline cursor-pointer">' + esc(r.name) + '</button>' +
            '<span class="px-1.5 py-0.5 rounded-full text-[9px] font-bold" style="background:' + gc.badgeBg + ';color:' + gc.badgeText + '">' + esc(r.generation) + '</span>' +
            (isTemp ? '<span class="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[9px] font-bold">Sementara</span>' : '') +
            '</div>' +
          '</td>' +
          '<td class="px-2.5 py-1.5 border-r text-center tabular-nums" style="border-color:#E2E8F0">' + esc(r.birthDate || '-') + '</td>' +
          '<td class="px-2.5 py-1.5 border-r text-center tabular-nums" style="border-color:#E2E8F0">' + esc(r.passedDate || '-') + '</td>' +
          '<td class="px-2.5 py-1.5 border-r" style="border-color:#E2E8F0">' +
            (r.spouse ? '<button type="button" onclick="openMemberRosterGas(\\'' + esc(r.memberId) + '\\', \\'' + esc(r.spouse) + '\\')" class="text-left hover:underline cursor-pointer">' + esc(r.spouse) + '</button>' : '-') +
          '</td>' +
          '<td class="px-2.5 py-1.5 border-r text-center tabular-nums" style="border-color:#E2E8F0">' + esc(r.spouseBirthDate || '-') + '</td>' +
          '<td class="px-2.5 py-1.5 border-r text-center tabular-nums" style="border-color:#E2E8F0">' + esc(r.spousePassedDate || '-') + '</td>' +
          '<td class="px-2 py-1.5 text-center">' + actionCell + '</td>' +
        '</tr>';
      }).join('');

      var totAlive = hier.foundersAlive + hier.genSummary['1st Gen'].alive + hier.genSummary['2nd Gen'].alive + hier.genSummary['3rd Gen'].alive;
      var totDep = hier.foundersDeparted + hier.genSummary['1st Gen'].departed + hier.genSummary['2nd Gen'].departed + hier.genSummary['3rd Gen'].departed;

      var genSummaryTable = '<div class="rounded-2xl border overflow-hidden bg-white shadow-sm max-w-md" style="border-color:var(--t-border)">' +
        '<table class="w-full text-xs"><thead><tr class="text-white" style="background:#1E3A5F"><th class="px-3 py-2 text-left">Gen.</th><th class="px-3 py-2 text-center">Alive</th><th class="px-3 py-2 text-center">Departed</th></tr></thead>' +
        '<tbody>' +
          '<tr class="border-t"><td class="px-3 py-1.5 font-semibold">1st</td><td class="px-3 py-1.5 text-center tabular-nums">' + hier.genSummary['1st Gen'].alive + '</td><td class="px-3 py-1.5 text-center tabular-nums">' + hier.genSummary['1st Gen'].departed + '</td></tr>' +
          '<tr class="border-t"><td class="px-3 py-1.5 font-semibold">2nd</td><td class="px-3 py-1.5 text-center tabular-nums">' + hier.genSummary['2nd Gen'].alive + '</td><td class="px-3 py-1.5 text-center tabular-nums">' + hier.genSummary['2nd Gen'].departed + '</td></tr>' +
          '<tr class="border-t"><td class="px-3 py-1.5 font-semibold">3rd</td><td class="px-3 py-1.5 text-center tabular-nums">' + hier.genSummary['3rd Gen'].alive + '</td><td class="px-3 py-1.5 text-center tabular-nums">' + hier.genSummary['3rd Gen'].departed + '</td></tr>' +
          '<tr class="border-t font-bold text-white" style="background:#1E3A5F"><td class="px-3 py-2">Jumlah (termasuk Pengasas)</td><td class="px-3 py-2 text-center tabular-nums">' + totAlive + '</td><td class="px-3 py-2 text-center tabular-nums">' + totDep + '</td></tr>' +
        '</tbody></table></div>';

      var hierarchyViewHtml = '<div class="space-y-5">' +
        '<div class="rounded-2xl border overflow-hidden bg-white shadow-sm" style="border-color:var(--t-border)">' +
          '<div class="overflow-x-auto"><table class="w-full text-xs border-collapse">' +
            '<thead><tr class="text-white" style="background:#1E3A5F">' +
              '<th class="px-2.5 py-2.5 text-left w-24">No.</th>' +
              '<th class="px-2.5 py-2.5 text-left">Nama</th>' +
              '<th class="px-2.5 py-2.5 text-center">Tarikh Lahir</th>' +
              '<th class="px-2.5 py-2.5 text-center">Tarikh Meninggal</th>' +
              '<th class="px-2.5 py-2.5 text-left">Pasangan</th>' +
              '<th class="px-2.5 py-2.5 text-center">Tarikh Lahir</th>' +
              '<th class="px-2.5 py-2.5 text-center">Tarikh Meninggal</th>' +
              '<th class="px-2.5 py-2.5 text-center w-36">Tindakan</th>' +
            '</tr></thead>' +
            '<tbody>' + (hierTableRows || '<tr><td colspan="8" class="px-4 py-6 text-center text-slate-400">Tiada rekod ahli keluarga lagi.</td></tr>') + '</tbody>' +
          '</table></div>' +
        '</div>' +
        genSummaryTable +
        '<div class="grid grid-cols-1 lg:grid-cols-3 gap-4">' +
          renderAgeBoxGas('1st Generation', '#1E3A5F', hier.firstGenList) +
          renderAgeBoxGas('2nd Generation', '#166534', hier.secondGenList) +
          renderAgeBoxGas('3rd Generation', '#6B21A8', hier.thirdGenList) +
        '</div>' +
      '</div>';

      var totalSlots = 0, totalUploaded = 0, doneCount = 0, partCount = 0, zeroCount = 0;
      var genSum = {
        '1st Gen': { count: 0, done: 0, uploaded: 0, slots: 0 },
        '2nd Gen': { count: 0, done: 0, uploaded: 0, slots: 0 },
        '3rd Gen': { count: 0, done: 0, uploaded: 0, slots: 0 }
      };

      var unitProgressList = allUnits.map(function (u) {
        var p = calcUnitProgress(u);
        totalSlots += p.total;
        totalUploaded += p.uploaded;
        if (p.pct === 100) doneCount++;
        else if (p.pct > 0) partCount++;
        else zeroCount++;
        var g = genSum[u.Generasi] ? u.Generasi : '1st Gen';
        genSum[g].count++;
        if (p.pct === 100) genSum[g].done++;
        genSum[g].uploaded += p.uploaded;
        genSum[g].slots += p.total;
        return { unit: u, prog: p };
      });
      var overallPct = totalSlots > 0 ? Math.round((totalUploaded / totalSlots) * 100) : 0;

      var genSummaryHtml = ['1st Gen', '2nd Gen', '3rd Gen'].map(function (gk) {
        var gs = genSum[gk];
        var gPct = gs.slots > 0 ? Math.round((gs.uploaded / gs.slots) * 100) : 0;
        var bg = gk === '1st Gen' ? 'var(--t-soft1)' : (gk === '2nd Gen' ? 'var(--t-soft2)' : 'var(--t-soft3)');
        var col = gk === '1st Gen' ? 'var(--t-primary)' : (gk === '2nd Gen' ? 'var(--t-secondary)' : 'var(--t-accent)');
        return '<div class="p-3 rounded-2xl border" style="background:' + bg + ';border-color:var(--t-border)">' +
          '<div class="flex justify-between text-xs font-bold" style="color:' + col + '"><span>Keluarga ' + gk + ' (' + gs.count + ')</span><span>' + gPct + '%</span></div>' +
          '<div class="text-[11px] text-slate-600 mt-0.5">' + gs.done + '/' + gs.count + ' siap 100% &middot; ' + gs.uploaded + '/' + gs.slots + ' foto</div>' +
          '<div class="mt-1.5 h-1.5 rounded-full bg-white overflow-hidden"><div class="h-full rounded-full" style="width:' + gPct + '%;background:' + col + '"></div></div>' +
        '</div>';
      }).join('');

      var progressPills = unitProgressList.map(function (it) {
        var u = it.unit, p = it.prog;
        return '<button onclick="openFamilyRoster(\\'' + esc(u.ID) + '\\')" class="p-2.5 rounded-xl border text-left cursor-pointer space-y-1 bg-[#F9FCFE]" style="border-color:var(--t-border)">' +
          '<div class="flex justify-between items-center gap-2"><span class="text-xs font-bold truncate hover:underline">' + esc(u.NamaKeluarga) + '</span>' +
          '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0" style="background:' + (p.pct===100?'var(--t-soft2)':'var(--t-soft3)') + ';color:' + (p.pct===100?'var(--t-secondary)':'var(--t-accent)') + '">' + p.pct + '%</span></div>' +
          '<div class="text-[10px] text-slate-500">' + esc(u.Generasi) + ' &middot; ' + p.uploaded + '/' + p.total + ' foto</div>' +
          '<div class="h-1.5 rounded-full bg-white overflow-hidden"><div class="h-full rounded-full" style="width:' + p.pct + '%;background:' + (p.pct===100?'var(--t-secondary)':'var(--t-primary)') + '"></div></div>' +
        '</button>';
      }).join('');

      var summaryCard = '<div class="bg-white rounded-3xl border p-5 space-y-4" style="border-color:var(--t-border)">' +
        '<div class="flex flex-wrap justify-between items-center gap-3">' +
          '<div><h3 class="font-editorial text-xl font-bold">Rumusan Perkembangan Muat Naik Gambar Keluarga (' + overallPct + '%)</h3>' +
          '<p class="text-xs text-slate-500">Kemajuan gambar keluarga besar (Gen 1, 2 &amp; 3) serta gambar profil setiap ahli.</p></div>' +
          '<div class="flex gap-2 text-center text-xs">' +
            '<div class="px-3 py-1.5 rounded-xl border" style="background:var(--t-soft2);border-color:var(--t-border)">Siap 100%: <strong>' + doneCount + '</strong></div>' +
            '<div class="px-3 py-1.5 rounded-xl border" style="background:var(--t-soft1);border-color:var(--t-border)">Proses: <strong>' + partCount + '</strong></div>' +
            '<div class="px-3 py-1.5 rounded-xl border" style="background:var(--t-soft3);border-color:var(--t-border)">Belum: <strong>' + zeroCount + '</strong></div>' +
          '</div>' +
        '</div>' +
        '<div class="h-2.5 rounded-full overflow-hidden border" style="background:var(--t-soft1);border-color:var(--t-border)"><div class="h-full rounded-full" style="width:' + overallPct + '%;background:linear-gradient(90deg,var(--t-primary),var(--t-secondary),var(--t-accent))"></div></div>' +
        '<div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">' + genSummaryHtml + '</div>' +
        '<div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t">' +
          '<span class="text-xs font-bold">Peratusan Setiap Keluarga</span>' +
          '<div class="flex gap-1 text-[11px] font-semibold">' +
            '<button onclick="STATE.dirProgFilter=\\'Semua\\';render()" class="px-2.5 py-1 rounded-lg cursor-pointer" style="background:' + (STATE.dirProgFilter==='Semua'?'var(--t-primary)':'var(--t-soft1)') + ';color:' + (STATE.dirProgFilter==='Semua'?'#fff':'#334155') + '">Semua (' + allUnits.length + ')</button>' +
            '<button onclick="STATE.dirProgFilter=\\'Siap\\';render()" class="px-2.5 py-1 rounded-lg cursor-pointer" style="background:' + (STATE.dirProgFilter==='Siap'?'var(--t-secondary)':'var(--t-soft2)') + ';color:' + (STATE.dirProgFilter==='Siap'?'#fff':'#334155') + '">Siap 100% (' + doneCount + ')</button>' +
            '<button onclick="STATE.dirProgFilter=\\'Belum\\';render()" class="px-2.5 py-1 rounded-lg cursor-pointer" style="background:' + (STATE.dirProgFilter==='Belum'?'var(--t-accent)':'var(--t-soft3)') + ';color:' + (STATE.dirProgFilter==='Belum'?'#fff':'#334155') + '">Belum Siap (' + (partCount + zeroCount) + ')</button>' +
          '</div>' +
        '</div>' +
        '<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-48 overflow-y-auto">' + progressPills + '</div>' +
      '</div>';

      var units = allUnits.filter(function (u) {
        var p = calcUnitProgress(u);
        if (STATE.dirProgFilter === 'Siap' && p.pct !== 100) return false;
        if (STATE.dirProgFilter === 'Belum' && p.pct === 100) return false;
        if (activeLoc && (String(u.Lokasi || 'Tidak Dinyatakan').trim() || 'Tidak Dinyatakan') !== activeLoc) return false;
        if (!q) return true;
        return (u.NamaKeluarga + ' ' + u.Suami + ' ' + u.Isteri + ' ' + u.Lokasi + ' ' + (u.AnakJSON || '')).toLowerCase().indexOf(q) !== -1;
      });
      var unitCards = units.map(function (u) {
        var prog = calcUnitProgress(u);
        var children = prog.children;
        var unitNo = getUnitHierNo(u);
        var matchedHead = findUnitMemberMatch(u);
        var focusMid = matchedHead ? String(matchedHead.ID) : 'ALL';
        var childHtml = children.map(function (c) {
          var is3rd = c.generation === '3rd Gen';
          var canAddChildFam = !locked && (!is3rd || thirdGenAddOk);
          return '<div class="flex justify-between items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs" style="background:var(--t-soft1);border-color:var(--t-border)">' +
            '<div class="flex items-center gap-2 min-w-0">' + avatarHtml(c.photoUrl, c.name, 'sm') +
            '<button type="button" onclick="openMemberRosterGas(\\'' + esc(c.id) + '\\', \\'' + esc(c.name) + '\\')" class="truncate text-left hover:underline cursor-pointer"><strong>' + esc(c.name) + '</strong> &middot; ' + esc(c.generation) + ' &middot; ' + esc(c.birthDate) + (c.passedDate ? (' &middot; Pergi ' + esc(c.passedDate)) : '') + '</button></div>' +
            '<div class="flex items-center gap-2 shrink-0">' +
              (canAddChildFam ? '<button onclick="openMemberFamily(\\'' + esc(c.id) + '\\',\\'' + esc(u.ID) + '\\')" class="px-2 py-0.5 rounded bg-white border text-[10px] font-semibold cursor-pointer" style="color:var(--t-primary);border-color:var(--t-border)">+ Pasangan &amp; Anak</button>' : '') +
              (!locked ? '<button onclick="doDeleteChildFromUnit(\\'' + esc(u.ID) + '\\',\\'' + esc(c.id) + '\\')" class="text-[11px] font-semibold cursor-pointer" style="color:var(--t-accent)">Padam</button>' : '') +
            '</div>' +
          '</div>';
        }).join('');
        return '<div class="bg-white rounded-3xl overflow-hidden border space-y-0" style="border-color:var(--t-border)">' +
          '<div class="relative h-40 border-b flex items-center justify-center overflow-hidden" style="background:var(--t-soft1);border-color:var(--t-border)">' +
            (u.FotoKeluarga
              ? '<img src="' + esc(u.FotoKeluarga) + '" onclick="openZoomGas(\\'' + esc(u.FotoKeluarga) + '\\', \\'' + esc(u.NamaKeluarga) + '\\')" class="w-full h-full object-cover cursor-zoom-in" />'
              : (!locked ? '<button onclick="openEditFamily(\\'' + esc(u.ID) + '\\')" class="px-3 py-1.5 rounded-xl bg-white border text-xs font-semibold cursor-pointer" style="border-color:var(--t-border);color:var(--t-primary)">Upload Gambar Keluarga (' + esc(u.Generasi) + ')</button>' : '<span class="text-xs text-slate-400">Tiada foto</span>')) +
            '<div class="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-lg bg-white/90 text-[11px] font-bold border" style="color:var(--t-primary);border-color:var(--t-border)">' + (unitNo ? ('No. ' + esc(unitNo) + ' &middot; ') : '') + esc(u.Generasi) + '</div>' +
            '<div class="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-lg bg-white/95 text-[11px] font-bold border" style="color:' + (prog.pct===100?'var(--t-secondary)':'var(--t-accent)') + ';border-color:var(--t-border)">' + prog.pct + '% Foto (' + prog.uploaded + '/' + prog.total + ')</div>' +
          '</div>' +
          '<div class="p-5 space-y-3">' +
            '<div class="flex justify-between items-start gap-2">' +
              '<div><div class="text-[11px] font-semibold" style="color:var(--t-primary)">' + esc(u.Cabang) + ' &middot; ' + esc(u.Lokasi) + '</div>' +
              '<h3 onclick="openFamilyRoster(\\'' + esc(u.ID) + '\\')" class="font-editorial text-lg font-bold cursor-pointer hover:underline" style="color:#0F172A">' + esc(u.NamaKeluarga) + ' <span class="text-[10px] font-sans font-semibold ml-1" style="color:var(--t-primary)">(' + tr('Lihat Ahli', 'View Members') + ')</span></h3></div>' +
              '<div class="flex flex-wrap gap-1">' +
                '<button onclick="openFamilyRoster(\\'' + esc(u.ID) + '\\')" class="px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer" style="background:var(--t-soft2);color:var(--t-secondary)">' + tr('Ahli', 'Members') + '</button>' +
                '<button onclick="openGasFlowchartFor(\\'' + esc(focusMid) + '\\')" class="px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer bg-white" style="border-color:var(--t-border);color:var(--t-primary)">Carta Alir</button>' +
                (!locked ? '<button onclick="openEditFamily(\\'' + esc(u.ID) + '\\')" class="px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer" style="background:var(--t-soft1);color:var(--t-primary)">Update</button><button onclick="doDeleteFamilyUnit(\\'' + esc(u.ID) + '\\')" class="px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer" style="background:var(--t-soft3);color:var(--t-accent)">Delete</button>' : '') +
              '</div>' +
            '</div>' +
            '<div class="grid grid-cols-2 gap-2 p-3 rounded-xl border text-xs" style="background:var(--t-soft3);border-color:var(--t-border)">' +
              '<div class="flex items-center gap-2 min-w-0">' + avatarHtml(u.FotoSuami, u.Suami, 'md') + '<div class="min-w-0"><span class="text-[10px] text-slate-500 block">Suami</span><button type="button" onclick="openMemberRosterGas(\\'' + esc(String(u.ID).replace(/^fam-/, '')) + '\\', \\'' + esc(u.Suami) + '\\')" class="font-bold truncate block text-left hover:underline cursor-pointer">' + esc(u.Suami) + '</button></div></div>' +
              '<div class="flex items-center gap-2 min-w-0">' + avatarHtml(u.FotoIsteri, u.Isteri, 'md') + '<div class="min-w-0"><span class="text-[10px] text-slate-500 block">Isteri</span><button type="button" onclick="openMemberRosterGas(\\'' + esc(String(u.ID).replace(/^fam-/, '')) + '\\', \\'' + esc(u.Isteri) + '\\')" class="font-bold truncate block text-left hover:underline cursor-pointer">' + esc(u.Isteri) + '</button></div></div>' +
            '</div>' +
            '<div class="space-y-1.5">' +
              '<div class="flex justify-between items-center"><span class="text-xs font-bold">Anak-Anak (' + children.length + ')</span>' +
              (!locked ? '<button onclick="STATE.addChildUnitId=\\'' + esc(u.ID) + '\\';STATE.addChildPhoto=\\'\\';render()" class="px-2.5 py-1 rounded-lg text-white text-[11px] font-semibold cursor-pointer" style="background:var(--t-secondary)">+ Add Ahli Keluarga</button>' : '') + '</div>' +
              (childHtml || '<div class="text-xs text-slate-400">Belum ada anak didaftarkan.</div>') +
            '</div>' +
            (STATE.addChildUnitId === u.ID && !locked
              ? '<div class="p-3 rounded-xl border space-y-2" style="background:var(--t-soft2);border-color:var(--t-border)">' +
                  '<div class="text-xs font-bold">Tambah Ahli ke ' + esc(u.NamaKeluarga) + '</div>' +
                  '<div class="flex items-center gap-2">' + avatarHtml(STATE.addChildPhoto, 'Ahli', 'md') +
                    '<input type="file" accept="image/*" onchange="compressGasFile(this, 900, 0.92, function(u){STATE.addChildPhoto=u;render();})" class="text-[11px]" />' +
                  '</div>' +
                  '<div class="grid grid-cols-1 sm:grid-cols-3 gap-2">' +
                    '<input id="ac-name" placeholder="Nama anak / ahli" class="px-2.5 py-1.5 rounded-lg border text-xs bg-white" />' +
                    '<select id="ac-gen" class="px-2.5 py-1.5 rounded-lg border text-xs bg-white"><option>2nd Gen</option><option>3rd Gen</option><option>1st Gen</option></select>' +
                    datePickerHtml('ac-dob-iso', tr('Tarikh Lahir', 'Birth Date'), '', 'document.getElementById(\\'ac-dob\\').value=fromIsoDateGas(this.value)') +
                    '<input id="ac-dob" type="hidden" value="" />' +
                  '</div>' +
                  '<div class="flex gap-2">' +
                    '<button onclick="doAddChildToUnit(\\'' + esc(u.ID) + '\\')" class="px-3 py-1.5 rounded-lg text-white text-xs font-semibold cursor-pointer" style="background:var(--t-secondary)">Simpan Ahli</button>' +
                    '<button onclick="STATE.addChildUnitId=null;render()" class="px-3 py-1.5 rounded-lg border text-xs bg-white cursor-pointer">' + tr('Tutup', 'Close') + '</button>' +
                  '</div>' +
                '</div>'
              : '') +
          '</div>' +
        '</div>';
      }).join('');

      var list = eff.members.slice().sort(function (a, b) {
        if (STATE.dirSort === 'oldest') return compareMembersOldestFirstGas(a, b);
        var na = hier.memberNoMap[String(a.ID)] || '';
        var nb = hier.memberNoMap[String(b.ID)] || '';
        if (na && nb) {
          var c = compareHierarchyStringsGas(na, nb);
          if (c !== 0) return c;
        }
        return compareMembersOldestFirstGas(a, b);
      }).filter(function (m) {
        if (activeLoc && (String(m.Lokasi || 'Tidak Dinyatakan').trim() || 'Tidak Dinyatakan') !== activeLoc) return false;
        var no = hier.memberNoMap[String(m.ID)] || '';
        return !q || (no + ' ' + m.Nama + ' ' + m.Pasangan + ' ' + m.Lokasi + ' ' + m.Cabang).toLowerCase().indexOf(q) !== -1;
      });
      var rows = list.map(function (m) {
        var is3rd = m.Generasi === '3rd Gen';
        var canAddFam = !locked && (!is3rd || thirdGenAddOk);
        var noStr = hier.memberNoMap[String(m.ID)] ? ('[' + hier.memberNoMap[String(m.ID)] + '] ') : '';
        var mStat = getMaritalStatusGas(m);
        var isTemp = Boolean(m._isTemporary);
        var gc = getGenColorGas(m.Generasi);
        var mAge = calcAgeGas(m['Tarikh Lahir'], m['Tarikh Pergi']);
        var isLiving = String(m.Status || '').toLowerCase().indexOf('pergi') === -1 && !String(m['Tarikh Pergi'] || '').trim();
        var phone = String(m.Telefon || '').replace(/[^0-9]/g, '');
        var waMsg = encodeURIComponent('Selamat Hari Jadi ' + m.Nama + '! Semoga dipanjangkan umur dan sentiasa dalam rahmat Tuhan.');
        return '<div class="rounded-2xl p-4 border flex flex-wrap items-center justify-between gap-2" style="background:' + gc.bg + ';border-color:' + gc.border + '">' +
          '<div class="flex items-center gap-3 min-w-0">' + avatarHtml(m.FotoURL, m.Nama, 'lg') +
          '<div class="min-w-0"><button type="button" onclick="openMemberRosterGas(\\'' + esc(m.ID) + '\\', \\'' + esc(m.Nama) + '\\')" class="font-semibold text-sm truncate text-left hover:underline cursor-pointer block max-w-full">' + esc(noStr + m.Nama) + (mAge !== '-' ? (' (' + mAge + ' thn)') : '') + '</button>' +
          '<span class="inline-block px-1.5 py-0.5 rounded text-[9px] font-bold mr-1" style="background:' + gc.badgeBg + ';color:' + gc.badgeText + '">' + esc(m.Generasi) + '</span>' +
          '<span class="inline-block px-1.5 py-0.5 rounded bg-white text-[9px] font-bold" style="color:' + (mStat==='Berkahwin'?'var(--t-primary)':'#64748B') + '">' + esc(mStat) + '</span>' +
          (isTemp ? ' <span class="inline-block px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold">Sementara</span>' : '') +
          (m.Pasangan ? '<button type="button" onclick="openMemberRosterGas(\\'' + esc(m.ID) + '\\', \\'' + esc(m.Pasangan) + '\\')" class="block text-[11px] hover:underline cursor-pointer" style="color:var(--t-accent)">Pasangan: ' + esc(m.Pasangan) + '</button>' : '') +
          '<div class="text-xs text-slate-500">' + esc(m.Cabang) + ' &middot; ' + esc(m.Lokasi) + '</div></div></div>' +
          '<div class="flex items-center gap-1.5 shrink-0 flex-wrap">' +
            '<button type="button" onclick="openMemberRosterGas(\\'' + esc(m.ID) + '\\', \\'' + esc(m.Nama) + '\\')" class="px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer bg-white" style="color:var(--t-secondary);border-color:var(--t-border)">Keluarga</button>' +
            '<button type="button" onclick="openGasFlowchartFor(\\'' + esc(m.ID) + '\\')" class="px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer bg-white" style="color:var(--t-primary);border-color:var(--t-border)">Carta</button>' +
            (isLiving ? '<a href="' + (phone ? ('https://wa.me/' + phone + '?text=' + waMsg) : ('https://wa.me/?text=' + waMsg)) + '" target="_blank" class="px-2.5 py-1.5 rounded-lg text-white text-[11px] font-semibold" style="background:var(--t-secondary)">WA</a>' : '') +
            (!locked ? '<button onclick="openEditMember(\\'' + esc(m.ID) + '\\')" class="px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer bg-white" style="border-color:var(--t-border)">Edit</button>' +
            (canAddFam ? '<button onclick="openMemberFamily(\\'' + esc(m.ID) + '\\')" class="px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer bg-white" style="color:var(--t-primary);border-color:var(--t-border)">+ Pasangan &amp; Anak</button>' : '') +
            '<label class="px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer bg-white" style="color:var(--t-accent);border-color:var(--t-border)">Upload Foto<input type="file" accept="image/*" class="hidden" onchange="doUploadMemberAvatar(\\'' + esc(m.ID) + '\\', this)" /></label>' +
            delMemberBtnHtml(m.ID, 'mem') : '') +
          '</div>' +
        '</div>';
      }).join('');

      var fDraft = STATE.editFamilyDraft || {};
      var fGen = fDraft.Generasi || '1st Gen';
      var famParentOpts = getGasParentFamilyChoices(eff, hier.memberNoMap);
      var famHierPreview = computeAutoHierarchyNoGas(fGen, fDraft.ParentID || 'founders', fDraft.Urutan || '1', fDraft.NoHierarki || '', hier.memberNoMap);
      var founderTitleBrief = getPortalTitle();
      var directChildBlock = fGen === '1st Gen'
        ? '<div class="p-3 rounded-xl border space-y-1.5" style="background:var(--t-soft2);border-color:var(--t-border)">' +
            '<label class="block text-[11px] font-bold">' + tr('Penentuan Anak Kepada Ketua Keluarga (' + founderTitleBrief + ')', 'Direct Child of Head of Family (' + founderTitleBrief + ')') + '</label>' +
            '<select id="fu-direct-role" onchange="STATE.editFamilyDraft.AnakKepada=this.value" class="w-full px-3 py-1.5 rounded-xl border text-xs bg-white">' +
              '<option value="husband"' + (fDraft.AnakKepada!=='wife'?' selected':'') + '>' + tr('Suami adalah anak kepada Ketua Keluarga', 'Husband is child of Head of Family') + '</option>' +
              '<option value="wife"' + (fDraft.AnakKepada==='wife'?' selected':'') + '>' + tr('Isteri adalah anak kepada Ketua Keluarga', 'Wife is child of Head of Family') + '</option>' +
            '</select>' +
          '</div>'
        : '<div class="p-3 rounded-xl border space-y-1.5" style="background:var(--t-soft2);border-color:var(--t-border)">' +
            '<label class="block text-[11px] font-bold">' + tr('Ibu Bapa / Induk Hierarki (Untuk Gen 2 / Gen 3)', 'Parent / Ancestor Branch (For Gen 2 / Gen 3)') + '</label>' +
            '<select id="fu-parent" onchange="STATE.editFamilyDraft.ParentID=this.value;render()" class="w-full px-3 py-1.5 rounded-xl border text-xs bg-white">' +
              '<option value="founders">' + tr('-- Pilih Keluarga Induk --', '-- Select Parent Branch --') + '</option>' +
              famParentOpts.map(function (po) {
                return '<option value="' + esc(po.id) + '"' + (String(fDraft.ParentID || '') === String(po.id) ? ' selected' : '') + '>' + esc(po.label) + '</option>';
              }).join('') +
            '</select>' +
          '</div>';

      var famFormModal = STATE.editFamilyId !== null && !locked
        ? '<div class="bg-white rounded-3xl border-2 p-5 space-y-3" style="border-color:var(--t-primary)">' +
            '<div class="flex flex-wrap justify-between items-center gap-2"><div class="flex flex-wrap items-center gap-2"><h3 class="font-editorial text-lg font-bold">' + (STATE.editFamilyId === 'NEW' ? tr('Add Keluarga Besar (Generasi 1, 2 atau 3)', 'Add Extended Family (Gen 1, 2 or 3)') : tr('Update Butiran &amp; Gambar Keluarga Besar', 'Update Extended Family Details &amp; Photos')) + '</h3>' +
            '<span class="px-2.5 py-0.5 rounded-full text-xs font-bold border" style="background:var(--t-soft1);color:var(--t-primary);border-color:var(--t-border)">No. Hierarki Auto: ' + esc(famHierPreview) + '</span></div>' +
            '<button onclick="STATE.editFamilyId=null;render()" class="px-3 py-1 rounded-full border text-xs font-semibold cursor-pointer">' + tr('Tutup', 'Close') + '</button></div>' +
            '<div class="p-3 rounded-xl border space-y-2" style="background:var(--t-soft2);border-color:var(--t-border)">' +
              '<div class="flex justify-between items-center"><span class="text-xs font-bold">Gambar Keluarga Besar (HD)</span>' +
              '<input type="file" accept="image/*" onchange="compressGasFile(this, 1400, 0.92, function(u){STATE.editFamilyDraft.FotoKeluarga=u;render();})" class="text-[11px]" /></div>' +
              (fDraft.FotoKeluarga ? '<img src="' + esc(fDraft.FotoKeluarga) + '" onclick="openZoomGas(\\'' + esc(fDraft.FotoKeluarga) + '\\', \\'Foto Keluarga Besar\\')" class="w-full h-32 object-cover rounded-xl cursor-zoom-in" />' : '') +
              '<input id="fu-famphoto" value="' + esc(fDraft.FotoKeluarga || '') + '" placeholder="URL Gambar Keluarga Besar (pilihan)" class="w-full px-3 py-1.5 rounded-lg border text-xs bg-white" />' +
            '</div>' +
            '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">' +
              '<div class="p-3 rounded-xl border space-y-2" style="background:var(--t-soft1);border-color:var(--t-border)">' +
                '<div class="flex items-center justify-between gap-2">' + avatarHtml(fDraft.FotoSuami, 'Suami', 'sm') + '<span class="text-[11px] font-bold flex-1">' + tr('Suami', 'Husband') + '</span><input type="file" accept="image/*" onchange="compressGasFile(this, 900, 0.92, function(u){STATE.editFamilyDraft.FotoSuami=u;render();})" class="text-[10px] max-w-[140px]" /></div>' +
                '<input id="fu-hus" list="gas-member-names" value="' + esc(fDraft.Suami || '') + '" oninput="STATE.editFamilyDraft.Suami=this.value" placeholder="Nama Suami" class="w-full px-2.5 py-1.5 rounded-lg border text-xs bg-white" />' +
                datePickerHtml('', tr('Tarikh Lahir Suami', 'Husband Birth Date'), fDraft.TarikhLahirSuami || '', 'STATE.editFamilyDraft.TarikhLahirSuami=fromIsoDateGas(this.value);render()') +
                datePickerHtml('', tr('Tarikh Meninggal Suami (jika ada)', 'Husband Date of Passing (if any)'), fDraft.TarikhPergiSuami || '', 'STATE.editFamilyDraft.TarikhPergiSuami=fromIsoDateGas(this.value);render()') +
                '<input id="fu-husphoto" value="' + esc(fDraft.FotoSuami || '') + '" placeholder="URL Foto Suami" class="w-full px-2.5 py-1 rounded-lg border text-[11px] bg-white" />' +
              '</div>' +
              '<div class="p-3 rounded-xl border space-y-2" style="background:var(--t-soft3);border-color:var(--t-border)">' +
                '<div class="flex items-center justify-between gap-2">' + avatarHtml(fDraft.FotoIsteri, 'Isteri', 'sm') + '<span class="text-[11px] font-bold flex-1">' + tr('Isteri', 'Wife') + '</span><input type="file" accept="image/*" onchange="compressGasFile(this, 900, 0.92, function(u){STATE.editFamilyDraft.FotoIsteri=u;render();})" class="text-[10px] max-w-[140px]" /></div>' +
                '<input id="fu-wife" list="gas-member-names" value="' + esc(fDraft.Isteri || '') + '" oninput="STATE.editFamilyDraft.Isteri=this.value" placeholder="Nama Isteri" class="w-full px-2.5 py-1.5 rounded-lg border text-xs bg-white" />' +
                datePickerHtml('', tr('Tarikh Lahir Isteri', 'Wife Birth Date'), fDraft.TarikhLahirIsteri || '', 'STATE.editFamilyDraft.TarikhLahirIsteri=fromIsoDateGas(this.value);render()') +
                datePickerHtml('', tr('Tarikh Meninggal Isteri (jika ada)', 'Wife Date of Passing (if any)'), fDraft.TarikhPergiIsteri || '', 'STATE.editFamilyDraft.TarikhPergiIsteri=fromIsoDateGas(this.value);render()') +
                '<input id="fu-wifephoto" value="' + esc(fDraft.FotoIsteri || '') + '" placeholder="URL Foto Isteri" class="w-full px-2.5 py-1 rounded-lg border text-[11px] bg-white" />' +
              '</div>' +
            '</div>' +
            '<div class="grid grid-cols-1 sm:grid-cols-4 gap-2">' +
              '<div><label class="block text-[10px] font-bold mb-0.5">Nama Keluarga</label><input id="fu-name" value="' + esc(fDraft.NamaKeluarga || '') + '" oninput="STATE.editFamilyDraft.NamaKeluarga=this.value" placeholder="Nama Keluarga" class="w-full px-3 py-2 rounded-xl border text-xs" /></div>' +
              '<div><label class="block text-[10px] font-bold mb-0.5">Generasi</label><select id="fu-gen" onchange="STATE.editFamilyDraft.Generasi=this.value;render()" class="w-full px-3 py-2 rounded-xl border text-xs bg-white"><option' + (fGen==='1st Gen'?' selected':'') + '>1st Gen</option><option' + (fGen==='2nd Gen'?' selected':'') + '>2nd Gen</option><option' + (fGen==='3rd Gen'?' selected':'') + '>3rd Gen</option></select></div>' +
              '<div><label class="block text-[10px] font-bold mb-0.5">Anak ke- (1–15)</label>' + anakKeSelectHtml('fu-order', fDraft.Urutan || '', 'STATE.editFamilyDraft.Urutan=this.value;if(this.value)STATE.editFamilyDraft.Cabang=\\'Anak ke-\\'+this.value;render();', true) + '</div>' +
              '<div><label class="block text-[10px] font-bold mb-0.5">No. Hierarki Tersuai</label><input id="fu-custom-no" value="' + esc(fDraft.NoHierarki || '') + '" oninput="STATE.editFamilyDraft.NoHierarki=this.value;render()" placeholder="Auto: ' + esc(famHierPreview) + '" class="w-full px-3 py-2 rounded-xl border text-xs" /></div>' +
              '<div><label class="block text-[10px] font-bold mb-0.5">Lokasi</label><input id="fu-loc" value="' + esc(fDraft.Lokasi || 'Kota Kinabalu') + '" placeholder="Lokasi" class="w-full px-3 py-2 rounded-xl border text-xs" /></div>' +
              '<div><label class="block text-[10px] font-bold mb-0.5">Cabang</label><input id="fu-branch" value="' + esc(fDraft.Cabang || 'Anak ke-1') + '" placeholder="Cabang" class="w-full px-3 py-2 rounded-xl border text-xs" /></div>' +
              '<div class="sm:col-span-2"><label class="block text-[10px] font-bold mb-0.5">No. Telefon</label><input id="fu-phone" value="' + esc(fDraft.Telefon || '') + '" placeholder="No. Telefon" class="w-full px-3 py-2 rounded-xl border text-xs" /></div>' +
            '</div>' +
            directChildBlock +
            '<div class="p-3 rounded-xl border space-y-2" style="background:var(--t-soft1);border-color:var(--t-border)">' +
              '<div class="flex justify-between items-center"><span class="text-xs font-bold">Senarai Anak-Anak &amp; Foto Profil</span>' +
              '<button onclick="addDraftChildRow()" class="px-2.5 py-1 rounded-lg text-white text-xs font-semibold cursor-pointer" style="background:var(--t-secondary)">+ Tambah Anak</button></div>' +
              STATE.editFamilyChildren.map(function (ch, idx) {
                var chNo = famHierPreview + '.' + (ch.siblingOrder || (idx + 1));
                return '<div class="p-2 rounded-lg bg-white border space-y-1.5" style="border-color:var(--t-border)">' +
                  '<div class="grid grid-cols-12 gap-1.5 items-center">' +
                    '<div class="col-span-2 flex items-center gap-1">' + avatarHtml(ch.photoUrl, ch.name || ('#' + (idx+1)), 'sm') + '<label class="px-1.5 py-0.5 rounded bg-slate-100 border text-[10px] cursor-pointer">Foto<input type="file" accept="image/*" class="hidden" onchange="compressGasFile(this, 900, 0.92, function(u){STATE.editFamilyChildren[' + idx + '].photoUrl=u;render();})" /></label></div>' +
                    '<div class="col-span-4 flex items-center gap-1"><span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 shrink-0">' + esc(chNo) + '</span><input value="' + esc(ch.name) + '" onchange="STATE.editFamilyChildren[' + idx + '].name=this.value" placeholder="Nama Anak" class="w-full px-2 py-1 rounded border text-xs bg-white" /></div>' +
                    '<div class="col-span-3">' + anakKeSelectHtml('', ch.siblingOrder || String(idx + 1), 'STATE.editFamilyChildren[' + idx + '].siblingOrder=this.value;render()', false) + '</div>' +
                    '<select onchange="STATE.editFamilyChildren[' + idx + '].generation=this.value" class="col-span-2 px-1 py-1 rounded border text-xs bg-white"><option' + (ch.generation==='2nd Gen'?' selected':'') + '>2nd Gen</option><option' + (ch.generation==='3rd Gen'?' selected':'') + '>3rd Gen</option></select>' +
                    '<button onclick="STATE.editFamilyChildren.splice(' + idx + ',1);render()" class="col-span-1 text-xs font-bold cursor-pointer" style="color:var(--t-accent)">X</button>' +
                  '</div>' +
                  '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">' +
                    datePickerHtml('', tr('Tarikh Lahir Anak', 'Child Birth Date'), ch.birthDate || '', 'STATE.editFamilyChildren[' + idx + '].birthDate=fromIsoDateGas(this.value);render()') +
                    datePickerHtml('', tr('Tarikh Meninggal Anak (jika ada)', 'Child Date of Passing (if any)'), ch.passedDate || '', 'STATE.editFamilyChildren[' + idx + '].passedDate=fromIsoDateGas(this.value);render()') +
                  '</div>' +
                '</div>';
              }).join('') +
            '</div>' +
            '<div class="flex justify-end gap-2"><button onclick="STATE.editFamilyId=null;render()" class="px-4 py-2 rounded-xl border text-xs cursor-pointer">' + tr('Tutup', 'Close') + '</button><button onclick="doSaveFamilyUnit()" class="px-4 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer" style="background:var(--t-primary)">Simpan Butiran &amp; Gambar</button></div>' +
          '</div>'
        : '';

      var familiesViewHtml = '<div class="space-y-5">' +
        summaryCard +
        famFormModal +
        '<div class="grid grid-cols-1 lg:grid-cols-2 gap-4">' + (unitCards || '<div class="text-xs text-slate-400">Belum ada keluarga besar.</div>') + '</div>' +
        '<div class="flex flex-wrap items-center justify-between gap-2 pt-2">' +
          '<h3 class="font-editorial text-xl font-bold">Senarai Semua Ahli Individu &amp; Foto Profil</h3>' +
          '<div class="inline-flex rounded-xl border bg-white p-0.5 text-xs" style="border-color:var(--t-border)">' +
            '<button onclick="STATE.dirSort=\\'hierarchy\\';render()" class="px-3 py-1 rounded-lg font-semibold cursor-pointer" style="background:' + (STATE.dirSort!=='oldest'?'var(--t-primary)':'transparent') + ';color:' + (STATE.dirSort!=='oldest'?'#fff':'#475569') + '">Susunan Hierarki</button>' +
            '<button onclick="STATE.dirSort=\\'oldest\\';render()" class="px-3 py-1 rounded-lg font-semibold cursor-pointer" style="background:' + (STATE.dirSort==='oldest'?'var(--t-primary)':'transparent') + ';color:' + (STATE.dirSort==='oldest'?'#fff':'#475569') + '">Susun Ikut Umur (Paling Tua Atas)</button>' +
          '</div>' +
        '</div>' +
        '<div class="grid grid-cols-1 md:grid-cols-2 gap-3">' + rows + '</div>' +
      '</div>';

      return (!isAdminEmbed ? previewModalHtml() : '') + flowchartModalHtml() + reqAccessModalHtml() + editMemberModalHtml() + mfModalHtml() + unitRosterModalHtml(hier, locked) + '<div class="space-y-5">' +
        '<div class="flex flex-wrap items-center justify-between gap-3"><h2 class="font-editorial text-2xl font-bold">' + tr('Direktori Keluarga &amp; Penomboran Hierarki', 'Family Directory &amp; Hierarchy Numbering') + '</h2>' +
        '<div class="flex flex-wrap gap-2">' +
          '<div class="inline-flex rounded-xl border bg-white p-0.5 text-xs" style="border-color:var(--t-border)">' +
            '<button onclick="STATE.dirMode=\\'hierarchy\\';render()" class="px-3 py-1.5 rounded-lg font-semibold cursor-pointer" style="background:' + (STATE.dirMode!=='families'?'var(--t-primary)':'transparent') + ';color:' + (STATE.dirMode!=='families'?'#fff':'#475569') + '">Jadual Hierarki (No.)</button>' +
            '<button onclick="STATE.dirMode=\\'families\\';render()" class="px-3 py-1.5 rounded-lg font-semibold cursor-pointer" style="background:' + (STATE.dirMode==='families'?'var(--t-primary)':'transparent') + ';color:' + (STATE.dirMode==='families'?'#fff':'#475569') + '">Kad Keluarga Besar</button>' +
          '</div>' +
          '<button type="button" onclick="doRefreshPortalGas()" class="px-3 py-2 rounded-xl border bg-white text-xs font-semibold cursor-pointer" style="border-color:var(--t-border)">Refresh</button>' +
          '<button type="button" onclick="openGasFlowchartFor(\\'ALL\\')" class="px-3 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer" style="background:var(--t-secondary)">Carta Alir (PNG/PDF)</button>' +
          '<button type="button" onclick="doExportGasExcel()" class="px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer bg-white" style="color:var(--t-primary);border-color:var(--t-border)">Template (.xls)</button>' +
          '<button type="button" onclick="doDownloadCsvTemplateGas()" class="px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer bg-white" style="border-color:var(--t-border)">' + tr('Template Tambah Ahli Keluarga', 'Add Member CSV Template') + '</button>' +
          (!locked ? '<label class="px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer" style="background:var(--t-soft1);color:var(--t-primary);border-color:var(--t-border)">' + tr('Muat Naik Ahli Keluarga', 'Upload Family Members') + '<input type="file" accept=".xlsx,.xls,.csv,.xml" class="hidden" onchange="handleGasTemplateUpload(this)" /></label>' : '') +
          (gSheetUrl ? '<a href="' + esc(gSheetUrl) + '" target="_blank" rel="noopener noreferrer" class="px-3 py-2 rounded-xl border text-xs font-semibold bg-white" style="color:#166534;border-color:var(--t-border)">Buka Google Sheet di Google Drive</a>' : '') +
          '<input value="' + esc(STATE.dirQuery) + '" oninput="STATE.dirQuery=this.value;render()" placeholder="Cari no., nama, pasangan..." class="px-3 py-2 rounded-xl border text-xs" />' +
          '<button onclick="STATE.dirQuery=\\'\\';STATE.dirProgFilter=\\'Semua\\';STATE.dirLocation=\\'\\';render()" class="px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer" style="background:var(--t-soft3);color:var(--t-accent)">Clear</button>' +
          (!isAdminEmbed && !STATE.adminToken && STATE.dirUnlocked ? '<button onclick="doLockDirGas()" class="px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer bg-white" style="border-color:var(--t-border)">' + tr('Kunci PIN', 'Lock PIN') + '</button>' : '') +
          (!locked ? '<button onclick="STATE.dirMode=\\'families\\';openNewFamily()" class="px-3.5 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer" style="background:var(--t-primary)">+ Add Keluarga Besar</button>' : '') +
        '</div></div>' +
        genLegendHtmlGas() +
        locationCardHtml +
        pendingNotifyBannerHtml() +
        (!isAdminEmbed ? lockBannerHtml('direktori', 'Direktori') : '') +
        (STATE.dirMode === 'families' ? familiesViewHtml : hierarchyViewHtml) +
      '</div>';
    }

    function renderDirektori() {
      return renderDirektoriBodyGas(false);
    }

    function renderMemoirMediaElGas(m) {
      var u = String(m.MediaURL || '').trim();
      if (!u) return '';
      var j = String(m.Jenis || '');
      if (j.indexOf('Suara') !== -1 || j.indexOf('Audio') !== -1 || u.indexOf('data:audio/') === 0) {
        return '<audio controls src="' + esc(u) + '" class="w-full h-9 mt-2"></audio>';
      }
      if (j.indexOf('Video') !== -1 || u.indexOf('data:video/') === 0) {
        return '<video controls playsinline src="' + esc(u) + '" class="w-full max-h-64 rounded-xl border mt-2 bg-black" style="border-color:var(--t-border)"></video>';
      }
      return '<img src="' + esc(u) + '" onclick="openZoomGas(\\'' + esc(u) + '\\', \\'' + esc(m.Tajuk) + '\\')" class="w-full h-44 object-cover rounded-xl border mt-2 cursor-zoom-in" style="border-color:var(--t-border)" />';
    }

    function renderMemoir() {
      var tabs = getMemoirTabsGas();
      var approved = (STATE.data.memoirs || []).filter(function (m) {
        if (m.Status !== 'Approved') return false;
        if (STATE.memFilter !== 'Semua' && String(m.Acara || '') !== STATE.memFilter) return false;
        return true;
      });
      var filterPills = ['Semua'].concat(tabs).map(function (tb) {
        var on = STATE.memFilter === tb;
        return '<button onclick="STATE.memFilter=\\'' + esc(tb) + '\\';render()" class="px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer" style="background:' + (on ? 'var(--t-primary)' : '#FFFFFF') + ';color:' + (on ? '#FFFFFF' : '#475569') + ';border-color:var(--t-border)">' + esc(tb === 'Semua' ? tr('Semua', 'All') : tb) + '</button>';
      }).join('');

      var items = approved.map(function (m) {
        return '<article class="bg-white rounded-2xl p-5 border space-y-2" style="border-color:var(--t-border)">' +
          '<div class="text-xs font-semibold" style="color:var(--t-primary)">' + esc(m.Acara) + ' &middot; ' + esc(m.Tahun) + ' &middot; ' + esc(m.Jenis) + '</div>' +
          '<h3 class="font-editorial text-lg font-bold">' + esc(m.Tajuk) + '</h3>' +
          renderMemoirMediaElGas(m) +
          '<p class="text-sm text-slate-600">' + esc(m.Kisah) + '</p>' +
          '<div class="text-[11px] text-slate-400">' + tr('Dikongsi oleh:', 'Shared by:') + ' ' + esc(m.Penulis) + '</div>' +
        '</article>';
      }).join('');

      var catOpts = tabs.map(function (tb) { return '<option value="' + esc(tb) + '">' + esc(tb) + '</option>'; }).join('');
      var mediaInputBox = STATE.memFormType === 'Foto'
        ? '<div class="flex flex-wrap items-center gap-2"><input type="file" accept="image/*" onchange="compressGasFile(this, 1200, 0.92, function(u){STATE.memFormUrl=u;render();})" class="text-[11px]" /><input id="pm-url" value="' + esc(STATE.memFormUrl) + '" oninput="STATE.memFormUrl=this.value" placeholder="URL Foto (pilihan)" class="flex-1 px-3 py-1.5 rounded-lg border text-xs bg-white" /></div>'
        : (STATE.memFormType.indexOf('Suara') !== -1 || STATE.memFormType === 'Audio'
            ? '<div class="space-y-2"><div class="flex flex-wrap items-center gap-2">' +
                '<button type="button" onclick="toggleGasVoiceRec()" class="px-3 py-1.5 rounded-lg text-white text-xs font-semibold cursor-pointer" style="background:' + (STATE.memRecActive ? '#BE185D' : 'var(--t-accent)') + '">' + (STATE.memRecActive ? tr('Hentikan Rakaman (Max 10s)', 'Stop Recording') : tr('Rakam Suara (Max 10s)', 'Record Voice (Max 10s)')) + '</button>' +
                '<input type="file" accept="audio/*" onchange="handleGasMediaFile(this, \\'audio\\', false)" class="text-[11px]" />' +
              '</div><input id="pm-url" value="' + esc(STATE.memFormUrl) + '" oninput="STATE.memFormUrl=this.value" placeholder="URL Audio MP3/M4A (pilihan)" class="w-full px-3 py-1.5 rounded-lg border text-xs bg-white" />' +
              (STATE.memFormUrl ? '<audio controls src="' + esc(STATE.memFormUrl) + '" class="w-full h-9"></audio>' : '') + '</div>'
            : '<div class="space-y-2"><div class="flex flex-wrap items-center gap-2">' +
                '<input type="file" accept="video/*" onchange="handleGasMediaFile(this, \\'video\\', false)" class="text-[11px]" />' +
                '<span class="text-[11px] text-slate-500">' + tr('Had video pendek maksimum 10 saat.', 'Short video limit max 10 seconds.') + '</span>' +
              '</div><input id="pm-url" value="' + esc(STATE.memFormUrl) + '" oninput="STATE.memFormUrl=this.value" placeholder="URL Video pendek MP4 / Drive (pilihan)" class="w-full px-3 py-1.5 rounded-lg border text-xs bg-white" />' +
              (STATE.memFormUrl ? '<video controls playsinline src="' + esc(STATE.memFormUrl) + '" class="w-full max-h-48 rounded-xl bg-black"></video>' : '') + '</div>');

      return previewModalHtml() + '<div class="space-y-5">' +
        '<div class="flex flex-wrap items-center justify-between gap-2"><h2 class="font-editorial text-2xl font-bold">' + tr('Galeri Memoir Keluarga', 'Family Memoir Gallery') + '</h2></div>' +
        '<div class="flex flex-wrap gap-1.5">' + filterPills + '</div>' +
        '<div class="bg-white rounded-2xl border p-5 space-y-3" style="border-color:var(--t-border)">' +
          '<h3 class="font-editorial text-base font-bold">' + tr('Kongsi Kenangan (Foto, Rakaman Suara &amp; Video 10 Saat)', 'Share Memory (Photo, Voice &amp; 10s Video)') + '</h3>' +
          '<div class="grid grid-cols-1 sm:grid-cols-4 gap-2">' +
            '<input id="pm-title" placeholder="Tajuk kenangan" class="px-3 py-2 rounded-xl border text-xs" />' +
            '<input id="pm-author" list="gas-member-names" placeholder="cth: Deargold Laiwon" class="px-3 py-2 rounded-xl border text-xs" />' +
            '<select id="pm-cat" class="px-3 py-2 rounded-xl border text-xs bg-white">' + catOpts + '</select>' +
            '<select onchange="STATE.memFormType=this.value;STATE.memFormUrl=\\'\\';render()" class="px-3 py-2 rounded-xl border text-xs bg-white">' +
              '<option value="Foto"' + (STATE.memFormType==='Foto'?' selected':'') + '>Foto</option>' +
              '<option value="Audio"' + (STATE.memFormType==='Audio'?' selected':'') + '>Suara / Audio (10s)</option>' +
              '<option value="Video"' + (STATE.memFormType==='Video'?' selected':'') + '>Video Pendek (Max 10s)</option>' +
            '</select>' +
          '</div>' +
          '<div class="p-3 rounded-xl border" style="background:var(--t-soft1);border-color:var(--t-border)">' + mediaInputBox + '</div>' +
          '<textarea id="pm-story" rows="2" placeholder="' + tr('Tulis kisah di sebalik kenangan ini...', 'Write the story behind this memory...') + '" class="w-full px-3 py-2 rounded-xl border text-xs"></textarea>' +
          '<div class="flex gap-2">' +
            '<button onclick="doSubmitPublicMemoir()" class="px-4 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer" style="background:var(--t-secondary)">' + tr('Hantar Memoir', 'Submit Memoir') + '</button>' +
            '<button onclick="STATE.memFormUrl=\\'\\';render()" class="px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer" style="background:var(--t-soft3);color:var(--t-accent)">Clear</button>' +
          '</div>' +
        '</div>' +
        '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">' + (items || '<div class="text-xs text-slate-400">Belum ada memoir dalam kategori ini.</div>') + '</div>' +
      '</div>';
    }

    function renderAcara() {
      var tabungCats = getTabungCategoriesGas();
      var evCards = (STATE.data.banners || []).map(function (b) {
        return '<div class="bg-white rounded-2xl border p-5 space-y-2.5" style="border-color:var(--t-border)">' +
          '<div class="flex justify-between text-xs"><span class="font-semibold" style="color:var(--t-primary)">' + esc(b.Kategori) + '</span><span class="text-slate-400">' + esc(b.Mula) + ' - ' + esc(b.Tamat) + '</span></div>' +
          (b.GambarURL ? '<img src="' + esc(b.GambarURL) + '" onclick="openZoomGas(\\'' + esc(b.GambarURL) + '\\', \\'' + esc(b.Tajuk) + '\\')" class="w-full h-40 object-cover rounded-xl border cursor-zoom-in" style="border-color:var(--t-border)" />' : '') +
          '<h3 class="font-editorial text-lg font-bold">' + esc(b.Tajuk) + '</h3>' +
          '<p class="text-xs text-slate-600">' + esc(b.Mesej) + '</p>' +
          '<div class="flex flex-wrap justify-between items-center gap-2 pt-1 text-xs text-slate-500">' +
            '<span>' + esc(b.Lokasi || '') + (b.Masa ? (' &middot; ' + esc(b.Masa)) : '') + '</span>' +
            '<label class="px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer" style="background:var(--t-soft1);color:var(--t-primary)">' + (b.GambarURL ? 'Tukar Gambar Acara' : 'Upload Gambar Acara') + '<input type="file" accept="image/*" class="hidden" onchange="doUploadBannerImg(\\'' + esc(b.ID) + '\\', this)" /></label>' +
          '</div>' +
        '</div>';
      }).join('');

      var masuk = 0, keluar = 0;
      (STATE.data.tabung || []).forEach(function (t) {
        var amt = Number(t.Jumlah || 0);
        if (t.Jenis === 'Keluar') keluar += amt;
        else masuk += amt;
      });

      var tabung = (STATE.data.tabung || []).map(function (t) {
        var resitBtn = t.ResitURL
          ? '<button onclick="openZoomGas(\\'' + esc(t.ResitURL) + '\\', \\'Bukti Resit: ' + esc(t.Keterangan) + '\\')" class="px-2 py-1 rounded-lg text-[11px] font-semibold cursor-pointer" style="background:var(--t-soft1);color:var(--t-primary)">Lihat Resit</button>'
          : '';
        return '<div class="bg-white rounded-xl p-3 border flex flex-wrap justify-between items-center gap-2 text-xs" style="border-color:var(--t-border)">' +
          '<div><strong>[' + esc(t.Jenis) + (t.Kategori ? (' &middot; ' + esc(t.Kategori)) : '') + '] ' + esc(t.Keterangan) + '</strong> (' + esc(t.NamaAhli) + ' &middot; ' + esc(t.StatusTransfer || 'Disahkan') + ')</div>' +
          '<div class="flex items-center gap-2">' +
            resitBtn +
            '<label class="px-2 py-1 rounded-lg text-[11px] font-semibold cursor-pointer" style="background:var(--t-soft3);color:var(--t-accent)">' + (t.ResitURL ? 'Tukar Resit' : 'Upload Resit') + '<input type="file" accept="image/*" class="hidden" onchange="doUploadTabungResit(\\'' + esc(t.ID) + '\\', this)" /></label>' +
            '<strong class="tabular-nums" style="color:' + (t.Jenis === 'Keluar' ? 'var(--t-accent)' : 'var(--t-secondary)') + '">' + (t.Jenis === 'Keluar' ? '-RM ' : '+RM ') + esc(t.Jumlah) + '</strong>' +
          '</div>' +
        '</div>';
      }).join('');

      var catOpts = tabungCats.map(function (c) { return '<option value="' + esc(c) + '">' + esc(c) + '</option>'; }).join('');

      return previewModalHtml() + '<div class="space-y-6">' +
        '<h2 class="font-editorial text-2xl font-bold">Acara, RSVP &amp; Tabung Keluarga</h2>' +
        '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">' + evCards + '</div>' +
        '<div class="bg-white rounded-2xl border p-5 space-y-3" style="border-color:var(--t-border)">' +
          '<h3 class="font-editorial text-lg font-bold">Borang Pengesahan Kehadiran (RSVP)</h3>' +
          '<div class="grid grid-cols-1 sm:grid-cols-4 gap-2">' +
            '<input id="rsvp-fam" list="gas-member-names" placeholder="Nama ahli / keluarga" class="px-3 py-2 rounded-xl border text-xs" />' +
            '<input id="rsvp-cnt" type="number" value="4" class="px-3 py-2 rounded-xl border text-xs" />' +
            '<input id="rsvp-note" placeholder="Catatan" class="px-3 py-2 rounded-xl border text-xs" />' +
            '<button onclick="doSubmitRsvp()" class="px-4 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer" style="background:var(--t-secondary)">Hantar RSVP</button>' +
          '</div>' +
        '</div>' +
        '<div class="bg-white rounded-2xl border p-5 space-y-4" style="border-color:var(--t-border)">' +
          '<div class="flex flex-wrap justify-between items-center gap-2">' +
            '<h3 class="font-editorial text-lg font-bold">Tabung Keluarga &amp; Bukti Resit Masuk / Keluar</h3>' +
            '<div class="flex gap-3 text-xs font-bold tabular-nums">' +
              '<span style="color:var(--t-secondary)">Masuk: RM ' + masuk.toFixed(2) + '</span>' +
              '<span style="color:var(--t-accent)">Keluar: RM ' + keluar.toFixed(2) + '</span>' +
              '<span style="color:var(--t-primary)">Baki: RM ' + (masuk - keluar).toFixed(2) + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="p-3.5 rounded-xl border space-y-2.5" style="background:var(--t-soft1);border-color:var(--t-border)">' +
            '<div class="text-xs font-bold">Rekod Duit Masuk / Keluar &amp; Upload Resit</div>' +
            '<div class="grid grid-cols-1 sm:grid-cols-5 gap-2">' +
              '<select id="ac-tx-type" class="px-2.5 py-2 rounded-lg border text-xs bg-white"><option value="Masuk">Masuk (+)</option><option value="Keluar">Keluar (-)</option></select>' +
              '<select id="ac-tx-cat" class="px-2.5 py-2 rounded-lg border text-xs bg-white">' + catOpts + '</select>' +
              '<input id="ac-tx-desc" placeholder="Keterangan" class="sm:col-span-2 px-2.5 py-2 rounded-lg border text-xs bg-white" />' +
              '<input id="ac-tx-amt" type="number" placeholder="Jumlah RM" class="px-2.5 py-2 rounded-lg border text-xs bg-white" />' +
            '</div>' +
            '<div class="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">' +
              '<input id="ac-tx-member" list="gas-member-names" placeholder="Nama ahli / pembekal" class="px-2.5 py-2 rounded-lg border text-xs bg-white" />' +
              '<input id="ac-tx-resit" value="' + esc(STATE.txReceiptUrl) + '" oninput="STATE.txReceiptUrl=this.value" placeholder="URL Resit (pilihan)" class="px-2.5 py-2 rounded-lg border text-xs bg-white" />' +
              '<div class="flex items-center gap-2"><input type="file" accept="image/*" onchange="compressGasFile(this, 1200, 0.92, function(u){STATE.txReceiptUrl=u;render();})" class="text-[11px]" />' +
              '<button onclick="doAddTabungFromAcara()" class="px-3.5 py-2 rounded-lg text-white text-xs font-semibold cursor-pointer shrink-0" style="background:var(--t-secondary)">Simpan</button></div>' +
            '</div>' +
          '</div>' +
          '<div class="space-y-2">' + tabung + '</div>' +
        '</div>' +
      '</div>';
    }

    function confirmBtnHtml(key, label, onConfirmJs) {
      if (STATE.confirmClear === key) {
        return '<span class="inline-flex items-center gap-1">' +
          '<button onclick="' + onConfirmJs + '" class="px-2.5 py-1 rounded-lg text-white text-xs font-semibold cursor-pointer" style="background:#BE185D">Sahkan ' + label + '</button>' +
          '<button onclick="STATE.confirmClear=\\'\\';render()" class="px-2 py-1 rounded-lg border text-xs bg-white cursor-pointer">Batal</button>' +
        '</span>';
      }
      return '<button onclick="STATE.confirmClear=\\'' + key + '\\';render()" class="px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer" style="background:var(--t-soft3);color:var(--t-accent)">' + label + '</button>';
    }

    function renderAdmin(theme) {
      if (STATE.resetToken) {
        return '<div class="max-w-md mx-auto bg-white rounded-2xl p-6 border space-y-4" style="border-color:var(--t-border)">' +
          '<h2 class="font-editorial text-2xl font-bold" style="color:var(--t-accent)">Tetapkan Kata Laluan Baharu</h2>' +
          '<input id="reset-pw" type="password" placeholder="Kata laluan baharu (min 6 aksara)" class="w-full px-3.5 py-2.5 border rounded-xl text-sm" />' +
          '<div class="flex gap-2">' +
            '<button onclick="doResetWithToken()" class="flex-1 py-2.5 rounded-xl text-white text-sm font-semibold cursor-pointer" style="background:var(--t-secondary)">Simpan Kata Laluan</button>' +
            '<button onclick="STATE.resetToken=\\'\\';render()" class="px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer" style="background:var(--t-soft3);color:var(--t-accent)">Clear</button>' +
          '</div>' +
        '</div>';
      }
      if (!STATE.data.adminClaimed) {
        return '<div class="max-w-md mx-auto bg-white rounded-2xl p-6 border space-y-4" style="border-color:var(--t-border)">' +
          '<h2 class="font-editorial text-2xl font-bold">Aktifkan Akaun Admin</h2>' +
          '<p class="text-xs text-slate-500">Tetapkan kata laluan Admin pertama anda (minimum 6 aksara).</p>' +
          '<input id="claim-pw" type="password" placeholder="Kata laluan baharu" class="w-full px-3.5 py-2.5 border rounded-xl text-sm" />' +
          '<div class="flex gap-2">' +
            '<button onclick="doClaim()" class="flex-1 py-2.5 rounded-xl text-white text-sm font-semibold cursor-pointer" style="background:var(--t-secondary)">Aktifkan Admin</button>' +
            '<button onclick="document.getElementById(\\'claim-pw\\').value=\\'\\';showToast(\\'Ruangan kata laluan dikosongkan.\\')" class="px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer" style="background:var(--t-soft3);color:var(--t-accent)">Clear</button>' +
          '</div>' +
        '</div>';
      }
      if (!STATE.adminToken) {
        return '<div class="max-w-md mx-auto bg-white rounded-2xl p-6 border space-y-4" style="border-color:var(--t-border)">' +
          '<h2 class="font-editorial text-2xl font-bold">Log Masuk Admin</h2>' +
          '<input id="login-user" value="admin" placeholder="ID Pengguna (lalai: admin)" class="w-full px-3.5 py-2.5 border rounded-xl text-sm" />' +
          '<input id="login-pw" type="password" placeholder="Kata laluan Admin" class="w-full px-3.5 py-2.5 border rounded-xl text-sm" />' +
          '<div class="flex gap-2">' +
            '<button onclick="doLogin()" class="flex-1 py-2.5 rounded-xl text-white text-sm font-semibold cursor-pointer" style="background:var(--t-primary)">Log Masuk</button>' +
            '<button onclick="document.getElementById(\\'login-pw\\').value=\\'\\';showToast(\\'Ruangan log masuk dikosongkan.\\')" class="px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer" style="background:var(--t-soft3);color:var(--t-accent)">Clear</button>' +
          '</div>' +
          '<button onclick="doForgot()" class="w-full text-xs font-semibold underline cursor-pointer" style="color:var(--t-accent)">Lupa kata laluan? Hantar pautan reset ke deargold.f.laiwon@gmail.com</button>' +
        '</div>';
      }

      var subDefs = [
        { id: 'penampilan', def: 'Tema, Tulisan & Layout' },
        { id: 'ahli', def: 'Ahli & Kelulusan' },
        { id: 'direktori', def: 'Direktori Keluarga' },
        { id: 'acara', def: 'Acara, Banner & RSVP' },
        { id: 'memoir', def: 'Moderasi Memoir' },
        { id: 'tabung', def: 'Tabung Keluarga' },
        { id: 'keselamatan', def: 'Keselamatan & Log' },
        { id: 'sistem', def: 'Backup & Sistem' }
      ];
      var subTabs = subDefs.map(function (st) {
        var on = STATE.adminSub === st.id;
        var lbl = getSetting('admtab_' + st.id, st.def);
        return '<button onclick="setAdminSub(\\'' + st.id + '\\')" class="px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ' +
          (on ? 'text-white shadow-sm' : 'bg-white border text-slate-600') + '" style="' +
          (on ? 'background:' + theme.primary : 'border-color:' + theme.border) + '">' + esc(lbl) + '</button>';
      }).join('');

      var body = '';
      if (STATE.adminSub === 'penampilan') {
        var curTheme = getSetting('colorTheme', 'pastel-trio');
        var curLogo = getSetting('logoUrl', '');
        var curFont = getSetting('fontStyle', 'playfair-jakarta');
        var curWidth = getSetting('containerWidth', 'standard');
        var curAlign = getSetting('heroAlign', 'split-left');
        var useCustom = getSetting('customColorEnabled', 'FALSE') === 'TRUE';
        var cp1 = getSetting('customPrimary', theme.primary);
        var cp2 = getSetting('customSecondary', theme.secondary);
        var cp3 = getSetting('customAccent', theme.accent);
        var bOrder = getSetting('blockOrder', 'hero,birthdays,generations,announcements,memoirs,guestbook').split(',').filter(Boolean);
        var bHidden = getSetting('hiddenBlocks', '').split(',').filter(Boolean);
        var bNames = { hero: 'Hero Utama', birthdays: 'Senarai Hari Jadi', generations: 'Statistik & Potret Klasik', announcements: 'Pengumuman Acara', memoirs: 'Sorotan Memoir', guestbook: 'Buku Ucapan' };

        var themeCards = Object.keys(THEMES).map(function (tid) {
          var t = THEMES[tid];
          var on = curTheme === tid && !useCustom;
          return '<button onclick="doSelectTheme(\\'' + tid + '\\')" class="p-3 rounded-2xl border text-left cursor-pointer ' + (on ? 'bg-white border-2 shadow-sm' : 'bg-white/80') + '" style="border-color:' + (on ? t.primary : theme.border) + '">' +
            '<div class="flex items-center justify-between"><div class="flex gap-1.5">' +
              '<span class="w-4 h-4 rounded-full inline-block" style="background:' + t.primary + '"></span>' +
              '<span class="w-4 h-4 rounded-full inline-block" style="background:' + t.secondary + '"></span>' +
              '<span class="w-4 h-4 rounded-full inline-block" style="background:' + t.accent + '"></span>' +
            '</div>' + (on ? '<span class="text-[10px] font-bold" style="color:' + t.primary + '">Aktif</span>' : '') + '</div>' +
            '<div class="font-semibold text-xs mt-1.5">' + esc(t.name) + '</div></button>';
        }).join('');

        var fontCards = Object.keys(FONTS).map(function (fid) {
          var ft = FONTS[fid];
          var on = curFont === fid;
          return '<button onclick="doSelectFont(\\'' + fid + '\\')" class="p-2.5 rounded-xl border text-left cursor-pointer ' + (on ? 'bg-white border-2 shadow-sm' : 'bg-white/80') + '" style="border-color:' + (on ? theme.primary : theme.border) + '">' +
            '<div class="font-bold text-xs" style="font-family:' + ft.h + '">' + esc(ft.name) + '</div>' +
            '<div class="text-[10px] text-slate-500 mt-0.5" style="font-family:' + ft.b + '">' + (on ? 'Sedang Aktif' : 'Pilih tulisan ini') + '</div>' +
          '</button>';
        }).join('');

        var blockRows = bOrder.map(function (bk, idx) {
          var isHid = bHidden.indexOf(bk) !== -1;
          return '<div class="flex items-center justify-between px-3 py-2 rounded-xl border text-xs bg-[#F9FCFE]" style="border-color:var(--t-border)">' +
            '<span class="font-semibold">' + (idx + 1) + '. ' + esc(bNames[bk] || bk) + '</span>' +
            '<div class="flex items-center gap-1">' +
              '<button onclick="doMoveBlock(' + idx + ',-1)" class="px-2 py-0.5 rounded bg-white border cursor-pointer">&uarr;</button>' +
              '<button onclick="doMoveBlock(' + idx + ',1)" class="px-2 py-0.5 rounded bg-white border cursor-pointer">&darr;</button>' +
              '<button onclick="doToggleBlock(\\'' + bk + '\\')" class="px-2 py-0.5 rounded font-semibold cursor-pointer" style="background:' + (isHid ? 'var(--t-soft3)' : 'var(--t-soft2)') + ';color:' + (isHid ? 'var(--t-accent)' : 'var(--t-secondary)') + '">' + (isHid ? 'Tersembunyi' : 'Papar') + '</button>' +
            '</div>' +
          '</div>';
        }).join('');

        body = '<div class="grid grid-cols-1 lg:grid-cols-2 gap-5">' +
          '<div class="bg-white rounded-2xl border p-5 space-y-4" style="border-color:var(--t-border)">' +
            '<div class="flex items-center justify-between"><h3 class="font-editorial text-lg font-bold">1. Nama Keluarga, Teks &amp; Logo</h3>' +
            '<button onclick="document.getElementById(\\'set-title\\').value=\\'\\';document.getElementById(\\'set-eyebrow\\').value=\\'\\';document.getElementById(\\'set-intro\\').value=\\'\\';showToast(\\'Ruangan teks dikosongkan.\\')" class="px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer" style="background:var(--t-soft3);color:var(--t-accent)">Clear Teks</button></div>' +
            '<div><label class="block text-xs text-slate-500 mb-1">Nama Keluarga (Paparan: ' + esc(getPortalTitle()) + ')</label>' +
            '<div class="flex gap-2"><input id="set-title" value="' + esc(getSetting('familyTitle','Portal Keluarga')) + '" placeholder="Cth: Keluarga Matali" class="flex-1 px-3 py-2 rounded-xl border text-xs" /><button onclick="doSaveTextSettings()" class="px-3 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer" style="background:var(--t-primary)">Simpan</button></div></div>' +
            '<div><label class="block text-xs text-slate-500 mb-1">Ayat Skrip Atas</label><input id="set-eyebrow" value="' + esc(getSetting('eyebrowText','')) + '" class="w-full px-3 py-2 rounded-xl border text-xs" /></div>' +
            '<div><label class="block text-xs text-slate-500 mb-1">Pengenalan</label><textarea id="set-intro" rows="2" class="w-full px-3 py-2 rounded-xl border text-xs">' + esc(getSetting('heroIntro','')) + '</textarea></div>' +
            '<div class="p-3.5 rounded-xl border space-y-2" style="background:var(--t-soft1);border-color:var(--t-border)">' +
              '<div class="flex items-center justify-between"><span class="text-xs font-bold">Logo Keluarga (Add / Delete)</span>' +
              (curLogo ? '<button onclick="doDeleteLogo()" class="px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer" style="background:var(--t-soft3);color:var(--t-accent)">Delete Logo</button>' : '') + '</div>' +
              '<input id="set-logo" value="' + esc(curLogo) + '" placeholder="Tampal URL logo (https://...)" class="w-full px-3 py-1.5 rounded-lg border text-xs bg-white" />' +
              '<div class="flex flex-wrap gap-2 items-center">' +
                '<input type="file" accept="image/*" onchange="doUploadLogoFile(this)" class="text-xs" />' +
                '<button onclick="doSaveTextSettings()" class="px-3 py-1.5 rounded-lg text-white text-xs font-semibold cursor-pointer" style="background:var(--t-secondary)">Simpan Logo &amp; Teks</button>' +
              '</div>' +
            '</div>' +
            '<div class="pt-2 border-t space-y-2"><div class="flex justify-between items-center"><span class="text-xs font-bold">Rename Kesemua 7 Tab Utama</span><button onclick="doResetMainTabs()" class="text-[11px] font-semibold cursor-pointer" style="color:var(--t-accent)">Reset Lalai</button></div>' +
              '<div class="grid grid-cols-2 sm:grid-cols-3 gap-2">' +
                '<input id="rt-utama" value="' + esc(getSetting('tab_utama','Utama')) + '" placeholder="Utama" class="px-2.5 py-1.5 rounded-lg border text-xs" />' +
                '<input id="rt-salasilah" value="' + esc(getSetting('tab_salasilah','Salasilah')) + '" placeholder="Salasilah" class="px-2.5 py-1.5 rounded-lg border text-xs" />' +
                '<input id="rt-birthday" value="' + esc(getSetting('tab_birthday','Birthday')) + '" placeholder="Birthday" class="px-2.5 py-1.5 rounded-lg border text-xs" />' +
                '<input id="rt-direktori" value="' + esc(getSetting('tab_direktori','Direktori')) + '" placeholder="Direktori" class="px-2.5 py-1.5 rounded-lg border text-xs" />' +
                '<input id="rt-memoir" value="' + esc(getSetting('tab_memoir','Memoir')) + '" placeholder="Memoir" class="px-2.5 py-1.5 rounded-lg border text-xs" />' +
                '<input id="rt-acara" value="' + esc(getSetting('tab_acara','Acara & Tabung')) + '" placeholder="Acara" class="px-2.5 py-1.5 rounded-lg border text-xs" />' +
                '<input id="rt-admin" value="' + esc(getSetting('tab_admin','Admin')) + '" placeholder="Admin" class="px-2.5 py-1.5 rounded-lg border text-xs" />' +
              '</div>' +
              '<button onclick="doSaveTabs()" class="px-4 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer" style="background:var(--t-primary)">Simpan Nama Tab Utama</button>' +
            '</div>' +
            '<div class="pt-2 border-t space-y-2"><div class="flex justify-between items-center"><span class="text-xs font-bold">Rename Semua Tab di Page Admin</span><button onclick="doResetAdminTabs()" class="text-[11px] font-semibold cursor-pointer" style="color:var(--t-accent)">Reset Lalai</button></div>' +
              '<div class="grid grid-cols-2 gap-2">' +
                subDefs.map(function (st) {
                  return '<input id="admrt-' + st.id + '" value="' + esc(getSetting('admtab_' + st.id, st.def)) + '" placeholder="' + esc(st.def) + '" class="px-2.5 py-1.5 rounded-lg border text-xs" />';
                }).join('') +
              '</div>' +
              '<button onclick="doSaveAdminTabs()" class="px-4 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer" style="background:var(--t-secondary)">Simpan Nama Tab Admin</button>' +
            '</div>' +
          '</div>' +
          '<div class="bg-white rounded-2xl border p-5 space-y-4" style="border-color:var(--t-border)">' +
            '<h3 class="font-editorial text-lg font-bold">2. Tema Warna, Jenis Tulisan &amp; Layout Page</h3>' +
            '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">' + themeCards + '</div>' +
            '<div class="p-3 rounded-xl border space-y-2" style="background:var(--t-soft2);border-color:var(--t-border)">' +
              '<div class="flex items-center justify-between"><span class="text-xs font-bold">Warna Tersuai (Custom Colors)</span>' +
              '<label class="text-[11px] font-semibold flex items-center gap-1 cursor-pointer"><input id="cc-on" type="checkbox"' + (useCustom ? ' checked' : '') + ' /> Aktifkan</label></div>' +
              '<div class="grid grid-cols-3 gap-2 text-[11px]">' +
                '<label class="flex items-center gap-1.5 bg-white px-2 py-1 rounded-lg border"><input id="cc-p" type="color" value="' + esc(cp1) + '" class="w-6 h-6" /> Utama</label>' +
                '<label class="flex items-center gap-1.5 bg-white px-2 py-1 rounded-lg border"><input id="cc-s" type="color" value="' + esc(cp2) + '" class="w-6 h-6" /> Kedua</label>' +
                '<label class="flex items-center gap-1.5 bg-white px-2 py-1 rounded-lg border"><input id="cc-a" type="color" value="' + esc(cp3) + '" class="w-6 h-6" /> Aksen</label>' +
              '</div>' +
              '<div class="flex gap-2"><button onclick="doSaveCustomColors()" class="px-3 py-1.5 rounded-lg text-white text-xs font-semibold cursor-pointer" style="background:var(--t-primary)">Simpan Warna Tersuai</button>' +
              '<button onclick="doResetCustomColors()" class="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer" style="background:var(--t-soft3);color:var(--t-accent)">Reset</button></div>' +
            '</div>' +
            '<div class="space-y-2"><div class="text-xs font-bold">Pilih Jenis Tulisan</div><div class="grid grid-cols-1 sm:grid-cols-2 gap-2">' + fontCards + '</div></div>' +
            '<div class="p-3 rounded-xl border space-y-2.5" style="background:var(--t-soft1);border-color:var(--t-border)">' +
              '<div class="text-xs font-bold">Susunan &amp; Layout Halaman Utama</div>' +
              '<div class="grid grid-cols-2 gap-2">' +
                '<select id="ly-width" onchange="doSaveLayoutMeta()" class="px-2.5 py-1.5 rounded-lg border text-xs bg-white"><option value="compact"' + (curWidth==='compact'?' selected':'') + '>Lebar Kompak (4xl)</option><option value="standard"' + (curWidth==='standard'?' selected':'') + '>Lebar Standard (6xl)</option><option value="wide"' + (curWidth==='wide'?' selected':'') + '>Lebar Penuh (7xl)</option></select>' +
                '<select id="ly-align" onchange="doSaveLayoutMeta()" class="px-2.5 py-1.5 rounded-lg border text-xs bg-white"><option value="split-left"' + (curAlign==='split-left'?' selected':'') + '>Hero Teks Kiri</option><option value="split-right"' + (curAlign==='split-right'?' selected':'') + '>Hero Teks Kanan</option><option value="centered"' + (curAlign==='centered'?' selected':'') + '>Hero Tengah</option></select>' +
              '</div>' +
              '<div class="space-y-1.5">' + blockRows + '</div>' +
            '</div>' +
            '<div class="pt-2 border-t space-y-2"><div class="flex justify-between items-center"><span class="text-xs font-bold">3 Foto Utama (URL)</span><button onclick="doClearPhotos()" class="text-[11px] font-semibold cursor-pointer" style="color:var(--t-accent)">Clear Semua Foto</button></div>' +
              '<input id="hp-1" value="' + esc(getSetting('heroPhoto1','')) + '" placeholder="URL Foto #1" class="w-full px-3 py-1.5 rounded-lg border text-xs" />' +
              '<input id="hp-2" value="' + esc(getSetting('heroPhoto2','')) + '" placeholder="URL Foto #2" class="w-full px-3 py-1.5 rounded-lg border text-xs" />' +
              '<input id="hp-3" value="' + esc(getSetting('heroPhoto3','')) + '" placeholder="URL Foto #3" class="w-full px-3 py-1.5 rounded-lg border text-xs" />' +
              '<button onclick="doSavePhotos()" class="px-4 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer" style="background:var(--t-secondary)">Simpan Foto Utama</button>' +
            '</div>' +
            (function () {
              var orderedAdmF = getOrderedFoundersGas();
              var af0 = orderedAdmF[0] || { Nama: '', 'Tarikh Lahir': '', 'Tarikh Pergi': '' };
              var af1 = orderedAdmF[1] || { Nama: '', 'Tarikh Lahir': '', 'Tarikh Pergi': '' };
              var cPhoto = STATE.classicPhotoDraft !== null ? STATE.classicPhotoDraft : getSetting('classicCouplePhoto', '');
              return '<div class="pt-3 border-t space-y-2.5">' +
                '<div class="flex flex-wrap justify-between items-center gap-2"><div class="text-xs font-bold">3. Potret Klasik &amp; Butiran Kepala Keluarga (Suami Dahulu, Isteri Kedua)</div>' +
                '<div class="flex items-center gap-2"><input type="file" accept="image/*" onchange="doUploadClassicPhoto(this)" class="text-[11px]" /><button onclick="doClearFounders()" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer" style="background:var(--t-soft3);color:var(--t-accent)">Clear</button></div></div>' +
                (cPhoto ? '<img src="' + esc(cPhoto) + '" onclick="openZoomGas(\\'' + esc(cPhoto) + '\\', \\'Potret Klasik Kepala Keluarga\\')" class="w-full h-32 object-cover rounded-xl border cursor-zoom-in" style="border-color:var(--t-border)" />' : '') +
                '<div class="flex gap-2"><input id="ef-photo" value="' + esc(cPhoto) + '" oninput="STATE.classicPhotoDraft=this.value" placeholder="URL Foto Klasik Pasangan" class="flex-1 px-3 py-1.5 rounded-lg border text-xs" />' +
                '<button onclick="STATE.classicPhotoDraft=\\'\\';render();showToast(\\'URL foto klasik dikosongkan.\\')" class="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer" style="background:var(--t-soft3);color:var(--t-accent)">Clear Foto</button></div>' +
                '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">' +
                  '<div class="p-2.5 rounded-xl border space-y-1.5" style="background:var(--t-soft1);border-color:var(--t-border)">' +
                    '<div class="text-[11px] font-bold" style="color:var(--t-primary)">Suami (Ayahanda)</div>' +
                    '<input id="ef0-name" value="' + esc(af0.Nama) + '" placeholder="Nama suami" class="w-full px-2.5 py-1 rounded border text-xs bg-white" />' +
                    datePickerHtml('', 'Tarikh Lahir', af0['Tarikh Lahir'] || '', 'document.getElementById(\\'ef0-dob\\').value=fromIsoDateGas(this.value)') +
                    '<input id="ef0-dob" type="hidden" value="' + esc(af0['Tarikh Lahir'] || '') + '" />' +
                    datePickerHtml('', 'Tarikh Meninggal', af0['Tarikh Pergi'] || '', 'document.getElementById(\\'ef0-dod\\').value=fromIsoDateGas(this.value)') +
                    '<input id="ef0-dod" type="hidden" value="' + esc(af0['Tarikh Pergi'] || '') + '" />' +
                  '</div>' +
                  '<div class="p-2.5 rounded-xl border space-y-1.5" style="background:var(--t-soft3);border-color:var(--t-border)">' +
                    '<div class="text-[11px] font-bold" style="color:var(--t-accent)">Isteri (Bonda)</div>' +
                    '<input id="ef1-name" value="' + esc(af1.Nama) + '" placeholder="Nama isteri" class="w-full px-2.5 py-1 rounded border text-xs bg-white" />' +
                    datePickerHtml('', 'Tarikh Lahir', af1['Tarikh Lahir'] || '', 'document.getElementById(\\'ef1-dob\\').value=fromIsoDateGas(this.value)') +
                    '<input id="ef1-dob" type="hidden" value="' + esc(af1['Tarikh Lahir'] || '') + '" />' +
                    datePickerHtml('', 'Tarikh Meninggal', af1['Tarikh Pergi'] || '', 'document.getElementById(\\'ef1-dod\\').value=fromIsoDateGas(this.value)') +
                    '<input id="ef1-dod" type="hidden" value="' + esc(af1['Tarikh Pergi'] || '') + '" />' +
                  '</div>' +
                '</div>' +
                '<button onclick="doSaveFounders()" class="px-4 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer" style="background:var(--t-primary)">Simpan Potret &amp; Butiran Kepala Keluarga</button>' +
              '</div>';
            })() +
          '</div>' +
        '</div>';
      } else if (STATE.adminSub === 'ahli') {
        var lkDir = getSetting('lockDirektori', 'FALSE') === 'TRUE';
        var lkBday = getSetting('lockBirthday', 'FALSE') === 'TRUE';
        var lkSal = getSetting('lockSalasilah', 'FALSE') === 'TRUE';
        var allow3Gen = getSetting('allowThirdGenAddFamily', 'TRUE') !== 'FALSE';
        var hierAdm = buildGasHierarchyData();

        var lockControlsCard = '<div class="bg-white rounded-2xl border p-5 space-y-3" style="border-color:var(--t-border)">' +
          '<h3 class="font-editorial text-lg font-bold">Kawalan Kunci Edit &amp; Had Generasi Ketiga (3rd Gen)</h3>' +
          '<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">' +
            '<button onclick="doToggleLockSetting(\\'lockDirektori\\', ' + (!lkDir ? 'true' : 'false') + ')" class="p-3 rounded-xl border text-left cursor-pointer" style="background:' + (lkDir ? 'var(--t-soft3)' : 'var(--t-soft2)') + ';border-color:var(--t-border)">' +
              '<div class="font-bold">Edit/Tambah Direktori</div>' +
              '<div class="text-[11px] font-semibold mt-1" style="color:' + (lkDir ? 'var(--t-accent)' : 'var(--t-secondary)') + '">' + (lkDir ? 'DIKUNCI (Klik Buka)' : 'DIBUKA (Klik Kunci)') + '</div>' +
            '</button>' +
            '<button onclick="doToggleLockSetting(\\'lockBirthday\\', ' + (!lkBday ? 'true' : 'false') + ')" class="p-3 rounded-xl border text-left cursor-pointer" style="background:' + (lkBday ? 'var(--t-soft3)' : 'var(--t-soft2)') + ';border-color:var(--t-border)">' +
              '<div class="font-bold">Edit Birthday</div>' +
              '<div class="text-[11px] font-semibold mt-1" style="color:' + (lkBday ? 'var(--t-accent)' : 'var(--t-secondary)') + '">' + (lkBday ? 'DIKUNCI (Klik Buka)' : 'DIBUKA (Klik Kunci)') + '</div>' +
            '</button>' +
            '<button onclick="doToggleLockSetting(\\'lockSalasilah\\', ' + (!lkSal ? 'true' : 'false') + ')" class="p-3 rounded-xl border text-left cursor-pointer" style="background:' + (lkSal ? 'var(--t-soft3)' : 'var(--t-soft2)') + ';border-color:var(--t-border)">' +
              '<div class="font-bold">Edit Salasilah</div>' +
              '<div class="text-[11px] font-semibold mt-1" style="color:' + (lkSal ? 'var(--t-accent)' : 'var(--t-secondary)') + '">' + (lkSal ? 'DIKUNCI (Klik Buka)' : 'DIBUKA (Klik Kunci)') + '</div>' +
            '</button>' +
            '<button onclick="doToggleLockSetting(\\'allowThirdGenAddFamily\\', ' + (!allow3Gen ? 'true' : 'false') + ')" class="p-3 rounded-xl border text-left cursor-pointer" style="background:' + (allow3Gen ? 'var(--t-soft1)' : 'var(--t-soft3)') + ';border-color:var(--t-border)">' +
              '<div class="font-bold">Tambah Keluarga 3rd Gen</div>' +
              '<div class="text-[11px] font-semibold mt-1" style="color:' + (allow3Gen ? 'var(--t-primary)' : 'var(--t-accent)') + '">' + (allow3Gen ? 'DIBENARKAN (Disable?)' : 'DIMATIKAN (Enable?)') + '</div>' +
            '</button>' +
          '</div>' +
        '</div>';

        var parentOptsAdm = '<option value="founders">Pengasas (Untuk 1st Gen)</option>' +
          (STATE.data.members || []).map(function (pm) {
            return '<option value="' + esc(pm.ID) + '">' + esc(pm.Nama) + ' (' + esc(pm.Generasi) + ')</option>';
          }).join('');

        var pendingHtml = STATE.data.pending.filter(function (p) { return p.Status === 'Pending'; }).map(function (p) {
          var isReqAccess = p.Jenis === 'Permohonan Akses Edit';
          var details = [
            p.Jenis ? ('[' + p.Jenis + ']') : '',
            p.Generasi && p.Generasi !== '-' ? p.Generasi : '',
            p.TarikhLahir ? ('Lahir: ' + p.TarikhLahir) : '',
            p.TarikhPergi ? ('Meninggal: ' + p.TarikhPergi) : '',
            p.Pasangan ? ('Pasangan: ' + p.Pasangan) : '',
            p.Urutan ? ('Urutan #' + p.Urutan) : '',
            p.Bahagian ? ('Bahagian: ' + p.Bahagian) : '',
            p.Catatan ? ('Catatan: ' + p.Catatan) : '',
            p.Penghantar ? ('Oleh: ' + p.Penghantar) : ''
          ].filter(Boolean).join(' · ');
          return '<div class="p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs" style="background:var(--t-soft1);border-color:var(--t-border)">' +
            '<div class="flex items-center gap-2.5 min-w-0">' +
              (p.FotoURL ? avatarHtml(p.FotoURL, p.Nama, 'md') : '') +
              '<div class="min-w-0"><strong class="block">' + esc(p.Nama) + '</strong><span class="text-[11px] text-slate-600">' + esc(details) + '</span></div>' +
            '</div>' +
            '<div class="flex gap-1.5 shrink-0"><button onclick="doApprovePending(\\'' + esc(p.ID) + '\\',\\'Approved\\')" class="px-2.5 py-1 rounded-lg text-white font-semibold cursor-pointer" style="background:var(--t-secondary)">' + (isReqAccess ? 'Buka Kunci &amp; Luluskan' : 'Lulus') + '</button>' +
            '<button onclick="doApprovePending(\\'' + esc(p.ID) + '\\',\\'Rejected\\')" class="px-2.5 py-1 rounded-lg font-semibold cursor-pointer" style="background:var(--t-soft3);color:var(--t-accent)">Tolak</button></div></div>';
        }).join('');

        var sortedAdmMembers = (STATE.data.members || []).slice().sort(function (a, b) {
          var na = hierAdm.memberNoMap[String(a.ID)] || '';
          var nb = hierAdm.memberNoMap[String(b.ID)] || '';
          if (na && nb) {
            var c = compareHierarchyStringsGas(na, nb);
            if (c !== 0) return c;
          }
          return compareMembersOldestFirstGas(a, b);
        });

        var memberRows = sortedAdmMembers.map(function (m) {
          var noTag = hierAdm.memberNoMap[String(m.ID)] ? ('[' + hierAdm.memberNoMap[String(m.ID)] + '] ') : '';
          var mStat = getMaritalStatusGas(m);
          var mAge = calcAgeGas(m['Tarikh Lahir'], m['Tarikh Pergi']);
          var curParent = normalizeParentKeyGas(m.ParentID);
          var parentSelectOpts = '<option value="founders"' + (curParent === 'founders' ? ' selected' : '') + '>Pengasas (1st Gen)</option>' +
            (STATE.data.members || []).filter(function (pm) { return String(pm.ID) !== String(m.ID); }).map(function (pm) {
              return '<option value="' + esc(pm.ID) + '"' + (curParent === String(pm.ID) ? ' selected' : '') + '>' + esc(pm.Nama) + ' (' + esc(pm.Generasi) + ')</option>';
            }).join('');
          var curOrd = m.Urutan !== undefined && m.Urutan !== '' ? String(m.Urutan) : '';
          var mGc = getGenColorGas(m.Generasi);
          return '<div class="p-3 rounded-xl border text-xs space-y-2" style="background:' + mGc.bg + ';border-color:' + mGc.border + '">' +
            '<div class="flex flex-wrap items-center justify-between gap-2">' +
              '<div class="flex items-center gap-2 min-w-0">' + avatarHtml(m.FotoURL, m.Nama, 'sm') +
              '<span class="truncate"><strong>' + esc(noTag + m.Nama) + '</strong>' + (mAge !== '-' ? (' (' + mAge + ' thn)') : '') + ' &middot; <span class="px-1.5 py-0.5 rounded text-[10px] font-bold" style="background:' + mGc.badgeBg + ';color:' + mGc.badgeText + '">' + esc(m.Generasi) + '</span> &middot; ' + esc(mStat) + ' &middot; ' + esc(m.Status) + (m['Tarikh Pergi'] ? (' &middot; Pergi ' + esc(m['Tarikh Pergi'])) : '') + '</span></div>' +
              '<div class="flex items-center gap-1 shrink-0">' +
                '<button onclick="doMoveMemberOrderGas(\\'' + esc(m.ID) + '\\', -1)" title="Naikkan kedudukan" class="px-2 py-1 rounded-lg border font-bold bg-white cursor-pointer" style="border-color:var(--t-border)">&uarr;</button>' +
                '<button onclick="doMoveMemberOrderGas(\\'' + esc(m.ID) + '\\', 1)" title="Turunkan kedudukan" class="px-2 py-1 rounded-lg border font-bold bg-white cursor-pointer" style="border-color:var(--t-border)">&darr;</button>' +
                '<button onclick="openEditMember(\\'' + esc(m.ID) + '\\')" class="px-2.5 py-1 rounded-lg border font-semibold cursor-pointer bg-white" style="color:var(--t-primary);border-color:var(--t-border)">Edit</button>' +
                '<label class="px-2.5 py-1 rounded-lg font-semibold cursor-pointer bg-white border" style="border-color:var(--t-border);color:var(--t-primary)">Foto<input type="file" accept="image/*" class="hidden" onchange="doUploadMemberAvatar(\\'' + esc(m.ID) + '\\', this)" /></label>' +
                '<button onclick="doDeleteMember(\\'' + esc(m.ID) + '\\')" class="px-2.5 py-1 rounded-lg font-semibold cursor-pointer" style="background:var(--t-soft3);color:var(--t-accent)">Delete</button>' +
              '</div>' +
            '</div>' +
            '<div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">' +
              '<div><label class="block text-[10px] font-bold text-slate-500">Generasi</label><select onchange="doQuickUpdateMemberGas(\\'' + esc(m.ID) + '\\', { generation: this.value })" class="w-full px-2 py-1 rounded-lg border text-[11px] bg-white"><option value="1st Gen"' + (m.Generasi==='1st Gen'?' selected':'') + '>1st Gen</option><option value="2nd Gen"' + (m.Generasi==='2nd Gen'?' selected':'') + '>2nd Gen</option><option value="3rd Gen"' + (m.Generasi==='3rd Gen'?' selected':'') + '>3rd Gen</option></select></div>' +
              '<div><label class="block text-[10px] font-bold text-slate-500">Ibu / Bapa (Hierarki)</label><select onchange="doQuickUpdateMemberGas(\\'' + esc(m.ID) + '\\', { parentId: this.value })" class="w-full px-2 py-1 rounded-lg border text-[11px] bg-white">' + parentSelectOpts + '</select></div>' +
              '<div><label class="block text-[10px] font-bold text-slate-500">Anak ke- (1–15)</label>' + anakKeSelectHtml('', curOrd, 'doQuickUpdateMemberGas(\\'' + esc(m.ID) + '\\', { siblingOrder: this.value })', true) + '</div>' +
              '<div><label class="block text-[10px] font-bold text-slate-500">No. Hierarki (Tersuai)</label><input value="' + esc(m.NoHierarki || '') + '" onchange="doQuickUpdateMemberGas(\\'' + esc(m.ID) + '\\', { customHierarchyNo: this.value })" placeholder="Auto (' + esc(hierAdm.memberNoMap[String(m.ID)] || '-') + ')" class="w-full px-2 py-1 rounded-lg border text-[11px] bg-white" /></div>' +
            '</div>' +
          '</div>';
        }).join('');

        var admSheetUrl = getSetting('googleSheetUrl', '') || (STATE.data && STATE.data.spreadsheetUrl) || '';
        body = editMemberModalHtml() + '<div class="space-y-4">' +
          lockControlsCard +
          '<div class="bg-white rounded-2xl border p-5 space-y-3" style="border-color:var(--t-border)">' +
            '<div class="flex flex-wrap items-center justify-between gap-2">' +
              '<div><h3 class="font-editorial text-base font-bold">' + tr('Segerak Google Sheets / Excel &amp; ~100 Data Dummy', 'Sync Google Sheets / Excel &amp; ~100 Dummy Data') + '</h3>' +
              '<p class="text-xs text-slate-500">' + tr('Edit terus pada tab Google Sheet "Jadual Hierarki Excel" atau muat naik fail template (.xlsx/.xls/.csv). Sistem juga boleh menjana ~100 data dummy (7 cabang 1st Gen).', 'Edit directly in Google Sheet tab "Jadual Hierarki Excel" or upload template file (.xlsx/.xls/.csv). You can also generate ~100 dummy members (7 Gen-1 branches).') + '</p></div>' +
              '<button type="button" onclick="doRefreshPortalGas()" class="px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer bg-white" style="border-color:var(--t-border)">Refresh</button>' +
            '</div>' +
            '<div class="flex flex-wrap gap-2">' +
              '<button onclick="doExportGasExcel()" class="px-3.5 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer" style="background:var(--t-primary)">' + tr('Export Template Excel (.xls)', 'Export Excel Template (.xls)') + '</button>' +
              '<button onclick="doDownloadCsvTemplateGas()" class="px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer bg-white" style="border-color:var(--t-border)">Template Tambah Ahli Keluarga</button>' +
              '<label class="px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer" style="background:var(--t-soft1);color:var(--t-primary);border-color:var(--t-border)">Muat Naik Ahli Keluarga<input type="file" accept=".xlsx,.xls,.csv,.xml" class="hidden" onchange="handleGasTemplateUpload(this)" /></label>' +
              (admSheetUrl ? '<a href="' + esc(admSheetUrl) + '" target="_blank" rel="noopener noreferrer" class="px-3.5 py-2 rounded-xl border text-xs font-semibold bg-white" style="color:#166534;border-color:var(--t-border)">Buka Google Sheet di Google Drive</a>' : '') +
              '<button onclick="doSyncPortalToSheetGas()" class="px-3.5 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer" style="background:var(--t-secondary)">Sync Portal &rarr; Google Sheet</button>' +
              '<button onclick="doSyncSheetToPortalGas()" class="px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer" style="background:var(--t-soft2);color:var(--t-secondary);border-color:var(--t-border)">Sync Google Sheet &rarr; Portal</button>' +
              '<button onclick="doDownloadDummyExcelGas()" class="px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer bg-white" style="color:var(--t-primary);border-color:var(--t-border)">Download Dummy (~100 Ahli)</button>' +
              '<button onclick="doLoadDummyDataGas()" class="px-3.5 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer" style="background:#7C3AED">Jana &amp; Muat ~100 Data Dummy (7 Keluarga 1st Gen)</button>' +
            '</div>' +
          '</div>' +
          '<div class="bg-white rounded-2xl border p-5 space-y-3" style="border-color:var(--t-border)">' +
            '<h3 class="font-editorial text-lg font-bold">Add Ahli Keluarga</h3>' +
            '<div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">' +
              '<div><label class="block text-[11px] font-bold mb-1">Nama Penuh</label><input id="add-nama" placeholder="Nama penuh" class="w-full px-3 py-1.5 rounded-lg border text-xs" /></div>' +
              '<div><label class="block text-[11px] font-bold mb-1">Generasi</label><select id="add-gen" class="w-full px-3 py-1.5 rounded-lg border text-xs bg-white"><option>1st Gen</option><option>2nd Gen</option><option selected>3rd Gen</option></select></div>' +
              '<div><label class="block text-[11px] font-bold mb-1">Carian Keluarga / Ibu Bapa</label><input id="add-parent-search" list="gas-parent-family-choices" oninput="onPickAddMemberFamilyGas(this.value)" placeholder="Taip nama keluarga..." class="w-full px-3 py-1 rounded-lg border text-xs bg-[#F8FCFF] mb-1" /><select id="add-parent" class="w-full px-3 py-1.5 rounded-lg border text-xs bg-white">' + parentOptsAdm + '</select></div>' +
              datePickerHtml('', tr('Tarikh Lahir', 'Birth Date'), '', 'document.getElementById(\\'add-dob\\').value=fromIsoDateGas(this.value)') +
              '<input id="add-dob" type="hidden" value="" />' +
              datePickerHtml('', tr('Tarikh Meninggal (jika ada)', 'Date of Passing (if any)'), '', 'document.getElementById(\\'add-dod\\').value=fromIsoDateGas(this.value)') +
              '<input id="add-dod" type="hidden" value="" />' +
              '<div><label class="block text-[11px] font-bold mb-1">' + tr('Anak ke- (1–15, Auto-laras Hierarki)', 'Child # (1–15, Auto-Align Hierarchy)') + '</label>' + anakKeSelectHtml('add-order', '', '', true) + '</div>' +
              '<div><label class="block text-[11px] font-bold mb-1">' + tr('Status Perkahwinan', 'Marital Status') + '</label><select id="add-marital" class="w-full px-3 py-1.5 rounded-lg border text-xs bg-white"><option value="Bujang">Bujang</option><option value="Berkahwin">Berkahwin</option></select></div>' +
              '<div><label class="block text-[11px] font-bold mb-1">Nama Pasangan (jika ada)</label><input id="add-spouse" list="gas-member-names" placeholder="Nama suami / isteri" class="w-full px-3 py-1.5 rounded-lg border text-xs" /></div>' +
              '<div><label class="block text-[11px] font-bold mb-1">No. Hierarki Tersuai (pilihan)</label><input id="add-custom-no" placeholder="Kosong = Auto" class="w-full px-3 py-1.5 rounded-lg border text-xs" /></div>' +
              '<div><label class="block text-[11px] font-bold mb-1">Lokasi</label><input id="add-loc" placeholder="Lokasi" class="w-full px-3 py-1.5 rounded-lg border text-xs" /></div>' +
              '<div><label class="block text-[11px] font-bold mb-1">Telefon</label><input id="add-phone" placeholder="Telefon" class="w-full px-3 py-1.5 rounded-lg border text-xs" /></div>' +
            '</div>' +
            '<div class="flex gap-2 pt-1"><button onclick="doAddMember()" class="px-4 py-2 rounded-lg text-white text-xs font-semibold cursor-pointer" style="background:var(--t-secondary)">Add Ahli</button><button onclick="document.getElementById(\\'add-nama\\').value=\\'\\';document.getElementById(\\'add-dob\\').value=\\'\\';document.getElementById(\\'add-dod\\').value=\\'\\';document.getElementById(\\'add-order\\').value=\\'\\';document.getElementById(\\'add-spouse\\').value=\\'\\';document.getElementById(\\'add-custom-no\\').value=\\'\\';document.getElementById(\\'add-loc\\').value=\\'\\';document.getElementById(\\'add-phone\\').value=\\'\\';showToast(\\'Borang tambah ahli dikosongkan.\\')" class="px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer" style="background:var(--t-soft3);color:var(--t-accent)">Clear</button></div>' +
          '</div>' +
          '<div class="bg-white rounded-2xl border p-5 space-y-2" style="border-color:var(--t-border)"><div class="flex flex-wrap justify-between items-center gap-2"><h3 class="font-bold text-sm">Approval Queue</h3><div class="flex gap-2"><button onclick="doClearPending()" class="text-xs font-semibold cursor-pointer" style="color:var(--t-primary)">Clear Selesai</button>' + confirmBtnHtml('cat-pending', 'Clear Semua', 'doClearCategory(\\'pending\\')') + '</div></div>' + (pendingHtml || '<p class="text-xs text-slate-400">Tiada permohonan menunggu.</p>') + '</div>' +
          '<div class="bg-white rounded-2xl border p-5 space-y-3" style="border-color:var(--t-border)">' +
            '<div class="flex flex-wrap justify-between items-center gap-2">' +
              '<h3 class="font-bold text-sm">Pengurusan Ahli &amp; Susunan Hierarki (' + STATE.data.members.length + ')</h3>' +
              '<div class="flex flex-wrap items-center gap-1.5">' +
                '<button onclick="doSortMembersByAgeGas(\\'Semua\\')" class="px-2.5 py-1 rounded-lg text-white text-[11px] font-semibold cursor-pointer" style="background:var(--t-primary)">Susun Semua Ikut Umur (Tua &rarr; Muda)</button>' +
                '<button onclick="doSortMembersByAgeGas(\\'1st Gen\\')" class="px-2 py-1 rounded-lg border text-[11px] font-semibold bg-white cursor-pointer" style="border-color:var(--t-border)">Umur 1st Gen</button>' +
                '<button onclick="doSortMembersByAgeGas(\\'2nd Gen\\')" class="px-2 py-1 rounded-lg border text-[11px] font-semibold bg-white cursor-pointer" style="border-color:var(--t-border)">Umur 2nd Gen</button>' +
                '<button onclick="doSortMembersByAgeGas(\\'3rd Gen\\')" class="px-2 py-1 rounded-lg border text-[11px] font-semibold bg-white cursor-pointer" style="border-color:var(--t-border)">Umur 3rd Gen</button>' +
                confirmBtnHtml('cat-ahli', 'Clear Semua Ahli', 'doClearCategory(\\'ahli\\')') +
              '</div>' +
            '</div>' +
            (memberRows || '<p class="text-xs text-slate-400">Tiada rekod ahli.</p>') +
          '</div>' +
        '</div>';
      } else if (STATE.adminSub === 'direktori') {
        var dirSheetUrl = getSetting('googleSheetUrl', '') || (STATE.data && STATE.data.spreadsheetUrl) || '';
        body = '<div class="space-y-4">' +
          '<div class="bg-white rounded-2xl border p-5 space-y-3" style="border-color:var(--t-border)">' +
            '<div class="flex flex-wrap items-center justify-between gap-2">' +
              '<div><h3 class="font-editorial text-lg font-bold">Pengurusan Direktori Keluarga &amp; Segerak Google Drive</h3>' +
              '<p class="text-xs text-slate-500">Admin boleh edit, tambah, pindahkan generasi/keluarga, padam, susun urutan adik-beradik, dan segerakkan dengan Google Sheet di Google Drive.</p></div>' +
              (dirSheetUrl ? '<a href="' + esc(dirSheetUrl) + '" target="_blank" rel="noopener noreferrer" class="px-3.5 py-2 rounded-xl text-white text-xs font-semibold" style="background:#166534">Buka Google Sheet di Google Drive</a>' : '') +
            '</div>' +
            '<div class="flex flex-wrap gap-2 items-center">' +
              '<input id="adm-sheet-url" value="' + esc(dirSheetUrl) + '" placeholder="https://docs.google.com/spreadsheets/d/..." class="flex-1 min-w-[220px] px-3 py-2 rounded-xl border text-xs" />' +
              '<button onclick="doSaveSheetUrlGas()" class="px-3.5 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer" style="background:var(--t-primary)">Simpan Pautan</button>' +
              '<button onclick="doSyncPortalToSheetGas()" class="px-3.5 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer" style="background:var(--t-secondary)">Sync Portal &rarr; Google Sheet</button>' +
              '<button onclick="doSyncSheetToPortalGas()" class="px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer" style="background:var(--t-soft2);color:var(--t-secondary);border-color:var(--t-border)">Sync Google Sheet &rarr; Portal</button>' +
            '</div>' +
          '</div>' +
          renderDirektoriBodyGas(true) +
        '</div>';
      } else if (STATE.adminSub === 'acara') {
        var bRows = STATE.data.banners.map(function (b) {
          return '<div class="p-3 rounded-xl border flex flex-wrap justify-between items-center gap-2 text-xs" style="border-color:var(--t-border)">' +
            '<span><strong>' + esc(b.Tajuk) + '</strong> (' + esc(b.Mula) + ' - ' + esc(b.Tamat) + ')</span>' +
            '<div class="flex items-center gap-1.5">' +
              (b.GambarURL ? '<button onclick="openZoomGas(\\'' + esc(b.GambarURL) + '\\', \\'' + esc(b.Tajuk) + '\\')" class="px-2 py-1 rounded-lg font-semibold cursor-pointer" style="background:var(--t-soft1);color:var(--t-primary)">Lihat Foto</button>' : '') +
              '<label class="px-2 py-1 rounded-lg font-semibold cursor-pointer" style="background:var(--t-soft2);color:var(--t-secondary)">Upload Foto<input type="file" accept="image/*" class="hidden" onchange="doUploadBannerImg(\\'' + esc(b.ID) + '\\', this)" /></label>' +
              '<button onclick="doDeleteBanner(\\'' + esc(b.ID) + '\\')" class="px-2.5 py-1 rounded-lg font-semibold cursor-pointer" style="background:var(--t-soft3);color:var(--t-accent)">Delete</button>' +
            '</div></div>';
        }).join('');
        var rRows = STATE.data.rsvps.map(function (r) {
          return '<div class="p-2.5 rounded-xl border flex justify-between items-center text-xs" style="border-color:var(--t-border)"><span><strong>' + esc(r.NamaKeluarga) + '</strong> (' + esc(r.Bilangan) + ' org)</span><button onclick="doDeleteRsvp(\\'' + esc(r.ID) + '\\')" class="px-2.5 py-1 rounded-lg font-semibold cursor-pointer" style="background:var(--t-soft3);color:var(--t-accent)">Delete</button></div>';
        }).join('');
        body = '<div class="bg-white rounded-2xl border p-5 space-y-4" style="border-color:var(--t-border)">' +
          '<div class="flex justify-between items-center"><h3 class="font-editorial text-lg font-bold">Add Banner Terjadual &amp; Acara</h3>' + confirmBtnHtml('cat-acara', 'Clear Semua Banner', 'doClearCategory(\\'acara\\')') + '</div>' +
          '<div class="grid grid-cols-1 sm:grid-cols-4 gap-2">' +
            '<input id="bn-title" placeholder="Tajuk banner" class="px-3 py-2 rounded-lg border text-xs" />' +
            '<input id="bn-start" type="date" value="2026-12-01" class="px-3 py-2 rounded-lg border text-xs" />' +
            '<input id="bn-end" type="date" value="2026-12-31" class="px-3 py-2 rounded-lg border text-xs" />' +
            '<div class="flex gap-1.5"><button onclick="doAddBanner()" class="flex-1 px-3 py-2 rounded-lg text-white text-xs font-semibold cursor-pointer" style="background:var(--t-secondary)">Add Banner</button><button onclick="document.getElementById(\\'bn-title\\').value=\\'\\';STATE.admBnImgUrl=\\'\\';render();showToast(\\'Borang banner dikosongkan.\\')" class="px-2.5 py-2 rounded-lg text-xs font-semibold cursor-pointer" style="background:var(--t-soft3);color:var(--t-accent)">Clear</button></div>' +
          '</div>' +
          '<div class="flex flex-wrap items-center gap-2">' +
            '<input id="bn-img" value="' + esc(STATE.admBnImgUrl) + '" oninput="STATE.admBnImgUrl=this.value" placeholder="URL Gambar Acara (pilihan)" class="flex-1 px-3 py-1.5 rounded-lg border text-xs" />' +
            '<input type="file" accept="image/*" onchange="compressGasFile(this, 1200, 0.92, function(u){STATE.admBnImgUrl=u;render();})" class="text-[11px]" />' +
          '</div>' +
          '<div class="space-y-2">' + (bRows || '<p class="text-xs text-slate-400">Tiada banner acara.</p>') + '</div>' +
          '<div class="pt-3 border-t space-y-3">' +
            '<div class="flex justify-between items-center"><div class="text-xs font-bold">Add &amp; Urus Rekod RSVP</div>' + confirmBtnHtml('cat-rsvp', 'Clear Semua RSVP', 'doClearCategory(\\'rsvp\\')') + '</div>' +
            '<div class="grid grid-cols-1 sm:grid-cols-4 gap-2">' +
              '<input id="adm-rsvp-fam" list="gas-member-names" placeholder="Nama ahli / keluarga" class="px-3 py-1.5 rounded-lg border text-xs" />' +
              '<input id="adm-rsvp-cnt" type="number" value="2" class="px-3 py-1.5 rounded-lg border text-xs" />' +
              '<input id="adm-rsvp-note" placeholder="Catatan" class="px-3 py-1.5 rounded-lg border text-xs" />' +
              '<div class="flex gap-1.5"><button onclick="doAddRsvpAdmin()" class="flex-1 px-3 py-1.5 rounded-lg text-white text-xs font-semibold cursor-pointer" style="background:var(--t-primary)">Add RSVP</button><button onclick="document.getElementById(\\'adm-rsvp-fam\\').value=\\'\\';document.getElementById(\\'adm-rsvp-note\\').value=\\'\\';showToast(\\'Borang RSVP dikosongkan.\\')" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer" style="background:var(--t-soft3);color:var(--t-accent)">Clear</button></div>' +
            '</div>' +
            '<div class="space-y-1.5">' + (rRows || '<p class="text-xs text-slate-400">Tiada RSVP.</p>') + '</div>' +
          '</div>' +
        '</div>';
      } else if (STATE.adminSub === 'memoir') {
        var memTabsList = getMemoirTabsGas();
        var memTabInputs = memTabsList.map(function (tb, idx) {
          return '<div class="flex items-center gap-1.5">' +
            '<input id="mtab-' + idx + '" value="' + esc(tb) + '" class="flex-1 px-2.5 py-1.5 rounded-lg border text-xs bg-white" />' +
            (memTabsList.length > 1 ? '<button onclick="doDeleteMemoirTabGas(' + idx + ')" class="px-2 py-1.5 rounded-lg text-xs font-semibold cursor-pointer" style="background:var(--t-soft3);color:var(--t-accent)">Padam</button>' : '') +
          '</div>';
        }).join('');
        var memCatOpts = memTabsList.map(function (tb) { return '<option value="' + esc(tb) + '">' + esc(tb) + '</option>'; }).join('');
        var mRows = STATE.data.memoirs.map(function (m) {
          return '<div class="p-3 rounded-xl border flex justify-between items-center gap-2 text-xs" style="border-color:var(--t-border)">' +
            '<span><strong>' + esc(m.Tajuk) + '</strong> (' + esc(m.Acara) + ' &middot; ' + esc(m.Jenis) + ' &middot; ' + esc(m.Status) + ')</span>' +
            '<div class="flex gap-1.5">' +
              (m.Status !== 'Approved' ? '<button onclick="doModMemoir(\\'' + esc(m.ID) + '\\',\\'Approved\\')" class="px-2.5 py-1 rounded-lg text-white font-semibold cursor-pointer" style="background:var(--t-secondary)">Lulus</button>' : '') +
              '<button onclick="doDeleteMemoir(\\'' + esc(m.ID) + '\\')" class="px-2.5 py-1 rounded-lg font-semibold cursor-pointer" style="background:var(--t-soft3);color:var(--t-accent)">Delete</button>' +
            '</div></div>';
        }).join('');
        body = '<div class="space-y-4">' +
          '<div class="bg-white rounded-2xl border p-5 space-y-3" style="border-color:var(--t-border)">' +
            '<div class="flex justify-between items-center"><h3 class="font-editorial text-lg font-bold">' + tr('Urus Tab / Kategori Memoir (Rename &amp; Add)', 'Manage Memoir Tabs (Rename &amp; Add)') + '</h3>' +
            '<button onclick="doResetMemoirTabsGas()" class="text-xs font-semibold cursor-pointer" style="color:var(--t-accent)">Reset Lalai</button></div>' +
            '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">' + memTabInputs + '</div>' +
            '<div class="flex flex-wrap gap-2 pt-1">' +
              '<input id="mtab-new" placeholder="Nama tab memoir baharu..." class="flex-1 px-3 py-1.5 rounded-lg border text-xs" />' +
              '<button onclick="doAddMemoirTabGas()" class="px-3 py-1.5 rounded-lg text-white text-xs font-semibold cursor-pointer" style="background:var(--t-secondary)">+ Add Tab</button>' +
              '<button onclick="doSaveMemoirTabsGas()" class="px-4 py-1.5 rounded-lg text-white text-xs font-semibold cursor-pointer" style="background:var(--t-primary)">Simpan Rename Tab</button>' +
            '</div>' +
          '</div>' +
          '<div class="bg-white rounded-2xl border p-5 space-y-4" style="border-color:var(--t-border)">' +
            '<div class="flex justify-between items-center"><h3 class="font-editorial text-lg font-bold">Add &amp; Moderasi Memoir (Foto / Suara / Video 10s)</h3>' + confirmBtnHtml('cat-memoir', 'Clear Semua Memoir', 'doClearCategory(\\'memoir\\')') + '</div>' +
            '<div class="grid grid-cols-1 sm:grid-cols-4 gap-2">' +
              '<input id="mem-title" placeholder="Tajuk kenangan" class="px-3 py-2 rounded-lg border text-xs" />' +
              '<input id="mem-author" list="gas-member-names" placeholder="cth: Deargold Laiwon" class="px-3 py-2 rounded-lg border text-xs" />' +
              '<select id="mem-group" class="px-3 py-2 rounded-lg border text-xs bg-white">' + memCatOpts + '</select>' +
              '<select id="mem-type" onchange="STATE.admMemType=this.value;STATE.admMemUrl=\\'\\';render()" class="px-3 py-2 rounded-lg border text-xs bg-white"><option value="Foto"' + (STATE.admMemType==='Foto'?' selected':'') + '>Foto</option><option value="Audio"' + (STATE.admMemType==='Audio'?' selected':'') + '>Suara / Audio (10s)</option><option value="Video"' + (STATE.admMemType==='Video'?' selected':'') + '>Video Pendek (Max 10s)</option></select>' +
            '</div>' +
            '<div class="flex flex-wrap items-center gap-2 p-3 rounded-xl border" style="background:var(--t-soft1);border-color:var(--t-border)">' +
              (STATE.admMemType === 'Foto'
                ? '<input type="file" accept="image/*" onchange="compressGasFile(this, 1200, 0.92, function(u){STATE.admMemUrl=u;render();})" class="text-[11px]" />'
                : (STATE.admMemType === 'Audio'
                    ? '<input type="file" accept="audio/*" onchange="handleGasMediaFile(this, \\'audio\\', true)" class="text-[11px]" />'
                    : '<input type="file" accept="video/*" onchange="handleGasMediaFile(this, \\'video\\', true)" class="text-[11px]" />')) +
              '<input id="mem-media" value="' + esc(STATE.admMemUrl) + '" oninput="STATE.admMemUrl=this.value" placeholder="URL Foto / Audio / Video (pilihan)" class="flex-1 px-3 py-1.5 rounded-lg border text-xs bg-white" />' +
            '</div>' +
            '<textarea id="mem-story" rows="2" placeholder="Kisah kenangan..." class="w-full px-3 py-2 rounded-lg border text-xs"></textarea>' +
            '<div class="flex gap-1.5"><button onclick="doAddMemoir()" class="px-4 py-2 rounded-lg text-white text-xs font-semibold cursor-pointer" style="background:var(--t-secondary)">Add Memoir</button><button onclick="document.getElementById(\\'mem-title\\').value=\\'\\';document.getElementById(\\'mem-author\\').value=\\'\\';document.getElementById(\\'mem-story\\').value=\\'\\';STATE.admMemUrl=\\'\\';render();showToast(\\'Borang memoir dikosongkan.\\')" class="px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer" style="background:var(--t-soft3);color:var(--t-accent)">Clear</button></div>' +
            '<div class="space-y-2">' + (mRows || '<p class="text-xs text-slate-400">Tiada rekod memoir.</p>') + '</div>' +
          '</div>' +
        '</div>';
      } else if (STATE.adminSub === 'tabung') {
        var tCats = getTabungCategoriesGas();
        var tCatInputs = tCats.map(function (c, idx) {
          return '<div class="flex items-center gap-1.5">' +
            '<input id="tcat-' + idx + '" value="' + esc(c) + '" class="flex-1 px-2.5 py-1.5 rounded-lg border text-xs bg-white" />' +
            (tCats.length > 1 ? '<button onclick="doDeleteTabungCatGas(' + idx + ')" class="px-2 py-1.5 rounded-lg text-xs font-semibold cursor-pointer" style="background:var(--t-soft3);color:var(--t-accent)">Padam</button>' : '') +
          '</div>';
        }).join('');
        var tCatOpts = tCats.map(function (c) { return '<option value="' + esc(c) + '">' + esc(c) + '</option>'; }).join('');
        var tRows = STATE.data.tabung.map(function (t) {
          return '<div class="p-3 rounded-xl border flex flex-wrap justify-between items-center gap-2 text-xs" style="border-color:var(--t-border)">' +
            '<span><strong>[' + esc(t.Jenis) + (t.Kategori ? (' &middot; ' + esc(t.Kategori)) : '') + ']</strong> ' + esc(t.Keterangan) + ' (RM ' + esc(t.Jumlah) + ' &middot; ' + esc(t.NamaAhli || 'Ahli') + ')</span>' +
            '<div class="flex items-center gap-1.5">' +
              (t.ResitURL ? '<button onclick="openZoomGas(\\'' + esc(t.ResitURL) + '\\', \\'Resit: ' + esc(t.Keterangan) + '\\')" class="px-2 py-1 rounded-lg font-semibold cursor-pointer" style="background:var(--t-soft1);color:var(--t-primary)">Lihat Resit</button>' : '') +
              '<label class="px-2 py-1 rounded-lg font-semibold cursor-pointer" style="background:var(--t-soft2);color:var(--t-secondary)">Upload Resit<input type="file" accept="image/*" class="hidden" onchange="doUploadTabungResit(\\'' + esc(t.ID) + '\\', this)" /></label>' +
              '<button onclick="doDeleteTabung(\\'' + esc(t.ID) + '\\')" class="px-2.5 py-1 rounded-lg font-semibold cursor-pointer" style="background:var(--t-soft3);color:var(--t-accent)">Delete</button>' +
            '</div></div>';
        }).join('');
        body = '<div class="space-y-4">' +
          '<div class="bg-white rounded-2xl border p-5 space-y-3" style="border-color:var(--t-border)">' +
            '<div class="flex justify-between items-center"><h3 class="font-editorial text-lg font-bold">' + tr('Urus Pilihan Jenis Majlis / Kategori Tabung (Add &amp; Rename)', 'Manage Event / Fund Categories (Add &amp; Rename)') + '</h3>' +
            '<button onclick="doResetTabungCatsGas()" class="text-xs font-semibold cursor-pointer" style="color:var(--t-accent)">Reset Lalai</button></div>' +
            '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">' + tCatInputs + '</div>' +
            '<div class="flex flex-wrap gap-2 pt-1">' +
              '<input id="tcat-new" placeholder="Nama pilihan majlis baharu..." class="flex-1 px-3 py-1.5 rounded-lg border text-xs" />' +
              '<button onclick="doAddTabungCatGas()" class="px-3 py-1.5 rounded-lg text-white text-xs font-semibold cursor-pointer" style="background:var(--t-secondary)">+ Add Majlis</button>' +
              '<button onclick="doSaveTabungCatsGas()" class="px-4 py-1.5 rounded-lg text-white text-xs font-semibold cursor-pointer" style="background:var(--t-primary)">Simpan Rename Majlis</button>' +
            '</div>' +
          '</div>' +
          '<div class="bg-white rounded-2xl border p-5 space-y-4" style="border-color:var(--t-border)">' +
            '<div class="flex justify-between items-center"><h3 class="font-editorial text-lg font-bold">Add &amp; Urus Tabung Keluarga + Resit Bukti</h3>' + confirmBtnHtml('cat-tabung', 'Clear Semua Tabung', 'doClearCategory(\\'tabung\\')') + '</div>' +
            '<div class="grid grid-cols-1 sm:grid-cols-5 gap-2">' +
              '<select id="tb-type" class="px-3 py-2 rounded-lg border text-xs bg-white"><option>Masuk</option><option>Keluar</option></select>' +
              '<select id="tb-cat" class="px-3 py-2 rounded-lg border text-xs bg-white">' + tCatOpts + '</select>' +
              '<input id="tb-desc" placeholder="Keterangan" class="px-3 py-2 rounded-lg border text-xs" />' +
              '<input id="tb-amt" type="number" placeholder="Jumlah RM" class="px-3 py-2 rounded-lg border text-xs" />' +
              '<div class="flex gap-1.5"><button onclick="doAddTabung()" class="flex-1 px-3 py-2 rounded-lg text-white text-xs font-semibold cursor-pointer" style="background:var(--t-secondary)">Add Tabung</button><button onclick="document.getElementById(\\'tb-desc\\').value=\\'\\';document.getElementById(\\'tb-amt\\').value=\\'\\';document.getElementById(\\'tb-member\\').value=\\'\\';STATE.admTxReceiptUrl=\\'\\';render();showToast(\\'Borang tabung dikosongkan.\\')" class="px-2.5 py-2 rounded-lg text-xs font-semibold cursor-pointer" style="background:var(--t-soft3);color:var(--t-accent)">Clear</button></div>' +
            '</div>' +
            '<div class="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">' +
              '<input id="tb-member" list="gas-member-names" placeholder="Nama ahli / pembekal" class="px-3 py-1.5 rounded-lg border text-xs" />' +
              '<input id="tb-resit" value="' + esc(STATE.admTxReceiptUrl) + '" oninput="STATE.admTxReceiptUrl=this.value" placeholder="URL Gambar Resit (pilihan)" class="px-3 py-1.5 rounded-lg border text-xs" />' +
              '<input type="file" accept="image/*" onchange="compressGasFile(this, 1200, 0.92, function(u){STATE.admTxReceiptUrl=u;render();})" class="text-[11px]" />' +
            '</div>' +
            '<div class="space-y-2">' + (tRows || '<p class="text-xs text-slate-400">Tiada rekod transaksi.</p>') + '</div>' +
          '</div>' +
        '</div>';
      } else if (STATE.adminSub === 'keselamatan') {
        if (STATE.adminToken && !STATE.dirPinAdmin && window.google && google.script) {
          google.script.run.withSuccessHandler(function (res) {
            if (res && res.pin) { STATE.dirPinAdmin = res.pin; render(); }
          }).getDirectoryPinAdmin(STATE.adminToken);
        }
        var logs = STATE.data.auditLogs.map(function (l, idx) {
          return '<div class="py-1.5 border-b flex justify-between items-center gap-2 text-xs"><span><strong>' + esc(l.Tindakan) + '</strong> &middot; ' + esc(l.Perincian) + ' <span class="text-slate-400">(' + esc(l.Masa) + ')</span></span><button onclick="doDeleteAuditRow(' + idx + ')" class="text-[11px] font-semibold cursor-pointer shrink-0" style="color:var(--t-accent)">Delete</button></div>';
        }).join('');
        var coRows = (STATE.data.coadmins || []).map(function (c) {
          return '<div class="p-2.5 rounded-xl border flex justify-between items-center text-xs" style="background:var(--t-soft1);border-color:var(--t-border)">' +
            '<span><strong>' + esc(c.displayName) + '</strong> (' + esc(c.username) + ') &middot; ' + esc(c.role) + '</span>' +
            '<button onclick="doDeleteCoAdmin(\\'' + esc(c.username) + '\\')" class="px-2.5 py-1 rounded-lg font-semibold cursor-pointer" style="background:var(--t-soft3);color:var(--t-accent)">Delete</button>' +
          '</div>';
        }).join('');
        body = '<div class="grid grid-cols-1 md:grid-cols-2 gap-5">' +
          '<div class="space-y-4">' +
            '<div class="bg-white rounded-2xl border p-5 space-y-3" style="border-color:var(--t-border)">' +
              '<h3 class="font-editorial text-lg font-bold">' + tr('PIN Direktori Keluarga (Paparan Admin Sahaja)', 'Family Directory PIN (Admin Only)') + '</h3>' +
              '<p class="text-xs text-slate-500">' + tr('PIN semasa untuk membuka tab Direktori (tidak dipaparkan di halaman awam):', 'Current PIN to unlock Directory tab (never shown publicly):') + '</p>' +
              '<div class="px-3.5 py-2 rounded-xl border text-sm font-mono font-bold tracking-wider" style="background:var(--t-soft1);border-color:var(--t-border);color:var(--t-primary)">' + esc(STATE.dirPinAdmin || 'emin2026') + '</div>' +
              '<div class="flex gap-2">' +
                '<input id="adm-dir-pin" placeholder="' + tr('PIN baharu (min 4 aksara)', 'New PIN (min 4 chars)') + '" class="flex-1 px-3 py-2 rounded-xl border text-xs" />' +
                '<button onclick="doUpdateDirPinGas()" class="px-4 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer" style="background:var(--t-secondary)">' + tr('Tukar PIN', 'Update PIN') + '</button>' +
              '</div>' +
            '</div>' +
            '<div class="bg-white rounded-2xl border p-5 space-y-3" style="border-color:var(--t-border)">' +
              '<h3 class="font-editorial text-lg font-bold">Tukar Kata Laluan Admin</h3>' +
              '<input id="cp-cur" type="password" placeholder="Kata laluan semasa" class="w-full px-3 py-2 rounded-xl border text-xs" />' +
              '<input id="cp-new" type="password" placeholder="Kata laluan baharu" class="w-full px-3 py-2 rounded-xl border text-xs" />' +
              '<div class="flex gap-2"><button onclick="doChangePw()" class="px-4 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer" style="background:var(--t-primary)">Kemas Kini Kata Laluan</button><button onclick="document.getElementById(\\'cp-cur\\').value=\\'\\';document.getElementById(\\'cp-new\\').value=\\'\\';showToast(\\'Ruangan kata laluan dikosongkan.\\')" class="px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer" style="background:var(--t-soft3);color:var(--t-accent)">Clear</button></div>' +
            '</div>' +
            '<div class="bg-white rounded-2xl border p-5 space-y-3" style="border-color:var(--t-border)">' +
              '<div class="flex justify-between items-center"><h3 class="font-editorial text-lg font-bold">Urus Co-Admin (Add &amp; Delete)</h3>' + confirmBtnHtml('cat-coadmins', 'Clear Semua', 'doClearCategory(\\'coadmins\\')') + '</div>' +
              '<div class="grid grid-cols-2 gap-2">' +
                '<input id="co-user" placeholder="ID pengguna" class="px-3 py-2 rounded-xl border text-xs" />' +
                '<input id="co-name" placeholder="Nama paparan" class="px-3 py-2 rounded-xl border text-xs" />' +
                '<select id="co-role" class="px-3 py-2 rounded-xl border text-xs"><option>Moderator Memoir</option><option>Bendahara Acara</option><option>Super Admin</option></select>' +
                '<input id="co-pw" type="password" placeholder="Kata laluan (min 6)" class="px-3 py-2 rounded-xl border text-xs" />' +
              '</div>' +
              '<div class="flex gap-2">' +
                '<button onclick="doAddCoAdmin()" class="px-4 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer" style="background:var(--t-secondary)">+ Add Co-Admin</button>' +
                '<button onclick="document.getElementById(\\'co-user\\').value=\\'\\';document.getElementById(\\'co-name\\').value=\\'\\';document.getElementById(\\'co-pw\\').value=\\'\\';showToast(\\'Borang Co-Admin dikosongkan.\\')" class="px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer" style="background:var(--t-soft3);color:var(--t-accent)">Clear</button>' +
              '</div>' +
              '<div class="space-y-2">' + (coRows || '<p class="text-xs text-slate-400">Belum ada Co-Admin.</p>') + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="bg-white rounded-2xl border p-5 space-y-2" style="border-color:var(--t-border)">' +
            '<div class="flex justify-between items-center"><h3 class="font-editorial text-lg font-bold">Log Audit</h3>' + confirmBtnHtml('cat-audit', 'Clear Semua Log', 'doClearCategory(\\'audit\\')') + '</div>' +
            '<div class="max-h-72 overflow-y-auto">' + (logs || '<p class="text-xs text-slate-400">Tiada log.</p>') + '</div>' +
          '</div>' +
        '</div>';
      } else {
        var sysSheetUrl = getSetting('googleSheetUrl', '') || (STATE.data && STATE.data.spreadsheetUrl) || '';
        body = '<div class="space-y-4">' +
          '<div class="bg-white rounded-2xl border p-5 space-y-4" style="border-color:var(--t-border)">' +
            '<h3 class="font-editorial text-lg font-bold">Backup Drive, Peringatan Hari Jadi &amp; Cek Pautan</h3>' +
            '<div class="flex flex-wrap gap-3">' +
              '<button onclick="doBackup()" class="px-4 py-2.5 rounded-xl text-white text-xs font-semibold cursor-pointer" style="background:var(--t-secondary)">Backup ke Google Drive</button>' +
              (sysSheetUrl ? '<a href="' + esc(sysSheetUrl) + '" target="_blank" rel="noopener noreferrer" class="px-4 py-2.5 rounded-xl border text-xs font-semibold bg-white" style="color:#166534;border-color:var(--t-border)">Buka Google Sheet di Google Drive</a>' : '') +
              '<button onclick="doInstallTrigger()" class="px-4 py-2.5 rounded-xl text-white text-xs font-semibold cursor-pointer" style="background:var(--t-primary)">Pasang Trigger Hari Jadi</button>' +
              '<button onclick="doTestBirthdayEmailGas()" class="px-4 py-2.5 rounded-xl text-white text-xs font-semibold cursor-pointer" style="background:#0F766E">Uji Hantar Peringatan Hari Jadi ke deargold.f.laiwon@gmail.com</button>' +
              '<button onclick="doCheckLinks()" class="px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer" style="background:var(--t-soft3);color:var(--t-accent)">Semak Pautan Gambar</button>' +
              (STATE.linkResults.length ? '<button onclick="STATE.linkResults=[];render();showToast(\\'Keputusan semakan pautan dikosongkan.\\')" class="px-4 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer">Clear Semakan</button>' : '') +
            '</div>' +
            (STATE.testEmailStatus ? '<div class="p-3 rounded-xl border text-xs font-semibold" style="background:var(--t-soft1);border-color:var(--t-border);color:var(--t-primary)">' + esc(STATE.testEmailStatus) + '</div>' : '') +
            '<div class="space-y-1">' + STATE.linkResults.map(function (r) { return '<div class="text-xs">' + esc(r.url) + ' — <strong>' + esc(r.status) + '</strong></div>'; }).join('') + '</div>' +
          '</div>' +
          '<div class="bg-white rounded-2xl border-2 p-5 space-y-3" style="border-color:#F43F5E;background:#FFF1F2">' +
            '<h3 class="font-editorial text-lg font-bold text-rose-700">RESET ALL — Kosongkan Semua Data Portal</h3>' +
            '<p class="text-xs text-rose-800">AMARAN: Butang Reset All akan memadam kesemua data ahli keluarga, salasilah, keluarga besar, hari jadi, memoir, acara, tabung, buku ucapan, foto dan kepala keluarga secara kekal. Pengesahan kata laluan Admin diperlukan.</p>' +
            '<div><button onclick="STATE.resetAllModalOpen=true;STATE.resetAllPw=\\'\\';render()" class="px-4 py-2.5 rounded-xl text-white text-xs font-bold cursor-pointer bg-rose-600 hover:bg-rose-700">Reset All (Perlukan Kata Laluan Admin)</button></div>' +
          '</div>' +
        '</div>';
      }

      var resetModal = STATE.resetAllModalOpen
        ? '<div class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4" onclick="STATE.resetAllModalOpen=false;render()">' +
            '<div class="bg-white rounded-3xl max-w-md w-full p-6 border-2 border-rose-500 space-y-4 shadow-2xl" onclick="event.stopPropagation()">' +
              '<div class="flex justify-between items-start gap-2">' +
                '<div><span class="inline-block px-2.5 py-0.5 rounded-lg bg-rose-100 text-rose-700 text-[11px] font-extrabold uppercase tracking-wider">Amaran Keras</span>' +
                '<h3 class="font-editorial text-xl font-bold text-rose-700 mt-1">Sahkan Reset All Portal</h3></div>' +
                '<button onclick="STATE.resetAllModalOpen=false;render()" class="px-2.5 py-1 rounded-full border text-xs font-semibold cursor-pointer">Tutup</button>' +
              '</div>' +
              '<div class="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 leading-relaxed">' +
                'Semua rekod ahli, salasilah, keluarga besar, memoir, acara, RSVP, tabung, buku ucapan, foto dan kepala keluarga akan dipadamkan sepenuhnya dan portal akan menjadi kosong.' +
              '</div>' +
              '<div>' +
                '<label class="block text-xs font-bold text-slate-700 mb-1">Masukkan Kata Laluan Admin Untuk Meneruskan</label>' +
                '<input id="reset-all-pw" type="password" value="' + esc(STATE.resetAllPw || '') + '" oninput="STATE.resetAllPw=this.value" placeholder="Kata laluan Admin..." class="w-full px-3.5 py-2.5 rounded-xl border text-sm" />' +
              '</div>' +
              '<div class="flex gap-2 justify-end pt-1">' +
                '<button onclick="STATE.resetAllModalOpen=false;render()" class="px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer bg-white">Batal</button>' +
                '<button onclick="doResetAllWithPasswordGas()" class="px-4 py-2 rounded-xl text-white text-xs font-bold cursor-pointer bg-rose-600 hover:bg-rose-700">SAHKAN RESET ALL</button>' +
              '</div>' +
            '</div>' +
          '</div>'
        : '';

      return previewModalHtml() + resetModal + '<div class="space-y-5">' +
        '<div class="bg-white rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-3" style="border-color:var(--t-border)">' +
          '<h2 class="font-editorial text-2xl font-bold">Panel Admin ' + esc(getPortalTitle()) + '</h2>' +
          '<button onclick="STATE.adminToken=null;render();showToast(\\'Log keluar berjaya.\\')" class="px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer" style="border-color:var(--t-border);background:var(--t-soft3);color:var(--t-accent)">Log Keluar</button>' +
        '</div>' +
        '<div class="flex flex-wrap gap-2 overflow-x-auto pb-1">' + subTabs + '</div>' +
        body +
      '</div>';
    }

    function doClaim() {
      var pw = document.getElementById('claim-pw').value;
      google.script.run.withSuccessHandler(function (res) { STATE.adminToken = res.token; showToast('Akaun Admin diaktifkan.'); load(); }).withFailureHandler(showErr).claimFirstAdminPassword(pw);
    }
    function doLogin() {
      var un = document.getElementById('login-user').value;
      var pw = document.getElementById('login-pw').value;
      google.script.run.withSuccessHandler(function (res) {
        STATE.adminToken = res.token;
        STATE.adminRole = res.role || 'Super Admin';
        if (res.directoryPin) STATE.dirPinAdmin = res.directoryPin;
        render();
        showToast('Log masuk berjaya.');
      }).withFailureHandler(showErr).loginAdmin(pw, un);
    }
    function doAddCoAdmin() {
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Co-Admin berjaya ditambah.'); }).withFailureHandler(showErr).addCoAdmin(STATE.adminToken, {
        username: document.getElementById('co-user').value,
        displayName: document.getElementById('co-name').value,
        role: document.getElementById('co-role').value,
        password: document.getElementById('co-pw').value
      });
    }
    function doDeleteCoAdmin(username) {
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Co-Admin dipadam.'); }).withFailureHandler(showErr).deleteCoAdmin(STATE.adminToken, username);
    }
    function doUploadClassicPhoto(input) {
      compressGasFile(input, 1400, 0.92, function (url) {
        STATE.classicPhotoDraft = url;
        var el = document.getElementById('ef-photo');
        if (el) el.value = url;
        render();
        showToast('Foto klasik HD sedia. Klik Simpan untuk merekodkan.');
      });
    }
    function doSaveFounders() {
      var photoInput = document.getElementById('ef-photo');
      var photoVal = photoInput ? photoInput.value : (STATE.classicPhotoDraft || '');
      google.script.run.withSuccessHandler(function (res) {
        STATE.data = res;
        STATE.classicPhotoDraft = null;
        render();
        showToast('Potret klasik & butiran kepala keluarga berjaya disimpan.');
      }).withFailureHandler(showErr).updateFounders(STATE.adminToken, {
        classicCouplePhoto: photoVal,
        founders: [
          { Nama: document.getElementById('ef0-name').value, 'Tarikh Lahir': document.getElementById('ef0-dob').value, 'Tarikh Pergi': document.getElementById('ef0-dod').value },
          { Nama: document.getElementById('ef1-name').value, 'Tarikh Lahir': document.getElementById('ef1-dob').value, 'Tarikh Pergi': document.getElementById('ef1-dod').value }
        ]
      });
    }
    function doClearFounders() {
      google.script.run.withSuccessHandler(function (res) {
        STATE.data = res;
        STATE.classicPhotoDraft = null;
        render();
        showToast('Foto & butiran kepala keluarga dikosongkan.');
      }).withFailureHandler(showErr).updateFounders(STATE.adminToken, {
        classicCouplePhoto: '',
        founders: [
          { Nama: '', 'Tarikh Lahir': '', 'Tarikh Pergi': '' },
          { Nama: '', 'Tarikh Lahir': '', 'Tarikh Pergi': '' }
        ]
      });
    }
    function compressGasFile(input, maxDim, quality, cb) {
      var file = input.files && input.files[0];
      if (!file) return;
      var targetDim = Math.max(800, maxDim || 1200);
      var targetQ = Math.max(0.88, quality || 0.92);
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          var scale = Math.min(1, targetDim / Math.max(img.width, img.height));
          var canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          var ctx = canvas.getContext('2d');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          var url = canvas.toDataURL('image/jpeg', targetQ);
          if (url.length > 44000) url = canvas.toDataURL('image/jpeg', 0.84);
          if (url.length > 44000) url = canvas.toDataURL('image/jpeg', 0.74);
          if (url.length > 44000) url = canvas.toDataURL('image/jpeg', 0.62);
          if (url.length > 44000) {
            var c2 = document.createElement('canvas');
            c2.width = Math.max(1, Math.round(canvas.width * 0.72));
            c2.height = Math.max(1, Math.round(canvas.height * 0.72));
            var ctx2 = c2.getContext('2d');
            ctx2.fillStyle = '#FFFFFF';
            ctx2.fillRect(0, 0, c2.width, c2.height);
            ctx2.imageSmoothingEnabled = true;
            ctx2.imageSmoothingQuality = 'high';
            ctx2.drawImage(canvas, 0, 0, c2.width, c2.height);
            url = c2.toDataURL('image/jpeg', 0.78);
          }
          cb(url);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    }
    function doUploadMemberAvatar(memberId, input) {
      compressGasFile(input, 900, 0.92, function (url) {
        google.script.run.withSuccessHandler(function (res) {
          if (res && res.dashboard) {
            STATE.data = res.dashboard;
            render();
            showToast(res.queued ? 'Foto profil dihantar untuk kelulusan Admin. Ahli lain akan melihat sebaik diluluskan.' : 'Foto profil ahli berjaya dikemas kini.');
          } else {
            STATE.data = res;
            render();
            showToast('Foto profil ahli dikemas kini.');
          }
        }).withFailureHandler(showErr).updateMemberPhoto(memberId, url, STATE.adminToken || 'Ahli Keluarga');
      });
    }
    function openNewFamily() {
      STATE.editFamilyId = 'NEW';
      STATE.editFamilyDraft = {
        Suami: '', Isteri: '', NamaKeluarga: '', Generasi: '1st Gen', Lokasi: 'Kota Kinabalu',
        Cabang: 'Anak ke-1', Urutan: '1', AnakKepada: 'husband', ParentID: 'founders', NoHierarki: '',
        TarikhLahirSuami: '', TarikhPergiSuami: '', TarikhLahirIsteri: '', TarikhPergiIsteri: '',
        Telefon: '', FotoKeluarga: '', FotoSuami: '', FotoIsteri: ''
      };
      STATE.editFamilyChildren = [{ id: 'c-' + Date.now(), name: '', birthDate: '', passedDate: '', generation: '2nd Gen', status: 'Hidup', siblingOrder: 1, photoUrl: '' }];
      render();
    }
    function openEditFamily(id) {
      var u = (STATE.data.familyUnits || []).filter(function (x) { return x.ID === id; })[0];
      if (!u) return;
      STATE.editFamilyId = id;
      var ordVal = getUnitOrderGas(u);
      STATE.editFamilyDraft = {
        Suami: u.Suami, Isteri: u.Isteri, NamaKeluarga: u.NamaKeluarga,
        Generasi: u.Generasi || '1st Gen', Lokasi: u.Lokasi, Cabang: u.Cabang,
        Urutan: ordVal < 9999 ? String(ordVal) : '',
        AnakKepada: u.AnakKepada === 'wife' ? 'wife' : 'husband',
        ParentID: normalizeParentKeyGas(u.ParentID || 'founders'),
        NoHierarki: u.NoHierarki || '',
        TarikhLahirSuami: '', TarikhPergiSuami: '', TarikhLahirIsteri: '', TarikhPergiIsteri: '',
        Telefon: u.Telefon,
        FotoKeluarga: u.FotoKeluarga || '', FotoSuami: u.FotoSuami || '', FotoIsteri: u.FotoIsteri || ''
      };
      STATE.editFamilyChildren = parseUnitChildren(u.AnakJSON);
      render();
    }
    function addDraftChildRow() {
      STATE.editFamilyChildren.push({ id: 'c-' + Date.now(), name: '', birthDate: '', passedDate: '', generation: '2nd Gen', status: 'Hidup', siblingOrder: STATE.editFamilyChildren.length + 1, photoUrl: '' });
      render();
    }
    function doSaveFamilyUnit() {
      var hus = document.getElementById('fu-hus').value;
      var wife = document.getElementById('fu-wife').value;
      var fname = document.getElementById('fu-name').value || ('Keluarga ' + hus + ' & ' + wife);
      var ordEl = document.getElementById('fu-order');
      var drEl = document.getElementById('fu-direct-role');
      var parEl = document.getElementById('fu-parent');
      var cusEl = document.getElementById('fu-custom-no');
      var df = STATE.editFamilyDraft || {};
      var genVal = document.getElementById('fu-gen').value;
      var parVal = genVal === '1st Gen' ? 'founders' : ((parEl ? parEl.value : df.ParentID) || 'founders');
      google.script.run.withSuccessHandler(function (res) {
        STATE.data = (res && res.dashboard) ? res.dashboard : res;
        STATE.editFamilyId = null;
        render();
        showToast(res && res.queued ? 'Keluarga besar dipaparkan sementara sehingga Admin meluluskan.' : 'Butiran & gambar keluarga disimpan.');
      }).withFailureHandler(showErr).saveFamilyUnitGas(STATE.adminToken || '', {
        id: STATE.editFamilyId === 'NEW' ? null : STATE.editFamilyId,
        husbandName: hus,
        wifeName: wife,
        husbandBirthDate: df.TarikhLahirSuami || '',
        husbandPassedDate: df.TarikhPergiSuami || '',
        wifeBirthDate: df.TarikhLahirIsteri || '',
        wifePassedDate: df.TarikhPergiIsteri || '',
        familyName: fname,
        generation: genVal,
        location: document.getElementById('fu-loc').value,
        branch: document.getElementById('fu-branch').value,
        siblingOrder: ordEl ? ordEl.value : (df.Urutan || ''),
        directChildRole: drEl ? drEl.value : (df.AnakKepada || 'husband'),
        parentId: parVal,
        customHierarchyNo: cusEl ? cusEl.value : (df.NoHierarki || ''),
        phone: document.getElementById('fu-phone').value,
        familyPhotoUrl: document.getElementById('fu-famphoto').value || df.FotoKeluarga || '',
        husbandPhotoUrl: document.getElementById('fu-husphoto').value || df.FotoSuami || '',
        wifePhotoUrl: document.getElementById('fu-wifephoto').value || df.FotoIsteri || '',
        children: STATE.editFamilyChildren.filter(function (c) { return c.name && c.name.trim() !== ''; })
      });
    }
    function doDeleteFamilyUnit(id) {
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Keluarga besar dipadam.'); }).withFailureHandler(showErr).deleteFamilyUnit(id);
    }
    function doAddChildToUnit(unitId) {
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; STATE.addChildUnitId = null; STATE.addChildPhoto = ''; render(); showToast('Ahli ditambah ke keluarga.'); }).withFailureHandler(showErr).addChildToFamilyUnit(unitId, {
        name: document.getElementById('ac-name').value,
        generation: document.getElementById('ac-gen').value,
        birthDate: document.getElementById('ac-dob').value,
        photoUrl: STATE.addChildPhoto || ''
      });
    }
    function doDeleteChildFromUnit(unitId, childId) {
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Ahli dipadam daripada keluarga.'); }).withFailureHandler(showErr).deleteChildFromFamilyUnit(unitId, childId);
    }
    function doForgot() {
      google.script.run.withSuccessHandler(function (res) {
        STATE.forgotEmailSent = res.email || 'deargold.f.laiwon@gmail.com';
        STATE.forgotOpen = true;
        renderForgotModal();
        showToast('Pautan & kod reset telah dihantar ke ' + STATE.forgotEmailSent);
      }).withFailureHandler(showErr).sendPasswordResetEmail();
    }
    function doSubmitForgotCode() {
      var code = (document.getElementById('fg-code') || {}).value || '';
      var newPw = (document.getElementById('fg-newpw') || {}).value || '';
      if (!code || !newPw) { showToast('Sila masukkan kod pengesahan dan kata laluan baharu.', true); return; }
      google.script.run.withSuccessHandler(function () {
        STATE.forgotOpen = false;
        renderForgotModal();
        showToast('Kata laluan berjaya ditetapkan semula. Sila log masuk.');
      }).withFailureHandler(showErr).resetPasswordWithCode(code, newPw);
    }
    function doResetWithToken() {
      var newPw = document.getElementById('reset-pw').value;
      google.script.run.withSuccessHandler(function () { STATE.resetToken = ''; render(); showToast('Kata laluan baharu disimpan. Sila log masuk.'); }).withFailureHandler(showErr).resetPasswordWithCode(STATE.resetToken, newPw);
    }
    function doSaveTextSettings() {
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Nama keluarga, teks & logo disimpan.'); }).withFailureHandler(showErr).saveSettings(STATE.adminToken, {
        familyTitle: document.getElementById('set-title').value,
        eyebrowText: document.getElementById('set-eyebrow').value,
        heroIntro: document.getElementById('set-intro').value,
        logoUrl: document.getElementById('set-logo').value
      }, 'Mengemas kini nama keluarga, teks & logo');
    }
    function doDeleteLogo() {
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Logo keluarga dipadam.'); }).withFailureHandler(showErr).saveSettings(STATE.adminToken, { logoUrl: '' }, 'Memadam logo keluarga');
    }
    function doUploadLogoFile(input) {
      var file = input.files && input.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          var scale = Math.min(1, 180 / Math.max(img.width, img.height));
          var canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          var dataUrl = canvas.toDataURL('image/png');
          if (dataUrl.length > 40000) dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Logo keluarga dimuat naik.'); }).withFailureHandler(showErr).saveSettings(STATE.adminToken, { logoUrl: dataUrl }, 'Memuat naik logo keluarga');
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    }
    function doSelectTheme(tid) {
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Tema warna dikemas kini.'); }).withFailureHandler(showErr).saveSettings(STATE.adminToken, { colorTheme: tid, customColorEnabled: 'FALSE' }, 'Menukar tema warna kepada ' + tid);
    }
    function doSaveCustomColors() {
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Warna tersuai disimpan.'); }).withFailureHandler(showErr).saveSettings(STATE.adminToken, {
        customColorEnabled: document.getElementById('cc-on').checked ? 'TRUE' : 'FALSE',
        customPrimary: document.getElementById('cc-p').value,
        customSecondary: document.getElementById('cc-s').value,
        customAccent: document.getElementById('cc-a').value
      }, 'Mengemas kini warna tersuai');
    }
    function doResetCustomColors() {
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Warna dikembalikan kepada tema template.'); }).withFailureHandler(showErr).saveSettings(STATE.adminToken, {
        customColorEnabled: 'FALSE'
      }, 'Reset warna tersuai');
    }
    function doSelectFont(fid) {
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Jenis tulisan dikemas kini.'); }).withFailureHandler(showErr).saveSettings(STATE.adminToken, { fontStyle: fid }, 'Menukar jenis tulisan kepada ' + fid);
    }
    function doSaveLayoutMeta() {
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Tetapan layout dikemas kini.'); }).withFailureHandler(showErr).saveSettings(STATE.adminToken, {
        containerWidth: document.getElementById('ly-width').value,
        heroAlign: document.getElementById('ly-align').value
      }, 'Mengemas kini layout halaman');
    }
    function doMoveBlock(idx, dir) {
      var arr = getSetting('blockOrder', 'hero,birthdays,generations,announcements,memoirs,guestbook').split(',').filter(Boolean);
      var target = idx + dir;
      if (target < 0 || target >= arr.length) return;
      var tmp = arr[idx]; arr[idx] = arr[target]; arr[target] = tmp;
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Susunan blok halaman dikemas kini.'); }).withFailureHandler(showErr).saveSettings(STATE.adminToken, { blockOrder: arr.join(',') }, 'Mengubah susunan blok halaman utama');
    }
    function doToggleBlock(bk) {
      var hid = getSetting('hiddenBlocks', '').split(',').filter(Boolean);
      var pos = hid.indexOf(bk);
      if (pos === -1) hid.push(bk); else hid.splice(pos, 1);
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Paparan blok dikemas kini.'); }).withFailureHandler(showErr).saveSettings(STATE.adminToken, { hiddenBlocks: hid.join(',') }, 'Mengemas kini paparan blok ' + bk);
    }
    function doSaveTabs() {
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Nama semua tab utama disimpan.'); }).withFailureHandler(showErr).saveSettings(STATE.adminToken, {
        tab_utama: document.getElementById('rt-utama').value,
        tab_salasilah: document.getElementById('rt-salasilah').value,
        tab_birthday: document.getElementById('rt-birthday').value,
        tab_direktori: document.getElementById('rt-direktori').value,
        tab_memoir: document.getElementById('rt-memoir').value,
        tab_acara: document.getElementById('rt-acara').value,
        tab_admin: document.getElementById('rt-admin').value
      }, 'Rename kesemua tab utama');
    }
    function doResetMainTabs() {
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Nama tab utama dikembalikan ke lalai.'); }).withFailureHandler(showErr).saveSettings(STATE.adminToken, {
        tab_utama: 'Utama', tab_salasilah: 'Salasilah', tab_birthday: 'Birthday',
        tab_direktori: 'Direktori', tab_memoir: 'Memoir', tab_acara: 'Acara & Tabung', tab_admin: 'Admin'
      }, 'Reset nama tab utama');
    }
    function doSaveAdminTabs() {
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Nama semua tab Admin disimpan.'); }).withFailureHandler(showErr).saveSettings(STATE.adminToken, {
        admtab_penampilan: document.getElementById('admrt-penampilan').value,
        admtab_ahli: document.getElementById('admrt-ahli').value,
        admtab_direktori: document.getElementById('admrt-direktori').value,
        admtab_acara: document.getElementById('admrt-acara').value,
        admtab_memoir: document.getElementById('admrt-memoir').value,
        admtab_tabung: document.getElementById('admrt-tabung').value,
        admtab_keselamatan: document.getElementById('admrt-keselamatan').value,
        admtab_sistem: document.getElementById('admrt-sistem').value
      }, 'Rename semua tab Admin');
    }
    function doResetAdminTabs() {
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Nama tab Admin dikembalikan ke lalai.'); }).withFailureHandler(showErr).saveSettings(STATE.adminToken, {
        admtab_penampilan: 'Tema, Tulisan & Layout',
        admtab_ahli: 'Ahli & Kelulusan',
        admtab_direktori: 'Direktori Keluarga',
        admtab_acara: 'Acara, Banner & RSVP',
        admtab_memoir: 'Moderasi Memoir',
        admtab_tabung: 'Tabung Keluarga',
        admtab_keselamatan: 'Keselamatan & Log',
        admtab_sistem: 'Backup & Sistem'
      }, 'Reset nama tab Admin');
    }
    function doSavePhotos() {
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Foto utama disimpan.'); }).withFailureHandler(showErr).saveSettings(STATE.adminToken, {
        heroPhoto1: document.getElementById('hp-1').value,
        heroPhoto2: document.getElementById('hp-2').value,
        heroPhoto3: document.getElementById('hp-3').value
      }, 'Mengemas kini 3 foto halaman utama');
    }
    function doClearPhotos() {
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Semua foto utama dikosongkan.'); }).withFailureHandler(showErr).saveSettings(STATE.adminToken, {
        heroPhoto1: '', heroPhoto2: '', heroPhoto3: ''
      }, 'Mengosongkan 3 foto halaman utama');
    }
    function doToggleLockSetting(key, boolVal) {
      var strVal = boolVal ? 'TRUE' : 'FALSE';
      google.script.run.withSuccessHandler(function (res) {
        STATE.data = res;
        render();
        showToast('Tetapan kawalan edit & generasi ketiga dikemas kini.');
      }).withFailureHandler(showErr).saveSettings(STATE.adminToken, (function () { var o = {}; o[key] = strVal; return o; })(), 'Kemas kini kawalan ' + key);
    }
    function openEditMember(memberId) {
      var m = (STATE.data.members || []).filter(function (x) { return String(x.ID) === String(memberId); })[0];
      if (!m) return;
      STATE.editingMember = {
        memberId: m.ID,
        name: m.Nama || '',
        generation: m.Generasi || '3rd Gen',
        birthDate: m['Tarikh Lahir'] || '',
        passedDate: m['Tarikh Pergi'] || '',
        spouse: m.Pasangan || '',
        maritalStatus: getMaritalStatusGas(m),
        parentId: m.ParentID || 'founders',
        siblingOrder: m.Urutan !== undefined ? String(m.Urutan) : '',
        customHierarchyNo: m.NoHierarki || '',
        location: m.Lokasi || '',
        phone: m.Telefon || '',
        photoUrl: m.FotoURL || '',
        submittedBy: ''
      };
      render();
    }
    function doSaveEditedMember() {
      var em = STATE.editingMember;
      if (!em || !String(em.name || '').trim()) { showToast('Nama ahli diperlukan.', true); return; }
      google.script.run.withSuccessHandler(function (res) {
        STATE.data = res.dashboard || res;
        STATE.editingMember = null;
        render();
        showToast(res.queued ? 'Perubahan ahli dihantar untuk kelulusan Admin.' : 'Maklumat ahli berjaya dikemas kini.');
      }).withFailureHandler(showErr).saveMemberEdit(STATE.adminToken || '', {
        updateType: 'Edit Ahli Direktori',
        targetSection: STATE.tab === 'salasilah' ? 'salasilah' : 'direktori',
        memberId: em.memberId,
        name: em.name,
        generation: em.generation,
        birthDate: em.birthDate,
        passedDate: em.passedDate,
        spouse: em.spouse,
        maritalStatus: em.maritalStatus || 'Bujang',
        parentId: em.parentId,
        siblingOrder: em.siblingOrder,
        customHierarchyNo: em.customHierarchyNo || '',
        location: em.location,
        phone: em.phone,
        photoUrl: em.photoUrl,
        submittedBy: em.submittedBy || 'Ahli Keluarga'
      });
    }
    function doQuickUpdateMemberGas(memberId, patch) {
      google.script.run.withSuccessHandler(function (res) {
        STATE.data = res;
        render();
        showToast('Kedudukan & hierarki ahli berjaya dikemas kini.');
      }).withFailureHandler(showErr).updateMemberHierarchyGas(STATE.adminToken, memberId, patch);
    }
    function doMoveMemberOrderGas(memberId, dirDelta) {
      google.script.run.withSuccessHandler(function (res) {
        STATE.data = res;
        render();
        showToast('Urutan kedudukan ahli diselaraskan.');
      }).withFailureHandler(showErr).moveMemberOrderGas(STATE.adminToken, memberId, dirDelta);
    }
    function doSortMembersByAgeGas(genScope) {
      google.script.run.withSuccessHandler(function (res) {
        STATE.data = res;
        render();
        showToast('Ahli disusun mengikut umur (paling tua di atas) untuk ' + (genScope || 'Semua') + '.');
      }).withFailureHandler(showErr).sortMembersByAgeGas(STATE.adminToken, genScope || 'Semua');
    }
    function openEditBirthday(memberId) {
      var m = (STATE.data.members || []).filter(function (x) { return String(x.ID) === String(memberId); })[0];
      if (!m) return;
      STATE.editingBirthday = {
        memberId: m.ID,
        name: m.Nama || '',
        generation: m.Generasi || '3rd Gen',
        birthDate: m['Tarikh Lahir'] || '',
        passedDate: m['Tarikh Pergi'] || '',
        submittedBy: ''
      };
      render();
    }
    function doSaveBirthdayEdit() {
      var eb = STATE.editingBirthday;
      if (!eb) return;
      google.script.run.withSuccessHandler(function (res) {
        STATE.data = res.dashboard || res;
        STATE.editingBirthday = null;
        render();
        showToast(res.queued ? 'Kemas kini tarikh lahir/meninggal dihantar ke kelulusan Admin.' : 'Tarikh lahir/meninggal berjaya dikemas kini.');
      }).withFailureHandler(showErr).saveMemberEdit(STATE.adminToken || '', {
        updateType: 'Edit Birthday',
        targetSection: 'birthday',
        memberId: eb.memberId,
        name: eb.name,
        generation: eb.generation,
        birthDate: eb.birthDate,
        passedDate: eb.passedDate,
        submittedBy: eb.submittedBy || 'Ahli Keluarga'
      });
    }
    function doSubmitAccessRequest() {
      google.script.run.withSuccessHandler(function (res) {
        STATE.data = res;
        STATE.reqAccessSection = '';
        render();
        showToast('Permohonan akses edit telah dihantar ke Admin!');
      }).withFailureHandler(showErr).requestEditAccess({
        section: STATE.reqAccessSection,
        applicantName: STATE.reqAccessName || 'Ahli Keluarga',
        reason: STATE.reqAccessReason || 'Memohon akses sementara untuk mengemas kini maklumat.'
      });
    }
    function doAddMember() {
      var spVal = (document.getElementById('add-spouse') || {}).value || '';
      var msVal = (document.getElementById('add-marital') || {}).value || (spVal ? 'Berkahwin' : 'Bujang');
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Ahli keluarga baharu ditambah.'); }).withFailureHandler(showErr).addMember(STATE.adminToken, {
        nama: document.getElementById('add-nama').value,
        generasi: document.getElementById('add-gen').value,
        parentId: (document.getElementById('add-parent') || {}).value || 'founders',
        tarikhLahir: document.getElementById('add-dob').value,
        tarikhPergi: (document.getElementById('add-dod') || {}).value || '',
        urutan: (document.getElementById('add-order') || {}).value || '',
        noHierarki: (document.getElementById('add-custom-no') || {}).value || '',
        pasangan: spVal,
        statusPerkahwinan: msVal,
        lokasi: document.getElementById('add-loc').value,
        telefon: document.getElementById('add-phone').value
      });
    }
    function doDeleteMember(id) {
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Ahli keluarga dipadam.'); }).withFailureHandler(showErr).deleteMember(STATE.adminToken, id);
    }
    function doDeleteMemberDirGas(id) {
      google.script.run.withSuccessHandler(function (res) {
        STATE.data = (res && res.dashboard) ? res.dashboard : res;
        STATE.confirmDelId = '';
        render();
        showToast(res && res.queued ? 'Permohonan padam ahli dipaparkan sementara sehingga Admin meluluskan.' : 'Ahli keluarga berjaya dipadam daripada direktori & salasilah.');
      }).withFailureHandler(showErr).requestDeleteMemberGas(STATE.adminToken || '', id, 'Ahli Keluarga');
    }
    function doSubmitPending() {
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Dihantar untuk kelulusan Admin!'); }).withFailureHandler(showErr).submitPendingUpdate({
        memberName: document.getElementById('pu-name').value,
        phone: document.getElementById('pu-phone').value,
        location: document.getElementById('pu-loc').value
      });
    }
    function doApprovePending(id, dec) {
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Permohonan dikemas kini (' + dec + ').'); }).withFailureHandler(showErr).processPendingUpdate(STATE.adminToken, id, dec);
    }
    function doClearPending() {
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Rekod kelulusan yang selesai telah dibersihkan.'); }).withFailureHandler(showErr).clearProcessedPending(STATE.adminToken);
    }
    function doAddBanner() {
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; STATE.admBnImgUrl = ''; render(); showToast('Banner acara ditambah.'); }).withFailureHandler(showErr).addBanner(STATE.adminToken, {
        tajuk: document.getElementById('bn-title').value,
        mula: document.getElementById('bn-start').value,
        tamat: document.getElementById('bn-end').value,
        gambarUrl: (document.getElementById('bn-img') ? document.getElementById('bn-img').value : '') || STATE.admBnImgUrl || ''
      });
    }
    function doUploadBannerImg(bannerId, input) {
      compressGasFile(input, 1200, 0.92, function (url) {
        google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Gambar acara HD berjaya dikemas kini.'); }).withFailureHandler(showErr).updateBannerImage(bannerId, url);
      });
    }
    function doDeleteBanner(id) {
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Banner acara dipadam.'); }).withFailureHandler(showErr).deleteBanner(STATE.adminToken, id);
    }
    function doSubmitRsvp() {
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('RSVP berjaya direkodkan!'); }).withFailureHandler(showErr).submitRsvp({
        familyName: document.getElementById('rsvp-fam').value,
        guestCount: document.getElementById('rsvp-cnt').value,
        notes: document.getElementById('rsvp-note').value
      });
    }
    function doAddRsvpAdmin() {
      var fam = document.getElementById('adm-rsvp-fam').value;
      if (!fam) { showToast('Sila isi nama keluarga untuk RSVP.', true); return; }
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Rekod RSVP ditambah.'); }).withFailureHandler(showErr).submitRsvp({
        familyName: fam,
        guestCount: document.getElementById('adm-rsvp-cnt').value,
        notes: document.getElementById('adm-rsvp-note').value
      });
    }
    function doDeleteRsvp(id) {
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Rekod RSVP dipadam.'); }).withFailureHandler(showErr).deleteRsvp(STATE.adminToken, id);
    }
    function doAddMemoir() {
      google.script.run.withSuccessHandler(function (res) {
        STATE.data = res;
        STATE.admMemUrl = '';
        render();
        showToast('Memoir baharu ditambah.');
      }).withFailureHandler(showErr).addMemoir({
        tajuk: document.getElementById('mem-title').value,
        penulis: document.getElementById('mem-author').value || 'Ahli Keluarga',
        acara: (document.getElementById('mem-group') || {}).value || getMemoirTabsGas()[0],
        jenis: STATE.admMemType || 'Foto',
        mediaUrl: (document.getElementById('mem-media') ? document.getElementById('mem-media').value : '') || STATE.admMemUrl || '',
        kisah: document.getElementById('mem-story').value
      }, STATE.adminToken);
    }
    function doModMemoir(id, act) {
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Status memoir dikemas kini.'); }).withFailureHandler(showErr).moderateMemoir(STATE.adminToken, id, act);
    }
    function doDeleteMemoir(id) {
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Memoir dipadam.'); }).withFailureHandler(showErr).deleteMemoir(STATE.adminToken, id);
    }
    function doAddTabung() {
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; STATE.admTxReceiptUrl = ''; render(); showToast('Transaksi tabung ditambah.'); }).withFailureHandler(showErr).addTabung(STATE.adminToken, {
        jenis: document.getElementById('tb-type').value,
        kategori: (document.getElementById('tb-cat') || {}).value || getTabungCategoriesGas()[0],
        namaAhli: (document.getElementById('tb-member') || {}).value || 'Admin',
        keterangan: document.getElementById('tb-desc').value,
        jumlah: document.getElementById('tb-amt').value,
        resitUrl: (document.getElementById('tb-resit') ? document.getElementById('tb-resit').value : '') || STATE.admTxReceiptUrl || ''
      });
    }
    function doSaveTabungCatsGas() {
      var cats = getTabungCategoriesGas();
      var next = [];
      for (var i = 0; i < cats.length; i++) {
        var el = document.getElementById('tcat-' + i);
        var v = el ? String(el.value || '').trim() : cats[i];
        if (v) next.push(v);
      }
      if (!next.length) { showToast('Sekurang-kurangnya satu pilihan majlis diperlukan.', true); return; }
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Nama pilihan majlis tabung disimpan.'); }).withFailureHandler(showErr).saveSettings(STATE.adminToken, { tabungCategories: next.join('||') }, 'Mengemas kini pilihan kategori tabung');
    }
    function doAddTabungCatGas() {
      var inp = document.getElementById('tcat-new');
      var v = inp ? String(inp.value || '').trim() : '';
      if (!v) return;
      var next = getTabungCategoriesGas().slice();
      next.push(v);
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Pilihan majlis baharu ditambah.'); }).withFailureHandler(showErr).saveSettings(STATE.adminToken, { tabungCategories: next.join('||') }, 'Menambah kategori tabung ' + v);
    }
    function doDeleteTabungCatGas(idx) {
      var next = getTabungCategoriesGas().slice();
      if (next.length <= 1) return;
      next.splice(idx, 1);
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Pilihan majlis dipadam.'); }).withFailureHandler(showErr).saveSettings(STATE.adminToken, { tabungCategories: next.join('||') }, 'Memadam kategori tabung');
    }
    function doResetTabungCatsGas() {
      var def = 'Majlis Keluarga||Yuran Tahunan||Khairat Kematian';
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Pilihan majlis dikembalikan ke lalai.'); }).withFailureHandler(showErr).saveSettings(STATE.adminToken, { tabungCategories: def }, 'Reset kategori tabung');
    }
    function doAddTabungFromAcara() {
      var desc = document.getElementById('ac-tx-desc').value;
      var amt = document.getElementById('ac-tx-amt').value;
      if (!desc || !amt) { showToast('Sila isi keterangan dan jumlah RM.', true); return; }
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; STATE.txReceiptUrl = ''; render(); showToast('Rekod tabung disimpan.'); }).withFailureHandler(showErr).addTabung(STATE.adminToken || '', {
        jenis: document.getElementById('ac-tx-type').value,
        kategori: document.getElementById('ac-tx-cat').value,
        keterangan: desc,
        namaAhli: document.getElementById('ac-tx-member').value || 'Ahli Keluarga',
        jumlah: amt,
        resitUrl: (document.getElementById('ac-tx-resit') ? document.getElementById('ac-tx-resit').value : '') || STATE.txReceiptUrl || ''
      });
    }
    function doUploadTabungResit(tabId, input) {
      compressGasFile(input, 1200, 0.92, function (url) {
        google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Gambar resit HD berjaya dimuat naik.'); }).withFailureHandler(showErr).updateTabungReceipt(tabId, url);
      });
    }
    function doDeleteTabung(id) {
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Rekod tabung dipadam.'); }).withFailureHandler(showErr).deleteTabung(STATE.adminToken, id);
    }
    function openMemberFamily(memberId, unitId) {
      var m = (STATE.data.members || []).filter(function (x) { return String(x.ID) === String(memberId); })[0];
      var u = null;
      if (unitId) {
        u = (STATE.data.familyUnits || []).filter(function (x) { return String(x.ID) === String(unitId); })[0];
      }
      var childFromU = u ? parseUnitChildren(u.AnakJSON).filter(function (c) { return String(c.id) === String(memberId); })[0] : null;
      var mName = m ? m.Nama : (childFromU ? childFromU.name : 'Ahli Keluarga');
      var mGen = m ? m.Generasi : (childFromU ? childFromU.generation : '2nd Gen');
      var mBranch = m ? m.Cabang : (u ? u.Cabang : getPortalTitle());
      var mLower = mName.toLowerCase();
      var matchedUnit = (STATE.data.familyUnits || []).filter(function (x) {
        return String(x.ID) === ('fam-' + memberId) || String(x.Suami || '').toLowerCase() === mLower || String(x.Isteri || '').toLowerCase() === mLower;
      })[0];
      var isWife = matchedUnit && String(matchedUnit.Isteri || '').toLowerCase() === mLower;
      STATE.mfMemberId = memberId;
      STATE.mfMemberName = mName;
      STATE.mfMemberGen = mGen;
      STATE.mfMemberBranch = mBranch;
      STATE.mfMemberBirth = m ? m['Tarikh Lahir'] : (childFromU ? childFromU.birthDate : '');
      STATE.mfSiblingOrder = (m && m.Urutan !== undefined && m.Urutan !== '') ? String(m.Urutan) : '';
      STATE.mfRole = isWife ? 'Isteri' : 'Suami';
      var sp = isWife ? (matchedUnit ? matchedUnit.Suami : '') : ((matchedUnit ? matchedUnit.Isteri : '') || (m ? m.Pasangan : ''));
      STATE.mfSpouse = (sp && sp !== '-' && sp !== 'Pasangan') ? sp : '';
      STATE.mfSpouseBirth = m ? (m.TarikhLahirPasangan || '') : '';
      STATE.mfSpousePassed = m ? (m.TarikhPergiPasangan || '') : '';
      STATE.mfSpousePhoto = isWife ? (matchedUnit ? matchedUnit.FotoSuami || '' : '') : (matchedUnit ? matchedUnit.FotoIsteri || '' : '');
      STATE.mfFamilyPhoto = matchedUnit ? (matchedUnit.FotoKeluarga || '') : '';
      STATE.mfLoc = (matchedUnit ? matchedUnit.Lokasi : '') || (m ? m.Lokasi : '') || 'Kota Kinabalu';
      STATE.mfPhone = (matchedUnit ? matchedUnit.Telefon : '') || (m ? m.Telefon : '') || '';
      var unitChildren = matchedUnit ? parseUnitChildren(matchedUnit.AnakJSON) : [];
      var directChildren = sortSiblingsGas((STATE.data.members || []).filter(function (x) { return String(x.ParentID) === String(memberId); }));
      var map = {};
      unitChildren.forEach(function (c) { map[c.id] = c; });
      directChildren.forEach(function (cm) {
        if (!map[cm.ID]) map[cm.ID] = { id: cm.ID, name: cm.Nama, generation: cm.Generasi, birthDate: cm['Tarikh Lahir'], passedDate: cm['Tarikh Pergi'] || '', status: cm.Status, photoUrl: cm.FotoURL || '', siblingOrder: cm.Urutan || '' };
      });
      var arr = Object.keys(map).map(function (k) { return map[k]; });
      var defGen = mGen === '1st Gen' ? '2nd Gen' : '3rd Gen';
      STATE.mfChildren = arr.length ? arr : [{ id: 'child-' + Date.now(), name: '', generation: defGen, birthDate: '', passedDate: '', status: 'Hidup', siblingOrder: 1, photoUrl: '' }];
      render();
    }
    function addMfChildRow() {
      var defGen = STATE.mfMemberGen === '1st Gen' ? '2nd Gen' : '3rd Gen';
      STATE.mfChildren.push({ id: 'child-' + Date.now() + '-' + STATE.mfChildren.length, name: '', generation: defGen, birthDate: '', passedDate: '', status: 'Hidup', photoUrl: '', siblingOrder: STATE.mfChildren.length + 1 });
      render();
    }
    function doSaveMemberFamily() {
      var spEl = document.getElementById('mf-spouse');
      var spouseVal = spEl ? spEl.value : STATE.mfSpouse;
      var cleanChildren = STATE.mfChildren.filter(function (c) { return c.name && c.name.trim() !== ''; }).map(function (c, i) {
        c.siblingOrder = c.siblingOrder ? Number(c.siblingOrder) : (i + 1);
        return c;
      });
      google.script.run.withSuccessHandler(function (res) {
        STATE.data = (res && res.dashboard) ? res.dashboard : res;
        STATE.mfMemberId = null;
        render();
        showToast(res && res.queued ? 'Kemas kini pasangan & anak dipaparkan sementara sehingga Admin meluluskan.' : 'Maklumat pasangan & anak disimpan.');
      }).withFailureHandler(showErr).saveMemberFamilyGas(STATE.adminToken || '', {
        memberId: STATE.mfMemberId,
        memberName: STATE.mfMemberName,
        memberGen: STATE.mfMemberGen,
        memberBranch: STATE.mfMemberBranch,
        memberBirth: STATE.mfMemberBirth,
        siblingOrder: STATE.mfSiblingOrder,
        memberRole: STATE.mfRole,
        spouseName: spouseVal,
        spouseBirthDate: STATE.mfSpouseBirth,
        spousePassedDate: STATE.mfSpousePassed,
        spousePhotoUrl: STATE.mfSpousePhoto,
        familyPhotoUrl: STATE.mfFamilyPhoto,
        location: STATE.mfLoc,
        phone: STATE.mfPhone,
        children: cleanChildren
      });
    }
    function doAddGuestbook() {
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Ucapan berjaya disiarkan!'); }).withFailureHandler(showErr).addGuestbook({
        author: document.getElementById('gb-author').value,
        message: document.getElementById('gb-msg').value
      });
    }
    function doChangePw() {
      google.script.run.withSuccessHandler(function (res) { STATE.adminToken = res.token; showToast('Kata laluan berjaya ditukar!'); }).withFailureHandler(showErr).changeAdminPassword(STATE.adminToken, document.getElementById('cp-cur').value, document.getElementById('cp-new').value);
    }
    function doClearLogs() {
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; STATE.confirmClear = ''; render(); showToast('Log audit dikosongkan.'); }).withFailureHandler(showErr).clearAuditLogs(STATE.adminToken);
    }
    function doDeleteAuditRow(idx) {
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Baris log dipadam.'); }).withFailureHandler(showErr).deleteAuditLogRow(STATE.adminToken, idx);
    }
    function doClearCategory(cat) {
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; STATE.confirmClear = ''; render(); showToast('Semua rekod kategori berjaya dikosongkan.'); }).withFailureHandler(showErr).clearCategoryData(STATE.adminToken, cat);
    }
    function doResetAllWithPasswordGas() {
      var pwEl = document.getElementById('reset-all-pw');
      var pw = pwEl ? String(pwEl.value || '').trim() : String(STATE.resetAllPw || '').trim();
      if (!pw) { showToast('Sila masukkan kata laluan Admin untuk mengesahkan Reset All.', true); return; }
      google.script.run.withSuccessHandler(function (res) {
        STATE.data = res;
        STATE.confirmClear = '';
        STATE.classicPhotoDraft = null;
        STATE.resetAllModalOpen = false;
        STATE.resetAllPw = '';
        render();
        showToast('RESET ALL berjaya. Semua data telah dikosongkan dan sedia digunakan.');
      }).withFailureHandler(showErr).clearAllFamilyData(STATE.adminToken, pw);
    }
    function doTestBirthdayEmailGas() {
      STATE.testEmailStatus = 'Sedang menghantar e-mel ujian ke deargold.f.laiwon@gmail.com...';
      render();
      google.script.run.withSuccessHandler(function (res) {
        STATE.testEmailStatus = (res && res.message) ? res.message : 'E-mel ujian peringatan hari jadi berjaya dihantar ke deargold.f.laiwon@gmail.com.';
        render();
        showToast(STATE.testEmailStatus);
      }).withFailureHandler(function (err) {
        STATE.testEmailStatus = 'Gagal: ' + (err && err.message ? err.message : String(err));
        render();
        showErr(err);
      }).testSendBirthdayReminder(STATE.adminToken);
    }
    function doInstallTrigger() {
      google.script.run.withSuccessHandler(function () { showToast('Trigger hari jadi harian berjaya dipasang!'); }).withFailureHandler(showErr).installBirthdayTrigger();
    }
    function doCheckLinks() {
      var urls = [getSetting('logoUrl',''), getSetting('heroPhoto1',''), getSetting('heroPhoto2',''), getSetting('heroPhoto3','')];
      google.script.run.withSuccessHandler(function (res) { STATE.linkResults = res; render(); showToast('Semakan pautan selesai.'); }).withFailureHandler(showErr).checkImageUrls(STATE.adminToken, urls);
    }
    function doSaveSheetUrlGas() {
      var inp = document.getElementById('adm-sheet-url');
      var u = inp ? String(inp.value || '').trim() : '';
      google.script.run.withSuccessHandler(function (res) {
        STATE.data = res;
        render();
        showToast('Pautan Google Sheet Drive disimpan.');
      }).withFailureHandler(showErr).saveSettings(STATE.adminToken, { googleSheetUrl: u }, 'Mengemas kini pautan Google Sheet Drive');
    }
    function doBackup() {
      google.script.run.withSuccessHandler(function (res) {
        if (STATE.data && res && res.url) {
          STATE.data.spreadsheetUrl = res.url;
          if (STATE.data.settings) STATE.data.settings.googleSheetUrl = res.url;
        }
        render();
        showToast('Backup berjaya disimpan di Drive: ' + res.fileName);
      }).withFailureHandler(showErr).backupToDrive(STATE.adminToken);
    }

    function doVerifyDirPin() {
      var pEl = document.getElementById('dir-pin-inp');
      var pinVal = pEl ? pEl.value : STATE.dirPinInput;
      google.script.run.withSuccessHandler(function (res) {
        if (res && res.ok) {
          STATE.dirUnlocked = true;
          STATE.dirPinErr = '';
          STATE.dirPinInput = '';
          render();
          showToast(tr('Direktori Keluarga dibuka.', 'Family Directory unlocked.'));
        } else {
          STATE.dirPinErr = tr('PIN Direktori tidak sah. Sila cuba lagi.', 'Invalid Directory PIN. Please try again.');
          render();
        }
      }).withFailureHandler(showErr).verifyDirectoryPin(pinVal);
    }
    function doLockDirGas() {
      STATE.dirUnlocked = false;
      STATE.dirPinInput = '';
      STATE.dirPinErr = '';
      render();
    }
    function doUpdateDirPinGas() {
      var newPin = (document.getElementById('adm-dir-pin') || {}).value || '';
      google.script.run.withSuccessHandler(function (res) {
        STATE.dirPinAdmin = (res && res.pin) ? res.pin : newPin;
        render();
        showToast(tr('PIN Direktori baharu disimpan.', 'New Directory PIN saved.'));
      }).withFailureHandler(showErr).updateDirectoryPin(STATE.adminToken, newPin);
    }
    function doSaveMemoirTabsGas() {
      var tabs = getMemoirTabsGas();
      var next = [];
      for (var i = 0; i < tabs.length; i++) {
        var el = document.getElementById('mtab-' + i);
        var v = el ? String(el.value || '').trim() : tabs[i];
        if (v) next.push(v);
      }
      if (!next.length) { showToast('Sekurang-kurangnya satu tab memoir diperlukan.', true); return; }
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Nama tab memoir disimpan.'); }).withFailureHandler(showErr).saveSettings(STATE.adminToken, { memoirTabs: next.join('||') }, 'Mengemas kini tab memoir');
    }
    function doAddMemoirTabGas() {
      var inp = document.getElementById('mtab-new');
      var v = inp ? String(inp.value || '').trim() : '';
      if (!v) return;
      var next = getMemoirTabsGas().slice();
      next.push(v);
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Tab memoir ditambah.'); }).withFailureHandler(showErr).saveSettings(STATE.adminToken, { memoirTabs: next.join('||') }, 'Menambah tab memoir ' + v);
    }
    function doDeleteMemoirTabGas(idx) {
      var next = getMemoirTabsGas().slice();
      if (next.length <= 1) return;
      next.splice(idx, 1);
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Tab memoir dipadam.'); }).withFailureHandler(showErr).saveSettings(STATE.adminToken, { memoirTabs: next.join('||') }, 'Memadam tab memoir');
    }
    function doResetMemoirTabsGas() {
      var def = 'Annual Family Gathering||Pesta Kaamatan||Lamin Toboh||Kisah Generasi 1';
      google.script.run.withSuccessHandler(function (res) { STATE.data = res; render(); showToast('Tab memoir dikembalikan ke lalai.'); }).withFailureHandler(showErr).saveSettings(STATE.adminToken, { memoirTabs: def }, 'Reset tab memoir');
    }
    var GAS_REC = null;
    var GAS_REC_TIMER = null;
    function toggleGasVoiceRec() {
      if (STATE.memRecActive && GAS_REC) {
        try { GAS_REC.stop(); } catch (e) {}
        return;
      }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        showToast('Pelayar tidak menyokong rakaman suara terus. Sila muat naik fail audio.', true);
        return;
      }
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        var chunks = [];
        var rec = new MediaRecorder(stream);
        GAS_REC = rec;
        STATE.memRecActive = true;
        render();
        rec.ondataavailable = function (ev) { if (ev.data && ev.data.size > 0) chunks.push(ev.data); };
        rec.onstop = function () {
          STATE.memRecActive = false;
          if (GAS_REC_TIMER) { clearTimeout(GAS_REC_TIMER); GAS_REC_TIMER = null; }
          stream.getTracks().forEach(function (tk) { tk.stop(); });
          var blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
          var reader = new FileReader();
          reader.onload = function () {
            var dUrl = String(reader.result || '');
            if (dUrl.length > 46000) {
              showToast('Rakaman melebihi had Google Sheets (50k aksara). Rakam lebih pendek atau tampal URL.', true);
            } else {
              STATE.memFormUrl = dUrl;
              showToast('Rakaman suara berjaya disimpan!');
            }
            render();
          };
          reader.readAsDataURL(blob);
        };
        rec.start();
        GAS_REC_TIMER = setTimeout(function () {
          if (rec.state === 'recording') rec.stop();
        }, 10000);
      }).catch(function () {
        showToast('Akses mikrofon ditolak atau tidak tersedia.', true);
      });
    }
    function handleGasMediaFile(input, kind, isAdmin) {
      var file = input.files && input.files[0];
      if (!file) return;
      function storeUrl(url) {
        if (url.length > 46000) {
          showToast('Saiz fail melebihi had sel Google Sheets (50k aksara). Sila guna fail lebih kecil atau tampal URL Google Drive.', true);
          return;
        }
        if (isAdmin) STATE.admMemUrl = url;
        else STATE.memFormUrl = url;
        render();
        showToast('Fail ' + kind + ' berjaya dimuatkan.');
      }
      if (kind === 'video') {
        var vEl = document.createElement('video');
        vEl.preload = 'metadata';
        vEl.onloadedmetadata = function () {
          try { URL.revokeObjectURL(vEl.src); } catch (e) {}
          if (vEl.duration > 10.5) {
            showToast('Video melebihi had 10 saat (' + vEl.duration.toFixed(1) + 's). Sila pilih video pendek <= 10s.', true);
            return;
          }
          var rd = new FileReader();
          rd.onload = function () { storeUrl(String(rd.result || '')); };
          rd.readAsDataURL(file);
        };
        vEl.src = URL.createObjectURL(file);
      } else {
        var rd = new FileReader();
        rd.onload = function () { storeUrl(String(rd.result || '')); };
        rd.readAsDataURL(file);
      }
    }
    function doSubmitPublicMemoir() {
      var title = (document.getElementById('pm-title') || {}).value || '';
      var author = (document.getElementById('pm-author') || {}).value || 'Ahli Keluarga';
      var acara = (document.getElementById('pm-cat') || {}).value || getMemoirTabsGas()[0];
      var story = (document.getElementById('pm-story') || {}).value || '';
      var url = (document.getElementById('pm-url') ? document.getElementById('pm-url').value : '') || STATE.memFormUrl || '';
      if (!String(title).trim()) { showToast('Sila masukkan tajuk kenangan.', true); return; }
      google.script.run.withSuccessHandler(function (res) {
        STATE.data = res;
        STATE.memFormUrl = '';
        render();
        showToast('Memoir dihantar untuk kelulusan Admin!');
      }).withFailureHandler(showErr).addMemoir({
        tajuk: title,
        penulis: author,
        acara: acara,
        jenis: STATE.memFormType === 'Audio' ? 'Suara' : STATE.memFormType,
        mediaUrl: url,
        kisah: story
      }, '');
    }
    function doExportGasExcel() {
      var eff = getEffectiveGasData();
      var hier = buildGasHierarchyData(eff);
      var parentChoices = getGasParentFamilyChoices(eff, hier.memberNoMap);
      function xEsc(s) {
        return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      }
      function cell(val, styleId, type, extraAttrs) {
        return '<Cell' + (styleId ? (' ss:StyleID="' + styleId + '"') : '') + (extraAttrs || '') + '><Data ss:Type="' + (type || 'String') + '">' + xEsc(val) + '</Data></Cell>';
      }
      var hierRowsXml = '<Row ss:Height="24">' + ['No.', 'Nama', 'Tarikh Lahir', 'Tarikh Meninggal', 'Pasangan', 'Tarikh Lahir Pasangan', 'Tarikh Meninggal Pasangan'].map(function (h) { return cell(h, 'Hdr'); }).join('') + '</Row>';
      hier.rows.forEach(function (r) {
        var st = r.level === 0 ? 'FounderRow' : (r.level === 1 ? 'Gen1Row' : 'BodyRow');
        hierRowsXml += '<Row>' + [r.no, r.name, r.birthDate || '-', r.passedDate || '-', r.spouse || '-', r.spouseBirthDate || '-', r.spousePassedDate || '-'].map(function (v) { return cell(v, st); }).join('') + '</Row>';
      });
      var sumRowsXml = '<Row ss:Height="22">' + ['Gen.', 'Alive', 'Departed'].map(function (h) { return cell(h, 'Hdr'); }).join('') + '</Row>' +
        '<Row>' + cell('1st', 'BodyRow') + cell(String(hier.genSummary['1st Gen'].alive), 'BodyRow', 'Number') + cell(String(hier.genSummary['1st Gen'].departed), 'BodyRow', 'Number') + '</Row>' +
        '<Row>' + cell('2nd', 'BodyRow') + cell(String(hier.genSummary['2nd Gen'].alive), 'BodyRow', 'Number') + cell(String(hier.genSummary['2nd Gen'].departed), 'BodyRow', 'Number') + '</Row>' +
        '<Row>' + cell('3rd', 'BodyRow') + cell(String(hier.genSummary['3rd Gen'].alive), 'BodyRow', 'Number') + cell(String(hier.genSummary['3rd Gen'].departed), 'BodyRow', 'Number') + '</Row>';

      function ageSheetXml(name, list) {
        var rows = '<Row ss:Height="22">' + ['Bil.', 'Name', 'Current Age'].map(function (h) { return cell(h, 'Hdr'); }).join('') + '</Row>';
        list.forEach(function (it, idx) {
          rows += '<Row>' + cell(String(idx + 1), 'BodyRow', 'Number') + cell(it.name, 'BodyRow') + cell(it.age === '-' ? '-' : String(it.age), 'BodyRow', it.age === '-' ? 'String' : 'Number') + '</Row>';
        });
        return '<Worksheet ss:Name="' + xEsc(name) + '"><Table>' + rows + '</Table></Worksheet>';
      }

      var tmplHeaders = ['No. Hierarki (Auto/Isi)', 'Nama', 'Generasi (Pilih)', 'Anak Ke- (1-15)', 'Nama Keluarga / Ibu Bapa (Pilih)', 'Tarikh Lahir (DD/MM/YYYY)', 'Tarikh Meninggal (DD/MM/YYYY)', 'Status (Pilih)', 'Status Perkahwinan (Pilih)', 'Pasangan', 'Lokasi', 'Telefon'];
      var tmplRowsXml = '<Row ss:Height="24">' + tmplHeaders.map(function (h) { return cell(h, 'Hdr'); }).join('') + '</Row>';
      var totalTmplRows = 1;
      hier.rows.forEach(function (r) {
        if (!r.raw) return;
        totalTmplRows++;
        var m = r.raw;
        var pk = normalizeParentKeyGas(m.ParentID);
        var pLabel = 'Ketua Keluarga (1)';
        if (pk !== 'founders') {
          var pHit = parentChoices.filter(function (pc) { return String(pc.id) === String(pk); })[0];
          if (pHit) pLabel = pHit.label;
        }
        var rowFormula = '=IF(RC[1]="","",IF(RC[2]="1st Gen","1."&IF(RC[3]="",1,RC[3]),IF(ISNUMBER(FIND("[",RC[4])),MID(RC[4],FIND("[",RC[4])+1,FIND("]",RC[4])-FIND("[",RC[4])-1)&"."&IF(RC[3]="",1,RC[3]),"1."&IF(RC[3]="",1,RC[3]))))';
        tmplRowsXml += '<Row>' +
          '<Cell ss:StyleID="BodyRow" ss:Formula="' + xEsc(rowFormula) + '"><Data ss:Type="String">' + xEsc(r.no) + '</Data></Cell>' +
          cell(r.name, 'BodyRow') +
          cell(r.generation, 'BodyRow') +
          cell(m.Urutan || '', 'BodyRow') +
          cell(pLabel, 'BodyRow') +
          cell(r.birthDate || '', 'BodyRow') +
          cell(r.passedDate || '', 'BodyRow') +
          cell(m.Status || 'Hidup', 'BodyRow') +
          cell(getMaritalStatusGas(m), 'BodyRow') +
          cell(r.spouse || '', 'BodyRow') +
          cell(m.Lokasi || '', 'BodyRow') +
          cell(m.Telefon || '', 'BodyRow') +
        '</Row>';
      });
      for (var b = 0; b < 30; b++) {
        totalTmplRows++;
        var bFormula = '=IF(RC[1]="","",IF(RC[2]="1st Gen","1."&IF(RC[3]="",1,RC[3]),IF(ISNUMBER(FIND("[",RC[4])),MID(RC[4],FIND("[",RC[4])+1,FIND("]",RC[4])-FIND("[",RC[4])-1)&"."&IF(RC[3]="",1,RC[3]),"1."&IF(RC[3]="",1,RC[3]))))';
        tmplRowsXml += '<Row>' +
          '<Cell ss:StyleID="BodyRow" ss:Formula="' + xEsc(bFormula) + '"><Data ss:Type="String"></Data></Cell>' +
          cell('', 'BodyRow') + cell('3rd Gen', 'BodyRow') + cell('', 'BodyRow') + cell('', 'BodyRow') +
          cell('', 'BodyRow') + cell('', 'BodyRow') + cell('Hidup', 'BodyRow') + cell('Bujang', 'BodyRow') +
          cell('', 'BodyRow') + cell('', 'BodyRow') + cell('', 'BodyRow') +
        '</Row>';
      }

      var refRowsXml = '<Row ss:Height="22">' + ['Pilihan Ibu Bapa / Induk', 'Generasi', 'Anak Ke-', 'Status', 'Status Perkahwinan'].map(function (h) { return cell(h, 'Hdr'); }).join('') + '</Row>';
      var refParents = ['Ketua Keluarga (1)'].concat(parentChoices.map(function (pc) { return pc.label; }));
      var refGens = ['1st Gen', '2nd Gen', '3rd Gen'];
      var refStatuses = ['Hidup', 'Telah Pergi'];
      var refMaritals = ['Bujang', 'Berkahwin'];
      var maxRef = Math.max(refParents.length, 15);
      for (var ri = 0; ri < maxRef; ri++) {
        refRowsXml += '<Row>' +
          cell(refParents[ri] || '', 'BodyRow') +
          cell(refGens[ri] || '', 'BodyRow') +
          cell(ri < 15 ? String(ri + 1) : '', 'BodyRow') +
          cell(refStatuses[ri] || '', 'BodyRow') +
          cell(refMaritals[ri] || '', 'BodyRow') +
        '</Row>';
      }
      var parentListFormula = '=\'Rujukan Pilihan\'!R2C1:R' + (refParents.length + 1) + 'C1';
      var validationsXml =
        '<DataValidation xmlns="urn:schemas-microsoft-com:office:excel"><Range>R2C3:R' + totalTmplRows + 'C3</Range><Type>List</Type><Value>&quot;1st Gen,2nd Gen,3rd Gen&quot;</Value></DataValidation>' +
        '<DataValidation xmlns="urn:schemas-microsoft-com:office:excel"><Range>R2C4:R' + totalTmplRows + 'C4</Range><Type>List</Type><Value>&quot;1,2,3,4,5,6,7,8,9,10,11,12,13,14,15&quot;</Value></DataValidation>' +
        '<DataValidation xmlns="urn:schemas-microsoft-com:office:excel"><Range>R2C5:R' + totalTmplRows + 'C5</Range><Type>List</Type><Value>' + xEsc(parentListFormula) + '</Value></DataValidation>' +
        '<DataValidation xmlns="urn:schemas-microsoft-com:office:excel"><Range>R2C8:R' + totalTmplRows + 'C8</Range><Type>List</Type><Value>&quot;Hidup,Telah Pergi&quot;</Value></DataValidation>' +
        '<DataValidation xmlns="urn:schemas-microsoft-com:office:excel"><Range>R2C9:R' + totalTmplRows + 'C9</Range><Type>List</Type><Value>&quot;Bujang,Berkahwin&quot;</Value></DataValidation>';

      var xml = '<?xml version="1.0" encoding="UTF-8"?>\\n<?mso-application progid="Excel.Sheet"?>\\n' +
        '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet" xmlns:x="urn:schemas-microsoft-com:office:excel">' +
        '<Styles><Style ss:ID="Hdr"><Font ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#1E3A5F" ss:Pattern="Solid"/></Style>' +
        '<Style ss:ID="FounderRow"><Font ss:Bold="1"/><Interior ss:Color="#E0F2FE" ss:Pattern="Solid"/></Style>' +
        '<Style ss:ID="Gen1Row"><Font ss:Bold="1"/><Interior ss:Color="#ECFDF5" ss:Pattern="Solid"/></Style>' +
        '<Style ss:ID="BodyRow"><Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/></Style></Styles>' +
        '<Worksheet ss:Name="Jadual Hierarki"><Table>' + hierRowsXml + '</Table></Worksheet>' +
        '<Worksheet ss:Name="Template Import"><Table>' + tmplRowsXml + '</Table>' + validationsXml + '</Worksheet>' +
        '<Worksheet ss:Name="Rujukan Pilihan"><Table>' + refRowsXml + '</Table></Worksheet>' +
        '<Worksheet ss:Name="Gen Summary"><Table>' + sumRowsXml + '</Table></Worksheet>' +
        ageSheetXml('1st Generation', hier.firstGenList) +
        ageSheetXml('2nd Generation', hier.secondGenList) +
        ageSheetXml('3rd Generation', hier.thirdGenList) +
        '</Workbook>';

      var blob = new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'Template_Hierarki_Direktori_Keluarga.xls';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      showToast('Template Excel (.xls) dengan drop-down & formula hierarki automatik dimuat turun.');
    }

    function onPickEditMemberFamilyGas(val) {
      if (!STATE.editingMember) return;
      STATE.editingMember.familySearch = val;
      var eff = getEffectiveGasData();
      var hier = buildGasHierarchyData(eff);
      var choices = getGasParentFamilyChoices(eff, hier.memberNoMap);
      var q = String(val || '').trim().toLowerCase();
      var hit = choices.filter(function (c) { return c.label.toLowerCase() === q; })[0] ||
        choices.filter(function (c) { return q.length > 2 && c.label.toLowerCase().indexOf(q) !== -1; })[0];
      if (hit) {
        STATE.editingMember.parentId = hit.id;
        STATE.editingMember.generation = hit.suggestedGen;
        render();
      }
    }

    function onPickAddMemberFamilyGas(val) {
      var eff = getEffectiveGasData();
      var hier = buildGasHierarchyData(eff);
      var choices = getGasParentFamilyChoices(eff, hier.memberNoMap);
      var q = String(val || '').trim().toLowerCase();
      var hit = choices.filter(function (c) { return c.label.toLowerCase() === q; })[0] ||
        choices.filter(function (c) { return q.length > 2 && c.label.toLowerCase().indexOf(q) !== -1; })[0];
      if (hit) {
        var pSel = document.getElementById('add-parent');
        var gSel = document.getElementById('add-gen');
        if (pSel) pSel.value = hit.id;
        if (gSel) gSel.value = hit.suggestedGen;
      }
    }

    function doRefreshPortalGas() {
      google.script.run.withSuccessHandler(function (res) {
        STATE.data = res;
        render();
        showToast('Paparan & susunan hierarki telah disegarkan!');
      }).withFailureHandler(showErr).getDashboardData();
    }

    function doSyncPortalToSheetGas() {
      google.script.run.withSuccessHandler(function (res) {
        STATE.data = res;
        render();
        showToast('Data portal disegerakkan ke tab Google Sheet "Jadual Hierarki Excel".');
      }).withFailureHandler(showErr).syncPortalToExcelSheetGas(STATE.adminToken);
    }

    function doSyncSheetToPortalGas() {
      google.script.run.withSuccessHandler(function (res) {
        STATE.data = res;
        render();
        showToast('Perubahan dari Google Sheet "Jadual Hierarki Excel" diselaraskan ke Portal!');
      }).withFailureHandler(showErr).syncExcelSheetToPortalGas(STATE.adminToken);
    }

    function doLoadDummyDataGas() {
      google.script.run.withSuccessHandler(function (res) {
        STATE.data = res;
        render();
        showToast('Berjaya menjana & memuatkan ~100 ahli dummy (7 adik-beradik 1st Gen + Gen 2 & 3)!');
      }).withFailureHandler(showErr).generateDummyDataGas(STATE.adminToken);
    }

    function doDownloadDummyExcelGas() {
      var g1Names = ['Atianah Noemi', 'Nursuhana Helena', 'Flavian Laiwon', 'Didymus Peter', 'Placidus Francis', 'Leberie Marcus', 'Abdon Alponsus'];
      var g1Spouses = ['Abel Majain', 'Haji Roslan', 'Mary Ann Sikul', 'Christina Onggok', 'Beatrice Lajim', 'Roseline Sipin', 'Magdalene John'];
      var g2Firsts = ['Aron', 'Rosemary', 'Darlene', 'Juachim', 'Deargold', 'Gabriel', 'Melissa', 'Farisha', 'Daniel', 'Natasha'];
      var g3Firsts = ['Joshua', 'Hayden', 'Izz', 'Jeremy', 'Naurah', 'Nathaniel', 'McLeroy', 'Dhia', 'Firas', 'Dexter', 'Roxanne', 'Avery'];
      var locs = ['Penampang', 'Kota Kinabalu', 'Tambunan', 'Keningau', 'Papar', 'Tuaran', 'Kuala Lumpur'];
      var csvRows = ['No. Hierarki,Nama,Generasi,Anak Ke-,Nama Keluarga / Ibu Bapa,Tarikh Lahir,Tarikh Meninggal,Status,Status Perkahwinan,Pasangan,Cabang,Lokasi,Telefon'];
      for (var i = 0; i < 7; i++) {
        var g1No = '1.' + (i + 1);
        var g1Loc = locs[i % locs.length];
        csvRows.push([g1No, g1Names[i], '1st Gen', i + 1, 'Ketua Keluarga', '05/03/' + (1957 + i * 2), i === 1 ? '11/09/2021' : '', i === 1 ? 'Telah Pergi' : 'Hidup', 'Berkahwin', g1Spouses[i], 'Anak ke-' + (i + 1), g1Loc, '+6013800100' + i].map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','));
        var g2Count = i < 4 ? 4 : 3;
        for (var j = 0; j < g2Count; j++) {
          var g2No = g1No + '.' + (j + 1);
          var g2Name = g2Firsts[(i * 3 + j) % g2Firsts.length] + ' ' + g1Names[i].split(' ')[0];
          var g2Spouse = j < 3 ? ('Pasangan ' + g2Name.split(' ')[0]) : '';
          csvRows.push([g2No, g2Name, '2nd Gen', j + 1, g1Names[i], '14/06/' + (1980 + i + j * 2), '', 'Hidup', g2Spouse ? 'Berkahwin' : 'Bujang', g2Spouse, 'Anak ke-' + (j + 1), g1Loc, '+6019800200' + j].map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','));
          var g3Count = j < 3 ? 3 : 2;
          for (var k = 0; k < g3Count; k++) {
            var g3No = g2No + '.' + (k + 1);
            var g3Name = g3Firsts[(i * 5 + j * 3 + k) % g3Firsts.length] + ' ' + g2Firsts[(i + j) % g2Firsts.length];
            csvRows.push([g3No, g3Name, '3rd Gen', k + 1, g2Name, '22/08/' + (2007 + (i + j + k) % 18), '', 'Hidup', 'Bujang', '', 'Anak ke-' + (k + 1), locs[(i + k) % locs.length], ''].map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','));
          }
        }
      }
      var blob = new Blob([csvRows.join('\\n')], { type: 'text/csv;charset=utf-8;' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'dummy-data-100-ahli-keluarga.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      showToast('Data dummy ~100 ahli berjaya dimuat turun!');
    }

    function doDownloadCsvTemplateGas() {
      var hier = buildGasHierarchyData(getEffectiveGasData());
      var lines = ['No. Hierarki,Nama,Generasi,Anak Ke-,Nama Keluarga / Ibu Bapa,Tarikh Lahir,Tarikh Meninggal,Status,Status Perkahwinan,Pasangan,Cabang,Lokasi,Telefon,MemberID'];
      hier.rows.forEach(function (r) {
        if (!r.raw) return;
        var m = r.raw;
        var cells = [
          r.no, m.Nama, m.Generasi, m.Urutan || '', '', m['Tarikh Lahir'] || '', m['Tarikh Pergi'] || '',
          m.Status || 'Hidup', getMaritalStatusGas(m), m.Pasangan || '', m.Cabang || '', m.Lokasi || '', m.Telefon || '', m.ID || ''
        ].map(function (v) { return '"' + String(v || '').replace(/"/g, '""') + '"'; });
        lines.push(cells.join(','));
      });
      var blob = new Blob([lines.join('\\n')], { type: 'text/csv;charset=utf-8;' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'template-tambah-ahli-keluarga.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      showToast('Template Tambah Ahli Keluarga (.csv) berjaya dimuat turun.');
    }

    function mapHeaderMatrixGas(matrix) {
      if (!matrix || matrix.length < 2) return [];
      var hdrIdx = 0;
      for (var i = 0; i < Math.min(8, matrix.length); i++) {
        var joined = (matrix[i] || []).join(' ').toLowerCase();
        if (joined.indexOf('nama') !== -1) { hdrIdx = i; break; }
      }
      var hdr = (matrix[hdrIdx] || []).map(function (h) { return String(h || '').toLowerCase().trim(); });
      function findCol(keys) {
        for (var k = 0; k < keys.length; k++) {
          for (var c = 0; c < hdr.length; c++) {
            if (hdr[c].indexOf(keys[k]) !== -1) return c;
          }
        }
        return -1;
      }
      var cNo = findCol(['no. hierarki', 'no.', 'hierarki']);
      var cName = findCol(['nama penuh', 'nama']);
      if (cName === -1) cName = cNo === 0 ? 1 : 0;
      var cGen = findCol(['generasi']);
      var cOrd = findCol(['anak ke', 'urutan']);
      var cPar = findCol(['ibu bapa', 'induk', 'nama keluarga / ibu']);
      var cDob = findCol(['tarikh lahir']);
      var cDod = findCol(['tarikh meninggal', 'tarikh pergi']);
      var cStat = findCol(['status (', 'status']);
      var cMar = findCol(['perkahwinan']);
      var cSp = findCol(['pasangan']);
      var cLoc = findCol(['lokasi']);
      var cPh = findCol(['telefon']);
      var cId = findCol(['memberid', 'id ahli']);
      if (cStat === cMar && cStat !== -1) {
        for (var s = 0; s < hdr.length; s++) {
          if (hdr[s].indexOf('status') !== -1 && hdr[s].indexOf('perkahwinan') === -1) { cStat = s; break; }
        }
      }
      var out = [];
      for (var r = hdrIdx + 1; r < matrix.length; r++) {
        var row = matrix[r] || [];
        var nm = String(row[cName] || '').trim();
        if (!nm) continue;
        out.push({
          hierarchyNo: cNo >= 0 ? String(row[cNo] || '').trim() : '',
          name: nm,
          generation: (cGen >= 0 ? String(row[cGen] || '').trim() : '') || '3rd Gen',
          siblingOrder: cOrd >= 0 ? String(row[cOrd] || '').trim() : '',
          parentName: cPar >= 0 ? String(row[cPar] || '').trim() : '',
          birthDate: cDob >= 0 ? String(row[cDob] || '').trim() : '',
          passedDate: cDod >= 0 ? String(row[cDod] || '').trim() : '',
          status: (cStat >= 0 ? String(row[cStat] || '').trim() : '') || 'Hidup',
          maritalStatus: cMar >= 0 ? String(row[cMar] || '').trim() : '',
          spouse: cSp >= 0 ? String(row[cSp] || '').trim() : '',
          location: cLoc >= 0 ? String(row[cLoc] || '').trim() : '',
          phone: cPh >= 0 ? String(row[cPh] || '').trim() : '',
          memberId: cId >= 0 ? String(row[cId] || '').trim() : ''
        });
      }
      return out;
    }

    function parseGasImportText(text) {
      var trimmed = String(text || '').trim();
      var matrix = [];
      if (trimmed.indexOf('<Workbook') !== -1 || trimmed.indexOf('<Worksheet') !== -1) {
        try {
          var dp = new DOMParser();
          var doc = dp.parseFromString(trimmed, 'text/xml');
          var sheets = doc.getElementsByTagName('Worksheet');
          var targetSheet = sheets[0];
          for (var s = 0; s < sheets.length; s++) {
            var sname = (sheets[s].getAttribute('ss:Name') || '').toLowerCase();
            if (sname.indexOf('template') !== -1 || sname.indexOf('jadual hierarki excel') !== -1) { targetSheet = sheets[s]; break; }
          }
          if (targetSheet) {
            var xRows = targetSheet.getElementsByTagName('Row');
            for (var r = 0; r < xRows.length; r++) {
              var cells = xRows[r].getElementsByTagName('Cell');
              var vals = [];
              var colCursor = 0;
              for (var c = 0; c < cells.length; c++) {
                var idxAttr = cells[c].getAttribute('ss:Index');
                if (idxAttr && Number(idxAttr) > 0) colCursor = Number(idxAttr) - 1;
                var d = cells[c].getElementsByTagName('Data')[0];
                vals[colCursor] = d ? String(d.textContent || '').trim() : '';
                colCursor++;
              }
              matrix.push(vals);
            }
          }
        } catch (ex) {}
        return mapHeaderMatrixGas(matrix);
      }
      var lines = trimmed.split(/\\r?\\n/).filter(function (l) { return l.trim() !== ''; });
      for (var i = 0; i < lines.length; i++) {
        var cols = [];
        var cur = '', inQ = false;
        var ln = lines[i];
        for (var ch = 0; ch < ln.length; ch++) {
          var cc = ln.charAt(ch);
          if (cc === '"') { inQ = !inQ; }
          else if (cc === ',' && !inQ) { cols.push(cur.trim()); cur = ''; }
          else { cur += cc; }
        }
        cols.push(cur.trim());
        matrix.push(cols);
      }
      return mapHeaderMatrixGas(matrix);
    }

    function handleGasTemplateUpload(input) {
      var file = input.files && input.files[0];
      if (!file) return;
      function submitParsedRows(rows) {
        if (!rows || !rows.length) {
          showToast('Tiada baris ahli yang sah ditemui dalam fail yang dimuat naik.', true);
          return;
        }
        google.script.run.withSuccessHandler(function (res) {
          STATE.data = (res && res.dashboard) ? res.dashboard : res;
          render();
          showToast(res && res.queued ? 'Ahli baharu dipaparkan sementara sehingga Admin meluluskan.' : ('Berjaya memuat naik & menyelaraskan ' + rows.length + ' rekod ahli ke direktori!'));
        }).withFailureHandler(showErr).importTemplateRowsGas(STATE.adminToken || 'Ahli Keluarga', rows);
      }
      var fname = String(file.name || '').toLowerCase();
      if (fname.slice(-4) === '.csv' || fname.slice(-4) === '.xml') {
        var trd = new FileReader();
        trd.onload = function () { submitParsedRows(parseGasImportText(String(trd.result || ''))); };
        trd.readAsText(file);
        input.value = '';
        return;
      }
      var brd = new FileReader();
      brd.onload = function () {
        var buf = brd.result;
        try {
          var headTxt = new TextDecoder('utf-8').decode(new Uint8Array(buf).slice(0, 400));
          if (headTxt.indexOf('<?xml') !== -1 || headTxt.indexOf('<Workbook') !== -1 || headTxt.indexOf('<Worksheet') !== -1) {
            var fullTxt = new TextDecoder('utf-8').decode(new Uint8Array(buf));
            submitParsedRows(parseGasImportText(fullTxt));
            return;
          }
        } catch (ex) {}
        if (window.XLSX && window.XLSX.read) {
          try {
            var wb = window.XLSX.read(buf, { type: 'array' });
            var chosen = wb.SheetNames[0];
            for (var si = 0; si < wb.SheetNames.length; si++) {
              var sn = String(wb.SheetNames[si] || '').toLowerCase();
              if (sn.indexOf('template') !== -1 || sn.indexOf('jadual hierarki excel') !== -1) { chosen = wb.SheetNames[si]; break; }
            }
            var matrix = window.XLSX.utils.sheet_to_json(wb.Sheets[chosen], { header: 1, defval: '' });
            submitParsedRows(mapHeaderMatrixGas(matrix));
            return;
          } catch (ex2) {}
        }
        var fallbackRd = new FileReader();
        fallbackRd.onload = function () { submitParsedRows(parseGasImportText(String(fallbackRd.result || ''))); };
        fallbackRd.readAsText(file);
      };
      brd.readAsArrayBuffer(file);
      input.value = '';
    }

    function drawGasFlowchart() {
      var canvas = document.getElementById('gas-flowchart-canvas');
      if (!canvas) return;
      var eff = getEffectiveGasData();
      var hier = buildGasHierarchyData(eff);
      var allRows = hier.rows || [];
      if (!allRows.length) return;

      var focusId = STATE.flowchartFocusId || 'ALL';
      var rows = allRows;
      var rootTitle = getPortalTitle() + ' — Carta Alir Hierarki';
      var baseLevel = 0;

      if (focusId !== 'ALL') {
        var rootRow = allRows.filter(function (r) { return String(r.memberId) === String(focusId); })[0];
        if (rootRow) {
          var allowedIds = {};
          allowedIds[String(rootRow.memberId)] = true;
          var rootNoPrefix = String(rootRow.no || '') + '.';
          var queue = [String(rootRow.memberId)];
          while (queue.length > 0) {
            var pid = queue.shift();
            (eff.members || []).forEach(function (m) {
              if (normalizeParentKeyGas(m.ParentID) === pid && !allowedIds[String(m.ID)]) {
                allowedIds[String(m.ID)] = true;
                queue.push(String(m.ID));
              }
            });
          }
          rows = allRows.filter(function (r) {
            return allowedIds[String(r.memberId)] || (r.no && String(r.no).indexOf(rootNoPrefix) === 0);
          });
          baseLevel = rootRow.level || 0;
          rootTitle = 'Carta Alir Keluarga [' + rootRow.no + '] ' + rootRow.name;
        }
      }

      var groups = [[], [], [], []];
      rows.forEach(function (r) {
        var lv = Math.max(0, Math.min(3, (r.level || 0) - baseLevel));
        groups[lv].push(r);
      });
      var boxW = 195, boxH = 58, gapX = 16, gapY = 74, padX = 30, padY = 64;
      var maxCount = Math.max(1, groups[0].length, groups[1].length, groups[2].length, groups[3].length);
      var width = Math.max(820, Math.min(3400, maxCount * (boxW + gapX) + padX * 2));
      var nonEmptyLevels = groups.filter(function (g) { return g.length > 0; }).length;
      var height = Math.max(400, nonEmptyLevels * (boxH + gapY) + padY + 40);
      canvas.width = width;
      canvas.height = height;

      var ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(rootTitle, padX, 34);

      var posByNo = {};
      var rowIdx = 0;
      groups.forEach(function (grp) {
        if (!grp.length) return;
        var y = padY + rowIdx * (boxH + gapY);
        var cols = Math.max(1, Math.floor((width - padX * 2) / (boxW + gapX)));
        grp.forEach(function (r, idx) {
          var subRow = Math.floor(idx / cols);
          var subCol = idx % cols;
          var x = padX + subCol * (boxW + gapX);
          var yy = y + subRow * (boxH + 14);
          posByNo[String(r.no)] = { x: x, y: yy, cx: x + boxW / 2, top: yy, bottom: yy + boxH };
        });
        rowIdx += Math.max(1, Math.ceil(grp.length / Math.max(1, Math.floor((width - padX * 2) / (boxW + gapX)))));
      });

      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 1.5;
      rows.forEach(function (r) {
        if (!r.no || r.no === '1') return;
        var from = null;
        if (r.raw && r.raw.ParentID && normalizeParentKeyGas(r.raw.ParentID) !== 'founders') {
          var pNoMap = hier.memberNoMap[normalizeParentKeyGas(r.raw.ParentID)];
          if (pNoMap && posByNo[String(pNoMap)]) from = posByNo[String(pNoMap)];
        }
        if (!from) {
          var parts = String(r.no).split('.');
          if (parts.length >= 2) {
            var pNo = parts.slice(0, parts.length - 1).join('.');
            from = posByNo[pNo];
          }
        }
        var to = posByNo[String(r.no)];
        if (from && to) {
          var midY = (from.bottom + to.top) / 2;
          ctx.beginPath();
          ctx.moveTo(from.cx, from.bottom);
          ctx.lineTo(from.cx, midY);
          ctx.lineTo(to.cx, midY);
          ctx.lineTo(to.cx, to.top);
          ctx.stroke();
        }
      });

      rows.forEach(function (r) {
        var pos = posByNo[String(r.no)];
        if (!pos) return;
        var gc = getGenColorGas(r.generation);
        ctx.fillStyle = gc.bg;
        ctx.strokeStyle = gc.border;
        ctx.lineWidth = 2;
        ctx.fillRect(pos.x, pos.y, boxW, boxH);
        ctx.strokeRect(pos.x, pos.y, boxW, boxH);
        ctx.fillStyle = gc.dot;
        ctx.fillRect(pos.x, pos.y, 5, boxH);
        ctx.fillStyle = gc.badgeText;
        ctx.font = 'bold 10px sans-serif';
        ctx.fillText('[' + r.no + '] ' + r.generation, pos.x + 12, pos.y + 16);
        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText(String(r.name || '').slice(0, 24), pos.x + 12, pos.y + 34);
        if (r.spouse) {
          ctx.fillStyle = '#475569';
          ctx.font = '10px sans-serif';
          ctx.fillText('Pasangan: ' + String(r.spouse).slice(0, 20), pos.x + 12, pos.y + 49);
        }
      });
    }

    function downloadGasFlowchartPng() {
      drawGasFlowchart();
      var canvas = document.getElementById('gas-flowchart-canvas');
      if (!canvas) return;
      var a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = 'carta-alir-keluarga.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast('Carta alir gambar PNG berjaya dimuat turun.');
    }

    function downloadGasFlowchartPdf() {
      drawGasFlowchart();
      var canvas = document.getElementById('gas-flowchart-canvas');
      if (!canvas) return;
      var dataUrl = canvas.toDataURL('image/jpeg', 0.92);
      var b64 = dataUrl.split(',')[1];
      var bin = atob(b64);
      var imgBytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) imgBytes[i] = bin.charCodeAt(i);
      var cw = canvas.width, ch = canvas.height;
      var pw = 842, ph = Math.max(595, Math.round((ch / cw) * 842));
      var streamTxt = 'q ' + pw + ' 0 0 ' + ph + ' 0 0 cm /Im1 Do Q\\n';

      function strBytes(s) {
        var out = new Uint8Array(s.length);
        for (var j = 0; j < s.length; j++) out[j] = s.charCodeAt(j) & 0xff;
        return out;
      }
      var chunks = [];
      var offsets = [];
      var curLen = 0;
      function pushPart(u8) { chunks.push(u8); curLen += u8.length; }
      function startObj(id) { offsets[id] = curLen; pushPart(strBytes(id + ' 0 obj\\n')); }
      function endObj() { pushPart(strBytes('\\nendobj\\n')); }

      pushPart(strBytes('%PDF-1.4\\n'));
      startObj(1); pushPart(strBytes('<< /Type /Catalog /Pages 2 0 R >>')); endObj();
      startObj(2); pushPart(strBytes('<< /Type /Pages /Kids [3 0 R] /Count 1 >>')); endObj();
      startObj(3); pushPart(strBytes('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pw + ' ' + ph + '] /Resources << /XObject << /Im1 4 0 R >> >> /Contents 5 0 R >>')); endObj();
      startObj(4);
      pushPart(strBytes('<< /Type /XObject /Subtype /Image /Width ' + cw + ' /Height ' + ch + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + imgBytes.length + ' >>\\nstream\\n'));
      pushPart(imgBytes);
      pushPart(strBytes('\\nendstream'));
      endObj();
      startObj(5);
      pushPart(strBytes('<< /Length ' + streamTxt.length + ' >>\\nstream\\n' + streamTxt + 'endstream'));
      endObj();
      var xrefPos = curLen;
      var xref = 'xref\\n0 6\\n0000000000 65535 f \\n';
      for (var k = 1; k <= 5; k++) {
        var p = String(offsets[k]);
        while (p.length < 10) p = '0' + p;
        xref += p + ' 00000 n \\n';
      }
      xref += 'trailer\\n<< /Size 6 /Root 1 0 R >>\\nstartxref\\n' + xrefPos + '\\n%%EOF';
      pushPart(strBytes(xref));
      var blob = new Blob(chunks, { type: 'application/pdf' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'carta-alir-keluarga.pdf';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      showToast('Carta alir PDF berjaya dimuat turun.');
    }

    load();
  </script>
</body>
</html>
`;

