import { LifeTableRepository, LifeTableRow } from '../repositories/LifeTableRepository';
import { LifeTableMathEngine } from '../domain/LifeTableMathEngine';

export class ActuarialService {
    private repository: LifeTableRepository;
    private mathEngine: LifeTableMathEngine;

    constructor() {
        this.repository = new LifeTableRepository();
        this.mathEngine = new LifeTableMathEngine();
    }

    public async getTable(tableName: string): Promise<LifeTableRow[]> {
        const rows = await this.repository.findAllFromTable(tableName);
        if (rows.length === 0) {
            const error: any = new Error(`Tábua biométrica '${tableName}' não encontrada.`);
            error.statusCode = 404;
            throw error;
        }
        return rows;
    }

    public async getLifeTable(tableName: string): Promise<LifeTableRow[]> {
        const rows = await this.repository.findAllFromTable(tableName);
        if (rows.length === 0) {
            const error: any = new Error(`Tábua biométrica '${tableName}' não encontrada.`);
            error.statusCode = 404;
            throw error;
        }
        return rows;
    }

    public async createLifeTableEntries(rows: LifeTableRow[]): Promise<LifeTableRow[]> {
        if (!rows || rows.length === 0) {
            const error: any = new Error('Nenhum dado fornecido para importação.');
            error.statusCode = 400;
            throw error;
        }
        return await this.repository.insertBulk(rows);
    }

    public async computeAnnuity(tableName: string, age: number, interestRate: number) {
        const rows = await this.getLifeTable(tableName);
        const annuityFactor = this.mathEngine.calculateWholeLifeAnnuity(rows, age, interestRate);

        return {
            tableName,
            age,
            interestRate,
            annuityFactor,
        };
    }
}