"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ColetaController = void 0;
const ColetaService_1 = require("../services/ColetaService");
class ColetaController {
    service = new ColetaService_1.ColetaService();
    obter = async (req, res, next) => {
        try {
            res.status(200).json(await this.service.obter(String(req.params.id)));
        }
        catch (error) {
            next(error);
        }
    };
    obterTabelaMedia = async (req, res, next) => {
        try {
            res.status(200).json(await this.service.obterTabelaMedia(String(req.params.id)));
        }
        catch (error) {
            next(error);
        }
    };
    obterMatrizCorrelacao = async (req, res, next) => {
        try {
            res.status(200).json(await this.service.obterMatrizCorrelacao(String(req.params.id)));
        }
        catch (error) {
            next(error);
        }
    };
    obterRegressaoAnova = async (req, res, next) => {
        try {
            res.status(200).json(await this.service.obterRegressaoAnova(String(req.params.id)));
        }
        catch (error) {
            next(error);
        }
    };
    salvar = async (req, res, next) => {
        try {
            res.status(200).json(await this.service.salvar(String(req.params.id), req.body));
        }
        catch (error) {
            next(error);
        }
    };
}
exports.ColetaController = ColetaController;
