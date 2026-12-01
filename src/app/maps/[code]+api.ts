import appConfig from '../../../app.json';

/**
 * Web-only: serves https://avealo.com/images/maps/{code}.svg from this origin,
 * because the site doesn't send CORS headers for it. Only two-letter codes are
 * accepted, so this can't be used to fetch anything else.
 */
const SITE = appConfig.expo.extra.apiUrl.replace(/\/+$/, '').replace(/\/api$/, '');

export async function GET(request: Request) {
  const code = new URL(request.url).pathname.split('/').filter(Boolean).pop() ?? '';
  if (!/^[a-z]{2}$/.test(code)) return new Response('Not found', { status: 404 });

  try {
    const upstream = await fetch(`${SITE}/images/maps/${code}.svg`);
    if (!upstream.ok) return new Response('Not found', { status: upstream.status === 404 ? 404 : 502 });
    return new Response(await upstream.text(), {
      headers: {
        'Content-Type': 'image/svg+xml',
        'Cache-Control': 'public, max-age=86400',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return new Response('Upstream unavailable', { status: 502 });
  }
}
