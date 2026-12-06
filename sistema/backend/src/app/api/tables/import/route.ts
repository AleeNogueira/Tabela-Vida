import { apiResponse, optionsResponse, readJson } from '../../../../lib/api';
import { getActuarialService } from '../../../../lib/services';
import type { LifeTableRow } from '../../../../repositories/LifeTableRepository';

type ImportRequest = { entries: LifeTableRow[] };

export async function POST(request: Request): Promise<Response> {
  return apiResponse(async () => {
    const { entries } = await readJson<ImportRequest>(request);
    const created = await getActuarialService().createLifeTableEntries(entries);
    return { status: 'success', count: created.length, data: created };
  }, 201);
}

export function OPTIONS(): Response {
  return optionsResponse();
}
