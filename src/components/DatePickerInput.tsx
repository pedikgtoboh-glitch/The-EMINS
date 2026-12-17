import { Calendar, X } from 'lucide-react';

export function toIsoDate(ddmmyyyy?: string): string {
  const raw = (ddmmyyyy || '').trim();
  if (!raw || raw === '-') return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const parts = raw.split('/');
  if (parts.length !== 3) return '';
  const d = parts[0].padStart(2, '0');
  const m = parts[1].padStart(2, '0');
  const y = parts[2];
  if (!/^\d{4}$/.test(y) || !/^\d{2}$/.test(m) || !/^\d{2}$/.test(d)) return '';
  return `${y}-${m}-${d}`;
}

export function fromIsoDate(yyyymmdd?: string): string {
  const raw = (yyyymmdd || '').trim();
  if (!raw) return '';
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(raw)) return raw;
  const parts = raw.split('-');
  if (parts.length !== 3) return '';
  return `${parts[2].padStart(2, '0')}/${parts[1].padStart(2, '0')}/${parts[0]}`;
}

export function calculateAgeYears(birthDate?: string, passedDate?: string): number | null {
  const rawBirth = (birthDate || '').trim();
  if (!rawBirth || rawBirth === '-') return null;
  const bParts = rawBirth.split('/').map((n) => parseInt(n, 10));
  if (bParts.length !== 3 || !Number.isFinite(bParts[2]) || bParts[2] < 1850) return null;
  const [bDay, bMonth, bYear] = bParts;

  let refDate = new Date();
  const rawPassed = (passedDate || '').trim();
  if (rawPassed && rawPassed !== '-') {
    const pParts = rawPassed.split('/').map((n) => parseInt(n, 10));
    if (pParts.length === 3 && Number.isFinite(pParts[2])) {
      refDate = new Date(pParts[2], (pParts[1] || 1) - 1, pParts[0] || 1);
    }
  }

  let age = refDate.getFullYear() - bYear;
  const refMonth = refDate.getMonth() + 1;
  const refDay = refDate.getDate();
  if (refMonth < bMonth || (refMonth === bMonth && refDay < bDay)) {
    age -= 1;
  }
  return Math.max(0, age);
}

interface DatePickerInputProps {
  label?: string;
  labelClassName?: string;
  value?: string;
  onChange: (ddmmyyyy: string) => void;
  placeholder?: string;
  className?: string;
  ariaLabel?: string;
  disabled?: boolean;
  allowClear?: boolean;
}

export function DatePickerInput({
  label,
  labelClassName = 'block text-[11px] font-medium text-slate-600 mb-1',
  value = '',
  onChange,
  placeholder = 'Pilih tarikh',
  className = 'w-full px-3 py-2 rounded-xl border border-[#CBE6F7] text-xs bg-white',
  ariaLabel,
  disabled = false,
  allowClear = true,
}: DatePickerInputProps) {
  const isoValue = toIsoDate(value);

  const openPicker = (el: HTMLInputElement) => {
    if (disabled) return;
    try {
      const pickerEl = el as HTMLInputElement & { showPicker?: () => void };
      if (typeof pickerEl.showPicker === 'function') {
        pickerEl.showPicker();
      }
    } catch {
      // Fallback safely in browsers or iframes that restrict showPicker()
    }
  };

  const pickerNode = (
    <div className="relative flex items-center gap-1 w-full">
      <div className="relative flex-1">
        <Calendar className="w-3.5 h-3.5 text-[#0284C7] pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2" />
        <input
          type="date"
          value={isoValue}
          disabled={disabled}
          aria-label={ariaLabel || label || placeholder}
          title={value ? `Tarikh: ${value}` : placeholder}
          onFocus={(e) => openPicker(e.currentTarget)}
          onClick={(e) => openPicker(e.currentTarget)}
          onChange={(e) => onChange(fromIsoDate(e.target.value))}
          className={`${className} pl-8 ${allowClear && isoValue ? 'pr-7' : 'pr-2'} cursor-pointer tabular-nums`}
        />
      </div>
      {allowClear && isoValue && !disabled && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Kosongkan tarikh"
          title="Kosongkan tarikh"
          className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-[#BE185D] hover:bg-[#FDF0F5] cursor-pointer shrink-0"
        >
          <X className="w-3 h-3" />
        </button>
      )}
    </div>
  );

  if (!label) return pickerNode;

  return (
    <div>
      <label className={labelClassName}>{label}</label>
      {pickerNode}
    </div>
  );
}
