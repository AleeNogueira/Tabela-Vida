"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CenarioController = void 0;
const CenarioService_1 = require("../services/CenarioService");
const ColetaService_1 = require("../services/ColetaService");
class CenarioController {
    service;
    coletaService;
    constructor() {
        this.service = new CenarioService_1.CenarioService();
        this.coletaService = new ColetaService_1.ColetaService();
    }
    listarCenarios = async (_req, res, next) => {
        try {
            res.status(200).json(await this.service.listarCenarios());
        }
        catch (error) {
            next(error);
        }
    };
    atualizarCenario = async (req, res, next) => {
        try {
            const cenario = await this.service.atualizarCenario(String(req.params.id), req.body || {});
            if (!cenario) {
                res.status(404).json({ status: 'error', message: 'Cenário não encontrado.' });
                return;
            }
            res.status(200).json(cenario);
        }
        catch (error) {
            next(error);
        }
    };
    duplicarCenario = async (req, res, next) => {
        try {
            const cenario = await this.service.duplicarCenario(String(req.params.id));
            if (!cenario) {
                res.status(404).json({ status: 'error', message: 'Cenário não encontrado.' });
                return;
            }
            res.status(201).json(cenario);
        }
        catch (error) {
            next(error);
        }
    };
    excluirCenario = async (req, res, next) => {
        try {
            if (!(await this.service.excluirCenario(String(req.params.id)))) {
                res.status(404).json({ status: 'error', message: 'Cenário não encontrado.' });
                return;
            }
            res.status(204).send();
        }
        catch (error) {
            next(error);
        }
    };
    ativarCenario = async (req, res, next) => {
        try {
            const cenario = await this.service.ativarCenario(String(req.params.id));
            if (!cenario) {
                res.status(404).json({ status: 'error', message: 'Cenário não encontrado.' });
                return;
            }
            res.status(200).json(cenario);
        }
        catch (error) {
            next(error);
        }
    };
    criarCenario = async (req, res, next) => {
        try {
            const cenario = await this.service.criarCenario(req.body || {});
            res.status(201).json(cenario);
        }
        catch (error) {
            next(error);
        }
    };
    moverRegiaoTalhao = async (req, res, next) => {
        try {
            const coleta = await this.coletaService.moverRegiaoTalhao(String(req.params.id), Number(req.params.talhaoNumero), Number(req.body?.latitude), Number(req.body?.longitude));
            res.status(200).json(coleta);
        }
        catch (error) {
            next(error);
        }
    };
}
exports.CenarioController = CenarioController;
