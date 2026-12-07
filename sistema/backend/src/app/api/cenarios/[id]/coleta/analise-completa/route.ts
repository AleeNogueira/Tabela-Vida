import { optionsResponse } from '../../../../../../lib/api';
import { appServer } from '@/AppServer';

const controller = appServer.coletas;

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteContext): Promise<Response> {
  const { id } = await params;
  return controller.analiseCompleta(id);
}

export function OPTIONS(): Response {
  return optionsResponse();
}
