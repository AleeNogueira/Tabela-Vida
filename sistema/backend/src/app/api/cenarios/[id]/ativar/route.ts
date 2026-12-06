import { apiResponse, optionsResponse } from '../../../../../lib/api';
import { getCenarioService } from '../../../../../lib/services';

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: RouteContext): Promise<Response> {
  const { id } = await params;
  return apiResponse(async () => {
    const cenario = await getCenarioService().ativarCenario(id);
    if (!cenario) throw Object.assign(new Error('Cenário não encontrado.'), { statusCode: 404 });
    return cenario;
  });
}

export function OPTIONS(): Response {
  return optionsResponse();
}
