// Two ways for a server function to reach the database.
import { createClient } from 'npm:@supabase/supabase-js@2';

// Supabase puts these in the environment. Older projects have the single keys, newer ones a list by name.
function key(list: string, single: string): string {
  const named = Deno.env.get(list);
  return (named ? JSON.parse(named).default : undefined) ?? Deno.env.get(single) ?? '';
}

const url = Deno.env.get('SUPABASE_URL') ?? '';

// Full access, past every row rule. Only for work the caller has already been checked for.
export const server = () =>
  createClient(url, key('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });

// Acts as the person who called, with exactly their rights.
export const asCaller = (req: Request) =>
  createClient(url, key('SUPABASE_PUBLISHABLE_KEYS', 'SUPABASE_ANON_KEY'), {
    auth: { persistSession: false },
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  });

// Who is calling, checked by Supabase. Null when nobody is signed in.
export async function callerId(req: Request): Promise<string | null> {
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer /, '');
  if (!token) return null;
  const { data } = await server().auth.getUser(token);
  return data.user?.id ?? null;
}

// The web version of the app calls from another address, so browsers ask first.
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Always status 200. `error` holds a short code that src/lib/store/errors.ts turns into a sentence.
export const reply = (body: Record<string, unknown>) => Response.json(body, { headers: cors });

export const preflight = () => new Response(null, { headers: cors });

export const codeOf = (error: unknown): string =>
  error instanceof Error ? error.message : String((error as { message?: string })?.message ?? error);
