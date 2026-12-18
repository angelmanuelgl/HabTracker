import { useState, type FormEvent } from 'react';
import { PRESET_SCALES } from '../constants/scales';
import type { CustomUnit, UnitKind } from '../types/habit';
import type { Json, Tables } from '../types/database';
import { supabase } from '../utils/supabase';
import './AddHabitPanel.css';

type HabitRow = Tables<'habits'>;
type ScalePreset = keyof typeof PRESET_SCALES | 'custom';

interface AddHabitPanelProps {
  sortOrder: number;
  onCreated: (habit: HabitRow) => void;
}

const DEFAULT_QUICK_ADD_VALUES: Record<UnitKind, number[]> = {
  minutes: [10, 15, 30, 60],
  count: [1, 2, 3],
  milli: [100, 500, 1000],
};

const DEFAULT_CUSTOM_COLORS = [...PRESET_SCALES.githubGreen.scale.colors];

function defaultThresholds(kind: UnitKind, count: number): number[] {
  const values: Record<UnitKind, number[]> = {
    minutes: [10, 30, 60, 120, 240],
    count: [1, 2, 3, 5, 8],
    milli: [250, 500, 1000, 1500, 2000],
  };
  return values[kind].slice(0, count);
}

function adjustThresholdList(value: string, count: number, kind: UnitKind): string {
  const values = value.split(',').map((part) => Number(part.trim())).filter(Number.isFinite);
  const defaults = defaultThresholds(kind, count);
  while (values.length < count) values.push(defaults[values.length] ?? (values.at(-1) ?? 0) + 1);
  return values.slice(0, count).join(', ');
}

function parseQuickAddValues(value: string): number[] | null {
  const parts = value.split(',').map((part) => part.trim()).filter(Boolean);
  const numbers = parts.map(Number);
  if (numbers.length < 1 || numbers.length > 5 || numbers.some((number) => !Number.isFinite(number) || number <= 0)) {
    return null;
  }
  return numbers;
}

function parseThresholds(value: string): number[] | null {
  if (!value.trim()) return [];
  const numbers = value.split(',').map((part) => Number(part.trim()));
  if (numbers.some((number) => !Number.isFinite(number) || number <= 0)) return null;
  if (numbers.some((number, index) => index > 0 && number <= numbers[index - 1])) return null;
  return numbers;
}

