import { optionsResponse } from '../../../../../../../lib/api';
import { appServer } from '@/AppServer';

const controller = appServer.coletas;

type RouteContext = { params: Promise<{ id: string; talhaoNumero: string }> };

export async function POST(request: Request, { params }: RouteContext): Promise<Response> {
  const { id, talhaoNumero } = await params;
  return controller.moverTalhao(id, Number(talhaoNumero), request);
}

export function OPTIONS(): Response {
  return optionsResponse();
}
