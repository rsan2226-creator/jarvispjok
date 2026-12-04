import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { FaseId, TaskCategory } from './types';

export const ALLOWED_FASES = new Set<FaseId>(['A', 'B', 'C', 'ALL']);
export const ALLOWED_CATEGORIES = new Set<TaskCategory>([
  'perangkat',
  'asesmen',
  'administrasi',
  'permainan',
]);
export const ALLOWED_CP_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'text/plain',
  'text/markdown',
  'text/csv',
]);

export const MAX_CP_SIZE_BYTES = 4 * 1024 * 1024;
const SAFE_ID_PATTERN = /^[a-zA-Z0-9_-]{3,80}$/;

export function isValidSafeId(value: unknown): value is string {
  return typeof value === 'string' && SAFE_ID_PATTERN.test(value);
}

export function clampString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

/**
 * Validates and normalizes SUPABASE_URL from server environment variables.
 * Automatically strips trailing `/rest/v1/` so both base URLs and REST URLs work.
 */
function resolveSupabaseUrl(rawUrl: string | undefined): string | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    // Enforce allowlisted Supabase cloud domains to prevent SSRF
    if (!host.endsWith('.supabase.co') && !host.endsWith('.supabase.in')) {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

export function getSupabaseServerClient(): {
  client: SupabaseClient | null;
  configured: boolean;
  configError?: string;
} {
  const rawUrl = process.env.SUPABASE_URL;
  const apiKey =
    process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;

  if (!rawUrl || !apiKey) {
    return {
      client: null,
      configured: false,
      configError:
        'SUPABASE_URL dan SUPABASE_ANON_KEY belum diatur di Settings > Secrets.',
    };
  }

  const normalizedUrl = resolveSupabaseUrl(rawUrl);
  if (!normalizedUrl) {
    return {
      client: null,
      configured: false,
      configError:
        'Format SUPABASE_URL tidak valid. Gunakan URL proyek HTTPS Supabase (contoh: https://<project-id>.supabase.co).',
    };
  }

  const client = createClient(normalizedUrl, apiKey.trim(), {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return { client, configured: true };
}

export function isTableMissingError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const code = error.code ?? '';
  const msg = (error.message ?? '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('does not exist') ||
    msg.includes('could not find the table')
  );
}
