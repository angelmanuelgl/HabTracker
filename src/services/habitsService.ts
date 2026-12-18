import type { Tables } from '../types/database';
import type { HabitLogRow } from '../utils/habitLogs';
import { supabase } from '../utils/supabase';

let logConflictTarget: string | null | undefined;

export async function getUserHabits(userId: string): Promise<Tables<'habits'>[]> {
  // Incluye archivados para conservar el límite total de hábitos.
  const { data, error } = await supabase.from('habits').select('*')
    .eq('user_id', userId).order('sort_order').order('id');
  if (error) throw error;
  return data;
}

export async function deleteUserHabit(userId: string, habitId: string): Promise<void> {
  const { error: logsError } = await supabase.from('habit_logs').delete()
    .eq('user_id', userId).eq('habit_id', habitId);
  if (logsError) throw logsError;
  const { count, error: checkError } = await supabase.from('habit_logs')
    .select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('habit_id', habitId);
  if (checkError) throw checkError;
  if (count !== 0) throw new Error('No se pudieron eliminar todos los registros del hábito.');
  const { error } = await supabase.from('habits').delete()
    .eq('user_id', userId).eq('id', habitId).select('id').single();
  if (error) throw new Error(`Los registros se eliminaron, pero no se pudo eliminar el hábito. ${error.message}`);
}

export async function saveHabitOrder(userId: string, habitIds: string[]): Promise<void> {
  for (const [sortOrder, id] of habitIds.entries()) {
    const { error } = await supabase.from('habits').update({ sort_order: sortOrder })
      .eq('user_id', userId).eq('id', id).select('id').single();
    if (error) throw error;
  }
}

export async function getHabitLogs(
  userId: string, habitIds: string[], start?: string, end?: string,
): Promise<HabitLogRow[]> {
  if (habitIds.length === 0) return [];
  const rows: HabitLogRow[] = [];
  const pageSize = 500;
  for (let offset = 0; ; offset += pageSize) {
    let query = supabase.from('habit_logs').select('id, habit_id, log_date, value')
      .eq('user_id', userId).in('habit_id', habitIds)
      .order('habit_id').order('log_date').order('id');
    if (start) query = query.gte('log_date', start);
    if (end) query = query.lte('log_date', end);
    const { data, error } = await query.range(offset, offset + pageSize - 1);
    if (error) throw error;
    rows.push(...data);
    if (data.length < pageSize) return rows;
  }
}

export async function saveHabitLog(userId: string, habitId: string, date: string, value: number): Promise<void> {
  if (!Number.isFinite(value) || value < 0) throw new Error('El valor debe ser un número mayor o igual a cero.');
  const key = { user_id: userId, habit_id: habitId, log_date: date };
  if (value === 0) {
    const { error } = await supabase.from('habit_logs').delete()
      .eq('user_id', userId).eq('habit_id', habitId).eq('log_date', date);
    if (error) throw error;
    return;
  }

  // PostgreSQL confirma qué clave única existe mediante ON CONFLICT.
  if (logConflictTarget === undefined) {
    for (const target of ['user_id,habit_id,log_date', 'habit_id,log_date']) {
      const { error } = await supabase.from('habit_logs').upsert({ ...key, value }, { onConflict: target });
      if (!error) {
        logConflictTarget = target;
        return;
      }
      if (error.code !== '42P10') throw error;
    }
    logConflictTarget = null;
  }
  if (logConflictTarget) {
    const { error } = await supabase.from('habit_logs').upsert({ ...key, value }, { onConflict: logConflictTarget });
    if (error) throw error;
    return;
  }

  // Sin clave única diaria, conservamos la PK y detectamos duplicados existentes.
  const { data: existing, error: lookupError } = await supabase.from('habit_logs')
    .select('id').eq('user_id', userId).eq('habit_id', habitId).eq('log_date', date).limit(2);
  if (lookupError) throw lookupError;
  if (existing.length > 1) throw new Error('Hay registros duplicados para este día.');
  const { error } = await supabase.from('habit_logs').upsert({
    ...key, ...(existing[0] ? { id: existing[0].id } : {}), value,
  });
  if (error) throw error;
}
