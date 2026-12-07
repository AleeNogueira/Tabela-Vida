import { optionsResponse } from '../../../../../lib/api';
import { appServer } from '@/AppServer';

const controller = appServer.coletas;

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteContext): Promise<Response> {
  const { id } = await params;
  return controller.obter(id);
}

export async function PUT(request: Request, { params }: RouteContext): Promise<Response> {
  const { id } = await params;
  return controller.salvar(id, request);
}

export function OPTIONS(): Response {
  return optionsResponse();
}
