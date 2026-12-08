import { createClient } from '@supabase/supabase-js';

// Se leen de .env (ver .env.example). vite.config.ts habilita el prefijo PUBLIC_
// para usar los mismos nombres que la web (Astro).
const supabaseUrl = import.meta.env.PUBLIC_SUPABASE_URL;
const supabaseKey = import.meta.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Faltan PUBLIC_SUPABASE_URL y/o PUBLIC_SUPABASE_PUBLISHABLE_KEY en el archivo .env');
}

export const supabase = createClient(supabaseUrl, supabaseKey);

/** URL del sitio web al que apuntan los QR (los celulares). */
export const WEB_URL = (import.meta.env.PUBLIC_WEB_URL || 'https://daniel-uribe-jeugos-navidad-2026.netlify.app').replace(/\/$/, '');
