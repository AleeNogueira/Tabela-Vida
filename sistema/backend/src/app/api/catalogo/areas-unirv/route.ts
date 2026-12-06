import { apiResponse, optionsResponse } from '../../../../lib/api';
import { getCatalogoService } from '../../../../lib/services';

export function GET(): Promise<Response> {
  return apiResponse(() => getCatalogoService().listarAreasUnirv());
}

export function OPTIONS(): Response {
  return optionsResponse();
}
