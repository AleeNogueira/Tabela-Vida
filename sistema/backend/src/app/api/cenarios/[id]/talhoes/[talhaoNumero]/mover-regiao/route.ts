import { apiResponse, optionsResponse, readJson } from '../../../../../../../lib/api';
import { getColetaService } from '../../../../../../../lib/services';

type RouteContext = { params: Promise<{ id: string; talhaoNumero: string }> };
type MoveRequest = { latitude: number; longitude: number };

export async function POST(request: Request, { params }: RouteContext): Promise<Response> {
  const { id, talhaoNumero } = await params;
  return apiResponse(async () => {
    const body = await readJson<MoveRequest>(request);
    return getColetaService().moverRegiaoTalhao(id, Number(talhaoNumero), Number(body.latitude), Number(body.longitude));
  });
}

export function OPTIONS(): Response {
  return optionsResponse();
}
