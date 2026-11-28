import { createClient } from '@supabase/supabase-js'

// The Grove's own database (its own Supabase project, never the PLTL one). Without these two settings the Grove keeps
// notes on this device only.
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const cloud = url && key ? createClient(url, key) : null
