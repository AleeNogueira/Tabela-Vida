import { optionsResponse } from '../../../lib/api';

export function GET(): Response {
  return Response.json({ status: 'online', database: 'supabase' });
}

export function OPTIONS(): Response {
  return optionsResponse();
}
