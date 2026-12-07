import { ApiError } from '../middlewares/ApiError';
import { apiNoContent, apiResponse, readJson } from '../lib/api';
import { getCenarioService } from '../lib/services';
import type { CriarCenarioRequest } from '../services/CenarioService';

interface ScenarioUpdate {
    nomeCenario?: string;
    criadoPor?: string;
    criadoEm?: string;
    observacoes?: string;
}

export class CenarioController {
    public listar(): Promise<Response> {
        return apiResponse(() => getCenarioService().listarCenarios());
    }

    public async criar(request: Request): Promise<Response> {
        return apiResponse(async () => getCenarioService().criarCenario(await readJson<CriarCenarioRequest>(request)), 201);
    }

    public async atualizar(id: string, request: Request): Promise<Response> {
        return apiResponse(async () => {
            const cenario = await getCenarioService().atualizarCenario(id, await readJson<ScenarioUpdate>(request));
            if (!cenario) throw new ApiError('Cenário não encontrado.', 404);
            return cenario;
        });
    }

    public excluir(id: string): Promise<Response> {
        return apiNoContent(async () => {
            if (!(await getCenarioService().excluirCenario(id))) throw new ApiError('Cenário não encontrado.', 404);
        });
    }

    public async ativar(id: string): Promise<Response> {
        return apiResponse(async () => {
            const cenario = await getCenarioService().ativarCenario(id);
            if (!cenario) throw new ApiError('Cenário não encontrado.', 404);
            return cenario;
        });
    }

    public async duplicar(id: string): Promise<Response> {
        return apiResponse(async () => {
            const cenario = await getCenarioService().duplicarCenario(id);
            if (!cenario) throw new ApiError('Cenário não encontrado.', 404);
            return cenario;
        }, 201);
    }
}
