import { apiResponse, optionsResponse } from '../../../lib/api';

export function GET(): Promise<Response> {
  return apiResponse(async () => ({ status: 'online', database: 'supabase' }));
}

export function OPTIONS(): Response {
  return optionsResponse();
}
