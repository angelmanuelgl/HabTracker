import { useState, type FormEvent } from 'react';
import { PRESET_SCALES } from '../constants/scales';
import type { ColorScale, CustomUnit, UnitKind } from '../types/habit';
import type { Json, Tables } from '../types/database';
import { supabase } from '../utils/supabase';
import { ColorPicker } from './ColorPicker';
import './HabitEditorModal.css';

type HabitRow = Tables<'habits'>;
type ScalePreset = keyof typeof PRESET_SCALES | 'custom';

interface HabitEditorModalProps {
  mode: 'create' | 'edit';
  habit?: HabitRow;
  sortOrder?: number;
  onClose: () => void;
  onSaved: (habit: HabitRow) => void;
  onDelete?: (id: string) => Promise<void>;
}

const DEFAULT_QUICK_ADD_VALUES: Record<UnitKind, number[]> = {
  minutes: [10, 15, 30, 60],
  count: [1, 2, 3],
  milli: [100, 500, 1000],
};

function defaultThresholds(kind: UnitKind, count: number): number[] {
  const bases: Record<UnitKind, number[]> = {
    count: [1, 2, 5, 10, 20],
    minutes: [10, 30, 60, 120, 240],
    milli: [50, 100, 250, 1000, 2000],
  };
  return bases[kind].slice(0, count);
}

function isAscendingThresholds(values: number[]): boolean {
  return values.every((value, index) => Number.isFinite(value) && value > 0 && (index === 0 || value > values[index - 1]));
}

function parseThresholds(value: string): number[] | null {
  if (!value.trim()) return [];
  const parts = value.split(',').map((part) => part.trim());
  if (parts.some((part) => part.length === 0)) return null;
  const values = parts.map(Number);
  return isAscendingThresholds(values) ? values : null;
}

function parseQuickAddValues(value: string): number[] | null {
  const parts = value.split(',').map((part) => part.trim());
  if (parts.length < 1 || parts.length > 5 || parts.some((part) => !part)) return null;
  const values = parts.map(Number);
  if (values.some((number) => !Number.isFinite(number) || number <= 0)) return null;
  return values;
}

function readColorScale(habit?: HabitRow, kind: UnitKind = 'minutes'): ColorScale {
  if (!habit) {
    const colors = [...PRESET_SCALES.githubGreen.scale.colors];
    return { emptyColor: '#ebedf0', colors, thresholds: defaultThresholds(kind, colors.length - 1) };
  }

  const stored = habit.color_scale as unknown as Partial<ColorScale>;
  const colors = Array.isArray(stored.colors)
    ? stored.colors.filter((color): color is string => typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color)).slice(0, 6)
    : [];
  const safeColors = colors.length > 0 ? colors : [...PRESET_SCALES.githubGreen.scale.colors];
  const thresholds = Array.isArray(stored.thresholds) &&
      stored.thresholds.every((value): value is number => typeof value === 'number') &&
      stored.thresholds.length === safeColors.length - 1 &&
      isAscendingThresholds(stored.thresholds)
    ? [...stored.thresholds]
    : defaultThresholds(kind, safeColors.length - 1);

  return {
    emptyColor: typeof stored.emptyColor === 'string' ? stored.emptyColor : '#ebedf0',
    colors: safeColors,
    thresholds,
  };
}

function identifyPreset(scale: ColorScale): ScalePreset {
  const entry = Object.entries(PRESET_SCALES).find(([, preset]) =>
    JSON.stringify(preset.scale.colors) === JSON.stringify(scale.colors) &&
    JSON.stringify(preset.scale.thresholds) === JSON.stringify(scale.thresholds),
  );
  return (entry?.[0] as ScalePreset | undefined) ?? 'custom';
}

function resizedThresholdText(value: string, kind: UnitKind, count: number): string {
  const parsed = parseThresholds(value);
  const values = parsed ?? [];
  const defaults = defaultThresholds(kind, count);
  while (values.length < count) values.push(defaults[values.length] ?? ((values.at(-1) ?? 0) + 1));
  return values.slice(0, count).join(', ');
}

function safeKind(value?: string): UnitKind {
  return value === 'count' || value === 'milli' ? value : 'minutes';
}

