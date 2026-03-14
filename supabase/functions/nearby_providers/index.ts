import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { haversineKm } from '../_shared/geo.ts';
import { adminClient, requireUserId } from '../_shared/supabase.ts';

type NearbyPayload = {
  latitude?: number;
  longitude?: number;
  radius?: number;
};

type ProfileRow = {
  id: string;
  user_id: string;
  role: string;
  name: string | null;
  age: number | null;
  bio: string | null;
  latitude: number | null;
  longitude: number | null;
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

  let payload: NearbyPayload;

  try {
    payload = await req.json();
  } catch {
    return jsonResponse(400, { error: 'Invalid JSON body.' });
  }

  if (typeof payload.latitude !== 'number' || typeof payload.longitude !== 'number') {
    return jsonResponse(400, { error: 'latitude and longitude are required.' });
  }

  const radiusKm = typeof payload.radius === 'number' ? payload.radius : 10;

  const { data, error } = await adminClient
    .from('profiles')
    .select('id, user_id, role, name, age, bio, latitude, longitude')
    .eq('role', 'provider')
    .not('latitude', 'is', null)
    .not('longitude', 'is', null)
    .neq('user_id', userIdOrResponse)
    .limit(500);

  if (error) {
    return jsonResponse(500, { error: error.message });
  }

  const providers = (data as ProfileRow[])
    .map((row) => {
      const distanceKm = haversineKm(payload.latitude!, payload.longitude!, row.latitude!, row.longitude!);
      return {
        ...row,
        distance_km: Number(distanceKm.toFixed(2)),
      };
    })
    .filter((row) => row.distance_km <= radiusKm)
    .sort((a, b) => a.distance_km - b.distance_km);

  return jsonResponse(200, {
    radius_km: radiusKm,
    total: providers.length,
    providers,
  });
});
