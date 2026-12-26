import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './Dropdown.css';
import './ColorPicker.css';

type Rgb = { r: number; g: number; b: number };
type Hsv = { h: number; s: number; v: number };
type PickerTab = 'swatches' | 'custom';

const BASE_SWATCHES = [
  '#ff2600', '#ff9500', '#ffd900', '#45d600', '#00c8d8', '#0758e8',
  '#773bea', '#d33dd1', '#8b5b3d', '#666666', '#b5b5b5', '#ffffff',
];
const HUES = Array.from({ length: 12 }, (_, index) => index * 30);
const VALUE_ROWS = [0.2, 0.32, 0.44, 0.56, 0.68, 0.8, 0.9, 1];
const SATURATION_ROWS = [0.94, 0.92, 0.9, 0.86, 0.78, 0.62, 0.4, 0.2];

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function toRgb(hex: string): Rgb {
  const safeHex = /^#[0-9a-f]{6}$/i.test(hex) ? hex.slice(1) : '000000';
  return {
    r: Number.parseInt(safeHex.slice(0, 2), 16),
    g: Number.parseInt(safeHex.slice(2, 4), 16),
    b: Number.parseInt(safeHex.slice(4, 6), 16),
  };
}

function toHex({ r, g, b }: Rgb): string {
  return `#${[r, g, b].map((part) => clamp(Math.round(part), 0, 255).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

function rgbToHsv({ r, g, b }: Rgb): Hsv {
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const delta = max - min;
  let h = 0;
  if (delta) {
    if (max === red) h = 60 * (((green - blue) / delta) % 6);
    else if (max === green) h = 60 * ((blue - red) / delta + 2);
    else h = 60 * ((red - green) / delta + 4);
  }
  return { h: (h + 360) % 360, s: max === 0 ? 0 : delta / max, v: max };
}

function hsvToHex({ h, s, v }: Hsv): string {
  const chroma = v * s;
  const section = h / 60;
  const x = chroma * (1 - Math.abs((section % 2) - 1));
  const m = v - chroma;
  let rgb: Rgb;
  if (section < 1) rgb = { r: chroma, g: x, b: 0 };
  else if (section < 2) rgb = { r: x, g: chroma, b: 0 };
  else if (section < 3) rgb = { r: 0, g: chroma, b: x };
  else if (section < 4) rgb = { r: 0, g: x, b: chroma };
  else if (section < 5) rgb = { r: x, g: 0, b: chroma };
  else rgb = { r: chroma, g: 0, b: x };
  return toHex({ r: (rgb.r + m) * 255, g: (rgb.g + m) * 255, b: (rgb.b + m) * 255 });
}

function swatchColor(hue: number, saturation: number, value: number): string {
  return hsvToHex({ h: hue, s: saturation, v: value });
}

export interface ColorPickerProps {
  value: string;
  onChange: (color: string) => void;
  label: string;
}

export function ColorPicker({ value, onChange, label }: ColorPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const popupId = useId();
  const anchorRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLElement>(null);
  const [popupPosition, setPopupPosition] = useState({ left: 12, top: 12 });
  const [tab, setTab] = useState<PickerTab>('swatches');
  const [hexDraft, setHexDraft] = useState(value.toUpperCase());
  const [draftColor, setDraftColor] = useState(value.toUpperCase());
  const [rgbDraft, setRgbDraft] = useState(() => {
    const rgb = toRgb(value);
    return [String(rgb.r), String(rgb.g), String(rgb.b)];
  });
  const [hsv, setHsv] = useState(() => rgbToHsv(toRgb(value)));
  const rgb = toRgb(value);

  useEffect(() => {
    setHexDraft(value.toUpperCase());
    setDraftColor(value.toUpperCase());
    setRgbDraft([String(rgb.r), String(rgb.g), String(rgb.b)]);
    setHsv(rgbToHsv(rgb));
  }, [value]);

  useEffect(() => {
    if (!isOpen) return;
    function handlePointerDown(event: PointerEvent) {
      if (!(event.target instanceof Node)) return;
      if (!anchorRef.current?.contains(event.target) && !popupRef.current?.contains(event.target)) setIsOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    function placePopup() {
      const trigger = triggerRef.current?.getBoundingClientRect();
      const popup = popupRef.current;
      if (!trigger || !popup) return;
      const width = popup.getBoundingClientRect().width;
      const height = popup.getBoundingClientRect().height;
      const left = clamp(trigger.left, 12, Math.max(12, window.innerWidth - width - 12));
      const below = trigger.bottom + 8;
      const top = below + height <= window.innerHeight - 12
        ? below
        : Math.max(12, trigger.top - height - 8);
      setPopupPosition({ left, top });
    }
    placePopup();
    window.addEventListener('resize', placePopup);
    window.addEventListener('scroll', placePopup, true);
    const observer = new ResizeObserver(placePopup);
    if (popupRef.current) observer.observe(popupRef.current);
    return () => {
      window.removeEventListener('resize', placePopup);
      window.removeEventListener('scroll', placePopup, true);
      observer.disconnect();
    };
  }, [isOpen, tab]);

  function selectColor(color: string) {
    const nextColor = color.toUpperCase();
    setDraftColor(nextColor);
    setHexDraft(nextColor);
    const nextRgb = toRgb(nextColor);
    setRgbDraft([String(nextRgb.r), String(nextRgb.g), String(nextRgb.b)]);
    setHsv(rgbToHsv(nextRgb));
  }

  function updateHexDraft(next: string) {
    const normalized = next.startsWith('#') ? next.toUpperCase() : `#${next.toUpperCase()}`;
    setHexDraft(normalized);
    if (/^#[0-9A-F]{6}$/.test(normalized)) selectColor(normalized);
  }

  function updateRgbDraft(index: number, next: string) {
    if (!/^\d{0,3}$/.test(next)) return;
    const updated = [...rgbDraft];
    updated[index] = next;
    setRgbDraft(updated);
    if (updated.some((part) => part === '' || Number(part) > 255)) return;
    const nextRgb = { r: Number(updated[0]), g: Number(updated[1]), b: Number(updated[2]) };
    const nextColor = toHex(nextRgb);
    setDraftColor(nextColor);
    setHexDraft(nextColor);
    setHsv(rgbToHsv(nextRgb));
  }

  function updateSaturationValue(event: React.PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const s = clamp((event.clientX - rect.left) / rect.width, 0, 1);
    const v = 1 - clamp((event.clientY - rect.top) / rect.height, 0, 1);
    const next = { ...hsv, s, v };
    selectColor(hsvToHex(next));
    setHsv(next);
  }

  const pureHue = hsvToHex({ h: hsv.h, s: 1, v: 1 });
  const rgbValid = rgbDraft.every((part) => part !== '' && Number(part) >= 0 && Number(part) <= 255);
  const canApply = /^#[0-9A-F]{6}$/.test(hexDraft) && rgbValid;
  function openPicker() {
    if (isOpen) {
      setIsOpen(false);
      return;
    }
    const appliedRgb = toRgb(value);
    setDraftColor(value.toUpperCase());
    setHexDraft(value.toUpperCase());
    setRgbDraft([String(appliedRgb.r), String(appliedRgb.g), String(appliedRgb.b)]);
    setHsv(rgbToHsv(appliedRgb));
    setIsOpen(true);
  }
  return (
    <div className="color-picker-anchor" ref={anchorRef}>
      <button
        ref={triggerRef}
        type="button"
        className="color-picker-trigger"
        aria-label={`${label}, color ${value}. Abrir selector`}
        aria-expanded={isOpen}
        aria-controls={popupId}
        onClick={openPicker}
        style={{ '--picker-current-color': value } as React.CSSProperties}
      />
      {isOpen && createPortal(
        <section ref={popupRef} className="dropdown-panel color-picker-popover" id={popupId} aria-label={`Selector de ${label}`} style={{ left: popupPosition.left, top: popupPosition.top }}>
          <div className="color-picker-tabs" role="tablist" aria-label="Tipo de selección">
            <button type="button" role="tab" aria-selected={tab === 'swatches'} className={tab === 'swatches' ? 'active' : ''} onClick={() => setTab('swatches')}>Tabla</button>
            <button type="button" role="tab" aria-selected={tab === 'custom'} className={tab === 'custom' ? 'active' : ''} onClick={() => setTab('custom')}>Personalizado</button>
          </div>

          {tab === 'swatches' ? (
            <div className="color-picker-swatches">
              <div className="color-picker-base-row" aria-label="Colores base y grises">
                {BASE_SWATCHES.map((color) => (
                  <button key={color} type="button" className={`color-picker-swatch${draftColor === color ? ' selected' : ''}`} style={{ backgroundColor: color }} aria-label={color} aria-pressed={draftColor === color} title={color} onClick={() => selectColor(color)} />
                ))}
              </div>
              <div className="color-picker-color-grid" aria-label="Variantes de color">
                {VALUE_ROWS.map((brightness, row) => HUES.map((hue) => {
                  const color = swatchColor(hue, SATURATION_ROWS[row], brightness);
                  const selected = draftColor === color;
                  return <button key={`${row}-${hue}`} type="button" className={`color-picker-swatch${selected ? ' selected' : ''}`} style={{ backgroundColor: color }} aria-label={color} aria-pressed={selected} title={color} onClick={() => selectColor(color)} />;
                }))}
              </div>
            </div>
          ) : (
            <div className="color-picker-custom">
              <div
                className="color-picker-sv"
                role="slider"
                aria-label="Saturación y brillo"
                aria-valuetext={`Saturación ${Math.round(hsv.s * 100)}%, brillo ${Math.round(hsv.v * 100)}%`}
                tabIndex={0}
                style={{ '--picker-hue-color': pureHue, '--picker-x': `${hsv.s * 100}%`, '--picker-y': `${(1 - hsv.v) * 100}%` } as React.CSSProperties}
                onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); updateSaturationValue(event); }}
                onPointerMove={(event) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) updateSaturationValue(event); }}
                onKeyDown={(event) => {
                  const step = event.shiftKey ? 0.1 : 0.02;
                  const next = { ...hsv };
                  if (event.key === 'ArrowLeft') next.s = clamp(hsv.s - step, 0, 1);
                  else if (event.key === 'ArrowRight') next.s = clamp(hsv.s + step, 0, 1);
                  else if (event.key === 'ArrowUp') next.v = clamp(hsv.v + step, 0, 1);
                  else if (event.key === 'ArrowDown') next.v = clamp(hsv.v - step, 0, 1);
                  else return;
                  event.preventDefault();
                  selectColor(hsvToHex(next));
                  setHsv(next);
                }}
              >
                <span className="color-picker-sv-marker" />
              </div>
              <label className="color-picker-hue">
                <span>Tono</span>
                <input aria-label="Tono" type="range" min="0" max="359" value={Math.round(hsv.h)} onChange={(event) => {
                  const next = { ...hsv, h: Number(event.target.value) };
                  selectColor(hsvToHex(next));
                  setHsv(next);
                }} />
              </label>
              <div className="color-picker-value-preview">
                <span className="color-picker-preview-swatch" style={{ backgroundColor: draftColor }} />
                <strong>{draftColor}</strong>
              </div>
              <div className="color-picker-rgb">
                {(['R', 'G', 'B'] as const).map((channel, index) => (
                  <label key={channel}>
                    <span>{channel}</span>
                    <input type="text" inputMode="numeric" maxLength={3} value={rgbDraft[index]} aria-label={channel} aria-invalid={rgbDraft[index] === '' || Number(rgbDraft[index]) > 255} onChange={(event) => updateRgbDraft(index, event.target.value)} />
                  </label>
                ))}
                <label className="color-picker-hex">
                  <span>HEX</span>
                  <input type="text" inputMode="text" maxLength={7} value={hexDraft} aria-label="HEX" aria-invalid={hexDraft.length > 1 && !/^#[0-9A-F]{6}$/.test(hexDraft)} onChange={(event) => updateHexDraft(event.target.value)} />
                </label>
              </div>
              <p className="color-picker-hint">Escribe un HEX completo para aplicarlo; los valores incompletos se conservan mientras editas.</p>
            </div>
          )}
          <div className="color-picker-current">
            <span>Previsualización</span><strong>{draftColor}</strong><i style={{ backgroundColor: draftColor }} />
          </div>
          <footer className="color-picker-actions">
            <button type="button" className="color-picker-cancel" onClick={() => setIsOpen(false)}>Cancelar</button>
            <button type="button" className="color-picker-apply" disabled={!canApply} onClick={() => { onChange(draftColor); setIsOpen(false); }}>Aplicar color</button>
          </footer>
        </section>,
        document.body,
      )}
    </div>
  );
}
