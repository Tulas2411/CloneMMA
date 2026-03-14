import { adminClient } from './supabase.ts';

type ProfileRow = {
  id: string;
  user_id: string;
  role: string | null;
  name: string | null;
  age: number | null;
  gender: string | null;
  bio: string | null;
  height: number | null;
  weight: number | null;
  interests: string[] | string | null;
  latitude: number | null;
  longitude: number | null;
  created_at: string | null;
  updated_at?: string | null;
};

type ProfileDetailsRow = {
  user_id: string;
  is_anonymous: boolean | null;
  phone_number: string | null;
  avatar_path: string | null;
  card_img_path: string | null;
  about_self: string | null;
  strengths: string | null;
  limits: string | null;
  notes: string | null;
  benefits: string | null;
  pricing: string | null;
  created_at: string | null;
  updated_at: string | null;
};

export type MergedProfileRow = ProfileRow & {
  is_anonymous: boolean;
  phone_number: string | null;
  avatar_path: string | null;
  card_img_path: string | null;
  about_self: string | null;
  strengths: string | null;
  limits: string | null;
  notes: string | null;
  benefits: string | null;
  pricing: string | null;
  details_created_at: string | null;
  details_updated_at: string | null;
};

export function mergeProfileRows(
  profile: ProfileRow,
  details: ProfileDetailsRow | null
): MergedProfileRow {
  return {
    ...profile,
    is_anonymous: details?.is_anonymous ?? false,
    phone_number: details?.phone_number ?? null,
    avatar_path: details?.avatar_path ?? null,
    card_img_path: details?.card_img_path ?? null,
    about_self: details?.about_self ?? profile.bio ?? null,
    strengths: details?.strengths ?? null,
    limits: details?.limits ?? null,
    notes: details?.notes ?? null,
    benefits: details?.benefits ?? null,
    pricing: details?.pricing ?? null,
    details_created_at: details?.created_at ?? null,
    details_updated_at: details?.updated_at ?? null,
  };
}

export async function fetchMergedProfile(userId: string): Promise<{
  profile: MergedProfileRow | null;
  error: string | null;
}> {
  const [profileResult, detailsResult] = await Promise.all([
    adminClient
      .from('profiles')
      .select('id, user_id, role, name, age, gender, bio, height, weight, interests, latitude, longitude, created_at, updated_at')
      .eq('user_id', userId)
      .maybeSingle(),
    adminClient
      .from('profile_details')
      .select('user_id, is_anonymous, phone_number, avatar_path, card_img_path, about_self, strengths, limits, notes, benefits, pricing, created_at, updated_at')
      .eq('user_id', userId)
      .maybeSingle(),
  ]);

  if (profileResult.error) {
    return { profile: null, error: profileResult.error.message };
  }

  if (detailsResult.error) {
    return { profile: null, error: detailsResult.error.message };
  }

  if (!profileResult.data) {
    return { profile: null, error: null };
  }

  return {
    profile: mergeProfileRows(profileResult.data as ProfileRow, (detailsResult.data as ProfileDetailsRow | null) ?? null),
    error: null,
  };
}
