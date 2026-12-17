import * as XLSX from 'xlsx';
import {
  buildHierarchyDirectoryData,
  type FamilyMember,
  type FamilyUnit,
  type Founder,
  type GenerationLevel,
  type MaritalStatus,
  type MemberStatus,
} from '../data/familyData';

export interface FamilyImportRow {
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

export interface GenerationColorTheme {
  label: string;
  bgHex: string;
  borderHex: string;
  textHex: string;
  headerHex: string;
  strokeHex: string;
  cardBg: string;
  cardBorder: string;
  badgeBg: string;
  badgeText: string;
  rowBg: string;
  cardClass: string;
  rowClass: string;
  badgeClass: string;
}

export function getGenerationVisualColors(
  gen?: string | null
): GenerationColorTheme {
  const g = String(gen || '').trim();
  if (g === 'Pengasas' || g === '0') {
    return {
      label: 'Pengasas',
      bgHex: '#FDF0F5',
      borderHex: '#F472B6',
      textHex: '#9D174D',
      headerHex: '#BE185D',
      strokeHex: '#BE185D',
      cardBg: 'bg-[#FDF0F5]/85',
      cardBorder: 'border-[#F9A8D4] hover:border-[#BE185D]',
      badgeBg: 'bg-[#FCE7F3]',
      badgeText: 'text-[#BE185D]',
      rowBg: 'bg-[#FDF0F5] text-[#831843] font-bold',
      cardClass: 'bg-[#FDF0F5]/85 border-[#F9A8D4] hover:border-[#BE185D]',
      rowClass: 'bg-[#FDF0F5] text-[#831843] font-bold',
      badgeClass: 'bg-[#FCE7F3] text-[#BE185D] border border-[#F9A8D4]',
    };
  }
  if (g === '1st Gen' || g === '1') {
    return {
      label: '1st Gen',
      bgHex: '#ECF8EE',
      borderHex: '#4ADE80',
      textHex: '#14532D',
      headerHex: '#15803D',
      strokeHex: '#15803D',
      cardBg: 'bg-[#ECF8EE]/75',
      cardBorder: 'border-[#86EFAC] hover:border-[#15803D]',
      badgeBg: 'bg-[#DCFCE7]',
      badgeText: 'text-[#15803D]',
      rowBg: 'bg-[#DCFCE7] text-[#14532D] font-semibold',
      cardClass: 'bg-[#ECF8EE]/75 border-[#86EFAC] hover:border-[#15803D]',
      rowClass: 'bg-[#DCFCE7] text-[#14532D] font-semibold',
      badgeClass: 'bg-[#DCFCE7] text-[#15803D] border border-[#86EFAC]',
    };
  }
  if (g === '2nd Gen' || g === '2') {
    return {
      label: '2nd Gen',
      bgHex: '#E8F4FC',
      borderHex: '#60A5FA',
      textHex: '#0C4A6E',
      headerHex: '#0284C7',
      strokeHex: '#0284C7',
      cardBg: 'bg-[#E8F4FC]/75',
      cardBorder: 'border-[#93C5FD] hover:border-[#0284C7]',
      badgeBg: 'bg-[#E0F2FE]',
      badgeText: 'text-[#0284C7]',
      rowBg: 'bg-[#E0F2FE] text-[#0C4A6E]',
      cardClass: 'bg-[#E8F4FC]/75 border-[#93C5FD] hover:border-[#0284C7]',
      rowClass: 'bg-[#E0F2FE] text-[#0C4A6E]',
      badgeClass: 'bg-[#E0F2FE] text-[#0284C7] border border-[#93C5FD]',
    };
  }
  return {
    label: '3rd Gen',
    bgHex: '#F5F3FF',
    borderHex: '#A78BFA',
    textHex: '#4C1D95',
    headerHex: '#6D28D9',
    strokeHex: '#6D28D9',
    cardBg: 'bg-[#F5F3FF]/80',
    cardBorder: 'border-[#C4B5FD] hover:border-[#6D28D9]',
    badgeBg: 'bg-[#EDE9FE]',
    badgeText: 'text-[#6D28D9]',
    rowBg: 'bg-[#F3E8FF] text-[#4C1D95]',
    cardClass: 'bg-[#F5F3FF]/80 border-[#C4B5FD] hover:border-[#6D28D9]',
    rowClass: 'bg-[#F3E8FF] text-[#4C1D95]',
    badgeClass: 'bg-[#EDE9FE] text-[#6D28D9] border border-[#C4B5FD]',
  };
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  result.push(cur.trim());
  return result;
}

function normalizeGeneration(raw: string, hierNo?: string): GenerationLevel {
  const low = raw.trim().toLowerCase();
  if (low.includes('1st') || low === '1' || low.includes('generasi 1')) return '1st Gen';
  if (low.includes('2nd') || low === '2' || low.includes('generasi 2')) return '2nd Gen';
  if (low.includes('3rd') || low === '3' || low.includes('generasi 3')) return '3rd Gen';
  if (hierNo) {
    const segs = hierNo.trim().split('.').filter(Boolean);
    if (segs.length === 2) return '1st Gen';
    if (segs.length === 3) return '2nd Gen';
    if (segs.length >= 4) return '3rd Gen';
  }
  return '3rd Gen';
}

function extractXmlCellValues(rowXml: string): string[] {
  const cells: string[] = [];
  const cellRegex = /<Cell\b([^>]*)>([\s\S]*?)<\/Cell>|<Cell\b([^>]*)\/>/gi;
  let match: RegExpExecArray | null;
  let colCursor = 0;
  while ((match = cellRegex.exec(rowXml)) !== null) {
    const attrs = match[1] || match[3] || '';
    const idxMatch = attrs.match(/ss:Index="(\d+)"/i);
    if (idxMatch) {
      const targetIdx = parseInt(idxMatch[1], 10) - 1;
      while (colCursor < targetIdx) {
        cells.push('');
        colCursor += 1;
      }
    }
    const inner = match[2] || '';
    const dataMatch = inner.match(/<Data\b[^>]*>([\s\S]*?)<\/Data>/i);
    const val = dataMatch
      ? dataMatch[1]
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"')
          .replace(/&apos;/g, "'")
          .replace(/&amp;/g, '&')
          .trim()
      : '';
    cells.push(val);
    colCursor += 1;
  }
  return cells;
}

function normalizeImportedDate(val: unknown): string {
  const s = String(val ?? '').trim();
  if (!s || s === '-') return '';
  // ISO YYYY-MM-DD -> DD/MM/YYYY
  const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (iso) {
    return `${iso[3].padStart(2, '0')}/${iso[2].padStart(2, '0')}/${iso[1]}`;
  }
  // M/D/YY or M/D/YYYY or DD/MM/YYYY -> keep DD/MM/YYYY cleanly
  const sl = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (sl) {
    const yr = sl[3].length === 2 ? (parseInt(sl[3], 10) > 35 ? `19${sl[3]}` : `20${sl[3]}`) : sl[3];
    return `${sl[1].padStart(2, '0')}/${sl[2].padStart(2, '0')}/${yr}`;
  }
  // Excel numeric serial date fallback
  if (/^\d{4,5}(\.\d+)?$/.test(s)) {
    const serial = parseFloat(s);
    if (serial > 1000 && serial < 90000) {
      const utc = new Date(Math.round((serial - 25569) * 86400 * 1000));
      if (!Number.isNaN(utc.getTime())) {
        const dd = String(utc.getUTCDate()).padStart(2, '0');
        const mm = String(utc.getUTCMonth() + 1).padStart(2, '0');
        const yy = utc.getUTCFullYear();
        return `${dd}/${mm}/${yy}`;
      }
    }
  }
  return s;
}

function mapColumnsToImportRow(cols: string[], headers: string[]): FamilyImportRow | null {
  const hLow = headers.map((h) => h.trim().toLowerCase());
  const hasIdCol = hLow.some((h) => h === 'id');
  const getByHeader = (patterns: string[], fallbackIdx: number): string => {
    // Pass 1: exact normalized header match (prevents 'nama' matching 'nama keluarga / ibu bapa')
    for (const pat of patterns) {
      const exactIdx = hLow.findIndex((h) => h === pat);
      if (exactIdx >= 0 && cols[exactIdx] !== undefined) {
        return String(cols[exactIdx] || '').trim();
      }
    }
    // Pass 2: prefix/substring match
    for (const pat of patterns) {
      const incIdx = hLow.findIndex((h) => h.includes(pat));
      if (incIdx >= 0 && cols[incIdx] !== undefined) {
        return String(cols[incIdx] || '').trim();
      }
    }
    return fallbackIdx >= 0 ? String(cols[fallbackIdx] || '').trim() : '';
  };

  if (hasIdCol) {
    const id = getByHeader(['id'], 0) || undefined;
    const name = getByHeader(['nama', 'name', 'nama penuh'], 1);
    if (!name || name === '-' || name.toLowerCase().startsWith('contoh ')) return null;
    const customHier = getByHeader(['no. hierarki (auto)', 'no. hierarki', 'no hierarki', 'hierarki'], 8);
    const genRaw = getByHeader(['generasi', 'generation'], 2);
    const statusRaw = getByHeader(['status'], 3);
    const maritalRaw = getByHeader(['status perkahwinan', 'perkahwinan', 'marital'], 4);
    const birthDate = normalizeImportedDate(getByHeader(['tarikh lahir', 'birth'], 5)) || '01/01/2000';
    const passedDate = normalizeImportedDate(getByHeader(['tarikh meninggal', 'departed'], 6));
    const ordRaw = getByHeader(['urutan anak (1-15)', 'urutan anak', 'urutan', 'anak ke'], 7);
    const ordNum = ordRaw ? parseInt(ordRaw.replace(/[^\d]/g, ''), 10) : NaN;
    const parentRef = getByHeader(['induk (id ibu bapa)', 'induk', 'parentid'], 9);
    const parentNameHint = getByHeader(['nama keluarga / ibu bapa', 'nama keluarga', 'ibu bapa'], 10);
    const spouse = getByHeader(['pasangan', 'spouse'], 11);
    const spouseBirthDate = normalizeImportedDate(getByHeader(['tarikh lahir pasangan'], 12));
    const spousePassedDate = normalizeImportedDate(getByHeader(['tarikh meninggal pasangan'], 13));
    const location = getByHeader(['lokasi', 'location'], 14) || 'Kota Kinabalu';
    const phone = getByHeader(['telefon', 'phone'], 15);
    const branch = getByHeader(['cabang', 'branch'], 16);

    const generation = normalizeGeneration(genRaw, customHier);
    const status: MemberStatus =
      passedDate && passedDate !== '-'
        ? 'Telah Pergi'
        : statusRaw.toLowerCase().includes('pergi') || statusRaw.toLowerCase().includes('depart')
          ? 'Telah Pergi'
          : 'Hidup';
    const maritalStatus: MaritalStatus = maritalRaw.toLowerCase().includes('kahwin')
      ? 'Berkahwin'
      : maritalRaw.toLowerCase().includes('bujang')
        ? 'Bujang'
        : spouse && spouse !== '-'
          ? 'Berkahwin'
          : 'Bujang';

    return {
      id,
      name,
      generation,
      status,
      maritalStatus,
      birthDate: birthDate === '-' ? '01/01/2000' : birthDate,
      branch:
        branch ||
        (Number.isFinite(ordNum) && ordNum > 0 ? `Anak ke-${ordNum}` : 'Keluarga'),
      location,
      phone: phone || undefined,
      passedDate: passedDate && passedDate !== '-' ? passedDate : undefined,
      spouse: spouse && spouse !== '-' ? spouse : undefined,
      spouseBirthDate: spouseBirthDate && spouseBirthDate !== '-' ? spouseBirthDate : undefined,
      spousePassedDate:
        spousePassedDate && spousePassedDate !== '-' ? spousePassedDate : undefined,
      siblingOrder: Number.isFinite(ordNum) && ordNum > 0 ? Math.min(15, ordNum) : undefined,
      customHierarchyNo: customHier || undefined,
      parentRef: parentRef || undefined,
      parentNameHint: parentNameHint || undefined,
    };
  }

  // Template without ID column (Legacy 14-col, CSV, or Custom Excel)
  const name = getByHeader(['nama', 'name', 'nama penuh'], 0);
  if (!name || name === '-' || name.toLowerCase().startsWith('contoh ')) return null;
  const customHier = getByHeader(['no. hierarki (auto)', 'no. hierarki', 'no hierarki', 'hierarki'], 12);
  const genRaw = getByHeader(['generasi', 'generation'], 1);
  const statusRaw = getByHeader(['status'], 2);
  const maritalRaw = getByHeader(['status perkahwinan', 'perkahwinan', 'marital'], -1);
  const birthDate = normalizeImportedDate(getByHeader(['tarikh lahir', 'birth'], 3)) || '01/01/2000';
  const branch = getByHeader(['cabang', 'branch'], 4);
  const location = getByHeader(['lokasi', 'location'], 5) || 'Kota Kinabalu';
  const phone = getByHeader(['telefon', 'phone'], 6);
  const passedDate = normalizeImportedDate(getByHeader(['tarikh meninggal', 'departed'], 7));
  const spouse = getByHeader(['pasangan', 'spouse'], 8);
  const spouseBirthDate = normalizeImportedDate(getByHeader(['tarikh lahir pasangan'], 9));
  const spousePassedDate = normalizeImportedDate(getByHeader(['tarikh meninggal pasangan'], 10));
  const ordRaw = getByHeader(['urutan anak (1-15)', 'urutan anak', 'urutan', 'anak ke'], hLow.length <= 11 ? 9 : 11);
  const ordNum = ordRaw ? parseInt(ordRaw.replace(/[^\d]/g, ''), 10) : NaN;
  const parentRef = getByHeader(['induk (id ibu bapa)', 'induk', 'parentid'], 13);
  const parentNameHint = getByHeader(['nama keluarga / ibu bapa', 'nama keluarga', 'ibu bapa'], 14);
  const generation = normalizeGeneration(genRaw, customHier);
  const status: MemberStatus =
    passedDate && passedDate !== '-'
      ? 'Telah Pergi'
      : statusRaw.toLowerCase().includes('pergi') || statusRaw.toLowerCase().includes('depart')
        ? 'Telah Pergi'
        : 'Hidup';
  const maritalStatus: MaritalStatus = maritalRaw.toLowerCase().includes('kahwin')
    ? 'Berkahwin'
    : maritalRaw.toLowerCase().includes('bujang')
      ? 'Bujang'
      : spouse && spouse !== '-'
        ? 'Berkahwin'
        : 'Bujang';

  return {
    name,
    generation,
    status,
    maritalStatus,
    birthDate: birthDate === '-' ? '01/01/2000' : birthDate,
    branch:
      branch || (Number.isFinite(ordNum) && ordNum > 0 ? `Anak ke-${ordNum}` : 'Keluarga'),
    location,
    phone: phone || undefined,
    passedDate: passedDate && passedDate !== '-' ? passedDate : undefined,
    spouse: spouse && spouse !== '-' ? spouse : undefined,
    spouseBirthDate: spouseBirthDate && spouseBirthDate !== '-' ? spouseBirthDate : undefined,
    spousePassedDate:
      spousePassedDate && spousePassedDate !== '-' ? spousePassedDate : undefined,
    siblingOrder: Number.isFinite(ordNum) && ordNum > 0 ? Math.min(15, ordNum) : undefined,
    customHierarchyNo: customHier || undefined,
    parentRef: parentRef || undefined,
    parentNameHint: parentNameHint || undefined,
  };
}

export function parseFamilyImportFileText(text: string): FamilyImportRow[] {
  const cleanText = String(text || '').replace(/^\uFEFF/, '').trim();
  if (!cleanText) return [];

  // 1. Check SpreadsheetML XML (.xls generated by Portal Keluarga)
  if (cleanText.includes('<Workbook') && cleanText.includes('<Worksheet')) {
    const wsRegex = /<Worksheet\b[^>]*ss:Name="([^"]*)"[^>]*>([\s\S]*?)<\/Worksheet>/gi;
    const sheets: Array<{ name: string; body: string }> = [];
    let wm: RegExpExecArray | null;
    while ((wm = wsRegex.exec(cleanText)) !== null) {
      sheets.push({ name: wm[1], body: wm[2] });
    }