export function AddHabitPanel({ sortOrder, onCreated }: AddHabitPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState('');
  const [unitKind, setUnitKind] = useState<UnitKind>('minutes');
  const [unitName, setUnitName] = useState('');
  const [singularLabel, setSingularLabel] = useState('');
  const [pluralLabel, setPluralLabel] = useState('');
  const [unitLabel, setUnitLabel] = useState('');
  const [unitMilLabel, setUnitMilLabel] = useState('');
  const [decimals, setDecimals] = useState('3');
  const [quickAddText, setQuickAddText] = useState(DEFAULT_QUICK_ADD_VALUES.minutes.join(', '));
  const [scalePreset, setScalePreset] = useState<ScalePreset>('githubGreen');
  const [customColors, setCustomColors] = useState<string[]>(DEFAULT_CUSTOM_COLORS);
  const [customThresholdText, setCustomThresholdText] = useState('10, 30, 60');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  function resetForm() {
    setName('');
    setUnitKind('minutes');
    setUnitName('');
    setSingularLabel('');
    setPluralLabel('');
    setUnitLabel('');
    setUnitMilLabel('');
    setDecimals('3');
    setQuickAddText(DEFAULT_QUICK_ADD_VALUES.minutes.join(', '));
    setScalePreset('githubGreen');
    setCustomColors(DEFAULT_CUSTOM_COLORS);
    setCustomThresholdText('10, 30, 60');
    setErrorMessage('');
  }

  function closeModal() {
    setIsOpen(false);
    resetForm();
  }

  function handleUnitKindChange(nextKind: UnitKind) {
    setUnitKind(nextKind);
    setQuickAddText(DEFAULT_QUICK_ADD_VALUES[nextKind].join(', '));
    setCustomThresholdText(defaultThresholds(nextKind, Math.max(0, customColors.length - 1)).join(', '));
  }

  function handleCustomColorCountChange(nextColors: string[]) {
    setCustomColors(nextColors.slice(0, 6));
    setCustomThresholdText((current) => adjustThresholdList(current, Math.max(0, nextColors.length - 1), unitKind));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage('');

    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMessage('Escribe un título para el hábito.');
      return;
    }

    if (unitKind !== 'minutes' && (!singularLabel.trim() || !pluralLabel.trim())) {
      setErrorMessage('Completa las etiquetas singular y plural.');
      return;
    }

    if (unitKind === 'milli' && (!unitLabel.trim() || !unitMilLabel.trim())) {
      setErrorMessage('Completa la unidad base y la unidad agrupada cada 1000.');
      return;
    }

    const quickAddValues = parseQuickAddValues(quickAddText);
    if (!quickAddValues) {
      setErrorMessage('Los botones rápidos deben tener entre 1 y 5 valores mayores que cero.');
      return;
    }

    const selectedScale = scalePreset === 'custom'
      ? {
          emptyColor: '#ebedf0',
          colors: customColors,
          thresholds: parseThresholds(customThresholdText) ?? [],
        }
      : PRESET_SCALES[scalePreset].scale;
    const customThresholds = scalePreset === 'custom' ? parseThresholds(customThresholdText) : null;

    if (scalePreset === 'custom' && (!customThresholds || customColors.length < 1 || customColors.length > 6 || customThresholds.length !== customColors.length - 1)) {
      setErrorMessage('La escala personalizada requiere un umbral ascendente entre cada color.');
      return;
    }

    const parsedDecimals = Number(decimals);
    if (unitKind === 'milli' && (!Number.isInteger(parsedDecimals) || parsedDecimals < 0 || parsedDecimals > 6)) {
      setErrorMessage('Los decimales deben ser un número entero entre 0 y 6.');
      return;
    }

    setIsSaving(true);
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!user) throw new Error('Inicia sesión para guardar un hábito.');

      const effectiveUnitName = unitName.trim() || (
        unitKind === 'minutes' ? 'minutes' : unitKind === 'count' ? pluralLabel.trim() : unitLabel.trim()
      );
      const insert = {
        user_id: user.id,
        name: trimmedName,
        unit_kind: unitKind,
        unit_name: effectiveUnitName || trimmedName,
        singular_label: unitKind === 'minutes' ? null : singularLabel.trim(),
        plural_label: unitKind === 'minutes' ? null : pluralLabel.trim(),
        unit_label: unitKind === 'milli' ? unitLabel.trim() : null,
        unit_mil_label: unitKind === 'milli' ? unitMilLabel.trim() : null,
        color_scale: selectedScale as unknown as Json,
        decimals: unitKind === 'milli' ? parsedDecimals : 3,
        quick_add_values: quickAddValues,
        sort_order: sortOrder,
      };

      const { data, error } = await supabase.from('habits').insert(insert).select('*').single();
      if (error) throw error;
      onCreated(data as HabitRow);
      closeModal();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'No se pudo guardar el hábito.');
    } finally {
      setIsSaving(false);
    }
  }

  function openModal() {
    resetForm();
    setIsOpen(true);
  }

  const quickAddPlaceholder = unitKind === 'minutes'
    ? '10, 15, 30, 60'
    : unitKind === 'count' ? '1, 2, 3' : '100, 500, 1000';

  return (
    <section className="add-habit-panel">
      <button type="button" className="add-habit-trigger" onClick={openModal}>
        <span aria-hidden="true">＋</span> Agregar nuevo hábito
      </button>

      {isOpen && (
        <div className="habit-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !isSaving) closeModal();
        }}>
          <section className="habit-modal" role="dialog" aria-modal="true" aria-labelledby="new-habit-title">
            <header className="habit-modal-header">
              <div>
                <h2 id="new-habit-title">Agregar nuevo hábito</h2>
                <p>Configura el hábito y sus controles iniciales.</p>
              </div>
              <button type="button" className="habit-modal-close" aria-label="Cerrar" onClick={closeModal} disabled={isSaving}>×</button>
            </header>

            <form className="habit-form" onSubmit={handleSubmit}>
              <label className="habit-form-field">
                <span>Título <b>*</b></span>
                <input autoFocus required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} placeholder="Ej. Tiempo de lectura" />
              </label>

              <label className="habit-form-field">
                <span>Tipo de unidad <b>*</b></span>
                <select value={unitKind} onChange={(event) => handleUnitKindChange(event.target.value as UnitKind)}>
                  <option value="minutes">minutes</option>
                  <option value="count">count</option>
                  <option value="milli">milli</option>
                </select>
              </label>

              {unitKind !== 'minutes' && (
                <div className="habit-form-two-columns">
                  <label className="habit-form-field">
                    <span>Etiqueta singular <b>*</b></span>
                    <input required maxLength={40} value={singularLabel} onChange={(event) => setSingularLabel(event.target.value)} placeholder="Ej. problema" />
                  </label>
                  <label className="habit-form-field">
                    <span>Etiqueta plural <b>*</b></span>
                    <input required maxLength={40} value={pluralLabel} onChange={(event) => setPluralLabel(event.target.value)} placeholder="Ej. problemas" />
                  </label>
                </div>
              )}

              {unitKind === 'milli' && (
                <div className="habit-form-two-columns">
                  <label className="habit-form-field">
                    <span>Unidad base <b>*</b></span>
                    <input required maxLength={16} value={unitLabel} onChange={(event) => setUnitLabel(event.target.value)} placeholder="Ej. ml, m" />
                  </label>
                  <label className="habit-form-field">
                    <span>Unidad cada 1000 <b>*</b></span>
                    <input required maxLength={16} value={unitMilLabel} onChange={(event) => setUnitMilLabel(event.target.value)} placeholder="Ej. L, km" />
                  </label>
                </div>
              )}

              <details className="habit-more-options">
                <summary>Más opciones</summary>
                <div className="habit-more-options-content">
                  <label className="habit-form-field">
                    <span>Nombre de la unidad (opcional)</span>
                    <input maxLength={40} value={unitName} onChange={(event) => setUnitName(event.target.value)} placeholder="Se usará una etiqueta según el tipo" />
                  </label>

                  <label className="habit-form-field">
                    <span>Escala de colores</span>
                    <select value={scalePreset} onChange={(event) => setScalePreset(event.target.value as ScalePreset)}>
                      {Object.entries(PRESET_SCALES).map(([key, preset]) => (
                        <option key={key} value={key}>{preset.label}</option>
                      ))}
                      <option value="custom">Personalizada</option>
                    </select>
                  </label>

                  {scalePreset === 'custom' && (
                    <div className="custom-scale-editor">
                      <div className="custom-scale-colors">
                        {customColors.map((color, index) => (
                          <label className="custom-scale-color" key={index}>
                            <span>Color {index + 1}</span>
                            <input type="color" value={color} onChange={(event) => setCustomColors((current) => current.map((item, itemIndex) => itemIndex === index ? event.target.value : item))} />
                            {customColors.length > 1 && (
                              <button type="button" aria-label={`Quitar color ${index + 1}`} onClick={() => handleCustomColorCountChange(customColors.filter((_, itemIndex) => itemIndex !== index))}>−</button>
                            )}
                          </label>
                        ))}
                        {customColors.length < 6 && (
                          <button type="button" className="add-scale-color" onClick={() => handleCustomColorCountChange([...customColors, '#40c463'])}>＋ Añadir color</button>
                        )}
                      </div>
                      <label className="habit-form-field">
                        <span>Umbrales ascendentes (uno menos que colores)</span>
                        <input value={customThresholdText} onChange={(event) => setCustomThresholdText(event.target.value)} placeholder="10, 30, 60" />
                      </label>
                    </div>
                  )}

                  {unitKind === 'milli' && (
                    <label className="habit-form-field habit-decimals-field">
                      <span>Decimales (0 a 6)</span>
                      <input type="number" min="0" max="6" step="1" value={decimals} onChange={(event) => setDecimals(event.target.value)} />
                    </label>
                  )}

                  <label className="habit-form-field">
                    <span>Valores de botones rápidos (separados por coma)</span>
                    <input value={quickAddText} onChange={(event) => setQuickAddText(event.target.value)} placeholder={quickAddPlaceholder} />
                    <small>Usa de 1 a 5 valores positivos en la unidad base del hábito.</small>
                  </label>
                </div>
              </details>

              {errorMessage && <p className="habit-form-error" role="alert">{errorMessage}</p>}

              <footer className="habit-form-actions">
                <button type="button" className="habit-cancel-button" onClick={closeModal} disabled={isSaving}>Cancelar</button>
                <button type="submit" className="habit-save-button" disabled={isSaving}>
                  {isSaving ? 'Guardando…' : 'Listo'}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}

export function unitFromHabitRow(habit: HabitRow): CustomUnit {
  return {
    id: habit.id,
    kind: habit.unit_kind as UnitKind,
    name: habit.unit_name || habit.name,
    unitLabel: habit.unit_label ?? undefined,
    unitMilLabel: habit.unit_mil_label ?? undefined,
    singularLabel: habit.singular_label ?? undefined,
    pluralLabel: habit.plural_label ?? undefined,
    decimals: habit.decimals,
  };
}
