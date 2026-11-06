import type { APIRoute } from 'astro';
import { json } from '../../../lib/server/http';

export const prerender = false;
export const ALL: APIRoute = async () => {
  return json({ error: 'Not found.' }, 404);
};
