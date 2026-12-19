import { NextResponse } from 'next/server';
import { getServerSupabaseAdminClient, getServerSupabaseConfig } from './supabase';

export interface AuthenticatedAdmin {
  id: string;
  email: string;
  role: 'admin';
}

type AdminAuthResult =
  | { user: AuthenticatedAdmin; errorResponse?: never }
  | { user?: never; errorResponse: NextResponse };

function getAllowedAdminEmails(): Set<string> {
  const combined = [
    process.env.ADMIN_EMAILS || '',
    process.env.NEXT_PUBLIC_ADMIN_EMAILS || '',
  ].join(',');

  return new Set(
    combined
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean)
  );
}

export async function requireAdminRequest(request: Request): Promise<AdminAuthResult> {
  const authHeader = request.headers.get('authorization') || '';
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());

  if (!match || !match[1]) {
    return {
      errorResponse: NextResponse.json(
        { detail: 'Authentication required. Provide a Bearer access token.' },
        { status: 401, headers: { 'WWW-Authenticate': 'Bearer' } }
      ),
    };
  }

  const token = match[1].trim();
  const { url, anonKey, serviceKey } = getServerSupabaseConfig();
  const apiKey = anonKey || serviceKey;

  if (!url || !apiKey) {
    return {
      errorResponse: NextResponse.json(
        { detail: 'Supabase authentication is not configured on the server.' },
        { status: 503 }
      ),
    };
  }

  let userData: {
    id?: string;
    email?: string;
    app_metadata?: { role?: string };
  };

  try {
    const res = await fetch(`${url}/auth/v1/user`, {
      headers: {
        apikey: apiKey,
        Authorization: `Bearer ${token}`,
      },
      cache: 'no-store',
    });

    if (!res.ok) {
      return {
        errorResponse: NextResponse.json(
          { detail: 'Invalid or expired authentication token.' },
          { status: 401, headers: { 'WWW-Authenticate': 'Bearer' } }
        ),
      };
    }

    userData = await res.json();
  } catch {
    return {
      errorResponse: NextResponse.json(
        { detail: 'Unable to verify authentication token with Supabase.' },
        { status: 503 }
      ),
    };
  }

  const userId = userData.id;
  const email = (userData.email || '').trim();

  if (!userId) {
    return {
      errorResponse: NextResponse.json(
        { detail: 'Invalid authentication token payload.' },
        { status: 401 }
      ),
    };
  }

  let isAdmin =
    userData.app_metadata?.role === 'admin' ||
    (email !== '' && getAllowedAdminEmails().has(email.toLowerCase()));

  if (!isAdmin) {
    const adminClient = getServerSupabaseAdminClient();
    if (adminClient) {
      try {
        const { data } = await adminClient
          .from('profiles')
          .select('role')
          .eq('id', userId)
          .limit(1)
          .maybeSingle();
        if (data?.role === 'admin') {
          isAdmin = true;
        }
      } catch {
        // Ignore if profiles table does not exist yet
      }
    }
  }

  if (!isAdmin) {
    return {
      errorResponse: NextResponse.json(
        { detail: 'Administrator privileges required.' },
        { status: 403 }
      ),
    };
  }

  return {
    user: {
      id: userId,
      email,
      role: 'admin',
    },
  };
}
