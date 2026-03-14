import { getProfileImagePublicUrl } from '@/lib/profile';
import {
  buildTimetableSummaryLines,
  formatDateKey,
  type TimetableEntry,
  listTimetableByProviders,
} from '@/lib/timetable';
import { calculateDistane } from '@/utils/helperFunc';
import { supabase } from './supabase';

type ProviderDetailRow = {
  is_anonymous?: boolean | null;
  avatar_path?: string | null;
  card_img_path?: string | null;
  about_self?: string | null;
  strengths?: string | null;
  limits?: string | null;
  notes?: string | null;
  benefits?: string | null;
  pricing?: string | null;
};

type NearbyProviderRow = {
  id: string;
  user_id: string;
  role: string | null;
  name: string | null;
  age: number | null;
  gender: string | null;
  latitude: number | null;
  longitude: number | null;
  profile_details: ProviderDetailRow | ProviderDetailRow[] | null;
};

type NormalizedProviderDetails = {
  is_anonymous: boolean;
  avatar_path: string | null;
  card_img_path: string | null;
  about_self: string | null;
  strengths: string | null;
  limits: string | null;
  notes: string | null;
  benefits: string | null;
  pricing: string | null;
};

export type NearbyProvider = {
  id: string;
  user_id: string;
  name: string | null;
  display_name: string;
  age: number | null;
  gender: string | null;
  distance: number;
  distance_unit: 'm' | 'km';
  avatar_url: string | null;
  card_img_url: string | null;
  availability: TimetableEntry[];
  availability_summary: string[];
  profile_details: NormalizedProviderDetails;
};

function normalizeOptionalText(value: string | null | undefined): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function normalizeProfileDetails(
  details: NearbyProviderRow['profile_details']
): NormalizedProviderDetails {
  const row = Array.isArray(details) ? details[0] : details;

  return {
    is_anonymous: Boolean(row?.is_anonymous),
    avatar_path: normalizeOptionalText(row?.avatar_path),
    card_img_path: normalizeOptionalText(row?.card_img_path),
    about_self: normalizeOptionalText(row?.about_self),
    strengths: normalizeOptionalText(row?.strengths),
    limits: normalizeOptionalText(row?.limits),
    notes: normalizeOptionalText(row?.notes),
    benefits: normalizeOptionalText(row?.benefits),
    pricing: normalizeOptionalText(row?.pricing),
  };
}

const getNearbyProvider = async (
  location: { latitude: number | null | undefined; longitude: number | null | undefined },
  limit: number = 10,
  page: number = 1
): Promise<NearbyProvider[]> => {
  if (
    !Number.isFinite(location.latitude ?? Number.NaN) ||
    !Number.isFinite(location.longitude ?? Number.NaN)
  ) {
    return [];
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('id, user_id, role, name, age, gender, latitude, longitude, profile_details(*)')
    .eq('role', 'provider')
    .order('created_at', { ascending: false })
    .range((page - 1) * 10, page * 10 - 1);

  if (error) {
    throw new Error(error.message);
  }

  const nearbyProviders = (data as NearbyProviderRow[])
    .map((provider) => {
      if (provider.latitude === null || provider.longitude === null) {
        return null;
      }

      const absoluteDistance = calculateDistane(
        location.latitude as number,
        location.longitude as number,
        provider.latitude,
        provider.longitude
      );

      if (absoluteDistance > limit) {
        return null;
      }

      const profileDetails = normalizeProfileDetails(provider.profile_details);
      const cardImagePath = profileDetails.card_img_path ?? profileDetails.avatar_path;
      const isMeterDistance = absoluteDistance < 1;

      return {
        id: provider.id,
        user_id: provider.user_id,
        name: normalizeOptionalText(provider.name),
        display_name: profileDetails.is_anonymous
          ? 'Ẩn danh'
          : normalizeOptionalText(provider.name) ?? 'Chưa cập nhật',
        age: provider.age,
        gender: normalizeOptionalText(provider.gender),
        distance: isMeterDistance ? Math.round(absoluteDistance * 1000) : Number(absoluteDistance.toFixed(1)),
        distance_unit: isMeterDistance ? 'm' : 'km',
        avatar_url: getProfileImagePublicUrl(profileDetails.avatar_path),
        card_img_url: getProfileImagePublicUrl(cardImagePath),
        availability: [],
        availability_summary: [],
        profile_details: profileDetails,
        absolute_distance_km: absoluteDistance,
      };
    })
    .filter(
      (
        provider
      ): provider is NearbyProvider & {
        absolute_distance_km: number;
      } => provider !== null
    )
    .sort((left, right) => left.absolute_distance_km - right.absolute_distance_km);

  const availabilityByProvider = await listTimetableByProviders(
    nearbyProviders.map((provider) => provider.user_id),
    formatDateKey()
  );

  return nearbyProviders.map(({ absolute_distance_km: _absoluteDistanceKm, ...provider }) => {
    const availability = availabilityByProvider[provider.user_id] ?? [];

    return {
      ...provider,
      availability,
      availability_summary: buildTimetableSummaryLines(availability),
    };
  });
};

export { getNearbyProvider };