    // Prefer "Template Import Direktori"
    const importSheet =
      sheets.find((s) => s.name.toLowerCase().includes('template')) ||
      sheets.find((s) => s.name.toLowerCase().includes('import'));

    if (importSheet) {
      const rowMatches = importSheet.body.match(/<Row\b[^>]*>[\s\S]*?<\/Row>/gi) || [];
      if (rowMatches.length >= 2) {
        const headers = extractXmlCellValues(rowMatches[0] || '');
        const out: FamilyImportRow[] = [];
        for (let i = 1; i < rowMatches.length; i += 1) {
          const cols = extractXmlCellValues(rowMatches[i]);
          const mapped = mapColumnsToImportRow(cols, headers);
          if (mapped) out.push(mapped);
        }
        if (out.length > 0) return out;
      }
    }

    // Fallback: parse "Jadual Hierarki" columns A..G directly if user edited Sheet 1
    const hierSheet = sheets[0];
    if (hierSheet) {
      const rowMatches = hierSheet.body.match(/<Row\b[^>]*>[\s\S]*?<\/Row>/gi) || [];
      const out: FamilyImportRow[] = [];
      for (let i = 1; i < rowMatches.length; i += 1) {
        const cols = extractXmlCellValues(rowMatches[i]);
        const hierNo = (cols[0] || '').trim();
        const name = (cols[1] || '').trim();
        if (!hierNo || !name || hierNo === '1') continue;
        const birthDate = (cols[2] || '').trim();
        const passedDate = (cols[3] || '').trim();
        const spouse = (cols[4] || '').trim();
        const spouseBirth = (cols[5] || '').trim();
        const spousePassed = (cols[6] || '').trim();
        const segs = hierNo.split('.').filter(Boolean);
        const ord = segs.length > 1 ? parseInt(segs[segs.length - 1], 10) : 1;
        out.push({
          name,
          generation: normalizeGeneration('', hierNo),
          status: passedDate && passedDate !== '-' ? 'Telah Pergi' : 'Hidup',
          maritalStatus: spouse && spouse !== '-' ? 'Berkahwin' : 'Bujang',
          birthDate: birthDate && birthDate !== '-' ? birthDate : '01/01/2000',
          passedDate: passedDate && passedDate !== '-' ? passedDate : undefined,
          spouse: spouse && spouse !== '-' ? spouse : undefined,
          spouseBirthDate: spouseBirth && spouseBirth !== '-' ? spouseBirth : undefined,
          spousePassedDate: spousePassed && spousePassed !== '-' ? spousePassed : undefined,
          location: 'Kota Kinabalu',
          siblingOrder: Number.isFinite(ord) && ord > 0 ? Math.min(15, ord) : undefined,
          customHierarchyNo: hierNo,
          parentRef: segs.length <= 2 ? 'founders' : segs.slice(0, -1).join('.'),
        });
      }
      return out;
    }
  }

  // 2. Standard CSV
  const lines = cleanText.split(/\r?\n/).filter((l) => l.trim() !== '');
  if (lines.length < 2) return [];
  const headers = splitCsvLine(lines[0]);
  const out: FamilyImportRow[] = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cols = splitCsvLine(lines[i]);
    const mapped = mapColumnsToImportRow(cols, headers);
    if (mapped) out.push(mapped);
  }
  return out;
}

