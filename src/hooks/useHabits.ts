import { useCallback, useEffect, useRef, useState } from 'react';
import { getUserHabits } from '../services/habitsService';
import type { Tables } from '../types/database';

type Habit = Tables<'habits'>;

export function useHabits(userId: string | null) {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const loadedUser = useRef<string | null>(null);
  const revision = useRef(0);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    const requestRevision = revision.current;
    if (loadedUser.current !== userId) setIsLoading(true);
    setError(null);
    getUserHabits(userId).then((rows) => {
      if (active && revision.current === requestRevision) {
        loadedUser.current = userId;
        setHabits(rows);
      }
    }).catch((cause: unknown) => {
      if (active) {
        loadedUser.current = userId;
        setError(cause && typeof cause === 'object' && 'message' in cause && typeof cause.message === 'string'
          ? cause.message : 'No se pudieron cargar los hábitos.');
      }
    }).finally(() => {
      if (active) setIsLoading(false);
    });
    return () => { active = false; };
  }, [userId, version]);

  const onCreated = useCallback((habit: Habit) => {
    revision.current += 1;
    setHabits((previous) => [...previous.filter((item) => item.id !== habit.id), habit]);
  }, []);
  const onUpdated = useCallback((habit: Habit) => {
    revision.current += 1;
    setHabits((previous) => previous.map((item) => item.id === habit.id ? habit : item));
  }, []);
  const onDeleted = useCallback((id: string) => {
    revision.current += 1;
    setHabits((previous) => previous.filter((item) => item.id !== id));
  }, []);
  const onOrdered = useCallback((ids: string[]) => {
    revision.current += 1;
    const positions = new Map(ids.map((id, index) => [id, index]));
    setHabits((previous) => previous
      .map((habit) => ({ ...habit, sort_order: positions.get(habit.id) ?? habit.sort_order }))
      .sort((a, b) => a.sort_order - b.sort_order || a.id.localeCompare(b.id)));
  }, []);

  useEffect(() => {
    const refresh = () => setVersion((value) => value + 1);
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, []);

  const retry = useCallback(() => setVersion((value) => value + 1), []);
  return { habits, activeHabits: habits.filter((habit) => !habit.archived), isLoading, error, onCreated, onUpdated, onDeleted, onOrdered, retry };
}
