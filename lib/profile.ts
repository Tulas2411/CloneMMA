import { supabase } from '@/lib/supabase';
import type { ImagePickerAsset } from 'expo-image-picker';

export type UserRole = 'renter' | 'provider';
export const PROFILE_AVATAR_BUCKET = 'avatars';

export type Profile = {
  id: string;
  user_id: string;
  role: UserRole;
  name: string;
  age: number | null;
  gender: string | null;
  bio: string | null;
  height: number | null;
  weight: number | null;
  interests: string[];
  latitude: number | null;
  longitude: number | null;
  created_at: string | null;
  updated_at: string | null;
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
};

export type ProfileInput = {
  role?: UserRole;
  name?: string;
  age?: number | null;
  gender?: string | null;
  bio?: string | null;
  height?: number | null;
  weight?: number | null;
  interests?: string[];
  latitude?: number | null;
  longitude?: number | null;
  is_anonymous?: boolean;
  phone_number?: string | null;
  avatar_path?: string | null;
  card_img_path?: string | null;
  about_self?: string | null;
  strengths?: string | null;
  limits?: string | null;
  notes?: string | null;
  benefits?: string | null;
  pricing?: string | null;
};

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
  updated_at: string | null;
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
};

const DEFAULT_PROFILE_NAME = 'Người dùng DateCom';

export function normalizeRole(role: string | null | undefined): UserRole {
  return role === 'provider' ? 'provider' : 'renter';
}

export function parseLocationInput(rawLocation: string): {
  latitude: number | null;
  longitude: number | null;
} {
  const [latValue, lngValue] = rawLocation.split(',').map((part) => part.trim());

  const latitude = Number(latValue);
  const longitude = Number(lngValue);

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return { latitude: null, longitude: null };
  }

  return { latitude, longitude };
}

function normalizeInterests(interests: ProfileRow['interests']): string[] {
  if (Array.isArray(interests)) {
    return interests.filter((item) => item && item.trim().length > 0);
  }

  if (typeof interests === 'string') {
    return interests
      .split(',')
      .map((item) => item.trim())
      .filter((item) => item.length > 0);
  }

  return [];
}

