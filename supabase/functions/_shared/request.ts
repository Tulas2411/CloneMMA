import { adminClient } from './supabase.ts';

export const MAX_ACTIVE_REQUESTS = 3;

export type RequestStatus = 'active' | 'closed' | 'expired';

export type RequestRow = {
  id: string;
  user_id: string;
  title: string;
  description: string;
  location_label: string | null;
  latitude: number | null;
  longitude: number | null;
  time_start: string;
  time_end: string;
  price: number | null;
  pricing: string | null;
  requirements: string;
  about_self: string | null;
  strengths: string | null;
  limits: string | null;
  notes: string | null;
  benefits: string | null;
  status: RequestStatus;
  created_at: string;
  updated_at: string;
};

export type RequestWithApplications = RequestRow & {
  application_count: number;
};

type RequestPayload = {
  title?: unknown;
  description?: unknown;
  location_label?: unknown;
  latitude?: unknown;
  longitude?: unknown;
  time_start?: unknown;
  time_end?: unknown;
  price?: unknown;
  pricing?: unknown;
  requirements?: unknown;
  about_self?: unknown;
  strengths?: unknown;
  limits?: unknown;
  notes?: unknown;
  benefits?: unknown;
  status?: unknown;
};

export type ValidatedRequestPayload = {
  title: string;
  description: string;
  location_label: string | null;
  latitude: number;
  longitude: number;
  time_start: string;
  time_end: string;
  price: number | null;
  pricing: string | null;
  requirements: string;
  about_self: string | null;
  strengths: string | null;
  limits: string | null;
  notes: string | null;
  benefits: string | null;
  status: RequestStatus;
};

function normalizeOptionalText(value: unknown): { isValid: boolean; value?: string | null } {
  if (value === undefined) {
    return { isValid: true, value: undefined };
  }

  if (value === null) {
    return { isValid: true, value: null };
  }

  if (typeof value !== 'string') {
    return { isValid: false };
  }

  const trimmed = value.trim();
  return {
    isValid: true,
    value: trimmed.length > 0 ? trimmed : null,
  };
}

function normalizeRequiredText(value: unknown): { isValid: boolean; value?: string } {
  if (typeof value !== 'string') {
    return { isValid: false };
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? { isValid: true, value: trimmed } : { isValid: false };
}

function normalizeCoordinate(value: unknown): { isValid: boolean; value?: number | null } {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return { isValid: false };
  }

  return { isValid: true, value };
}

function normalizePrice(value: unknown): { isValid: boolean; value?: number | null } {
  if (value === undefined || value === null || value === '') {
    return { isValid: true, value: null };
  }

  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
    return { isValid: true, value };
  }

  return { isValid: false };
}

function normalizeDateTime(value: unknown): { isValid: boolean; value?: string } {
  if (typeof value !== 'string') {
    return { isValid: false };
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return { isValid: false };
  }

  return { isValid: true, value: parsed.toISOString() };
}

export function validateRequestPayload(payload: RequestPayload): { data?: ValidatedRequestPayload; error?: string } {
  const title = normalizeRequiredText(payload.title);
  if (!title.isValid || !title.value) {
    return { error: 'title is required.' };
  }

  const description = normalizeRequiredText(payload.description);
  if (!description.isValid || !description.value) {
    return { error: 'description is required.' };
  }

  const requirements = normalizeRequiredText(payload.requirements);
  if (!requirements.isValid || !requirements.value) {
    return { error: 'requirements is required.' };
  }

  const locationLabel = normalizeOptionalText(payload.location_label);
  const pricing = normalizeOptionalText(payload.pricing);
  const aboutSelf = normalizeOptionalText(payload.about_self);
  const strengths = normalizeOptionalText(payload.strengths);
  const limits = normalizeOptionalText(payload.limits);
  const notes = normalizeOptionalText(payload.notes);
  const benefits = normalizeOptionalText(payload.benefits);

  for (const [field, result] of [
    ['location_label', locationLabel],
    ['pricing', pricing],
    ['about_self', aboutSelf],
    ['strengths', strengths],
    ['limits', limits],
    ['notes', notes],
    ['benefits', benefits],
  ] as const) {
    if (!result.isValid) {
      return { error: `${field} must be a string or null.` };
    }
  }

  const latitude = normalizeCoordinate(payload.latitude);
  const longitude = normalizeCoordinate(payload.longitude);

  if (!latitude.isValid || latitude.value === undefined || !longitude.isValid || longitude.value === undefined) {
    return { error: 'latitude and longitude are required.' };
  }

  const timeStart = normalizeDateTime(payload.time_start);
  const timeEnd = normalizeDateTime(payload.time_end);

  if (!timeStart.isValid || !timeStart.value || !timeEnd.isValid || !timeEnd.value) {
    return { error: 'time_start and time_end are required.' };
  }

  if (new Date(timeEnd.value).getTime() <= new Date(timeStart.value).getTime()) {
    return { error: 'time_end must be after time_start.' };
  }

  const price = normalizePrice(payload.price);
  if (!price.isValid) {
    return { error: 'price must be a positive number or null.' };
  }

  if (price.value === null && pricing.value == null) {
    return { error: 'price or pricing is required.' };
  }

  const status = payload.status;
  if (status !== undefined && status !== 'active' && status !== 'closed' && status !== 'expired') {
    return { error: 'status must be active, closed, or expired.' };
  }

  return {
    data: {
      title: title.value,
      description: description.value,
      location_label: locationLabel.value ?? null,
      latitude: latitude.value,
      longitude: longitude.value,
      time_start: timeStart.value,
      time_end: timeEnd.value,
      price: price.value ?? null,
      pricing: pricing.value ?? null,
      requirements: requirements.value,
      about_self: aboutSelf.value ?? null,
      strengths: strengths.value ?? null,
      limits: limits.value ?? null,
      notes: notes.value ?? null,
      benefits: benefits.value ?? null,
      status: status ?? 'active',
    },
  };
}

export async function assertRenterRole(userId: string): Promise<string | null> {
  const { data, error } = await adminClient.from('profiles').select('role').eq('user_id', userId).maybeSingle();

  if (error) {
    return error.message;
  }

  if (!data || data.role !== 'renter') {
    return 'Only renters can manage rental requests.';
  }

  return null;
}

export async function countActiveRequests(userId: string, excludeRequestId?: string): Promise<{ count?: number; error?: string }> {
  let query = adminClient
    .from('requests')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('status', 'active');

  if (excludeRequestId) {
    query = query.neq('id', excludeRequestId);
  }

  const { count, error } = await query;

  if (error) {
    return { error: error.message };
  }

  return { count: count ?? 0 };
}

export async function attachApplicationCounts(requests: RequestRow[]): Promise<{ requests?: RequestWithApplications[]; error?: string }> {
  if (requests.length === 0) {
    return {
      requests: [],
    };
  }

  const requestIds = requests.map((request) => request.id);
  const { data, error } = await adminClient
    .from('applications')
    .select('request_id')
    .in('request_id', requestIds);

  if (error) {
    return { error: error.message };
  }

  const counts = new Map<string, number>();

  for (const row of data ?? []) {
    const requestId = row.request_id as string;
    counts.set(requestId, (counts.get(requestId) ?? 0) + 1);
  }

  return {
    requests: requests.map((request) => ({
      ...request,
      application_count: counts.get(request.id) ?? 0,
    })),
  };
}
