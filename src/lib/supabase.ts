import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_PUBLIC_SUPABASE_URL as string | undefined) ?? '';
const supabaseAnonKey = (import.meta.env.VITE_PUBLIC_SUPABASE_ANON_KEY as string | undefined) ?? '';

// 서버 주소와 공개 키가 준비되어 있는지 여부.
// 준비되지 않은 환경에서도 사이트가 멈추지 않도록 로컬 저장으로 대체 동작한다.
export const isBackendReady = supabaseUrl.length > 0 && supabaseAnonKey.length > 0;

// 프로젝트 전체에서 하나만 만들어 재사용한다(싱글턴).
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.invalid',
  supabaseAnonKey || 'public-anon-key',
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  },
);