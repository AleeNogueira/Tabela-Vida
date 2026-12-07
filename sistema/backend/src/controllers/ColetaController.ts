import { apiResponse, readJson } from '../lib/api';
import { getColetaService } from '../lib/services';
import type { ColetaCenarioDto } from '../services/ColetaService';

interface CoordenadasTalhao {
    latitude: number;
    longitude: number;
}

export class ColetaController {
    public obter(id: string): Promise<Response> {
        return apiResponse(() => getColetaService().obter(id));
    }

    public async salvar(id: string, request: Request): Promise<Response> {
        return apiResponse(async () => getColetaService().salvar(id, await readJson<ColetaCenarioDto>(request)));
    }

    public analiseCompleta(id: string): Promise<Response> {
        return apiResponse(() => getColetaService().obterAnaliseCompleta(id));
    }

    public correlacao(id: string): Promise<Response> {
        return apiResponse(() => getColetaService().obterMatrizCorrelacao(id));
    }

    public regressao(id: string): Promise<Response> {
        return apiResponse(() => getColetaService().obterRegressaoAnova(id));
    }

    public tabelaMedia(id: string): Promise<Response> {
        return apiResponse(() => getColetaService().obterTabelaMedia(id));
    }

    public async moverTalhao(id: string, numero: number, request: Request): Promise<Response> {
        return apiResponse(async () => {
            const body = await readJson<CoordenadasTalhao>(request);
            return getColetaService().moverRegiaoTalhao(id, numero, Number(body.latitude), Number(body.longitude));
        });
    }
}
