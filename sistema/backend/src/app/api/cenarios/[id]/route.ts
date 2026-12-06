import { apiNoContent, apiResponse, optionsResponse, readJson } from '../../../../lib/api';
import { getCenarioService } from '../../../../lib/services';

type RouteContext = { params: Promise<{ id: string }> };
type ScenarioUpdate = { nomeCenario?: string; criadoPor?: string; criadoEm?: string; observacoes?: string };

export async function PUT(request: Request, { params }: RouteContext): Promise<Response> {
  const { id } = await params;
  return apiResponse(async () => {
    const cenario = await getCenarioService().atualizarCenario(id, await readJson<ScenarioUpdate>(request));
    if (!cenario) throw Object.assign(new Error('Cenário não encontrado.'), { statusCode: 404 });
    return cenario;
  });
}

export async function DELETE(_request: Request, { params }: RouteContext): Promise<Response> {
  const { id } = await params;
  return apiNoContent(async () => {
    if (!(await getCenarioService().excluirCenario(id))) {
      throw Object.assign(new Error('Cenário não encontrado.'), { statusCode: 404 });
    }
  });
}

export function OPTIONS(): Response {
  return optionsResponse();
}
