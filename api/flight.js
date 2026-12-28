import { flight, reply } from './_world.js';

export async function GET(request) {
  return reply(await flight(new URL(request.url).searchParams));
}
