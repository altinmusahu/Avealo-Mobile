import appConfig from '../../../app.json';

/**
 * Web-only proxy: browser → this Expo server route → Avealo API.
 *
 * In the browser the app calls its own origin (`/api/...`), so there is no
 * CORS and the session cookie is first-party. iOS and Android don't use this;
 * they call https://avealo.com/api directly (see src/services/api/apiClient.ts).
 */
const UPSTREAM = appConfig.expo.extra.apiUrl.replace(/\/+$/, '');

const FORWARDED_REQUEST_HEADERS = ['accept', 'content-type', 'cookie', 'user-agent'];
const FORWARDED_RESPONSE_HEADERS = ['content-type', 'cache-control', 'retry-after'];

async function proxy(request: Request): Promise<Response> {
  const url = new URL(request.url);

  // Only accept calls from this app's own pages (basic CSRF protection).
  const origin = request.headers.get('origin');
  if (origin && origin !== url.origin) {
    return Response.json(
      { error: { code: 'FORBIDDEN', message: 'Origin not allowed' } },
      { status: 403 },
    );
  }

  const headers = new Headers();
  for (const name of FORWARDED_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
  const upstreamPath = url.pathname.replace(/^\/api/, '');

  let upstream: Response;
  try {
    upstream = await fetch(`${UPSTREAM}${upstreamPath}${url.search}`, {
      method: request.method,
      headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
      redirect: 'manual',
    });
  } catch {
    return Response.json(
      { error: { code: 'UPSTREAM_UNAVAILABLE', message: 'Could not reach the Avealo API' } },
      { status: 502 },
    );
  }

  const responseHeaders = new Headers();
  for (const name of FORWARDED_RESPONSE_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) responseHeaders.set(name, value);
  }
  for (const cookie of upstream.headers.getSetCookie()) {
    responseHeaders.append('set-cookie', cookie);
  }

  return new Response(upstream.status === 204 ? null : await upstream.arrayBuffer(), {
    status: upstream.status,
    headers: responseHeaders,
  });
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
