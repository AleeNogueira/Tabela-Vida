import { apiResponse, optionsResponse } from '../../../../lib/api';
import { getActuarialService } from '../../../../lib/services';

type RouteContext = { params: Promise<{ tableName: string }> };

export async function GET(_request: Request, { params }: RouteContext): Promise<Response> {
  const { tableName } = await params;
  return apiResponse(async () => ({ status: 'success', data: await getActuarialService().getTable(tableName) }));
}

export function OPTIONS(): Response {
  return optionsResponse();
}
