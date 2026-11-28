"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ActuarialService = void 0;
const LifeTableRepository_1 = require("../repositories/LifeTableRepository");
const LifeTableMathEngine_1 = require("../domain/LifeTableMathEngine");
class ActuarialService {
    repository;
    mathEngine;
    constructor() {
        this.repository = new LifeTableRepository_1.LifeTableRepository();
        this.mathEngine = new LifeTableMathEngine_1.LifeTableMathEngine();
    }
    async getTable(tableName) {
        const rows = await this.repository.findAllFromTable(tableName);
        if (rows.length === 0) {
            const error = new Error(`Tábua biométrica '${tableName}' não encontrada.`);
            error.statusCode = 404;
            throw error;
        }
        return rows;
    }
    async getLifeTable(tableName) {
        const rows = await this.repository.findAllFromTable(tableName);
        if (rows.length === 0) {
            const error = new Error(`Tábua biométrica '${tableName}' não encontrada.`);
            error.statusCode = 404;
            throw error;
        }
        return rows;
    }
    async createLifeTableEntries(rows) {
        if (!rows || rows.length === 0) {
            const error = new Error('Nenhum dado fornecido para importação.');
            error.statusCode = 400;
            throw error;
        }
        return await this.repository.insertBulk(rows);
    }
    async computeAnnuity(tableName, age, interestRate) {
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
exports.ActuarialService = ActuarialService;
