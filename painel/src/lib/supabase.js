import { createClient } from '@supabase/supabase-js';

// Somente a chave anon (publicável) chega ao front.
// A service role nunca deve ser usada aqui.
const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  console.warn('Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no arquivo .env');
}

export const supabase = createClient(url ?? '', anonKey ?? '');
