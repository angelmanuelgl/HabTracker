import { useEffect, useState } from 'react';
import { dateKeyInTimezone } from '../utils/datesAndTime';

export function useTodayKey(timezone: string): string {
  const [today, setToday] = useState(() => dateKeyInTimezone(new Date(), timezone));
  useEffect(() => {
    const refresh = () => setToday(dateKeyInTimezone(new Date(), timezone));
    refresh();
    const timer = window.setInterval(refresh, 60_000);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, [timezone]);
  return today;
}
