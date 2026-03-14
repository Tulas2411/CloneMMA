import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { attachApplicationCounts, MAX_ACTIVE_REQUESTS, type RequestRow } from '../_shared/request.ts';
import { adminClient, requireUserId } from '../_shared/supabase.ts';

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

  const { data, error } = await adminClient
    .from('requests')
    .select('*')
    .eq('user_id', userIdOrResponse)
    .order('time_start', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) {
    return jsonResponse(500, { error: error.message });
  }

  const rows = (data ?? []) as RequestRow[];
  const { requests, error: countError } = await attachApplicationCounts(rows);

  if (countError) {
    return jsonResponse(500, { error: countError });
  }

  return jsonResponse(200, {
    max_active_requests: MAX_ACTIVE_REQUESTS,
    active_count: rows.filter((request) => request.status === 'active').length,
    requests: requests ?? [],
  });
});
