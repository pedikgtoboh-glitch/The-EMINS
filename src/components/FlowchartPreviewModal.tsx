import { useEffect, useMemo, useState } from 'react';
import { Download, FileText, GitBranch, X } from 'lucide-react';
import {
  buildHierarchyDirectoryData,
  type FamilyMember,
  type FamilyUnit,
  type Founder,
} from '../data/familyData';
import {
  createPdfBlobFromCanvas,
  renderFamilyFlowchartCanvas,
} from '../utils/flowchartExport';
import { t, type AppLang } from '../utils/i18n';

interface FlowchartPreviewModalProps {
  open: boolean;
  onClose: () => void;
  founders: Founder[];
  members: FamilyMember[];
  familyUnits: FamilyUnit[];
  portalTitle: string;
  focusMemberId?: string;
  lang?: AppLang;
  onNotify?: (msg: string, type?: 'success' | 'error') => void;
}

export function FlowchartPreviewModal({
  open,
  onClose,
  founders,
  members,
  familyUnits,
  portalTitle,
  focusMemberId = 'founders',
  lang = 'ms',
  onNotify,
}: FlowchartPreviewModalProps) {
  const [canvasEl, setCanvasEl] = useState<HTMLCanvasElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [selectedFocusId, setSelectedFocusId] = useState<string>(focusMemberId || 'founders');

  useEffect(() => {
    if (open) {
      setSelectedFocusId(focusMemberId || 'founders');
    }
  }, [open, focusMemberId]);

  const branchOptions = useMemo(() => {
    const hier = buildHierarchyDirectoryData(founders, members, familyUnits);
    return hier.rows
      .filter((r) => r.kind === 'member' && r.memberId)
      .map((r) => ({
        id: r.memberId!,
        label: `[No. ${r.hierarchyNo}] ${r.name}${r.spouseName && r.spouseName !== '-' ? ` & ${r.spouseName}` : ''} (${r.generationLabel})`,
        hierarchyNo: r.hierarchyNo,
      }));
  }, [founders, members, familyUnits]);

  useEffect(() => {
    if (!open) {
      setCanvasEl(null);
      setPreviewUrl('');
      return;
    }
    const canvas = renderFamilyFlowchartCanvas({
      founders,
      members,
      familyUnits,
      portalTitle,
      focusMemberId: selectedFocusId,
    });
    setCanvasEl(canvas);
    setPreviewUrl(canvas.toDataURL('image/png'));
  }, [open, founders, members, familyUnits, portalTitle, selectedFocusId]);

  if (!open) return null;

  const activeFocusOption = branchOptions.find((b) => b.id === selectedFocusId);
  const slug =
    (activeFocusOption ? `${portalTitle}-${activeFocusOption.hierarchyNo}` : portalTitle)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'keluarga';

  const handleDownloadPng = () => {
    if (!canvasEl) return;
    canvasEl.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `carta-alir-${slug}.png`;
      a.click();
      URL.revokeObjectURL(url);
      onNotify?.(
        lang === 'en'
          ? 'Family flowchart image (PNG) downloaded.'
          : 'Gambar carta alir keluarga (PNG) berjaya dimuat turun.'
      );
    }, 'image/png');
  };

  const handleDownloadPdf = () => {
    if (!canvasEl) return;
    const pdfBlob = createPdfBlobFromCanvas(canvasEl);
    const url = URL.createObjectURL(pdfBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `carta-alir-${slug}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify?.(
      lang === 'en'
        ? 'Family flowchart PDF saved successfully.'
        : 'Carta alir keluarga berjaya disimpan sebagai PDF.'
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Carta Alir Keluarga"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-5xl w-full p-5 sm:p-6 shadow-2xl border border-[#CBE6F7] max-h-[92vh] flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#E8F4FC] text-[#0284C7] flex items-center justify-center shrink-0">
              <GitBranch className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-editorial text-xl font-bold text-[#1E293B]">
                {lang === 'en'
                  ? 'Family Hierarchy Flowchart'
                  : 'Carta Alir Keluarga Mengikut No. Hierarki'}
              </h3>
              <p className="text-xs text-slate-500">
                {lang === 'en'
                  ? 'Select full tree or any specific family branch (1st/2nd/3rd Gen), then download PNG or PDF.'
                  : 'Pilih seluruh salasilah atau cabang keluarga tertentu (Gen 1/2/3), kemudian muat turun PNG atau PDF.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#0369A1] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'Download Image (PNG)' : 'Muat Turun Gambar (PNG)'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#6D28D9] text-white text-xs font-semibold hover:bg-[#5B21B6] cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'Save as PDF' : 'Simpan PDF'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t(lang, 'close')}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>{t(lang, 'close')}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-[#F0F8FE] border border-[#CBE6F7] px-3.5 py-2.5">
          <label className="text-xs font-bold text-[#0369A1] shrink-0">
            {lang === 'en' ? 'Filter Flowchart Branch:' : 'Pilih Keluarga / Cabang Carta Alir:'}
          </label>
          <select
            value={selectedFocusId}
            onChange={(e) => setSelectedFocusId(e.target.value)}
            className="flex-1 min-w-[240px] px-3 py-1.5 rounded-xl border border-[#CBE6F7] bg-white text-xs font-semibold text-[#1E293B]"
          >
            <option value="founders">
              [No. 1] {lang === 'en' ? 'Full Family Tree (All Generations)' : 'Seluruh Salasilah Keluarga (Semua Generasi)'}
            </option>
            {branchOptions.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex-1 overflow-auto rounded-2xl border border-[#CBE6F7] bg-[#F8FBFE] p-3">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="Carta Alir Keluarga"
              className="w-full h-auto rounded-xl shadow-sm"
            />
          ) : (
            <div className="py-12 text-center text-xs text-slate-500">
              Menjana carta alir keluarga...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
