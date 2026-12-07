import { optionsResponse } from '../../../../../lib/api';
import { appServer } from '@/AppServer';

const controller = appServer.cenarios;

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: RouteContext): Promise<Response> {
  const { id } = await params;
  return controller.duplicar(id);
}

export function OPTIONS(): Response {
  return optionsResponse();
}
