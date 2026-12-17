// Quick connection check: `npm run check:supabase`
// Uses the same URL and publishable key as the app (from .env.local).
import { createClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;
if (!url || !key) {
  console.error('Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_KEY in .env.local');
  process.exit(1);
}

const supabase = createClient(url, key);
const { data, error } = await supabase.from('profiles').select('id, display_name').limit(5);
if (error) {
  console.error('Connection failed:', error.message);
  process.exit(1);
}
// Signed-out visitors should see no profiles: that proves the privacy rules are on.
console.log(`Connected to ${url}. Signed-out visitor sees ${data.length} profiles (expected 0).`);
