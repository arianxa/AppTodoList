// utils/supabaseClient.js
//
// Cliente de Supabase para Sentir.
//
// INSTALACIÓN (desde la raíz del proyecto):
//   npx expo install @supabase/supabase-js @react-native-async-storage/async-storage react-native-url-polyfill
//
// Sustituye SUPABASE_URL y SUPABASE_ANON_KEY por los valores de tu proyecto
// (Settings → API en el panel de Supabase). No pasa nada por dejarlos
// "hardcodeados" aquí: la anon key está pensada para ir en el cliente,
// la seguridad real la da Row Level Security en las tablas.

import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://iqxslujwujoyvpnrycju.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_i4mT7seAJApIS3EfP1461w_GqM9GLgo';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});