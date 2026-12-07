import { optionsResponse } from '../../../../lib/api';
import { appServer } from '@/AppServer';

type RouteContext = { params: Promise<{ id: string }> };
const controller = appServer.cenarios;

export async function PUT(request: Request, { params }: RouteContext): Promise<Response> {
  const { id } = await params;
  return controller.atualizar(id, request);
}

export async function DELETE(_request: Request, { params }: RouteContext): Promise<Response> {
  const { id } = await params;
  return controller.excluir(id);
}

export function OPTIONS(): Response {
  return optionsResponse();
}
