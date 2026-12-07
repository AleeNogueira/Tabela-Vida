import { apiResponse, readJson } from '../lib/api';
import { getActuarialService } from '../lib/services';
import type { LifeTableRow } from '../repositories/LifeTableRepository';

interface ImportRequest {
    entries: LifeTableRow[];
}

interface AnnuityRequest {
    tableName: string;
    age: number;
    interestRate: number;
}

export class ActuarialController {
    public obterTabela(tableName: string): Promise<Response> {
        return apiResponse(async () => ({ status: 'success', data: await getActuarialService().getTable(tableName) }));
    }

    public async importar(request: Request): Promise<Response> {
        return apiResponse(async () => {
            const { entries } = await readJson<ImportRequest>(request);
            const created = await getActuarialService().createLifeTableEntries(entries);
            return { status: 'success', count: created.length, data: created };
        }, 201);
    }

    public async calcularAnuidade(request: Request): Promise<Response> {
        return apiResponse(async () => {
            const body = await readJson<AnnuityRequest>(request);
            return getActuarialService().computeAnnuity(String(body.tableName), Number(body.age), Number(body.interestRate));
        });
    }
}
