import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { fetchMergedProfile } from '../_shared/profile.ts';
import { requireUserId } from '../_shared/supabase.ts';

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

  const { profile, error } = await fetchMergedProfile(userIdOrResponse);

  if (error) {
    return jsonResponse(500, { error });
  }

  return jsonResponse(200, { profile });
});
