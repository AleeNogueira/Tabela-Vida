import { apiResponse, optionsResponse, readJson } from '../../../../lib/api';
import { getActuarialService } from '../../../../lib/services';

type AnnuityRequest = { tableName: string; age: number; interestRate: number };

export async function POST(request: Request): Promise<Response> {
  return apiResponse(async () => {
    const body = await readJson<AnnuityRequest>(request);
    return getActuarialService().computeAnnuity(String(body.tableName), Number(body.age), Number(body.interestRate));
  });
}

export function OPTIONS(): Response {
  return optionsResponse();
}
