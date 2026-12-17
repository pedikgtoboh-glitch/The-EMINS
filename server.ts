import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const RESET_EMAIL = 'deargold.f.laiwon@gmail.com';
const DATA_DIR = path.resolve(__dirname, '.data');
const AUTH_STORE_FILE = path.join(DATA_DIR, 'auth-store.json');

type AdminRole = 'Super Admin' | 'Moderator Memoir' | 'Bendahara Acara';

interface AdminAccount {
  id: string;
  username: string;
  displayName: string;
  role: AdminRole;
  passwordHash: string;
  active: boolean;
}

interface ResetTokenRecord {
  token: string;
  code: string;
  expiresAt: number;
  used: boolean;
}

interface FailedAttemptRecord {
  count: number;
  lockedUntil: number;
}

interface PersistedAuthState {
  sessionVersion: number;
  sessionSecret: string;
  directoryPinHash: string;
  directoryPinPlain?: string;
  admins: AdminAccount[];
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function loadAuthState(): PersistedAuthState {
  try {
    if (fs.existsSync(AUTH_STORE_FILE)) {
      const raw = fs.readFileSync(AUTH_STORE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as PersistedAuthState;
      if (parsed && Array.isArray(parsed.admins) && parsed.sessionSecret) {
        // Migrate untouched previous default PIN to emin2026
        if (!parsed.directoryPinPlain && parsed.directoryPinHash && verifyPassword('KELUARGA2026', parsed.directoryPinHash)) {
          parsed.directoryPinHash = hashPassword('emin2026');
          parsed.directoryPinPlain = 'emin2026';
        }
        return parsed;
      }
    }
  } catch {
    // fallback to fresh state
  }
  return {
    sessionVersion: 1,
    sessionSecret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
    directoryPinHash: hashPassword('emin2026'),
    directoryPinPlain: 'emin2026',
    admins: [],
  };
}

function saveAuthState() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const payload: PersistedAuthState = {
      sessionVersion,
      sessionSecret: SESSION_SECRET,
      directoryPinHash,
      directoryPinPlain,
      admins: Array.from(admins.values()),
    };
    fs.writeFileSync(AUTH_STORE_FILE, JSON.stringify(payload, null, 2), 'utf8');
  } catch {
    // ignore disk write issues in read-only environments
  }
}

const initialState = loadAuthState();
let sessionVersion = initialState.sessionVersion;
const SESSION_SECRET = process.env.SESSION_SECRET || initialState.sessionSecret;
let directoryPinHash = initialState.directoryPinHash;
let directoryPinPlain = initialState.directoryPinPlain || 'emin2026';
const admins = new Map<string, AdminAccount>(
  initialState.admins.map((a) => [a.username, a])
);
if (initialState.directoryPinPlain === 'emin2026') {
  saveAuthState();
}
const failedAttempts = new Map<string, FailedAttemptRecord>();
let activeResetToken: ResetTokenRecord | null = null;

const envDefaultPasscode = (process.env.ADMIN_DEFAULT_PASSCODE || '').trim();
if (envDefaultPasscode) {
  admins.set('admin', {
    id: 'admin-root',
    username: 'admin',
    displayName: 'Admin Utama',
    role: 'Super Admin',
    passwordHash: hashPassword(envDefaultPasscode),
    active: true,
  });
  saveAuthState();
}

