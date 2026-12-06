import { apiResponse, optionsResponse, readJson } from '../../../../../lib/api';
import { getColetaService } from '../../../../../lib/services';
import type { ColetaCenarioDto } from '../../../../../services/ColetaService';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteContext): Promise<Response> {
  const { id } = await params;
  return apiResponse(() => getColetaService().obter(id));
}

export async function PUT(request: Request, { params }: RouteContext): Promise<Response> {
  const { id } = await params;
  return apiResponse(async () => getColetaService().salvar(id, await readJson<ColetaCenarioDto>(request)));
}

export function OPTIONS(): Response {
  return optionsResponse();
}