export function HabitEditorModal({ mode, habit, sortOrder = 0, onClose, onSaved, onDelete }: HabitEditorModalProps) {
  const initialKind = safeKind(habit?.unit_kind);
  const initialScale = readColorScale(habit, initialKind);
  const [name, setName] = useState(habit?.name ?? '');
  const [description, setDescription] = useState(habit?.description ?? '');
  const [unitKind, setUnitKind] = useState<UnitKind>(initialKind);
  const [unitName, setUnitName] = useState(habit?.unit_name ?? '');
  const [singularLabel, setSingularLabel] = useState(habit?.singular_label ?? '');
  const [pluralLabel, setPluralLabel] = useState(habit?.plural_label ?? '');
  const [unitLabel, setUnitLabel] = useState(habit?.unit_label ?? '');
  const [unitMilLabel, setUnitMilLabel] = useState(habit?.unit_mil_label ?? '');
  const [decimals, setDecimals] = useState(String(habit?.decimals ?? 3));
  const [quickAddText, setQuickAddText] = useState((habit?.quick_add_values ?? DEFAULT_QUICK_ADD_VALUES[initialKind]).join(', '));
  const [activeColors, setActiveColors] = useState<string[]>(initialScale.colors);
  const [thresholdText, setThresholdText] = useState(initialScale.thresholds.join(', '));
  const [scalePreset, setScalePreset] = useState<ScalePreset>(habit ? identifyPreset(initialScale) : 'githubGreen');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  function handleUnitKindChange(nextKind: UnitKind) {
    setUnitKind(nextKind);
    setQuickAddText(DEFAULT_QUICK_ADD_VALUES[nextKind].join(', '));
    setThresholdText(defaultThresholds(nextKind, Math.max(0, activeColors.length - 1)).join(', '));
    setScalePreset('custom');
  }

  function selectPreset(value: ScalePreset) {
    setScalePreset(value);
    if (value === 'custom') return;
    const scale = PRESET_SCALES[value].scale;
    setActiveColors([...scale.colors]);
    setThresholdText(defaultThresholds(unitKind, Math.max(0, scale.colors.length - 1)).join(', '));
  }

  function resizeColors(nextColors: string[]) {
    if (nextColors.length < 1 || nextColors.length > 6) return;
    setScalePreset('custom');
    setActiveColors(nextColors);
    setThresholdText((current) => resizedThresholdText(current, unitKind, nextColors.length - 1));
  }

  function updateColor(index: number, color: string) {
    setScalePreset('custom');
    setActiveColors((current) => current.map((item, itemIndex) => itemIndex === index ? color : item));
  }

  function updateThresholdText(value: string) {
    setScalePreset('custom');
    setThresholdText(value);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage('');

    const trimmedName = name.trim();
    if (!trimmedName) return setErrorMessage('Escribe un título para el hábito.');
    if (unitKind === 'count' && (!singularLabel.trim() || !pluralLabel.trim())) {
      return setErrorMessage('Completa las etiquetas singular y plural.');
    }
    if (unitKind === 'milli' && (!unitLabel.trim() || !unitMilLabel.trim())) {
      return setErrorMessage('Completa la unidad base y la unidad agrupada cada 1000.');
    }

    const quickAddValues = parseQuickAddValues(quickAddText);
    if (!quickAddValues) return setErrorMessage('Los botones rápidos deben tener de 1 a 5 valores positivos.');

    const thresholds = parseThresholds(thresholdText);
    if (activeColors.length < 1 || activeColors.length > 6 || activeColors.some((color) => !/^#[0-9a-f]{6}$/i.test(color))) {
      return setErrorMessage('La escala debe tener de 1 a 6 colores válidos.');
    }
    if (!thresholds || thresholds.length !== activeColors.length - 1 || !isAscendingThresholds(thresholds)) {
      return setErrorMessage('Usa un umbral numérico ascendente por cada color después del primero.');
    }

    const parsedDecimals = Number(decimals);
    if (unitKind === 'milli' && (!Number.isInteger(parsedDecimals) || parsedDecimals < 0 || parsedDecimals > 6)) {
      return setErrorMessage('Los decimales deben ser un número entero entre 0 y 6.');
    }

    setIsSaving(true);
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!user) throw new Error('Inicia sesión para guardar cambios.');

      const effectiveUnitName = unitName.trim() || (
        unitKind === 'minutes' ? 'minutes' : unitKind === 'count' ? pluralLabel.trim() : unitLabel.trim()
      ) || trimmedName;
      const colorScale = {
        emptyColor: '#ebedf0',
        colors: [...activeColors],
        thresholds: [...thresholds],
      } as ColorScale;
      const values = {
        name: trimmedName,
        description: description.trim() || null,
        unit_name: effectiveUnitName,
        singular_label: unitKind === 'count' ? singularLabel.trim() : null,
        plural_label: unitKind === 'count' ? pluralLabel.trim() : null,
        unit_label: unitKind === 'milli' ? unitLabel.trim() : null,
        unit_mil_label: unitKind === 'milli' ? unitMilLabel.trim() : null,
        color_scale: colorScale as unknown as NonNullable<Json>,
        decimals: unitKind === 'milli' ? parsedDecimals : 3,
        quick_add_values: quickAddValues,
      };

      if (mode === 'create') {
        const { data, error } = await supabase
          .from('habits')
          .insert({ ...values, user_id: user.id, unit_kind: unitKind, sort_order: sortOrder })
          .select('*')
          .single();
        if (error) throw error;
        onSaved(data as HabitRow);
      } else {
        if (!habit) throw new Error('No se encontró el hábito que quieres editar.');
        // unit_kind is intentionally omitted, preserving the unit semantics of existing habit_logs.
        const { data, error } = await supabase
          .from('habits')
          .update(values)
          .eq('id', habit.id)
          .eq('user_id', user.id)
          .select('*')
          .single();
        if (error) throw error;
        onSaved(data as HabitRow);
      }
      onClose();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'No se pudo guardar el hábito.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    if (!habit || !onDelete) return;
    setIsSaving(true);
    setErrorMessage('');
    try {
      await onDelete(habit.id);
      onClose();
    } catch (cause) {
      setErrorMessage(cause && typeof cause === 'object' && 'message' in cause && typeof cause.message === 'string'
        ? cause.message : 'No se pudo eliminar el hábito. Revisa sus registros antes de reintentar.');
    } finally {
      setIsSaving(false);
    }
  }

  if (confirmDelete && habit) {
    return (
      <div className="habit-modal-backdrop">
        <section className="habit-modal habit-confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="delete-habit-title" aria-describedby="delete-habit-warning">
          <header className="habit-modal-header"><h2 id="delete-habit-title">Eliminar hábito</h2></header>
          <div className="habit-form">
            <p id="delete-habit-warning">Se eliminarán permanentemente «{habit.name}» y todos sus registros. No se podrán recuperar.</p>
            {errorMessage && <p className="habit-form-error" role="alert">{errorMessage}</p>}
            <footer className="habit-form-actions">
              <button type="button" className="habit-cancel-button" disabled={isSaving} onClick={() => { setConfirmDelete(false); setErrorMessage(''); }}>Cancelar</button>
              <button type="button" className="habit-delete-button" disabled={isSaving} onClick={() => void handleDelete()}>{isSaving ? 'Eliminando…' : 'Confirmar eliminación'}</button>
            </footer>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="habit-modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !isSaving) onClose();
    }}>
      <section className="habit-modal" role="dialog" aria-modal="true" aria-labelledby="habit-editor-title">
        <header className="habit-modal-header">
          <div>
            <h2 id="habit-editor-title">{mode === 'create' ? 'Agregar nuevo hábito' : 'Configurar hábito'}</h2>
            <p>{mode === 'create' ? 'Configura el hábito y sus controles iniciales.' : 'Edita los detalles y la escala de este hábito.'}</p>
          </div>
          <button type="button" className="habit-modal-close" aria-label="Cerrar" onClick={onClose} disabled={isSaving}>×</button>
        </header>

        <form className="habit-form" onSubmit={handleSubmit}>
          <label className="habit-form-field">
            <span>Título <b>*</b></span>
            <input autoFocus required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} placeholder="Ej. Tiempo de lectura" />
          </label>

          <label className="habit-form-field">
            <span>Descripción</span>
            <textarea rows={2} maxLength={240} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Una breve descripción del hábito" />
          </label>

          <label className="habit-form-field">
            <span>Tipo de unidad</span>
            {mode === 'create' ? (
              <select value={unitKind} onChange={(event) => handleUnitKindChange(event.target.value as UnitKind)}>
                <option value="minutes">minutes</option>
                <option value="count">count</option>
                <option value="milli">milli</option>
              </select>
            ) : (
              <span className="habit-kind-locked">{unitKind} · bloqueado para conservar el historial</span>
            )}
          </label>

          {unitKind === 'count' && (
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
              <section className="habit-option-section">
                <h3>Nombre de unidad</h3>
                <label className="habit-form-field">
                  <small> Opcional</small>
                  <input maxLength={40} value={unitName} onChange={(event) => setUnitName(event.target.value)} placeholder="Se usará una etiqueta según el tipo" />
                </label>
              </section>

              <section className="habit-option-section">
                <h3>Valores de botones rápidos</h3>
                <label className="habit-form-field">
                  <small>Valores separados por coma, usa de 1 a 5 valores positivos en la unidad base del hábito.</small>
                  <input value={quickAddText} onChange={(event) => setQuickAddText(event.target.value)} placeholder={DEFAULT_QUICK_ADD_VALUES[unitKind].join(', ')} />
                </label>
              </section>

              <section className="habit-option-section">
                <h3>Escala de colores</h3>
                <label className="habit-form-field">
                  {/* <span>Preset</span> */}
                  <select value={scalePreset} onChange={(event) => selectPreset(event.target.value as ScalePreset)}>
                    {Object.entries(PRESET_SCALES).map(([key, preset]) => (
                      <option key={key} value={key}>{preset.label}</option>
                    ))}
                    <option value="custom">Personalizada</option>
                  </select>
                </label>
                <div className="custom-scale-colors" aria-label="Colores activos de la escala">
                  {activeColors.map((color, index) => (
                    <div className="custom-scale-color" key={index}>
                      <span>Color {index + 1}</span>
                      <ColorPicker value={color} label={`Color ${index + 1}`} onChange={(nextColor) => updateColor(index, nextColor)} />
                      {activeColors.length > 1 && (
                        <button type="button" aria-label={`Quitar color ${index + 1}`} onClick={() => resizeColors(activeColors.filter((_, itemIndex) => itemIndex !== index))}>−</button>
                      )}
                    </div>
                  ))}
                  {activeColors.length < 6 && (
                    <button type="button" className="add-scale-color" onClick={() => resizeColors([...activeColors, activeColors.at(-1) ?? '#40c463'])}>＋ Añadir color</button>
                  )}
                </div>
              </section>

              <section className="habit-option-section">
                <h3>Umbrales</h3>
                <label className="habit-form-field">
                  <small>Umbrales ascendentes (uno menos que colores)</small>
                  <input value={thresholdText} onChange={(event) => updateThresholdText(event.target.value)} placeholder={defaultThresholds(unitKind, activeColors.length - 1).join(', ')} />
                </label>
              </section>

              {unitKind === 'milli' && (
                <section className="habit-option-section">
                  <h3>Precisión</h3>
                  <label className="habit-form-field habit-decimals-field">
                    <span>Decimales (0 a 6)</span>
                    <input type="number" min="0" max="6" step="1" value={decimals} onChange={(event) => setDecimals(event.target.value)} />
                  </label>
                </section>
              )}
            </div>
          </details>

          {errorMessage && <p className="habit-form-error" role="alert">{errorMessage}</p>}

          <footer className="habit-form-actions">
            {mode === 'edit' && onDelete && (
              <button type="button" className="habit-delete-button" disabled={isSaving} onClick={() => { setErrorMessage(''); setConfirmDelete(true); }}>Delete</button>
            )}
            <button type="button" className="habit-cancel-button" onClick={onClose} disabled={isSaving}>Cancelar</button>
            <button type="submit" className="habit-save-button" disabled={isSaving}>{isSaving ? 'Guardando…' : 'Listo'}</button>
          </footer>
        </form>
      </section>
    </div>
  );
}

export function unitFromHabitRow(habit: HabitRow): CustomUnit {
  return {
    id: habit.id,
    kind: safeKind(habit.unit_kind),
    name: habit.unit_name || habit.name,
    unitLabel: habit.unit_label ?? undefined,
    unitMilLabel: habit.unit_mil_label ?? undefined,
    singularLabel: habit.singular_label ?? undefined,
    pluralLabel: habit.plural_label ?? undefined,
    decimals: habit.decimals,
  };
}
