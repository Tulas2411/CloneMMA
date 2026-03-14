import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import {
  assertRenterRole,
  countActiveRequests,
  MAX_ACTIVE_REQUESTS,
  validateRequestPayload,
} from '../_shared/request.ts';
import { adminClient, requireUserId } from '../_shared/supabase.ts';

type UpdateRequestPayload = {
  request_id?: string;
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

  let payload: UpdateRequestPayload;

  try {
    payload = await req.json();
  } catch {
    return jsonResponse(400, { error: 'Invalid JSON body.' });
  }

  if (!payload.request_id) {
    return jsonResponse(400, { error: 'request_id is required.' });
  }

  const { data: existingRequest, error: existingError } = await adminClient
    .from('requests')
    .select('id, status')
    .eq('id', payload.request_id)
    .eq('user_id', userIdOrResponse)
    .maybeSingle();

  if (existingError) {
    return jsonResponse(500, { error: existingError.message });
  }

  if (!existingRequest) {
    return jsonResponse(404, { error: 'Request not found.' });
  }

  const { request_id, ...rawRequestPayload } = payload;
  const { data: normalizedPayload, error: validationError } = validateRequestPayload(rawRequestPayload);

  if (validationError || !normalizedPayload) {
    return jsonResponse(400, { error: validationError ?? 'Invalid request payload.' });
  }

  if (normalizedPayload.status === 'active') {
    const { count, error } = await countActiveRequests(userIdOrResponse, payload.request_id);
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
    .update(normalizedPayload)
    .eq('id', payload.request_id)
    .eq('user_id', userIdOrResponse)
    .select('*')
    .single();

  if (error) {
    return jsonResponse(500, { error: error.message });
  }

  return jsonResponse(200, {
    request: data,
    previous_status: existingRequest.status,
  });
});
