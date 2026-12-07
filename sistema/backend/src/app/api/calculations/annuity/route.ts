import { optionsResponse } from '../../../../lib/api';
import { appServer } from '@/AppServer';

const controller = appServer.atuarial;

export async function POST(request: Request): Promise<Response> {
  return controller.calcularAnuidade(request);
}

export function OPTIONS(): Response {
  return optionsResponse();
}
