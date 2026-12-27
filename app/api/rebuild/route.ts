import { requestRebuild } from '@/scripts/rebuild.mjs';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 30;

export function GET(request: Request) {
  return requestRebuild(request, { secret: process.env.CRON_SECRET, hook: process.env.VERCEL_DEPLOY_HOOK, production: process.env.VERCEL_ENV === 'production' });
}
