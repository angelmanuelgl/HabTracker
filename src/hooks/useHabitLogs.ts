import { useCallback, useEffect, useRef, useState } from 'react';
import { getHabitLogs, saveHabitLog } from '../services/habitsService';
import { indexHabitLogs, withLogValue, type HabitLogsIndex } from '../utils/habitLogs';

interface PendingWrite {
  habitId: string;
  date: string;
  confirmed: number;
  desired: number;
  done?: Promise<void>;
}

function errorMessage(cause: unknown, fallback: string): string {
  if (cause && typeof cause === 'object' && 'message' in cause && typeof cause.message === 'string') return cause.message;
  return fallback;
}

export function useHabitLogs(userId: string | null, habitIds: string[], start: string, end: string) {
  const idsKey = JSON.stringify([...habitIds].sort());
  const rangeKey = JSON.stringify([userId, idsKey, start, end]);
  const historyKey = JSON.stringify([userId, idsKey]);
  const [visibleIndex, setVisibleIndex] = useState<HabitLogsIndex>({});
  const [historyIndex, setHistoryIndex] = useState<HabitLogsIndex>({});
  const visibleRef = useRef<HabitLogsIndex>({});
  const historyRef = useRef<HabitLogsIndex>({});
  const queues = useRef(new Map<string, PendingWrite>());
  const lockedHabits = useRef(new Set<string>());
  const revision = useRef(0);
  const needsRefresh = useRef(false);
  const mounted = useRef(false);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [rangeLoadedKey, setRangeLoadedKey] = useState('');
  const [historyLoadedKey, setHistoryLoadedKey] = useState('');
  const [rangeError, setRangeError] = useState<string | null>(null);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [writeError, setWriteError] = useState<string | null>(null);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const refreshWhenIdle = useCallback(() => {
    if (queues.current.size === 0 && needsRefresh.current && mounted.current) {
      needsRefresh.current = false;
      setRefreshVersion((value) => value + 1);
    }
  }, []);

  useEffect(() => {
    const refresh = () => {
      needsRefresh.current = true;
      refreshWhenIdle();
    };
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, [refreshWhenIdle]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    const requestRevision = revision.current;
    setRangeError(null);
    if (queues.current.size) {
      needsRefresh.current = true;
      return;
    }
    getHabitLogs(userId, JSON.parse(idsKey) as string[], start, end).then((rows) => {
      if (!active) return;
      if (revision.current !== requestRevision || queues.current.size) {
        needsRefresh.current = true;
        refreshWhenIdle();
        return;
      }
      visibleRef.current = indexHabitLogs(rows);
      setVisibleIndex(visibleRef.current);
      setRangeLoadedKey(rangeKey);
    }).catch((cause: unknown) => {
      if (active) {
        setRangeError(errorMessage(cause, 'No se pudo cargar la cuadrícula.'));
        setRangeLoadedKey(rangeKey);
      }
    });
    return () => { active = false; };
  }, [userId, idsKey, start, end, rangeKey, refreshVersion, refreshWhenIdle]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    const requestRevision = revision.current;
    setHistoryError(null);
    if (queues.current.size) {
      needsRefresh.current = true;
      return;
    }
    getHabitLogs(userId, JSON.parse(idsKey) as string[]).then((rows) => {
      if (!active) return;
      if (revision.current !== requestRevision || queues.current.size) {
        needsRefresh.current = true;
        refreshWhenIdle();
        return;
      }
      historyRef.current = indexHabitLogs(rows);
      setHistoryIndex(historyRef.current);
      setHistoryLoadedKey(historyKey);
    }).catch((cause: unknown) => {
      if (active) {
        setHistoryError(errorMessage(cause, 'No se pudo cargar el historial.'));
        setHistoryLoadedKey(historyKey);
      }
    });
    return () => { active = false; };
  }, [userId, idsKey, historyKey, refreshVersion, refreshWhenIdle]);

  const updateLocal = useCallback((habitId: string, date: string, value: number) => {
    revision.current += 1;
    visibleRef.current = withLogValue(visibleRef.current, habitId, date, value);
    historyRef.current = withLogValue(historyRef.current, habitId, date, value);
    if (mounted.current) {
      setVisibleIndex(visibleRef.current);
      setHistoryIndex(historyRef.current);
    }
  }, []);

  const setValue = useCallback((habitId: string, date: string, value: number) => {
    if (!userId || lockedHabits.current.has(habitId) || !Number.isFinite(value) || value < 0) return;
    const key = JSON.stringify([habitId, date]);
    let queue = queues.current.get(key);
    if (queue) {
      queue.desired = value;
      updateLocal(habitId, date, value);
      return;
    }
    const confirmed = historyRef.current[habitId]?.[date] ?? visibleRef.current[habitId]?.[date] ?? 0;
    if (confirmed === value) return;
    queue = { habitId, date, confirmed, desired: value };
    queues.current.set(key, queue);
    setWriteError(null);
    updateLocal(habitId, date, value);
    const work = queue;

    work.done = (async () => {
      try {
        // Agrupa clics rápidos y conserva el último valor deseado en orden.
        while (work.confirmed !== work.desired) {
          const target = work.desired;
          await saveHabitLog(userId, habitId, date, target);
          work.confirmed = target;
        }
      } catch (cause: unknown) {
        updateLocal(habitId, date, work.confirmed);
        if (mounted.current) setWriteError(errorMessage(cause, 'No se pudo guardar el registro.'));
        needsRefresh.current = true;
      } finally {
        queues.current.delete(key);
        refreshWhenIdle();
      }
    })();
  }, [userId, updateLocal, refreshWhenIdle]);

  const addValue = useCallback((habitId: string, date: string, amount: number) => {
    if (!Number.isFinite(amount) || amount <= 0) return;
    const current = historyRef.current[habitId]?.[date] ?? visibleRef.current[habitId]?.[date] ?? 0;
    setValue(habitId, date, current + amount);
  }, [setValue]);

  const resetDay = useCallback((habitId: string, date: string) => setValue(habitId, date, 0), [setValue]);

  const withHabitLocked = useCallback(async (habitId: string, action: () => Promise<void>) => {
    if (lockedHabits.current.has(habitId)) throw new Error('El hábito ya se está procesando.');
    lockedHabits.current.add(habitId);
    try {
      await Promise.all([...queues.current.values()].filter((queue) => queue.habitId === habitId).map((queue) => queue.done));
      await action();
    } finally {
      lockedHabits.current.delete(habitId);
    }
  }, []);

  return {
    visibleIndex, historyIndex, isLoading: rangeLoadedKey !== rangeKey || historyLoadedKey !== historyKey,
    loadError: rangeError || historyError, writeError, addValue, setValue, resetDay, withHabitLocked,
    retry: () => setRefreshVersion((value) => value + 1),
  };
}
