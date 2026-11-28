"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CatalogoController = void 0;
const CatalogoService_1 = require("../services/CatalogoService");
class CatalogoController {
    service;
    constructor() {
        this.service = new CatalogoService_1.CatalogoService();
    }
    listarCulturas = async (_req, res, next) => {
        try {
            const culturas = await this.service.listarCulturas();
            res.status(200).json(culturas);
        }
        catch (error) {
            next(error);
        }
    };
    listarPragasDaCultura = async (req, res, next) => {
        try {
            const id = String(req.params.id || '');
            const pragas = await this.service.listarPragasDaCultura(id);
            res.status(200).json(pragas);
        }
        catch (error) {
            next(error);
        }
    };
    listarAreasUnirv = async (_req, res, next) => {
        try {
            res.status(200).json(await this.service.listarAreasUnirv());
        }
        catch (error) {
            next(error);
        }
    };
}
exports.CatalogoController = CatalogoController;
