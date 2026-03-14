import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.8';
import { jsonResponse } from './cors.ts';

const supabaseUrl = Deno.env.get('SUPABASE_URL');
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const anonKey = Deno.env.get('SUPABASE_ANON_KEY');

if (!supabaseUrl || !serviceRoleKey || !anonKey) {
  throw new Error(
    'Missing SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, or SUPABASE_ANON_KEY env vars.'
  );
}

export const adminClient = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

/**
 * Decode a JWT payload without signature verification.
 * Signature verification is already done by the Supabase API gateway
 * before the request reaches the Edge Function.
 */
function decodeJwtPayload(jwt: string): Record<string, unknown> | null {
  try {
    const parts = jwt.split('.');
    if (parts.length !== 3) return null;

    // base64url → base64 → decode
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(base64));
    return payload;
  } catch {
    return null;
  }
}

export async function requireUser(req: Request) {
  const authHeader = req.headers.get('Authorization');

  if (!authHeader?.startsWith('Bearer ')) {
    return jsonResponse(401, { error: 'Missing Authorization Bearer token.' });
  }

  const jwt = authHeader.replace('Bearer ', '').trim();

  if (!jwt) {
    return jsonResponse(401, { error: 'Empty Bearer token.' });
  }

  // The Supabase API gateway has already verified the JWT signature
  // before the request reaches this Edge Function.
  // We decode the payload to extract the user ID, then look up the
  // full user object via the Admin API (service role).
  const payload = decodeJwtPayload(jwt);
  const userId = typeof payload?.sub === 'string' ? payload.sub : null;

  if (!userId) {
    console.error('[requireUser] JWT decode failed or missing sub', {
      hasPayload: !!payload,
      tokenPrefix: jwt.slice(0, 20),
    });
    return jsonResponse(401, { error: 'Invalid JWT: missing user ID.' });
  }

  // Verify the user actually exists using the admin API
  const { data, error } = await adminClient.auth.admin.getUserById(userId);

  if (error || !data?.user) {
    console.error('[requireUser] admin.getUserById failed', {
      userId,
      errorMessage: error?.message,
    });
    return jsonResponse(401, { error: 'User not found.' });
  }

  return data.user;
}

export async function requireUserId(req: Request): Promise<string | Response> {
  const userOrResponse = await requireUser(req);

  if (userOrResponse instanceof Response) {
    return userOrResponse;
  }

  return userOrResponse.id;
}
