import { supabase } from '@/lib/supabase';
import type { UserRole } from '@/lib/profile';

export type SignUpPayload = {
  email: string;
  password: string;
  name: string;
  age: number;
  gender: string;
  role: UserRole;
  latitude: number | null;
  longitude: number | null;
};

export async function signInWithEmail(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    throw error;
  }

  return data;
}

export async function signUpWithEmail(payload: SignUpPayload) {
  const { data, error } = await supabase.auth.signUp({
    email: payload.email.trim(),
    password: payload.password,
    options: {
      data: {
        name: payload.name.trim(),
        age: payload.age,
        gender: payload.gender,
        role: payload.role,
        latitude: payload.latitude,
        longitude: payload.longitude,
      },
    },
  });

  if (error) {
    throw error;
  }

  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();

  if (error) {
    throw error;
  }
}