function normalizeOptionalText(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function inferAvatarExtension(
  asset: Pick<ImagePickerAsset, 'mimeType' | 'uri' | 'fileName'>
): string {
  if (typeof asset.fileName === 'string' && asset.fileName.includes('.')) {
    const extension = asset.fileName.split('.').pop()?.toLowerCase();
    if (extension) {
      return extension;
    }
  }

  if (typeof asset.mimeType === 'string' && asset.mimeType.includes('/')) {
    const subtype = asset.mimeType.split('/')[1]?.toLowerCase();
    if (subtype) {
      if (subtype === 'jpeg') return 'jpg';
      return subtype;
    }
  }

  const uriMatch = asset.uri.match(/\.([a-zA-Z0-9]+)(?:\?|$)/);
  if (uriMatch?.[1]) {
    return uriMatch[1].toLowerCase();
  }

  return 'jpg';
}

export function getProfileImagePublicUrl(path: string | null | undefined): string | null {
  const normalizedPath = normalizeOptionalText(path);

  if (!normalizedPath) {
    return null;
  }

  const { data } = supabase.storage.from(PROFILE_AVATAR_BUCKET).getPublicUrl(normalizedPath);
  return data.publicUrl;
}

export function getAvatarPublicUrl(path: string | null | undefined): string | null {
  return getProfileImagePublicUrl(path);
}

function mergeToProfile(row: ProfileRow, details: ProfileDetailsRow | null): Profile {
  const aboutSelf = normalizeOptionalText(details?.about_self) ?? normalizeOptionalText(row.bio);

  return {
    id: row.id,
    user_id: row.user_id,
    role: normalizeRole(row.role),
    name: row.name ?? DEFAULT_PROFILE_NAME,
    age: row.age,
    gender: row.gender,
    bio: normalizeOptionalText(row.bio) ?? aboutSelf,
    height: row.height,
    weight: row.weight,
    interests: normalizeInterests(row.interests),
    latitude: row.latitude,
    longitude: row.longitude,
    created_at: row.created_at,
    updated_at: row.updated_at ?? row.created_at,
    is_anonymous: Boolean(details?.is_anonymous),
    phone_number: normalizeOptionalText(details?.phone_number),
    avatar_path: normalizeOptionalText(details?.avatar_path),
    card_img_path: normalizeOptionalText(details?.card_img_path),
    about_self: aboutSelf,
    strengths: normalizeOptionalText(details?.strengths),
    limits: normalizeOptionalText(details?.limits),
    notes: normalizeOptionalText(details?.notes),
    benefits: normalizeOptionalText(details?.benefits),
    pricing: normalizeOptionalText(details?.pricing),
  };
}

export function buildProfileFromMetadata(
  userId: string,
  metadata: Record<string, unknown>
): Profile {
  const age = Number(metadata.age);
  const latitude = Number(metadata.latitude);
  const longitude = Number(metadata.longitude);

  return {
    id: userId,
    user_id: userId,
    role: normalizeRole(typeof metadata.role === 'string' ? metadata.role : null),
    name:
      typeof metadata.name === 'string' && metadata.name.trim()
        ? metadata.name
        : DEFAULT_PROFILE_NAME,
    age: Number.isFinite(age) ? age : null,
    gender: typeof metadata.gender === 'string' ? metadata.gender : null,
    bio: null,
    height: null,
    weight: null,
    interests: [],
    latitude: Number.isFinite(latitude) ? latitude : null,
    longitude: Number.isFinite(longitude) ? longitude : null,
    created_at: null,
    updated_at: null,
    is_anonymous: false,
    phone_number: null,
    avatar_path: null,
    card_img_path: null,
    about_self: null,
    strengths: null,
    limits: null,
    notes: null,
    benefits: null,
    pricing: null,
  };
}

// ── Direct Supabase Client Calls ────────────────────────────────────

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const [profileResult, detailsResult] = await Promise.all([
    supabase.from('profiles').select('*').eq('user_id', userId).maybeSingle(),
    supabase.from('profile_details').select('*').eq('user_id', userId).maybeSingle(),
  ]);

  if (profileResult.error) {
    throw new Error(profileResult.error.message);
  }

  if (!profileResult.data) {
    return null;
  }

  // profile_details may not exist yet — that's fine
  const details = detailsResult.data as ProfileDetailsRow | null;

  return mergeToProfile(profileResult.data as ProfileRow, details);
}

