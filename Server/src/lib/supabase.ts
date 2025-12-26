// src/lib/supabase.ts
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.SUPABASE_URL as string;
const SUPABASE_KEY = process.env.SUPABASE_KEY as string;

// CRITICAL: For server-side operations (inserts/updates), set SUPABASE_KEY to your SERVICE_ROLE key
// (from Dashboard > Settings > API > service_role) to bypass RLS. Use anon key only for client-side.
if (!SUPABASE_URL || !SUPABASE_KEY) {
  throw new Error("Missing SUPABASE_URL or SUPABASE_KEY in env");
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
export const PRODUCT_IMAGES_BUCKET =
  process.env.SUPABASE_BUCKET || "product-images";
