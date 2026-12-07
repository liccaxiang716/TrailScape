import assets from '../.platform-build/assets';
import { handleApi } from '../server/api';
import { handlePagesConnect } from '../server/pagesAccount';
import { PAGES_ORIGIN } from '../src/siteLocation';

type Asset = { data:string; type:string; immutable:boolean; raw?:boolean };
const files = assets as Record<string, Asset>;
const decoded = new Map<string, Uint8Array>();
function storedBytes(path:string, asset:Asset) {
  let bytes = decoded.get(path);
  if (!bytes) {
    bytes = Uint8Array.from(atob(asset.data), c => c.charCodeAt(0));
    decoded.set(path, bytes);
  }
  return bytes;
}
function mediaResponse(request:Request, headers:Headers, bytes:Uint8Array) {
  const length = bytes.byteLength;
  headers.set('Accept-Ranges', 'bytes');
  let start = 0, end = length - 1;
  const range = request.method === 'GET' && request.headers.get('range');
  const single = range && /^bytes=(\d*)-(\d*)$/i.exec(range.trim());
  if (single && (single[1] || single[2])) {
    start = single[1] ? Number(single[1]) : Math.max(0, length - Number(single[2]));
    end = single[1] && single[2] ? Math.min(Number(single[2]), length - 1) : length - 1;
    if (start > end || start >= length) {
      headers.set('Content-Range', 'bytes */' + length);
      return new Response(null, {status:416, headers});
    }
    headers.set('Content-Range', 'bytes ' + start + '-' + end + '/' + length);
  }
  headers.set('Content-Length', String(end - start + 1));
  return new Response(request.method === 'HEAD' ? null : new Blob([bytes.subarray(start, end + 1)]), {
    status:headers.has('Content-Range') ? 206 : 200, headers,
  });
}

export default {
  async fetch(request:Request, env:Parameters<typeof handleApi>[1]):Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/pages-account/connect') return handlePagesConnect(request, env);
    if (url.pathname.startsWith('/api/')) return handleApi(request, env);
    // Sites serves ordinary static paths at its edge. This asset-only prefix
    // lets the GitHub document load the release with explicit CORS headers.
    const pagesAsset = url.pathname.startsWith('/pages-static/');
    if (pagesAsset && request.method === 'OPTIONS') {
      if (request.headers.get('origin') !== PAGES_ORIGIN) return new Response(null, {status: 403});
      return new Response(null, {status: 204, headers: {
        'Access-Control-Allow-Origin': PAGES_ORIGIN, 'Access-Control-Allow-Methods': 'GET, HEAD',
        'Access-Control-Allow-Headers': 'Range', 'Access-Control-Max-Age': '600',
      }});
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', {status:405, headers:{Allow:'GET, HEAD'}});
    let path = pagesAsset ? url.pathname.slice('/pages-static'.length) : url.pathname;
    let asset = files[path];
    if (!asset && !pagesAsset && request.headers.get('accept')?.includes('text/html') && !path.startsWith('/assets/') && !path.startsWith('/encounters/')) {
      path = '/index.html';
      asset = files[path];
    }
    if (!asset) return new Response('Not found', {status:404});
    const headers = new Headers({
      'Content-Type':asset.type,
      'Cache-Control':asset.immutable ? 'public, max-age=31536000, immutable' : 'no-cache',
      'X-Content-Type-Options':'nosniff',
      'Referrer-Policy':'strict-origin-when-cross-origin',
      'Permissions-Policy':'geolocation=(self), camera=(), microphone=()',
      'Vary':'Accept-Encoding',
    });
    if (pagesAsset) {
      headers.set('Access-Control-Allow-Origin', PAGES_ORIGIN);
      headers.set('Access-Control-Expose-Headers', 'Content-Range, Accept-Ranges');
      if (path.endsWith('.gpx')) headers.set('Content-Disposition', 'attachment');
    }
    const bytes = storedBytes(path, asset);
    if (asset.raw) return mediaResponse(request, headers, bytes);
    if (pagesAsset) {
      // The hosting edge negotiates its own wire compression. Give it the
      // decoded bytes so browsers receive one layer of content encoding.
      const body = request.method === 'HEAD' ? null : new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      return new Response(body, {headers});
    }
    const acceptsGzip = /(?:^|,)\s*gzip(?:\s*;\s*q=(?!0(?:\.0*)?(?:\s*,|\s*$))[\d.]+)?\s*(?:,|$)/i.test(request.headers.get('accept-encoding') || '');
    if (acceptsGzip) headers.set('Content-Encoding','gzip');
    if (request.method === 'HEAD') return new Response(null,{headers});
    const body = new Blob([bytes]).stream();
    return new Response(acceptsGzip ? body : body.pipeThrough(new DecompressionStream('gzip')), {headers});
  },
};
