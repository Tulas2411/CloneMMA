import { supabase } from '@/lib/supabase';
import { invokeAuthedFunctionOrThrow } from '@/lib/supabase-functions';

export type RequestStatus = 'active' | 'closed' | 'expired';

export type RentalRequest = {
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
  application_count: number;
  created_at: string;
  updated_at: string;
};

export type NearbyRentalRequest = RentalRequest & {
  distance_km: number;
};

export type RequestInput = {
  title: string;
  description: string;
  location_label?: string | null;
  latitude: number;
  longitude: number;
  time_start: string;
  time_end: string;
  price?: number | null;
  pricing?: string | null;
  requirements: string;
  about_self?: string | null;
  strengths?: string | null;
  limits?: string | null;
  notes?: string | null;
  benefits?: string | null;
  status?: RequestStatus;
};

function normalizeOptionalText(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function normalizeNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function normalizeRequest(data: Record<string, unknown>): RentalRequest {
  // application_count comes from a Supabase aggregate or a nested array length
  let applicationCount = 0;
  const apps = data.applications;
  if (Array.isArray(apps)) {
    applicationCount = apps.length;
  } else if (typeof apps === 'object' && apps !== null && 'count' in (apps as object)) {
    applicationCount = (apps as { count: number }).count ?? 0;
  } else if (typeof data.application_count === 'number') {
    applicationCount = data.application_count;
  }

  return {
    id: typeof data.id === 'string' ? data.id : '',
    user_id: typeof data.user_id === 'string' ? data.user_id : '',
    title: typeof data.title === 'string' ? data.title : '',
    description: typeof data.description === 'string' ? data.description : '',
    location_label: normalizeOptionalText(data.location_label),
    latitude: normalizeNumber(data.latitude),
    longitude: normalizeNumber(data.longitude),
    time_start: typeof data.time_start === 'string' ? data.time_start : '',
    time_end: typeof data.time_end === 'string' ? data.time_end : '',
    price: normalizeNumber(data.price),
    pricing: normalizeOptionalText(data.pricing),
    requirements: typeof data.requirements === 'string' ? data.requirements : '',
    about_self: normalizeOptionalText(data.about_self),
    strengths: normalizeOptionalText(data.strengths),
    limits: normalizeOptionalText(data.limits),
    notes: normalizeOptionalText(data.notes),
    benefits: normalizeOptionalText(data.benefits),
    status: data.status === 'closed' || data.status === 'expired' ? data.status : 'active',
    application_count: applicationCount,
    created_at: typeof data.created_at === 'string' ? data.created_at : '',
    updated_at: typeof data.updated_at === 'string' ? data.updated_at : '',
  };
}

function toPayload(input: RequestInput) {
  return {
    title: input.title.trim(),
    description: input.description.trim(),
    location_label: normalizeOptionalText(input.location_label),
    latitude: input.latitude,
    longitude: input.longitude,
    time_start: input.time_start,
    time_end: input.time_end,
    price: input.price ?? null,
    pricing: normalizeOptionalText(input.pricing),
    requirements: input.requirements.trim(),
    about_self: normalizeOptionalText(input.about_self),
    strengths: normalizeOptionalText(input.strengths),
    limits: normalizeOptionalText(input.limits),
    notes: normalizeOptionalText(input.notes),
    benefits: normalizeOptionalText(input.benefits),
    status: input.status ?? 'active',
  };
}

// ── Direct Supabase Client Calls ────────────────────────────────────

const MAX_ACTIVE_REQUESTS = 3;

export async function listMyRequests(userId: string) {
  const { data, error } = await supabase
    .from('requests')
    .select('*, applications(count)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  const requests = (data ?? []).map((row) => normalizeRequest(row as Record<string, unknown>));
  const activeCount = requests.filter((r) => r.status === 'active').length;

  return {
    requests,
    activeCount,
    maxActiveRequests: MAX_ACTIVE_REQUESTS,
  };
}

export async function getRequest(requestId: string) {
  const { data, error } = await supabase
    .from('requests')
    .select('*, applications(count)')
    .eq('id', requestId)
    .single();

  if (error) {
    throw new Error(error.message);
  }

  if (!data) {
    throw new Error('Không tìm thấy yêu cầu.');
  }

  return normalizeRequest(data as Record<string, unknown>);
}

export async function createRequest(userId: string, input: RequestInput, providerId?: string) {
  const { data, error } = await supabase
    .from('requests')
    .insert({
      user_id: userId,
      provider_id: providerId || null,
      ...toPayload(input),
    })
    .select('*, applications(count)')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  if (!data) {
    throw new Error('Không nhận được dữ liệu yêu cầu sau khi tạo.');
  }

  return normalizeRequest(data as Record<string, unknown>);
}



export async function updateRequest(requestId: string, input: RequestInput) {
  const { data, error } = await supabase
    .from('requests')
    .update(toPayload(input))
    .eq('id', requestId)
    .select('*, applications(count)')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  if (!data) {
    throw new Error('Không nhận được dữ liệu yêu cầu sau khi cập nhật.');
  }

  return normalizeRequest(data as Record<string, unknown>);
}

export async function deleteRequest(requestId: string) {
  const { error } = await supabase.from('requests').delete().eq('id', requestId);

  if (error) {
    throw new Error(error.message);
  }
}

export async function listNearbyRequests(
  location: { latitude: number; longitude: number },
  radius: number = 10
) {
  const response = await invokeAuthedFunctionOrThrow<{
    radius_km: number;
    total: number;
    requests: Array<Record<string, unknown> & { distance_km: number }>;
  }>('nearby_requests', {
    body: {
      latitude: location.latitude,
      longitude: location.longitude,
      radius,
    },
  });

  return {
    radiusKm: response.radius_km,
    total: response.total,
    requests: (response.requests ?? []).map((row) => ({
      ...normalizeRequest(row as Record<string, unknown>),
      distance_km:
        typeof row.distance_km === 'number' && Number.isFinite(row.distance_km)
          ? row.distance_km
          : 0,
    })),
  } as {
    radiusKm: number;
    total: number;
    requests: NearbyRentalRequest[];
  };
}

// ── Formatting helpers ──────────────────────────────────────────────

export function formatRequestSchedule(timeStart: string, timeEnd: string) {
  if (!timeStart || !timeEnd) {
    return 'Chưa có thời gian';
  }

  const start = new Date(timeStart);
  const end = new Date(timeEnd);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return 'Chưa có thời gian';
  }

  const dateFormatter = new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const timeFormatter = new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return `${dateFormatter.format(start)} • ${timeFormatter.format(start)} - ${timeFormatter.format(end)}`;
}

export function formatRequestPrice(request: Pick<RentalRequest, 'price' | 'pricing'>) {
  if (request.pricing) {
    return request.pricing;
  }

  if (typeof request.price === 'number') {
    return `${new Intl.NumberFormat('vi-VN').format(request.price)} đ`;
  }

  return 'Chưa có giá';
}
