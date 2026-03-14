import { supabase } from './supabase';

export type TimetableSessionKey = 'morning' | 'afternoon' | 'evening' | 'allday';

export type TimetableSession = {
  provider_id: string;
  date: string;
  morning: boolean;
  afternoon: boolean;
  evening: boolean;
  allday: boolean;
};

export type TimetableEntry = TimetableSession & {
  id?: string;
  created_at?: string | null;
  updated_at?: string | null;
};

export const TIMETABLE_SESSION_OPTIONS: Array<{
  key: TimetableSessionKey;
  label: string;
  shortLabel: string;
}> = [
  { key: 'morning', label: 'Buổi sáng', shortLabel: 'Sáng' },
  { key: 'afternoon', label: 'Buổi chiều', shortLabel: 'Chiều' },
  { key: 'evening', label: 'Buổi tối', shortLabel: 'Tối' },
  { key: 'allday', label: 'Cả ngày', shortLabel: 'Cả ngày' },
];

export function createEmptyTimetableSession(): Omit<TimetableSession, 'provider_id' | 'date'> {
  return {
    morning: false,
    afternoon: false,
    evening: false,
    allday: false,
  };
}

export function formatDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatTimetableDate(date: string): string {
  const [year, month, day] = date.split('-');

  if (!year || !month || !day) {
    return date;
  }

  return `${day}/${month}/${year}`;
}

export function getTimetableSessionKeys(entry: Pick<TimetableEntry, TimetableSessionKey>): TimetableSessionKey[] {
  if (entry.allday) {
    return ['allday'];
  }

  return TIMETABLE_SESSION_OPTIONS.filter((option) => option.key !== 'allday' && entry[option.key]).map(
    (option) => option.key
  );
}

export function hasAnyTimetableSession(entry: Pick<TimetableEntry, TimetableSessionKey>) {
  return getTimetableSessionKeys(entry).length > 0;
}

export function formatTimetableSessions(
  entry: Pick<TimetableEntry, TimetableSessionKey>,
  variant: 'long' | 'short' = 'long'
): string {
  const keys = getTimetableSessionKeys(entry);

  if (keys.length === 0) {
    return 'Chưa chọn khung giờ';
  }

  return keys
    .map((key) => {
      const option = TIMETABLE_SESSION_OPTIONS.find((item) => item.key === key);
      return variant === 'short' ? option?.shortLabel : option?.label;
    })
    .filter(Boolean)
    .join(', ');
}

export function buildTimetableSummaryLines(entries: TimetableEntry[], limit: number = 3): string[] {
  return entries.slice(0, limit).map((entry) => {
    return `${formatTimetableDate(entry.date).slice(0, 5)} • ${formatTimetableSessions(entry, 'short')}`;
  });
}

export async function insertTimetable(data: TimetableSession) {
  const { data: result, error } = await supabase.from('timetable').insert([data]).select().single();

  if (error) {
    throw error;
  }

  return result as TimetableEntry;
}

export async function updateTimetable(data: TimetableSession) {
  const { provider_id, date, morning, afternoon, evening, allday } = data;

  const payload = {
    morning,
    afternoon,
    evening,
    allday,
  };

  const { data: result, error } = await supabase
    .from('timetable')
    .update(payload)
    .eq('provider_id', provider_id)
    .eq('date', date)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return result as TimetableEntry;
}

export async function deleteTimetable(providerId: string, date: string) {
  const { error } = await supabase.from('timetable').delete().eq('provider_id', providerId).eq('date', date);

  if (error) {
    throw error;
  }
}

export async function getTimetableByDate(providerId: string, date: string) {
  const { data, error } = await supabase
    .from('timetable')
    .select('*')
    .eq('provider_id', providerId)
    .eq('date', date)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data as TimetableEntry | null;
}

export async function listTimetableByProvider(providerId: string, fromDate?: string) {
  let query = supabase
    .from('timetable')
    .select('*')
    .eq('provider_id', providerId)
    .order('date', { ascending: true });

  if (fromDate) {
    query = query.gte('date', fromDate);
  }

  const { data, error } = await query;

  if (error) {
    throw error;
  }

  return (data ?? []) as TimetableEntry[];
}

export async function listTimetableByProviders(providerIds: string[], fromDate?: string) {
  if (providerIds.length === 0) {
    return {} as Record<string, TimetableEntry[]>;
  }

  let query = supabase
    .from('timetable')
    .select('*')
    .in('provider_id', providerIds)
    .order('date', { ascending: true });

  if (fromDate) {
    query = query.gte('date', fromDate);
  }

  const { data, error } = await query;

  if (error) {
    throw error;
  }

  return ((data ?? []) as TimetableEntry[]).reduce<Record<string, TimetableEntry[]>>((accumulator, entry) => {
    if (!accumulator[entry.provider_id]) {
      accumulator[entry.provider_id] = [];
    }

    accumulator[entry.provider_id].push(entry);
    return accumulator;
  }, {});
}
