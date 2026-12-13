// The connection to the backend (Supabase).
//
// The address and key come from .env.local (copy .env.example and see docs/BACKEND.md).
// Without them the app runs in DEMO MODE: sample data, kept in memory, nothing is sent anywhere.
// `isLive` tells the rest of the app which of the two it is in.
import '@/lib/storage';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
// This key is meant to be public. Never put the secret (service role) key in the app.
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';

export const isLive = url !== '' && key !== '';

// On the web, pages are first drawn on the server, where there is no localStorage.
const inApp = Platform.OS !== 'web' || typeof window !== 'undefined';

const client: SupabaseClient | null = isLive
  ? createClient(url, key, {
      auth: {
        ...(inApp ? { storage: localStorage } : {}),
        persistSession: inApp, // stay signed in after the app is closed
        autoRefreshToken: inApp,
        detectSessionInUrl: false,
      },
    })
  : null;

// Keep the sign-in fresh only while the app is open on the phone.
if (client && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') client.auth.startAutoRefresh();
    else client.auth.stopAutoRefresh();
  });
}

// Call this only where isLive is true.
export function db(): SupabaseClient {
  if (!client) throw new Error('Supabase is not set up. See docs/BACKEND.md.');
  return client;
}
