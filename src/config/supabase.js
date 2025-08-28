import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const supabaseUrl = 'https://szgxudwucktewviexwkc.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN6Z3h1ZHd1Y2t0ZXd2aWV4d2tjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTU1MTIzMzUsImV4cCI6MjA3MTA4ODMzNX0.NMq3_2rpoNioWcXBYerBlTxkDcyhkMdKCyejBsGLKBw';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
}); 