export async function upsertProfile(userId: string, input: ProfileInput): Promise<Profile> {
  // ── Build profiles table payload ──
  const profileUpdates: Record<string, unknown> = { user_id: userId };

  if (input.role !== undefined) profileUpdates.role = input.role;
  if (input.name !== undefined) profileUpdates.name = input.name.trim();
  if (input.age !== undefined) profileUpdates.age = input.age;
  if (input.gender !== undefined) profileUpdates.gender = input.gender;
  if (input.height !== undefined) profileUpdates.height = input.height;
  if (input.weight !== undefined) profileUpdates.weight = input.weight;
  if (input.latitude !== undefined) profileUpdates.latitude = input.latitude;
  if (input.longitude !== undefined) profileUpdates.longitude = input.longitude;
  if (input.interests !== undefined) {
    profileUpdates.interests = input.interests
      .map((item) => item.trim())
      .filter((item) => item.length > 0);
  }

  // Merge bio and about_self
  const mergedAboutSelf = input.about_self !== undefined ? input.about_self : input.bio;
  if (mergedAboutSelf !== undefined) profileUpdates.bio = mergedAboutSelf;

  // Only upsert profiles if there are actual profile-level changes
  // (beyond just user_id). Otherwise we'd violate NOT NULL constraints
  // on required columns like 'role' when the row doesn't exist yet.
  const hasProfileChanges = Object.keys(profileUpdates).length > 1;

  if (hasProfileChanges) {
    const { error: profileError } = await supabase
      .from('profiles')
      .upsert(profileUpdates, { onConflict: 'user_id' })
      .select('user_id')
      .single();

    if (profileError) {
      throw new Error(profileError.message);
    }
  }

  // ── Build profile_details table payload ──
  const detailUpdates: Record<string, unknown> = { user_id: userId };
  let shouldUpsertDetails = false;

  if (input.is_anonymous !== undefined) {
    detailUpdates.is_anonymous = input.is_anonymous;
    shouldUpsertDetails = true;
  }
  if (input.phone_number !== undefined) {
    detailUpdates.phone_number = input.phone_number;
    shouldUpsertDetails = true;
  }
  if (input.avatar_path !== undefined) {
    detailUpdates.avatar_path = input.avatar_path;
    shouldUpsertDetails = true;
  }
  if (input.card_img_path !== undefined) {
    detailUpdates.card_img_path = input.card_img_path;
    shouldUpsertDetails = true;
  }
  if (mergedAboutSelf !== undefined) {
    detailUpdates.about_self = mergedAboutSelf;
    shouldUpsertDetails = true;
  }
  if (input.strengths !== undefined) {
    detailUpdates.strengths = input.strengths;
    shouldUpsertDetails = true;
  }
  if (input.limits !== undefined) {
    detailUpdates.limits = input.limits;
    shouldUpsertDetails = true;
  }
  if (input.notes !== undefined) {
    detailUpdates.notes = input.notes;
    shouldUpsertDetails = true;
  }
  if (input.benefits !== undefined) {
    detailUpdates.benefits = input.benefits;
    shouldUpsertDetails = true;
  }
  if (input.pricing !== undefined) {
    detailUpdates.pricing = input.pricing;
    shouldUpsertDetails = true;
  }

  if (shouldUpsertDetails) {
    const { error: detailsError } = await supabase
      .from('profile_details')
      .upsert(detailUpdates, { onConflict: 'user_id' })
      .select('user_id')
      .single();

    if (detailsError) {
      throw new Error(detailsError.message);
    }
  }

  // Fetch the merged profile to return
  const profile = await fetchProfile(userId);

  if (!profile) {
    throw new Error('Không nhận được dữ liệu hồ sơ sau khi cập nhật.');
  }

  return profile;
}

async function uploadProfileImage(
  userId: string,
  asset: Pick<ImagePickerAsset, 'uri' | 'mimeType' | 'fileName'>,
  {
    previousPath,
    prefix,
    field,
  }: {
    previousPath?: string | null;
    prefix: 'avatar' | 'card';
    field: 'avatar_path' | 'card_img_path';
  }
): Promise<Profile> {
  const extension = inferAvatarExtension(asset);
  const contentType = asset.mimeType ?? (extension === 'jpg' ? 'image/jpeg' : `image/${extension}`);
  const filePath = `${userId}/${prefix}-${Date.now()}.${extension}`;
  const response = await fetch(asset.uri);

  if (!response.ok) {
    throw new Error('Không thể đọc ảnh đã chọn.');
  }

  const arrayBuffer = await response.arrayBuffer();

  const { error: uploadError } = await supabase.storage
    .from(PROFILE_AVATAR_BUCKET)
    .upload(filePath, arrayBuffer, {
      contentType,
      upsert: false,
    });

  if (uploadError) {
    throw uploadError;
  }

  if (previousPath && previousPath !== filePath) {
    const { error: removeError } = await supabase.storage
      .from(PROFILE_AVATAR_BUCKET)
      .remove([previousPath]);

    if (removeError) {
      console.warn(`Failed to remove previous ${prefix}:`, removeError.message);
    }
  }

  return upsertProfile(userId, { [field]: filePath });
}

export async function uploadAvatarImage(
  userId: string,
  asset: Pick<ImagePickerAsset, 'uri' | 'mimeType' | 'fileName'>,
  previousPath?: string | null
): Promise<Profile> {
  return uploadProfileImage(userId, asset, {
    previousPath,
    prefix: 'avatar',
    field: 'avatar_path',
  });
}

export async function uploadCardImage(
  userId: string,
  asset: Pick<ImagePickerAsset, 'uri' | 'mimeType' | 'fileName'>,
  previousPath?: string | null
): Promise<Profile> {
  return uploadProfileImage(userId, asset, {
    previousPath,
    prefix: 'card',
    field: 'card_img_path',
  });
}
