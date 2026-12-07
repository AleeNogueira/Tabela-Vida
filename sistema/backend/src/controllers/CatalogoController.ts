import { apiResponse } from '../lib/api';
import { getCatalogoService } from '../lib/services';

export class CatalogoController {
    public culturas(): Promise<Response> {
        return apiResponse(() => getCatalogoService().listarCulturas());
    }

    public pragas(culturaId: string): Promise<Response> {
        return apiResponse(() => getCatalogoService().listarPragasDaCultura(culturaId));
    }

    public areasExperimentais(): Promise<Response> {
        return apiResponse(() => getCatalogoService().listarAreasUnirv());
    }
}
