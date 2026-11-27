import { createClient } from '@supabase/supabase-js';

// Service-role client. Only ever import this from Server Components or
// Route Handlers (files without "use client"). It bypasses Row Level
// Security, which is what the public client-report page needs — there is
// no logged-in user there, but it must read one project's summary.
export function supabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } }
  );
}