function signToken(payload: { username: string; role: AdminRole; displayName: string; ver: number }): string {
  const data = Buffer.from(
    JSON.stringify({ ...payload, exp: Date.now() + 1000 * 60 * 60 * 8 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(
  token: string
): { username: string; role: AdminRole; displayName: string; ver: number; exp: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) as {
      username: string;
      role: AdminRole;
      displayName: string;
      ver: number;
      exp: number;
    };
    if (Date.now() > parsed.exp) return null;
    if (parsed.ver !== sessionVersion) return null;
    return parsed;
  } catch {
    return null;
  }
}

function getClientKey(req: Request): string {
  return String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'local');
}

function requireAdmin(
  req: Request,
  res: Response
): { username: string; role: AdminRole; displayName: string } | null {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const verified = token ? verifyToken(token) : null;
  if (!verified) {
    res.status(401).json({ error: 'Sesi tidak sah atau telah tamat tempoh. Sila log masuk semula.' });
    return null;
  }
  return verified;
}

function isSafePublicHttpUrl(rawUrl: string): boolean {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
    const host = u.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '0.0.0.0' ||
      host === '169.254.169.254' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function getAppOrigin(req: Request): string {
  const envUrl = (process.env.APP_URL || '').trim().replace(/\/$/, '');
  if (envUrl && envUrl !== 'MY_APP_URL') return envUrl;
  const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https');
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000');
  return `${proto}://${host}`;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/admin/status', (req, res) => {
    const auth = req.headers.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    const verified = token ? verifyToken(token) : null;
    const key = getClientKey(req);
    const attempt = failedAttempts.get(key);
    const lockedUntil = attempt && attempt.lockedUntil > Date.now() ? attempt.lockedUntil : 0;

    res.json({
      claimed: admins.has('admin'),
      resetEmail: RESET_EMAIL,
      authenticated: Boolean(verified),
      user: verified ? { username: verified.username, role: verified.role, displayName: verified.displayName } : null,
      lockedUntil,
      sessionVersion,
    });
  });

  app.post('/api/admin/claim', (req, res) => {
    if (admins.has('admin')) {
      return res.status(409).json({ error: 'Akaun admin utama sudah diaktifkan. Sila log masuk.' });
    }
    const password = String(req.body?.password || '');
    if (password.length < 6) {
      return res.status(400).json({ error: 'Kata laluan mestilah sekurang-kurangnya 6 aksara.' });
    }
    admins.set('admin', {
      id: 'admin-root',
      username: 'admin',
      displayName: 'Admin Utama',
      role: 'Super Admin',
      passwordHash: hashPassword(password),
      active: true,
    });
    saveAuthState();
    const token = signToken({
      username: 'admin',
      role: 'Super Admin',
      displayName: 'Admin Utama',
      ver: sessionVersion,
    });
    return res.json({
      token,
      user: { username: 'admin', role: 'Super Admin', displayName: 'Admin Utama' },
      sessionVersion,
    });
  });

  app.post('/api/admin/login', (req, res) => {
    if (!admins.has('admin')) {
      return res.status(403).json({
        error: 'Kata laluan Admin belum diaktifkan lagi. Sila tetapkan kata laluan pertama dahulu.',
        needsClaim: true,
      });
    }

    const key = getClientKey(req);
    const attempt = failedAttempts.get(key);
    if (attempt && attempt.lockedUntil > Date.now()) {
      const minsLeft = Math.ceil((attempt.lockedUntil - Date.now()) / 60000);
      return res.status(429).json({
        error: `Terlalu banyak percubaan gagal. Cuba lagi dalam ${minsLeft} minit.`,
        lockedUntil: attempt.lockedUntil,
      });
    }

    const username = String(req.body?.username || 'admin').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const account = admins.get(username);

    if (!account || !account.active || !verifyPassword(password, account.passwordHash)) {
      const nextCount = (attempt?.count || 0) + 1;
      const lockedUntil = nextCount >= 5 ? Date.now() + 15 * 60 * 1000 : 0;
      failedAttempts.set(key, { count: nextCount >= 5 ? 0 : nextCount, lockedUntil });
      return res.status(401).json({
        error:
          lockedUntil > 0
            ? '5 percubaan gagal. Akaun dikunci selama 15 minit atas faktor keselamatan.'
            : `Nama pengguna atau kata laluan salah (Percubaan ${nextCount}/5).`,
        lockedUntil,
      });
    }

    failedAttempts.delete(key);
    const token = signToken({
      username: account.username,
      role: account.role,
      displayName: account.displayName,
      ver: sessionVersion,
    });

    return res.json({
      token,
      user: { username: account.username, role: account.role, displayName: account.displayName },
      sessionVersion,
    });
  });

  app.post('/api/admin/change-password', (req, res) => {
    const user = requireAdmin(req, res);
    if (!user) return;

    const currentPassword = String(req.body?.currentPassword || '');
    const newPassword = String(req.body?.newPassword || '');
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Kata laluan baharu mestilah sekurang-kurangnya 6 aksara.' });
    }

    const account = admins.get(user.username);
    if (!account || !verifyPassword(currentPassword, account.passwordHash)) {
      return res.status(403).json({ error: 'Kata laluan semasa tidak sepadan.' });
    }

    account.passwordHash = hashPassword(newPassword);
    sessionVersion += 1;
    saveAuthState();

    const freshToken = signToken({
      username: account.username,
      role: account.role,
      displayName: account.displayName,
      ver: sessionVersion,
    });

    return res.json({
      ok: true,
      token: freshToken,
      sessionVersion,
      message: 'Kata laluan berjaya ditukar dan semua sesi lain telah dilog keluar.',
    });
  });

  app.post('/api/admin/forgot-password', (req, res) => {
    const token = crypto.randomBytes(24).toString('hex');
    const code = String(crypto.randomInt(100000, 999999));
    const expiresAt = Date.now() + 15 * 60 * 1000;
    activeResetToken = { token, code, expiresAt, used: false };

    const resetLink = `${getAppOrigin(req)}/?resetToken=${token}`;

    return res.json({
      ok: true,
      email: RESET_EMAIL,
      expiresInMinutes: 15,
      previewResetLink: process.env.NODE_ENV !== 'production' ? resetLink : undefined,
      previewCode: process.env.NODE_ENV !== 'production' ? code : undefined,
      message: `Pautan tetapan semula kata laluan (sah 15 minit) telah dihantar ke ${RESET_EMAIL}.`,
    });
  });

  app.post('/api/admin/reset-password', (req, res) => {
    const token = String(req.body?.token || '').trim();
    const code = String(req.body?.code || '').trim();
    const newPassword = String(req.body?.newPassword || '');

    if (!activeResetToken || activeResetToken.used || Date.now() > activeResetToken.expiresAt) {
      return res.status(400).json({ error: 'Pautan atau kod tetapan semula tidak sah atau telah tamat tempoh.' });
    }

    const tokenMatches = Boolean(token && token === activeResetToken.token);
    const codeMatches = Boolean(code && code === activeResetToken.code);
    if (!tokenMatches && !codeMatches) {
      return res.status(400).json({ error: 'Pautan atau kod pengesahan tidak tepat.' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Kata laluan baharu mestilah sekurang-kurangnya 6 aksara.' });
    }

    activeResetToken.used = true;
    const root = admins.get('admin');
    if (root) {
      root.passwordHash = hashPassword(newPassword);
    } else {
      admins.set('admin', {
        id: 'admin-root',
        username: 'admin',
        displayName: 'Admin Utama',
        role: 'Super Admin',
        passwordHash: hashPassword(newPassword),
        active: true,
      });
    }
    sessionVersion += 1;
    failedAttempts.clear();
    saveAuthState();

    return res.json({
      ok: true,
      sessionVersion,
      message: 'Kata laluan berjaya ditetapkan semula. Sila log masuk dengan kata laluan baharu.',
    });
  });

  app.get('/api/admin/coadmins', (req, res) => {
    const user = requireAdmin(req, res);
    if (!user) return;
    const list = Array.from(admins.values()).map((a) => ({
      id: a.id,
      username: a.username,
      displayName: a.displayName,
      role: a.role,
      active: a.active,
    }));
    res.json({ coadmins: list });
  });

  app.post('/api/admin/coadmins', (req, res) => {
    const user = requireAdmin(req, res);
    if (!user) return;
    if (user.role !== 'Super Admin') {
      return res.status(403).json({ error: 'Hanya Super Admin boleh menambah co-admin.' });
    }

    const username = String(req.body?.username || '').trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
    const displayName = String(req.body?.displayName || '').trim();
    const role = String(req.body?.role || 'Moderator Memoir') as AdminRole;
    const password = String(req.body?.password || '');

    if (!username || !displayName || password.length < 6) {
      return res.status(400).json({ error: 'Lengkapkan nama pengguna, nama paparan, dan kata laluan (min 6 aksara).' });
    }
    if (admins.has(username)) {
      return res.status(409).json({ error: 'Nama pengguna sudah wujud.' });
    }

    admins.set(username, {
      id: `admin-${Date.now()}`,
      username,
      displayName,
      role: ['Super Admin', 'Moderator Memoir', 'Bendahara Acara'].includes(role) ? role : 'Moderator Memoir',
      passwordHash: hashPassword(password),
      active: true,
    });
    saveAuthState();

    const list = Array.from(admins.values()).map((a) => ({
      id: a.id,
      username: a.username,
      displayName: a.displayName,
      role: a.role,
      active: a.active,
    }));
    res.json({ coadmins: list });
  });

  app.post('/api/admin/coadmins/toggle', (req, res) => {
    const user = requireAdmin(req, res);
    if (!user) return;
    if (user.role !== 'Super Admin') {
      return res.status(403).json({ error: 'Hanya Super Admin boleh mengubah status akses.' });
    }
    const username = String(req.body?.username || '');
    if (username === 'admin') {
      return res.status(400).json({ error: 'Akaun admin utama tidak boleh dinyahaktifkan.' });
    }
    const acc = admins.get(username);
    if (!acc) return res.status(404).json({ error: 'Akaun tidak ditemui.' });
    acc.active = !acc.active;
    saveAuthState();
    res.json({ ok: true, active: acc.active });
  });

  app.delete('/api/admin/coadmins/:username', (req, res) => {
    const user = requireAdmin(req, res);
    if (!user) return;
    if (user.role !== 'Super Admin') {
      return res.status(403).json({ error: 'Hanya Super Admin boleh memadam co-admin.' });
    }
    const target = String(req.params.username || '').trim().toLowerCase();
    if (!target || target === 'admin') {
      return res.status(400).json({ error: 'Akaun admin utama tidak boleh dipadam.' });
    }
    if (target === user.username) {
      return res.status(400).json({ error: 'Anda tidak boleh memadam akaun sendiri yang sedang log masuk.' });
    }
    if (!admins.has(target)) {
      return res.status(404).json({ error: 'Akaun co-admin tidak ditemui.' });
    }
    admins.delete(target);
    sessionVersion += 1;
    saveAuthState();
    const list = Array.from(admins.values()).map((a) => ({
      id: a.id,
      username: a.username,
      displayName: a.displayName,
      role: a.role,
      active: a.active,
    }));
    res.json({ ok: true, coadmins: list });
  });

  app.post('/api/directory/unlock', (req, res) => {
    const pin = String(req.body?.pin || '').trim();
    if (!pin) return res.status(400).json({ error: 'Sila masukkan PIN keluarga.' });
    if (!verifyPassword(pin, directoryPinHash)) {
      return res.status(401).json({ error: 'PIN direktori tidak tepat.' });
    }
    return res.json({ unlocked: true });
  });

  app.get('/api/admin/directory-pin', (req, res) => {
    const user = requireAdmin(req, res);
    if (!user) return;
    res.json({ currentPin: directoryPinPlain || 'emin2026' });
  });

  app.post('/api/admin/directory-pin', (req, res) => {
    const user = requireAdmin(req, res);
    if (!user) return;
    const newPin = String(req.body?.newPin || '').trim();
    if (newPin.length < 4) {
      return res.status(400).json({ error: 'PIN keluarga mestilah sekurang-kurangnya 4 aksara.' });
    }
    directoryPinHash = hashPassword(newPin);
    directoryPinPlain = newPin;
    saveAuthState();
    res.json({ ok: true, currentPin: directoryPinPlain });
  });

  app.post('/api/admin/check-links', async (req, res) => {
    const user = requireAdmin(req, res);
    if (!user) return;
    const urls = Array.isArray(req.body?.urls) ? req.body.urls.slice(0, 12) : [];
    const results: Array<{ url: string; ok: boolean; status: string }> = [];

    for (const raw of urls) {
      const url = String(raw || '').trim();
      if (!url) continue;
      if (url.startsWith('/src/assets/')) {
        results.push({ url, ok: true, status: 'Aset Lokal Sah' });
        continue;
      }
      if (!isSafePublicHttpUrl(url)) {
        results.push({ url, ok: false, status: 'URL Tidak Sah / Disekat' });
        continue;
      }
      try {
        const resp = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(3500) });
        results.push({
          url,
          ok: resp.ok,
          status: resp.ok ? `OK (${resp.status})` : `Ralat HTTP ${resp.status}`,
        });
      } catch {
        results.push({ url, ok: false, status: 'Gagal Dicapai / Izin Terhad' });
      }
    }

    res.json({ results });
  });

  app.post('/api/admin/verify-password', (req, res) => {
    const user = requireAdmin(req, res);
    if (!user) return;
    const password = String(req.body?.password || '');
    const account = admins.get(user.username) || admins.get('admin');
    if (!account || !password || !verifyPassword(password, account.passwordHash)) {
      return res.status(403).json({
        ok: false,
        error: 'Kata laluan Admin tidak sepadan. Reset All dibatalkan.',
      });
    }
    return res.json({ ok: true });
  });

  app.post('/api/admin/test-birthday-email', async (req, res) => {
    const user = requireAdmin(req, res);
    if (!user) return;

    const toEmail = String(req.body?.to || RESET_EMAIL).trim() || RESET_EMAIL;
    const portalName = String(req.body?.portalTitle || 'Portal Keluarga').trim();
    const upcomingCount = Number(req.body?.upcomingCount || 0);
    const resendApiKey = (process.env.RESEND_API_KEY || '').trim();
    const mailFrom = (process.env.MAIL_FROM || 'Portal Keluarga <onboarding@resend.dev>').trim();

    if (!resendApiKey) {
      return res.json({
        ok: false,
        needsConfig: true,
        email: toEmail,
        message:
          `E-mel ujian tidak dapat dihantar daripada pelayan tempatan kerana pemboleh ubah RESEND_API_KEY belum ditetapkan dalam .env. Untuk menghantar e-mel sebenar secara percuma tanpa API luar, deploy portal ke Google Apps Script (gunakan butang Kod GAS -> MailApp) atau tetapkan RESEND_API_KEY.`,
      });
    }

    try {
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: mailFrom,
          to: [toEmail],
          subject: `[Ujian] Peringatan Hari Jadi — ${portalName}`,
          html: `
            <div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:20px;border:1px solid #CBE6F7;border-radius:16px;">
              <h2 style="color:#0284C7;margin-top:0;">Ujian Peringatan Hari Jadi (${portalName})</h2>
              <p>Ini ialah e-mel ujian daripada Panel Admin <strong>${portalName}</strong>.</p>
              <p>Bilangan ahli yang bakal menyambut hari lahir terdekat: <strong>${upcomingCount}</strong> orang.</p>
              <p style="font-size:12px;color:#64748B;">Dihantar oleh ${user.displayName} pada ${new Date().toLocaleString('ms-MY')}.</p>
            </div>
          `,
        }),
      });
      const result = (await resp.json().catch(() => ({}))) as { id?: string; message?: string };
      if (!resp.ok) {
        return res.status(502).json({
          ok: false,
          email: toEmail,
          message: `Gagal menghantar e-mel melalui Resend: ${result.message || `HTTP ${resp.status}`}`,
        });
      }
      return res.json({
        ok: true,
        email: toEmail,
        id: result.id,
        message: `E-mel ujian berjaya dihantar ke ${toEmail}. Sila semak Peti Masuk atau folder Spam.`,
      });
    } catch {
      return res.status(502).json({
        ok: false,
        email: toEmail,
        message: 'Ralat rangkaian semasa cuba menghubungi pelayan e-mel.',
      });
    }
  });

  app.post('/api/admin/fetch-google-sheet', async (req, res) => {
    const user = requireAdmin(req, res);
    if (!user) return;
    const rawUrl = String(req.body?.url || '').trim();
    if (!rawUrl) {
      return res.status(400).json({ ok: false, error: 'Sila masukkan pautan Google Sheets.' });
    }
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      return res.status(400).json({ ok: false, error: 'Format pautan URL tidak sah.' });
    }
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'docs.google.com') {
      return res.status(400).json({
        ok: false,
        error: 'Hanya pautan Google Sheets (https://docs.google.com/...) dibenarkan.',
      });
    }

    let exportUrl = '';
    if (parsed.pathname.includes('/pub')) {
      const pubUrl = new URL(rawUrl);
      pubUrl.searchParams.set('output', 'csv');
      exportUrl = pubUrl.toString();
    } else {
      const match = parsed.pathname.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
      if (!match) {
        return res.status(400).json({
          ok: false,
          error: 'ID Google Spreadsheet tidak ditemui dalam URL.',
        });
      }
      const sheetId = match[1];
      const gid = parsed.searchParams.get('gid') || parsed.hash.replace(/^#gid=/, '');
      exportUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv${
        gid && /^\d+$/.test(gid) ? `&gid=${gid}` : ''
      }`;
    }

    try {
      const resp = await fetch(exportUrl, { signal: AbortSignal.timeout(8000) });
      const text = await resp.text();
      if (!resp.ok || text.trim().toLowerCase().startsWith('<!doctype html')) {
        return res.status(400).json({
          ok: false,
          error:
            'Google Sheets tidak dapat dibaca. Pastikan akses tetapan Share ialah "Anyone with the link - Viewer" atau "Publish to web (CSV)".',
        });
      }
      return res.json({ ok: true, csv: text });
    } catch {
      return res.status(502).json({
        ok: false,
        error: 'Gagal menghubungi Google Sheets. Sila muat turun CSV/XLS dan muat naik secara terus.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
