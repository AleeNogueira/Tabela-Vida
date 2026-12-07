import { optionsResponse } from '../../../../lib/api';
import { appServer } from '@/AppServer';

const controller = appServer.atuarial;

type RouteContext = { params: Promise<{ tableName: string }> };

export async function GET(_request: Request, { params }: RouteContext): Promise<Response> {
  const { tableName } = await params;
  return controller.obterTabela(tableName);
}

export function OPTIONS(): Response {
  return optionsResponse();
}
