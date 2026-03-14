import { FunctionsHttpError } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase';

type InvokeOptions = {
  body?: unknown;
};

/**
 * Extract a human-readable error message from a FunctionsHttpError.
 * The error's `context` property is the raw Response object returned by the
 * Edge Function, so we attempt to parse it as JSON first.
 */
async function extractErrorMessage(error: unknown): Promise<string> {
  if (error instanceof FunctionsHttpError) {
    const response = error.context;

    if (response instanceof Response) {
      try {
        const cloned = response.clone();
        const json = (await cloned.json()) as { error?: string; message?: string };
        return json.error ?? json.message ?? error.message;
      } catch {
        try {
          return await response.clone().text();
        } catch {
          // fall through
        }
      }
    }

    return error.message;
  }

  return error instanceof Error ? error.message : 'Lỗi không xác định khi gọi Edge Function.';
}

/**
 * Determine whether a FunctionsHttpError is an auth/JWT error (401).
 */
function isAuthError(error: unknown): boolean {
  if (!(error instanceof FunctionsHttpError)) {
    return false;
  }

  const status = (error.context as Response | undefined)?.status;
  if (status === 401) {
    return true;
  }

  const msg = error.message?.toLowerCase() ?? '';
  return msg.includes('invalid jwt') || msg.includes('unauthorized');
}

/**
 * Invoke a Supabase Edge Function with automatic auth handling.
 *
 * - Uses the Supabase client's built-in session token (no manual token management).
 * - On a 401 / "Invalid JWT" error, refreshes the session **once** and retries.
 * - Returns `{ data, error }` — callers should check `error` before using `data`.
 */
export async function invokeAuthedFunction<T>(name: string, options: InvokeOptions = {}) {
  const invoke = () =>
    supabase.functions.invoke<T>(name, {
      body: options.body,
    });

  const result = await invoke();

  // If it's not an auth error, return immediately (success or non-auth error).
  if (!result.error || !isAuthError(result.error)) {
    return result;
  }

  // Auth error — try refreshing the session once.
  console.warn(`[invokeAuthedFunction] ${name}: auth error, refreshing session and retrying`);

  const { error: refreshError } = await supabase.auth.refreshSession();

  if (refreshError) {
    console.error(`[invokeAuthedFunction] ${name}: session refresh failed`, refreshError.message);

    // If the refresh token itself is gone/invalid, the session is
    // unrecoverable — sign the user out so they get a clean login screen.
    const msg = refreshError.message?.toLowerCase() ?? '';
    if (msg.includes('refresh token') || msg.includes('session not found')) {
      console.warn(`[invokeAuthedFunction] ${name}: unrecoverable session, signing out`);
      await supabase.auth.signOut();
    }

    return result; // Return the original error
  }

  return invoke();
}

/**
 * Convenience wrapper: invoke an Edge Function and extract a human-readable
 * error message if the call failed.
 */
export async function invokeAuthedFunctionOrThrow<T>(
  name: string,
  options: InvokeOptions = {}
): Promise<T> {
  const { data, error } = await invokeAuthedFunction<T>(name, options);

  if (error) {
    const message = await extractErrorMessage(error);
    throw new Error(message);
  }

  return data as T;
}
