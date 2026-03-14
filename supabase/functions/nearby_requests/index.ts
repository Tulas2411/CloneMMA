import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { haversineKm } from '../_shared/geo.ts';
import { adminClient, requireUserId } from '../_shared/supabase.ts';

type NearbyPayload = {
  latitude?: number;
  longitude?: number;
  radius?: number;
};

type RequestRow = {
  id: string;
  user_id: string;
  title: string;
  description: string;
  location_label: string | null;
  latitude: number | null;
  longitude: number | null;
  time_start: string;
  time_end: string;
  price: number | null;
  pricing: string | null;
  requirements: string;
  about_self: string | null;
  strengths: string | null;
  limits: string | null;
  notes: string | null;
  benefits: string | null;
  status: string;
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
    .from('requests')
    .select(
      'id, user_id, title, description, location_label, latitude, longitude, time_start, time_end, price, pricing, requirements, about_self, strengths, limits, notes, benefits, status'
    )
    .eq('status', 'active')
    .not('latitude', 'is', null)
    .not('longitude', 'is', null)
    .neq('user_id', userIdOrResponse)
    .limit(500);

  if (error) {
    return jsonResponse(500, { error: error.message });
  }

  const requests = (data as RequestRow[])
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
    total: requests.length,
    requests,
  });
});
