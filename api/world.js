import { world, reply } from './_world.js';

export async function GET(request) {
  return reply(await world(new URL(request.url).searchParams));
}