export async function parseFamilyImportFile(file: File): Promise<FamilyImportRow[]> {
  const buf = await file.arrayBuffer();
  const bytes = new Uint8Array(buf);
  const looksZipOrBinaryXls =
    (bytes.length >= 2 && bytes[0] === 0x50 && bytes[1] === 0x4b) || // .xlsx / ZIP
    (bytes.length >= 4 && bytes[0] === 0xd0 && bytes[1] === 0xcf); // legacy BIFF .xls

  if (!looksZipOrBinaryXls) {
    const text = new TextDecoder('utf-8').decode(bytes);
    const trimmed = text.replace(/^\uFEFF/, '').trim();
    if (trimmed.includes('<Workbook') || trimmed.includes(',') || trimmed.includes(';')) {
      const parsedText = parseFamilyImportFileText(trimmed);
      if (parsedText.length > 0) return parsedText;
    }
  }

  // Binary .xlsx / .xls / ODS via SheetJS
  const wb = XLSX.read(buf, { type: 'array' });
  const preferredName =
    wb.SheetNames.find((n) => n.toLowerCase().includes('template') || n.toLowerCase().includes('import')) ||
    wb.SheetNames[0];

  if (preferredName) {
    const ws = wb.Sheets[preferredName];
    const grid = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, raw: false, defval: '' });
    if (grid.length >= 2) {
      const headers = (grid[0] || []).map((h) => String(h ?? '').trim());
      const rows: FamilyImportRow[] = [];
      for (let i = 1; i < grid.length; i += 1) {
        const cols = (grid[i] || []).map((c) => String(c ?? '').trim());
        const mapped = mapColumnsToImportRow(cols, headers);
        if (mapped) rows.push(mapped);
      }
      if (rows.length > 0) return rows;
    }
  }

  // Fallback check if sheet 0 is "Jadual Hierarki" (columns A..G)
  const firstSheet = wb.SheetNames[0] ? wb.Sheets[wb.SheetNames[0]] : undefined;
  if (firstSheet) {
    const grid = XLSX.utils.sheet_to_json<unknown[]>(firstSheet, { header: 1, raw: false, defval: '' });
    const out: FamilyImportRow[] = [];
    for (let i = 1; i < grid.length; i += 1) {
      const cols = (grid[i] || []).map((c) => String(c ?? '').trim());
      const hierNo = cols[0] || '';
      const name = cols[1] || '';
      if (!hierNo || !name || hierNo === '1') continue;
      const birthDate = normalizeImportedDate(cols[2]) || '01/01/2000';
      const passedDate = normalizeImportedDate(cols[3]);
      const spouse = cols[4] || '';
      const spouseBirth = normalizeImportedDate(cols[5]);
      const spousePassed = normalizeImportedDate(cols[6]);
      const segs = hierNo.split('.').filter(Boolean);
      const ord = segs.length > 1 ? parseInt(segs[segs.length - 1], 10) : 1;
      out.push({
        name,
        generation: normalizeGeneration('', hierNo),
        status: passedDate && passedDate !== '-' ? 'Telah Pergi' : 'Hidup',
        maritalStatus: spouse && spouse !== '-' ? 'Berkahwin' : 'Bujang',
        birthDate,
        passedDate: passedDate && passedDate !== '-' ? passedDate : undefined,
        spouse: spouse && spouse !== '-' ? spouse : undefined,
        spouseBirthDate: spouseBirth && spouseBirth !== '-' ? spouseBirth : undefined,
        spousePassedDate: spousePassed && spousePassed !== '-' ? spousePassed : undefined,
        location: 'Kota Kinabalu',
        siblingOrder: Number.isFinite(ord) && ord > 0 ? Math.min(15, ord) : undefined,
        customHierarchyNo: hierNo,
        parentRef: segs.length <= 2 ? 'founders' : segs.slice(0, -1).join('.'),
      });
    }
    return out;
  }

  return [];
}

