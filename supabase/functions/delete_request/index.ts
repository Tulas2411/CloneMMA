import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { adminClient, requireUserId } from '../_shared/supabase.ts';

type DeleteRequestPayload = {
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

  let payload: DeleteRequestPayload;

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
    .select('id')
    .eq('id', payload.request_id)
    .eq('user_id', userIdOrResponse)
    .maybeSingle();

  if (existingError) {
    return jsonResponse(500, { error: existingError.message });
  }

  if (!existingRequest) {
    return jsonResponse(404, { error: 'Request not found.' });
  }

  const { error } = await adminClient
    .from('requests')
    .delete()
    .eq('id', payload.request_id)
    .eq('user_id', userIdOrResponse);

  if (error) {
    return jsonResponse(500, { error: error.message });
  }

  return jsonResponse(200, { success: true, request_id: payload.request_id });
});
