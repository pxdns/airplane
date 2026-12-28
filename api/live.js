import { live } from './_live.js';

// Vercel function. The shared cache means many visitors cost the volunteer networks one request.
export async function GET(request) {
  const { status, body } = await live(new URL(request.url).searchParams);
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': status === 200 ? 'public, s-maxage=15, stale-while-revalidate=30' : 'no-store' } });
}