interface TreeChartNode {
  id: string;
  hierarchyNo: string;
  name: string;
  spouseName?: string;
  birthDate?: string;
  passedDate?: string;
  generation: 'Pengasas' | GenerationLevel;
  children: TreeChartNode[];
  width: number;
  x: number;
  y: number;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  stroke: string,
  lineWidth = 2
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  const str = String(text || '');
  if (ctx.measureText(str).width <= maxWidth) return str;
  let out = str;
  while (out.length > 2 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

export function renderFamilyFlowchartCanvas(params: {
  founders: Founder[];
  members: FamilyMember[];
  familyUnits: FamilyUnit[];
  portalTitle: string;
  focusMemberId?: string;
}): HTMLCanvasElement {
  const { founders, members, familyUnits, portalTitle, focusMemberId } = params;
  const hier = buildHierarchyDirectoryData(founders, members, familyUnits);

  const memberRows = hier.rows.filter((r) => r.kind === 'member' && r.member);
  const founderRow = hier.rows.find((r) => r.kind === 'founder');

  const nodeMap = new Map<string, TreeChartNode>();
  const fullRootNode: TreeChartNode = {
    id: 'founders',
    hierarchyNo: '1',
    name: founderRow?.name || founders[0]?.name || 'Ketua Keluarga',
    spouseName: founderRow?.spouseName || founders[1]?.name || '',
    birthDate: founderRow?.birthDate || founders[0]?.birthDate || '',
    passedDate: founderRow?.passedDate || founders[0]?.passedDate || '',
    generation: 'Pengasas',
    children: [],
    width: 240,
    x: 0,
    y: 0,
  };
  nodeMap.set('founders', fullRootNode);

  // Build hierarchical tree strictly following hierarchyNo depth & prefix
  const nodesList: TreeChartNode[] = memberRows.map((r) => ({
    id: r.memberId || r.hierarchyNo,
    hierarchyNo: r.hierarchyNo,
    name: r.name,
    spouseName: r.spouseName,
    birthDate: r.birthDate,
    passedDate: r.passedDate,
    generation: r.generationLabel as GenerationLevel,
    children: [],
    width: 190,
    x: 0,
    y: 0,
  }));

  const byHierNo = new Map<string, TreeChartNode>();
  nodesList.forEach((n) => {
    nodeMap.set(n.id, n);
    byHierNo.set(n.hierarchyNo, n);
  });

  memberRows.forEach((r, idx) => {
    const node = nodesList[idx];
    const parts = r.hierarchyNo.split('.');
    const parentHierNo = parts.length > 2 ? parts.slice(0, -1).join('.') : '';
    const directParentId = r.member?.parentId;
    const parentNode =
      (directParentId && directParentId !== 'founders' ? nodeMap.get(directParentId) : undefined) ||
      (parentHierNo ? byHierNo.get(parentHierNo) : undefined) ||
      fullRootNode;
    parentNode.children.push(node);
  });

  const cleanFocus = (focusMemberId || '').trim();
  const rootNode: TreeChartNode =
    cleanFocus && cleanFocus !== 'founders'
      ? nodeMap.get(cleanFocus) ||
        byHierNo.get(cleanFocus) ||
        nodesList.find((n) => `fam-${n.id}` === cleanFocus) ||
        fullRootNode
      : fullRootNode;

  const countSubtree = (n: TreeChartNode): number =>
    1 + n.children.reduce((sum, c) => sum + countSubtree(c), 0);
  const activeCount = countSubtree(rootNode);

  const isCompactMode = activeCount > 28;
  const BOX_W = isCompactMode ? 174 : 204;
  const BOX_H = isCompactMode ? 76 : 84;
  const H_GAP = isCompactMode ? 18 : 26;
  const V_GAP = isCompactMode ? 54 : 62;
  const PAD_X = 48;
  const TOP_HEADER = 128;

  // In compact mode for large trees (~100 members), Gen-3 grandchildren stack vertically under each Gen-2 parent
  const measureSubtree = (node: TreeChartNode): number => {
    if (node.children.length === 0) {
      node.width = BOX_W;
      return node.width;
    }
    if (isCompactMode && node.generation === '2nd Gen') {
      node.width = BOX_W + 24;
      return node.width;
    }
    let total = 0;
    node.children.forEach((c, idx) => {
      total += measureSubtree(c);
      if (idx > 0) total += H_GAP;
    });
    node.width = Math.max(BOX_W, total);
    return node.width;
  };

  measureSubtree(rootNode);
  rootNode.width = Math.max(rootNode.width, 280);

  let maxY = TOP_HEADER + BOX_H + 80;
  const layoutSubtree = (node: TreeChartNode, leftX: number, topY: number) => {
    node.x = leftX + (node.width - BOX_W) / 2;
    node.y = topY;
    maxY = Math.max(maxY, topY + BOX_H + 60);

    if (node.children.length === 0) return;

    if (isCompactMode && node.generation === '2nd Gen') {
      // Stack 3rd Gen vertically on a clean indented rail under the 2nd Gen node
      let childY = topY + BOX_H + 20;
      node.children.forEach((c) => {
        c.x = node.x + 24;
        c.y = childY;
        maxY = Math.max(maxY, childY + BOX_H + 40);
        childY += BOX_H + 14;
      });
      return;
    }

    let totalChildrenW = 0;
    node.children.forEach((c, idx) => {
      totalChildrenW += c.width;
      if (idx > 0) totalChildrenW += H_GAP;
    });
    let cursorX = leftX + (node.width - totalChildrenW) / 2;
    node.children.forEach((c) => {
      layoutSubtree(c, cursorX, topY + BOX_H + V_GAP);
      cursorX += c.width + H_GAP;
    });
  };

  layoutSubtree(rootNode, PAD_X, TOP_HEADER);

  const canvasW = Math.max(1180, Math.ceil(rootNode.width + PAD_X * 2));
  const canvasH = Math.max(760, Math.ceil(maxY + 48));

  const scale = canvasW > 3600 ? 1 : 1.5;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(canvasW * scale);
  canvas.height = Math.round(canvasH * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.scale(scale, scale);

  // Clean Warm Paper Background
  ctx.fillStyle = '#F8FBFE';
  ctx.fillRect(0, 0, canvasW, canvasH);

  // Header Banner
  ctx.fillStyle = '#1E3A5F';
  ctx.fillRect(0, 0, canvasW, 96);

  const isScoped = rootNode.id !== 'founders';
  const titleText = isScoped
    ? `Carta Alir Keluarga — ${rootNode.name} (No. ${rootNode.hierarchyNo})`
    : `Carta Alir Salasilah — ${portalTitle}`;
  const subText = isScoped
    ? `Cabang Khusus ${rootNode.generation} · Jumlah ahli cabang: ${activeCount} · Dijana pada ${new Date().toLocaleDateString('ms-MY')}`
    : `Susunan Hierarki Rasmi (1 · 1.1 · 1.1.1 · 1.1.1.1) · Jumlah: ${hier.rows.length} ahli · Dijana pada ${new Date().toLocaleDateString('ms-MY')}`;

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText(truncateText(ctx, titleText, canvasW - 640), 36, 44);

  ctx.fillStyle = '#CBE6F7';
  ctx.font = '13px sans-serif';
  ctx.fillText(truncateText(ctx, subText, canvasW - 640), 36, 70);

  // Legend badges top-right
  const legendItems: Array<{ label: string; bg: string; border: string; text: string }> = [
    { label: 'Pengasas (1)', bg: '#FDF0F5', border: '#F472B6', text: '#BE185D' },
    { label: '1st Gen (1.x)', bg: '#ECF8EE', border: '#4ADE80', text: '#15803D' },
    { label: '2nd Gen (1.x.y)', bg: '#E8F4FC', border: '#60A5FA', text: '#0284C7' },
    { label: '3rd Gen (1.x.y.z)', bg: '#F5F3FF', border: '#A78BFA', text: '#6D28D9' },
  ];
  let legX = canvasW - 36;
  for (let i = legendItems.length - 1; i >= 0; i -= 1) {
    const item = legendItems[i];
    const w = 132;
    legX -= w;
    drawRoundedRect(ctx, legX, 28, w, 34, 8, item.bg, item.border, 1.5);
    ctx.fillStyle = item.text;
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText(item.label, legX + 12, 49);
    legX -= 10;
  }

  // Draw orthogonal connectors first
  const drawConnectors = (node: TreeChartNode) => {
    if (node.children.length === 0) return;

    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2;

    if (isCompactMode && node.generation === '2nd Gen') {
      const railX = node.x + 10;
      const startY = node.y + BOX_H;
      const lastChild = node.children[node.children.length - 1];
      const endY = lastChild.y + BOX_H / 2;
      ctx.beginPath();
      ctx.moveTo(railX, startY);
      ctx.lineTo(railX, endY);
      ctx.stroke();

      node.children.forEach((c) => {
        const cy = c.y + BOX_H / 2;
        ctx.beginPath();
        ctx.moveTo(railX, cy);
        ctx.lineTo(c.x, cy);
        ctx.stroke();
      });
      return;
    }

    const parentMidX = node.x + BOX_W / 2;
    const parentBottomY = node.y + BOX_H;
    const midY = parentBottomY + V_GAP / 2;

    ctx.beginPath();
    ctx.moveTo(parentMidX, parentBottomY);
    ctx.lineTo(parentMidX, midY);
    ctx.stroke();

    if (node.children.length > 1) {
      const firstX = node.children[0].x + BOX_W / 2;
      const lastX = node.children[node.children.length - 1].x + BOX_W / 2;
      ctx.beginPath();
      ctx.moveTo(firstX, midY);
      ctx.lineTo(lastX, midY);
      ctx.stroke();
    }

    node.children.forEach((c) => {
      const cx = c.x + BOX_W / 2;
      ctx.beginPath();
      ctx.moveTo(cx, midY);
      ctx.lineTo(cx, c.y);
      ctx.stroke();
      drawConnectors(c);
    });
  };
  drawConnectors(rootNode);

  // Draw Nodes
  const drawNodes = (node: TreeChartNode) => {
    const theme = getGenerationVisualColors(node.generation);
    const w = node.generation === 'Pengasas' ? Math.max(BOX_W, 232) : BOX_W;
    const drawX =
      node.generation === 'Pengasas' ? node.x - (w - BOX_W) / 2 : node.x;

    drawRoundedRect(ctx, drawX, node.y, w, BOX_H, 12, theme.bgHex, theme.borderHex, 2);

    // Top accent pill strip inside card
    ctx.fillStyle = theme.headerHex;
    ctx.fillRect(drawX, node.y + 8, 5, BOX_H - 16);

    ctx.fillStyle = theme.headerHex;
    ctx.font = 'bold 10px sans-serif';
    ctx.fillText(`No. ${node.hierarchyNo} · ${theme.label}`, drawX + 12, node.y + 18);

    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(truncateText(ctx, node.name, w - 22), drawX + 12, node.y + 36);

    if (node.spouseName && node.spouseName !== '-') {
      ctx.fillStyle = '#BE185D';
      ctx.font = '10px sans-serif';
      ctx.fillText(
        truncateText(ctx, `& ${node.spouseName}`, w - 22),
        drawX + 12,
        node.y + 52
      );
    }

    ctx.fillStyle = '#475569';
    ctx.font = '10px sans-serif';
    const dateLine = node.passedDate
      ? `Lahir: ${node.birthDate || '-'} · Pergi: ${node.passedDate}`
      : `Lahir: ${node.birthDate || '-'}`;
    ctx.fillText(
      truncateText(ctx, dateLine, w - 22),
      drawX + 12,
      node.y + (node.spouseName && node.spouseName !== '-' ? 67 : 54)
    );

    node.children.forEach((c) => drawNodes(c));
  };
  drawNodes(rootNode);

  return canvas;
}

/**
 * Pure-JS PDF 1.4 binary builder embedding a JPEG snapshot of the rendered Flowchart Canvas.
 * Produces a valid standalone .pdf download inside sandboxes & iframes with zero window.open().
 */
export function createPdfBlobFromCanvas(canvas: HTMLCanvasElement): Blob {
  const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
  const base64 = dataUrl.split(',')[1] || '';
  const binStr = atob(base64);
  const imgBytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i += 1) {
    imgBytes[i] = binStr.charCodeAt(i);
  }

  // Fit landscape/proportional page (points: 72 pt = 1 inch)
  const pageW = Math.min(1680, Math.max(842, Math.round(canvas.width * 0.65)));
  const pageH = Math.max(595, Math.round((canvas.height / Math.max(1, canvas.width)) * pageW));

  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let byteLength = 0;

  const pushStr = (s: string) => {
    const b = encoder.encode(s);
    chunks.push(b);
    byteLength += b.length;
  };
  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    byteLength += b.length;
  };

  pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

  // Obj 1: Catalog
  offsets.push(byteLength);
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // Obj 2: Pages
  offsets.push(byteLength);
  pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  // Obj 3: Page
  offsets.push(byteLength);
  pushStr(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  // Obj 4: Image XObject (DCTDecode JPEG)
  offsets.push(byteLength);
  pushStr(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imgBytes.length} >>\nstream\n`
  );
  pushBytes(imgBytes);
  pushStr('\nendstream\nendobj\n');

  // Obj 5: Content stream drawing the image across the page
  const contentStream = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im0 Do\nQ\n`;
  const contentBytes = encoder.encode(contentStream);
  offsets.push(byteLength);
  pushStr(`5 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`);
  pushBytes(contentBytes);
  pushStr('endstream\nendobj\n');

  const xrefStart = byteLength;
  pushStr(`xref\n0 ${offsets.length + 1}\n0000000000 65535 f \n`);
  offsets.forEach((off) => {
    pushStr(`${String(off).padStart(10, '0')} 00000 n \n`);
  });
  pushStr(
    `trailer\n<< /Size ${offsets.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`
  );

  return new Blob(chunks as unknown as BlobPart[], { type: 'application/pdf' });
}
