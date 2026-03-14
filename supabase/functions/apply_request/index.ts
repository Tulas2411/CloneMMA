import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { adminClient, requireUserId } from '../_shared/supabase.ts';

type ApplyPayload = {
  request_id?: string;
  message?: string;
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

  let payload: ApplyPayload;

  try {
    payload = await req.json();
  } catch {
    return jsonResponse(400, { error: 'Invalid JSON body.' });
  }

  if (!payload.request_id) {
    return jsonResponse(400, { error: 'request_id is required.' });
  }

  const { data: providerProfile, error: profileError } = await adminClient
    .from('profiles')
    .select('role')
    .eq('user_id', userIdOrResponse)
    .maybeSingle();

  if (profileError) {
    return jsonResponse(500, { error: profileError.message });
  }

  if (!providerProfile || providerProfile.role !== 'provider') {
    return jsonResponse(403, { error: 'Only providers can apply to requests.' });
  }

  const { data: requestData, error: requestError } = await adminClient
    .from('requests')
    .select('id, user_id, status')
    .eq('id', payload.request_id)
    .maybeSingle();

  if (requestError) {
    return jsonResponse(500, { error: requestError.message });
  }

  if (!requestData || requestData.status !== 'active') {
    return jsonResponse(404, { error: 'Active request not found.' });
  }

  if (requestData.user_id === userIdOrResponse) {
    return jsonResponse(400, { error: 'Cannot apply to your own request.' });
  }

  const { data: existing, error: existingError } = await adminClient
    .from('applications')
    .select('id')
    .eq('request_id', payload.request_id)
    .eq('provider_id', userIdOrResponse)
    .maybeSingle();

  if (existingError) {
    return jsonResponse(500, { error: existingError.message });
  }

  if (existing) {
    return jsonResponse(400, { error: 'You already applied to this request.' });
  }

  const { data: application, error: applicationError } = await adminClient
    .from('applications')
    .insert({
      request_id: payload.request_id,
      provider_id: userIdOrResponse,
      message: payload.message?.trim() || '',
    })
    .select('*')
    .single();

  if (applicationError) {
    return jsonResponse(500, { error: applicationError.message });
  }

  let conversationId: string | null = null;
  let chatWarning: string | null = null;

  try {
    const { data: conversation, error: conversationError } = await adminClient
      .from('conversations')
      .insert({})
      .select('id')
      .single();

    if (conversationError) {
      throw conversationError;
    }

    conversationId = conversation.id;

    const { error: participantsError } = await adminClient.from('participants').insert([
      { conversation_id: conversation.id, user_id: requestData.user_id },
      { conversation_id: conversation.id, user_id: userIdOrResponse },
    ]);

    if (participantsError) {
      throw participantsError;
    }
  } catch (error) {
    chatWarning = error instanceof Error ? error.message : 'Unable to initialize conversation.';
  }

  return jsonResponse(200, {
    application,
    conversation_id: conversationId,
    warning: chatWarning,
  });
});
