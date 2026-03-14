import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { attachApplicationCounts, type RequestRow } from '../_shared/request.ts';
import { adminClient, requireUserId } from '../_shared/supabase.ts';

type GetRequestPayload = {
  request_id?: string;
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

  let payload: GetRequestPayload;

  try {
    payload = await req.json();
  } catch {
    return jsonResponse(400, { error: 'Invalid JSON body.' });
  }

  if (!payload.request_id) {
    return jsonResponse(400, { error: 'request_id is required.' });
  }

  const { data, error } = await adminClient
    .from('requests')
    .select('*')
    .eq('id', payload.request_id)
    .eq('user_id', userIdOrResponse)
    .maybeSingle();

  if (error) {
    return jsonResponse(500, { error: error.message });
  }

  if (!data) {
    return jsonResponse(404, { error: 'Request not found.' });
  }

  const { requests, error: countError } = await attachApplicationCounts([data as RequestRow]);
  if (countError) {
    return jsonResponse(500, { error: countError });
  }

  return jsonResponse(200, { request: requests?.[0] ?? null });
});
