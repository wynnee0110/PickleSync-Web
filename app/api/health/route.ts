import { NextResponse } from 'next/server';
import { getServerSupabaseConfig } from '@/lib/server/supabase';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { url, anonKey, serviceKey } = getServerSupabaseConfig();
  return NextResponse.json({
    status: 'online',
    supabase_configured: Boolean(url && anonKey),
    service_key_configured: Boolean(serviceKey && serviceKey !== anonKey),
  });
}
