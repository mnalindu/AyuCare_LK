import { NextRequest, NextResponse } from 'next/server';
import { backendFetch } from '@/lib/api/http-client';
import { getBackendAuthHeaders, getServerSessionToken, validateCsrfOrigin } from '@/lib/auth/session-contract';

export const dynamic = 'force-dynamic';
const roots = new Set(['appointments', 'doctor-schedules', 'queue', 'waiting-room', 'doctors', 'patients', 'encounters', 'prescriptions']);
type Context = { params: Promise<{ path: string[] }> };

async function proxy(request: NextRequest, context: Context, method: 'GET' | 'POST' | 'PATCH' | 'DELETE') {
  const { path } = await context.params;
  if (!path.length || !roots.has(path[0]) || path.some(segment => !/^[A-Za-z0-9_-]+$/.test(segment))) {
    return NextResponse.json({ statusCode: 404, message: 'Unknown backend route' }, { status: 404 });
  }
  if (method !== 'GET' && !validateCsrfOrigin(request)) {
    return NextResponse.json({ statusCode: 403, message: 'Invalid request origin' }, { status: 403 });
  }
  if (!await getServerSessionToken()) {
    return NextResponse.json({ statusCode: 401, message: 'Authentication required' }, { status: 401 });
  }
  let body: string | undefined;
  if (method !== 'GET' && method !== 'DELETE') {
    const raw = await request.text();
    if (raw) {
      try { JSON.parse(raw); } catch { return NextResponse.json({ statusCode: 400, message: 'Invalid JSON' }, { status: 400 }); }
      body = raw;
    }
  }
  const resource = `${path.join('/')}${request.nextUrl.search}`;
  const { data, error, status } = await backendFetch(resource, { method, headers: await getBackendAuthHeaders(), body });
  if (status === 204) return new NextResponse(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
  return NextResponse.json(error ?? data, { status, headers: { 'Cache-Control': 'no-store' } });
}

export const GET = (request: NextRequest, context: Context) => proxy(request, context, 'GET');
export const POST = (request: NextRequest, context: Context) => proxy(request, context, 'POST');
export const PATCH = (request: NextRequest, context: Context) => proxy(request, context, 'PATCH');
export const DELETE = (request: NextRequest, context: Context) => proxy(request, context, 'DELETE');
