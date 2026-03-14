import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { fetchMergedProfile } from '../_shared/profile.ts';
import {
  assertRenterRole,
  countActiveRequests,
  MAX_ACTIVE_REQUESTS,
  validateRequestPayload,
} from '../_shared/request.ts';
import { adminClient, requireUserId } from '../_shared/supabase.ts';

type CreateRequestPayload = {
  title?: string;
  description?: string;
  location_label?: string | null;
  latitude?: number;
  longitude?: number;
  time_start?: string;
  time_end?: string;
  price?: number | null;
  pricing?: string | null;
  requirements?: string;
  about_self?: string | null;
  strengths?: string | null;
  limits?: string | null;
  notes?: string | null;
  benefits?: string | null;
  status?: 'active' | 'closed' | 'expired';
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse(405, { error: 'Method not allowed.' });
  }

  const userIdOrResponse = await requireUserId(req);
  if (userIdOrResponse instanceof Response) {
    return userIdOrResponse;
  }

  const roleError = await assertRenterRole(userIdOrResponse);
  if (roleError) {
    return jsonResponse(403, { error: roleError });
  }

  let payload: CreateRequestPayload;

  try {
    payload = await req.json();
  } catch {
    return jsonResponse(400, { error: 'Invalid JSON body.' });
  }

  const { profile, error: profileError } = await fetchMergedProfile(userIdOrResponse);
  if (profileError) {
    return jsonResponse(500, { error: profileError });
  }

  const mergedPayload = {
    ...payload,
    latitude: payload.latitude ?? profile?.latitude ?? undefined,
    longitude: payload.longitude ?? profile?.longitude ?? undefined,
    about_self: payload.about_self ?? profile?.about_self ?? profile?.bio ?? undefined,
    strengths: payload.strengths ?? profile?.strengths ?? undefined,
    limits: payload.limits ?? profile?.limits ?? undefined,
    notes: payload.notes ?? profile?.notes ?? undefined,
    benefits: payload.benefits ?? profile?.benefits ?? undefined,
  };

  const { data: normalizedPayload, error: validationError } = validateRequestPayload(mergedPayload);
  if (validationError || !normalizedPayload) {
    return jsonResponse(400, { error: validationError ?? 'Invalid request payload.' });
  }

  if (normalizedPayload.status === 'active') {
    const { count, error } = await countActiveRequests(userIdOrResponse);
    if (error) {
      return jsonResponse(500, { error });
    }

    if ((count ?? 0) >= MAX_ACTIVE_REQUESTS) {
      return jsonResponse(400, {
        error: `Maximum active requests reached (${MAX_ACTIVE_REQUESTS}).`,
      });
    }
  }

  const { data, error } = await adminClient
    .from('requests')
    .insert({
      user_id: userIdOrResponse,
      ...normalizedPayload,
    })
    .select('*')
    .single();

  if (error) {
    return jsonResponse(500, { error: error.message });
  }

  return jsonResponse(200, { request: data });
});
