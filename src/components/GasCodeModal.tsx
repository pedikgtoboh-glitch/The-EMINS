import { useState } from 'react';
import { Check, Copy, FileCode2, FileSpreadsheet, X } from 'lucide-react';
import { GAS_CODE_GS, GAS_INDEX_HTML } from '../data/gasCodeBundle';

interface GasCodeModalProps {
  open: boolean;
  onClose: () => void;
}

type CodeTab = 'code-gs' | 'index-html' | 'guide';

export function GasCodeModal({ open, onClose }: GasCodeModalProps) {
  const [activeTab, setActiveTab] = useState<CodeTab>('code-gs');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!open) return null;

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      setCopiedKey(null);
    }
  };

  const currentCode = activeTab === 'code-gs' ? GAS_CODE_GS : GAS_INDEX_HTML;
  const currentFilename = activeTab === 'code-gs' ? 'Code.gs' : 'Index.html';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Kod Google Apps Script"
    >
      <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[88vh] flex flex-col shadow-2xl border border-[#CBE6F7] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#CBE6F7] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#ECF8EE] text-[#15803D] flex items-center justify-center shrink-0">
              <FileCode2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-editorial text-lg sm:text-xl font-bold text-[#1E293B] truncate">
                Kod Google Apps Script — Portal Keluarga
              </h2>
              <p className="text-xs text-slate-500 truncate">
                Salin kedua-dua fail ke dalam projek Google Apps Script anda
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal kod"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#CBE6F7] text-xs font-semibold text-slate-600 hover:bg-[#E8F4FC] transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
            <span>Tutup</span>
          </button>
        </div>

        {/* Tab Bar */}
        <div className="px-6 py-3 bg-[#F4FAFE] border-b border-[#CBE6F7] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 p-1 bg-white rounded-xl border border-[#CBE6F7]">
            <button
              type="button"
              onClick={() => setActiveTab('code-gs')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                activeTab === 'code-gs'
                  ? 'bg-[#0284C7] text-white'
                  : 'text-slate-600 hover:text-[#1E293B]'
              }`}
            >
              1. Code.gs
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('index-html')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                activeTab === 'index-html'
                  ? 'bg-[#0284C7] text-white'
                  : 'text-slate-600 hover:text-[#1E293B]'
              }`}
            >
              2. Index.html
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('guide')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                activeTab === 'guide'
                  ? 'bg-[#0284C7] text-white'
                  : 'text-slate-600 hover:text-[#1E293B]'
              }`}
            >
              3. Cara Pasang
            </button>
          </div>

          {activeTab !== 'guide' && (
            <button
              type="button"
              onClick={() => handleCopy(currentCode, activeTab)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#15803D] text-white text-xs font-semibold hover:bg-[#166534] transition cursor-pointer whitespace-nowrap"
            >
              {copiedKey === activeTab ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Disalin!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin {currentFilename}</span>
                </>
              )}
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'guide' ? (
            <div className="space-y-5 text-sm text-slate-700 leading-relaxed max-w-2xl">
              <div className="flex items-start gap-3 p-4 rounded-2xl bg-[#ECF8EE] border border-[#B7E4C0]">
                <FileSpreadsheet className="w-5 h-5 text-[#15803D] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-[#15803D]">
                    Sambungan Automatik ke Google Sheets
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    Skrip ini membina helaian secara automatik tanpa perlu menyusun lajur secara manual, termasuk tab Birthday, tetapan rename tab, log masuk Admin &amp; pautan reset ke e-mel.
                  </p>
                </div>
              </div>

              <ol className="space-y-4 list-decimal list-inside">
                <li>
                  <strong className="text-[#1E293B]">Cipta Google Sheet baharu:</strong>{' '}
                  Buka Google Sheets dan namakannya <span className="font-code text-xs bg-slate-100 px-1.5 py-0.5 rounded">Portal Keluarga</span>.
                </li>
                <li>
                  <strong className="text-[#1E293B]">Buka Apps Script:</strong>{' '}
                  Pilih menu <span className="font-semibold">Extensions &gt; Apps Script</span>.
                </li>
                <li>
                  <strong className="text-[#1E293B]">Tampal fail Code.gs (Ganti Semua):</strong>{' '}
                  Tekan <span className="font-code text-xs bg-slate-100 px-1.5 py-0.5 rounded">Ctrl+A</span> lalu padam SEMUA kod asal di dalam <span className="font-code text-xs bg-slate-100 px-1.5 py-0.5 rounded">Code.gs</span> (pastikan tiada fungsi <span className="font-code text-xs bg-slate-100 px-1.5 py-0.5 rounded">doGet</span> kosong tertinggal di bawah atau di fail <span className="font-code text-xs bg-slate-100 px-1.5 py-0.5 rounded">.gs</span> lain), kemudian tampal keseluruhan kod dari tab <span className="font-semibold">1. Code.gs</span> dan tekan <span className="font-semibold">Save</span>.
                </li>
                <li>
                  <strong className="text-[#1E293B]">Cipta fail Index.html:</strong>{' '}
                  Klik ikon <span className="font-semibold">+</span> di sebelah Files &gt; pilih <span className="font-semibold">HTML</span> &gt; namakan tepat sebagai <span className="font-code text-xs bg-slate-100 px-1.5 py-0.5 rounded">Index</span> (huruf besar I), padam kod templat HTML asal, tampal kod dari tab <span className="font-semibold">2. Index.html</span>, dan tekan <span className="font-semibold">Save</span>.
                </li>
                <li>
                  <strong className="text-[#1E293B]">Jalankan setupSheets():</strong>{' '}
                  Di bar atas editor Apps Script, pilih fungsi <span className="font-code text-xs bg-slate-100 px-1.5 py-0.5 rounded">setupSheets</span> dan tekan <span className="font-semibold">Run</span> sekali untuk mencipta tab &amp; contoh rekod.
                </li>
                <li>
                  <strong className="text-[#1E293B]">Deploy Web App (Versi Baharu):</strong>{' '}
                  Klik <span className="font-semibold">Deploy &gt; New deployment &gt; Web app</span>, pilih <em>Execute as: Me</em> dan <em>Who has access: Anyone</em>. Jika anda sudah ada deployment lama, wajib pilih <strong>Deploy &gt; Manage deployments &gt; Edit (pensel) &gt; Version: New version &gt; Deploy</strong>.
                </li>
              </ol>

              <div className="p-4 rounded-2xl bg-[#FDF0F5] border border-[#FBCFE8] text-xs text-slate-700 space-y-1">
                <div className="font-bold text-[#BE185D]">
                  Jika keluar ralat &ldquo;The script completed but did not return anything.&rdquo;:
                </div>
                <p>
                  Semak di semua fail <span className="font-code bg-white px-1 rounded">.gs</span> anda supaya hanya ada <strong>satu</strong> sahaja fungsi <span className="font-code bg-white px-1 rounded">doGet(e)</span> (paling atas), pastikan tiada fungsi <span className="font-code bg-white px-1 rounded">doGet()</span> kosong lain, dan lakukan <strong>Deploy &gt; Manage deployments &gt; Edit &gt; New version</strong>.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-[#E8F4FC] border border-[#CBE6F7] text-xs text-slate-700 space-y-1">
                <div className="font-bold text-[#0284C7]">
                  Jika keluar ralat &ldquo;Sorry, unable to open the file at present.&rdquo;:
                </div>
                <p>
                  Ini berpunca daripada log masuk lebih daripada satu akaun Google serentak di pelayar (multi-login) atau tetapan akses Deployment. Pastikan semasa Deploy Web App anda pilih <strong>Execute as: Me</strong> dan <strong>Who has access: Anyone</strong>, guna pautan yang berakhir dengan <span className="font-code bg-white px-1 rounded">/exec</span> (bukan <span className="font-code bg-white px-1 rounded">/dev</span>), dan cuba buka pautan di tetingkap <strong>Incognito</strong> atau log keluar akaun Google kedua.
                </p>
              </div>
            </div>
          ) : (
            <pre className="font-code text-xs leading-relaxed bg-[#0F172A] text-[#E2E8F0] p-5 rounded-2xl overflow-x-auto whitespace-pre">
              <code>{currentCode}</code>
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}
