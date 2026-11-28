"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ActuarialController = void 0;
const ActuarialService_1 = require("../services/ActuarialService");
class ActuarialController {
    service;
    constructor() {
        this.service = new ActuarialService_1.ActuarialService();
    }
    getTable = async (req, res, next) => {
        try {
            const { tableName } = req.params;
            const data = await this.service.getTable(tableName);
            res.status(200).json({ status: 'success', data });
        }
        catch (error) {
            next(error);
        }
    };
    importTable = async (req, res, next) => {
        try {
            const { entries } = req.body;
            const created = await this.service.createLifeTableEntries(entries);
            res.status(201).json({ status: 'success', count: created.length, data: created });
        }
        catch (error) {
            next(error);
        }
    };
    calculateAnnuity = async (req, res, next) => {
        try {
            const { tableName, age, interestRate } = req.body;
            const result = await this.service.computeAnnuity(String(tableName), Number(age), Number(interestRate));
            res.status(200).json({ status: 'success', data: result });
        }
        catch (error) {
            next(error);
        }
    };
}
exports.ActuarialController = ActuarialController;
