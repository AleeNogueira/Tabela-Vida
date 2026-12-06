import { apiResponse, optionsResponse } from '../../../../../../lib/api';
import { getCatalogoService } from '../../../../../../lib/services';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteContext): Promise<Response> {
  const { id } = await params;
  return apiResponse(() => getCatalogoService().listarPragasDaCultura(id));
}

export function OPTIONS(): Response {
  return optionsResponse();
}
