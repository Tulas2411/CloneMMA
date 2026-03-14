import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { fetchMergedProfile } from '../_shared/profile.ts';
import { adminClient, requireUser } from '../_shared/supabase.ts';

type UpdateProfilePayload = {
  role?: 'renter' | 'provider';
  name?: string;
  age?: number | null;
  gender?: string | null;
  bio?: string | null;
  height?: number | null;
  weight?: number | null;
  interests?: string[] | null;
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

function asNullableNumber(value: unknown): number | null | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (value === null) {
    return null;
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  return undefined;
}

function asOptionalBoolean(value: unknown): boolean | undefined {
  if (typeof value === 'boolean') {
    return value;
  }

  return undefined;
}

function normalizeOptionalText(value: unknown): { isValid: boolean; value?: string | null } {
  if (value === undefined) {
    return { isValid: true };
  }

  if (value === null) {
    return { isValid: true, value: null };
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    return { isValid: true, value: trimmed.length > 0 ? trimmed : null };
  }

  return { isValid: false };
}

function getMetadataNumber(metadata: Record<string, unknown>, key: string): number | undefined {
  const value = metadata[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function getMetadataText(metadata: Record<string, unknown>, key: string): string | undefined {
  const value = metadata[key];

  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function logAndRespond(status: number, error: string, context?: Record<string, unknown>) {
  console.error('[update_profile]', {
    status,
    error,
    ...context,
  });

  return jsonResponse(status, { error });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse(405, { error: 'Method not allowed.' });
  }

  const userOrResponse = await requireUser(req);
  if (userOrResponse instanceof Response) {
    return userOrResponse;
  }

  const userId = userOrResponse.id;
  const userMetadata = (userOrResponse.user_metadata ?? {}) as Record<string, unknown>;

  let payload: UpdateProfilePayload;

  try {
    payload = await req.json();
  } catch {
    return logAndRespond(400, 'Invalid JSON body.');
  }

  console.log('[update_profile] request received', {
    userId,
    payload,
    userMetadata,
  });

  const role = payload.role;
  if (role !== undefined && role !== 'renter' && role !== 'provider') {
    return logAndRespond(400, 'role must be renter or provider.', { userId, role });
  }

  const { data: existingProfile, error: existingProfileError } = await adminClient
    .from('profiles')
    .select('role, name')
    .eq('user_id', userId)
    .maybeSingle();

  if (existingProfileError) {
    return logAndRespond(500, existingProfileError.message, {
      userId,
      stage: 'fetch_existing_profile',
    });
  }

  if (
    existingProfile &&
    role !== undefined &&
    existingProfile.role &&
    role !== existingProfile.role
  ) {
    return logAndRespond(400, 'Role cannot be changed after registration.', {
      userId,
      existingRole: existingProfile.role,
      requestedRole: role,
    });
  }

  const name = payload.name?.trim();
  if (payload.name !== undefined && !name) {
    return logAndRespond(400, 'name cannot be empty.', { userId });
  }

  const age = asNullableNumber(payload.age);
  const height = asNullableNumber(payload.height);
  const weight = asNullableNumber(payload.weight);
  const latitude = asNullableNumber(payload.latitude);
  const longitude = asNullableNumber(payload.longitude);
  const isAnonymous =
    payload.is_anonymous === undefined ? undefined : asOptionalBoolean(payload.is_anonymous);

  if (payload.age !== undefined && age === undefined) {
    return logAndRespond(400, 'age must be a number or null.', { userId, age: payload.age });
  }

  if (payload.height !== undefined && height === undefined) {
    return logAndRespond(400, 'height must be a number or null.', { userId, height: payload.height });
  }

  if (payload.weight !== undefined && weight === undefined) {
    return logAndRespond(400, 'weight must be a number or null.', { userId, weight: payload.weight });
  }

  if (payload.latitude !== undefined && latitude === undefined) {
    return logAndRespond(400, 'latitude must be a number or null.', { userId, latitude: payload.latitude });
  }

  if (payload.longitude !== undefined && longitude === undefined) {
    return logAndRespond(400, 'longitude must be a number or null.', {
      userId,
      longitude: payload.longitude,
    });
  }

  if (
    (payload.latitude !== undefined || payload.longitude !== undefined) &&
    ((latitude === null && longitude !== null) || (latitude !== null && longitude === null))
  ) {
    return logAndRespond(400, 'latitude and longitude must both be provided together, or both null.', {
      userId,
      latitude,
      longitude,
    });
  }

  if (payload.is_anonymous !== undefined && isAnonymous === undefined) {
    return logAndRespond(400, 'is_anonymous must be a boolean.', { userId, value: payload.is_anonymous });
  }

  if (payload.interests !== undefined && payload.interests !== null && !Array.isArray(payload.interests)) {
    return logAndRespond(400, 'interests must be an array of strings or null.', { userId });
  }

  const interests = Array.isArray(payload.interests)
    ? payload.interests.map((value) => value.trim()).filter((value) => value.length > 0)
    : payload.interests ?? undefined;

  const phoneNumber = normalizeOptionalText(payload.phone_number);
  const avatarPath = normalizeOptionalText(payload.avatar_path);
  const cardImgPath = normalizeOptionalText(payload.card_img_path);
  const aboutSelf = normalizeOptionalText(payload.about_self);
  const bio = normalizeOptionalText(payload.bio);
  const strengths = normalizeOptionalText(payload.strengths);
  const limits = normalizeOptionalText(payload.limits);
  const notes = normalizeOptionalText(payload.notes);
  const benefits = normalizeOptionalText(payload.benefits);
  const pricing = normalizeOptionalText(payload.pricing);

  if (!phoneNumber.isValid) {
    return logAndRespond(400, 'phone_number must be a string or null.', { userId });
  }

  if (!avatarPath.isValid) {
    return logAndRespond(400, 'avatar_path must be a string or null.', { userId });
  }

  if (!cardImgPath.isValid) {
    return logAndRespond(400, 'card_img_path must be a string or null.', { userId });
  }

  if (
    phoneNumber.value !== undefined &&
    phoneNumber.value !== null &&
    phoneNumber.value.replace(/[^\d+]/g, '').length < 8
  ) {
    return logAndRespond(400, 'phone_number is too short.', { userId, phoneNumber: phoneNumber.value });
  }

  if (
    avatarPath.value !== undefined &&
    avatarPath.value !== null &&
    !avatarPath.value.startsWith(`${userId}/`)
  ) {
    return logAndRespond(400, 'avatar_path must be inside the current user folder.', {
      userId,
      avatarPath: avatarPath.value,
    });
  }

  if (
    cardImgPath.value !== undefined &&
    cardImgPath.value !== null &&
    !cardImgPath.value.startsWith(`${userId}/`)
  ) {
    return logAndRespond(400, 'card_img_path must be inside the current user folder.', {
      userId,
      cardImgPath: cardImgPath.value,
    });
  }

  for (const [field, result] of [
    ['about_self', aboutSelf],
    ['bio', bio],
    ['strengths', strengths],
    ['limits', limits],
    ['notes', notes],
    ['benefits', benefits],
    ['pricing', pricing],
  ] as const) {
    if (!result.isValid) {
      return logAndRespond(400, `${field} must be a string or null.`, { userId });
    }
  }

  const mergedAboutSelf = aboutSelf.value !== undefined ? aboutSelf.value : bio.value;
  const metadataRole = getMetadataText(userMetadata, 'role');
  const metadataName = getMetadataText(userMetadata, 'name');
  const metadataGender = getMetadataText(userMetadata, 'gender');
  const metadataAge = getMetadataNumber(userMetadata, 'age');
  const metadataLatitude = getMetadataNumber(userMetadata, 'latitude');
  const metadataLongitude = getMetadataNumber(userMetadata, 'longitude');
  const fallbackRole =
    metadataRole === 'provider' || metadataRole === 'renter' ? metadataRole : undefined;
  const fallbackLocation =
    metadataLatitude !== undefined && metadataLongitude !== undefined
      ? { latitude: metadataLatitude, longitude: metadataLongitude }
      : null;

  const updates: Record<string, unknown> = {
    user_id: userId,
  };

  if (existingProfile?.role) {
    updates.role = existingProfile.role;
  } else if (role !== undefined) {
    updates.role = role;
  } else if (fallbackRole !== undefined) {
    updates.role = fallbackRole;
  } else {
    return logAndRespond(400, 'role is required when creating a profile.', {
      userId,
      payloadRole: role,
      metadataRole,
    });
  }
  if (name !== undefined) {
    updates.name = name;
  } else if (existingProfile?.name) {
    updates.name = existingProfile.name;
  } else if (metadataName !== undefined) {
    updates.name = metadataName;
  } else {
    return logAndRespond(400, 'name is required when creating a profile.', {
      userId,
      payloadName: payload.name,
      metadataName,
    });
  }
  if (age !== undefined) {
    updates.age = age;
  } else if (!existingProfile && metadataAge !== undefined) {
    updates.age = metadataAge;
  }
  if (payload.gender !== undefined) {
    updates.gender = payload.gender;
  } else if (!existingProfile && metadataGender !== undefined) {
    updates.gender = metadataGender;
  }
  if (height !== undefined) updates.height = height;
  if (weight !== undefined) updates.weight = weight;
  if (interests !== undefined) updates.interests = interests;
  if (mergedAboutSelf !== undefined) updates.bio = mergedAboutSelf;
  if (latitude !== undefined) {
    updates.latitude = latitude;
  } else if (!existingProfile && fallbackLocation) {
    updates.latitude = fallbackLocation.latitude;
  }
  if (longitude !== undefined) {
    updates.longitude = longitude;
  } else if (!existingProfile && fallbackLocation) {
    updates.longitude = fallbackLocation.longitude;
  }

  console.log('[update_profile] profile upsert payload', {
    userId,
    updates,
    existingProfile,
  });

  const { error: profileUpsertError } = await adminClient
    .from('profiles')
    .upsert(updates, { onConflict: 'user_id' })
    .select('user_id')
    .single();

  if (profileUpsertError) {
    return logAndRespond(500, profileUpsertError.message, {
      userId,
      stage: 'profile_upsert',
      updates,
    });
  }

  const detailUpdates: Record<string, unknown> = {
    user_id: userId,
  };

  if (isAnonymous !== undefined) detailUpdates.is_anonymous = isAnonymous;
  if (phoneNumber.value !== undefined) detailUpdates.phone_number = phoneNumber.value;
  if (avatarPath.value !== undefined) detailUpdates.avatar_path = avatarPath.value;
  if (cardImgPath.value !== undefined) detailUpdates.card_img_path = cardImgPath.value;
  if (mergedAboutSelf !== undefined) detailUpdates.about_self = mergedAboutSelf;
  if (strengths.value !== undefined) detailUpdates.strengths = strengths.value;
  if (limits.value !== undefined) detailUpdates.limits = limits.value;
  if (notes.value !== undefined) detailUpdates.notes = notes.value;
  if (benefits.value !== undefined) detailUpdates.benefits = benefits.value;
  if (pricing.value !== undefined) detailUpdates.pricing = pricing.value;

  const shouldUpsertDetails = Object.keys(detailUpdates).length > 1;

  if (shouldUpsertDetails) {
    console.log('[update_profile] profile_details upsert payload', {
      userId,
      detailUpdates,
    });

    const { error: detailsUpsertError } = await adminClient
      .from('profile_details')
      .upsert(detailUpdates, { onConflict: 'user_id' })
      .select('user_id')
      .single();

    if (detailsUpsertError) {
      return logAndRespond(500, detailsUpsertError.message, {
        userId,
        stage: 'profile_details_upsert',
        detailUpdates,
      });
    }
  }

  const { profile, error } = await fetchMergedProfile(userId);

  if (error) {
    return logAndRespond(500, error, { userId, stage: 'fetch_merged_profile' });
  }

  console.log('[update_profile] success', {
    userId,
    profile,
  });

  return jsonResponse(200, { profile });
});
