export async function requestRebuild(request, { secret, hook, production, send = fetch }) {
  const headers = { 'Cache-Control': 'no-store' };
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) return Response.json({ error: 'Unauthorized' }, { status: 401, headers });
  if (!production) return Response.json({ error: 'Rebuilds are production-only' }, { status: 403, headers });
  if (!hook) return Response.json({ error: 'Rebuild hook is not configured' }, { status: 503, headers });
  try {
    const url = new URL(hook);
    if (url.protocol !== 'https:' || url.hostname !== 'api.vercel.com' || url.port || url.username || url.password || url.hash || !/^\/v1\/integrations\/deploy\/[^/]+\/[^/]+$/.test(url.pathname)) throw new Error('Invalid hook');
    url.searchParams.set('buildCache', 'false');
    const response = await send(url, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15_000) });
    if (!response.ok) throw new Error('Hook rejected');
    const result = await response.json();
    if (typeof result.job?.id !== 'string') throw new Error('No job');
    return Response.json({ queued: true, jobId: result.job.id }, { status: 202, headers });
  } catch {
    return Response.json({ error: 'Unable to request a rebuild' }, { status: 502, headers });
  }
}
