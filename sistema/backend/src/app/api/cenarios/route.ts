import { apiResponse, optionsResponse, readJson } from '../../../lib/api';
import { getCenarioService } from '../../../lib/services';
import type { CriarCenarioRequest } from '../../../services/CenarioService';

export function GET(): Promise<Response> {
  return apiResponse(() => getCenarioService().listarCenarios());
}

export async function POST(request: Request): Promise<Response> {
  return apiResponse(async () => getCenarioService().criarCenario(await readJson<CriarCenarioRequest>(request)), 201);
}

export function OPTIONS(): Response {
  return optionsResponse();
}
