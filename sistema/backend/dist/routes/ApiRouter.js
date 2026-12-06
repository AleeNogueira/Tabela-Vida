"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApiRouter = void 0;
const express_1 = require("express");
const ActuarialController_1 = require("../controllers/ActuarialController");
const CatalogoController_1 = require("../controllers/CatalogoController");
const CenarioController_1 = require("../controllers/CenarioController");
const ColetaController_1 = require("../controllers/ColetaController");
class ApiRouter {
    router;
    actuarialController;
    catalogoController;
    cenarioController;
    coletaController;
    constructor() {
        this.router = (0, express_1.Router)();
        this.actuarialController = new ActuarialController_1.ActuarialController();
        this.catalogoController = new CatalogoController_1.CatalogoController();
        this.cenarioController = new CenarioController_1.CenarioController();
        this.coletaController = new ColetaController_1.ColetaController();
        this.initializeRoutes();
    }
    initializeRoutes() {
        // Healthcheck
        this.router.get('/health', (_req, res) => {
            res.status(200).json({ status: 'online', database: 'supabase' });
        });
        // Catálogo agrícola (culturas e pragas)
        this.router.get('/catalogo/culturas', this.catalogoController.listarCulturas);
        this.router.get('/catalogo/areas-unirv', this.catalogoController.listarAreasUnirv);
        this.router.get('/catalogo/culturas/:id/pragas', this.catalogoController.listarPragasDaCultura);
        // Cenários analíticos (RF003)
        this.router.get('/cenarios', this.cenarioController.listarCenarios);
        this.router.post('/cenarios', this.cenarioController.criarCenario);
        this.router.put('/cenarios/:id', this.cenarioController.atualizarCenario);
        this.router.post('/cenarios/:id/duplicar', this.cenarioController.duplicarCenario);
        this.router.post('/cenarios/:id/ativar', this.cenarioController.ativarCenario);
        this.router.delete('/cenarios/:id', this.cenarioController.excluirCenario);
        this.router.get('/cenarios/:id/coleta', this.coletaController.obter);
        this.router.get('/cenarios/:id/coleta/tabela-media', this.coletaController.obterTabelaMedia);
        this.router.get('/cenarios/:id/coleta/correlacao', this.coletaController.obterMatrizCorrelacao);
        this.router.get('/cenarios/:id/coleta/regressao', this.coletaController.obterRegressaoAnova);
        this.router.put('/cenarios/:id/coleta', this.coletaController.salvar);
        this.router.post('/cenarios/:id/talhoes/:talhaoNumero/mover-regiao', this.cenarioController.moverRegiaoTalhao);
        // Rotas Atuariais / Tábuas Biométricas
        this.router.get('/tables/:tableName', this.actuarialController.getTable);
        this.router.post('/tables/import', this.actuarialController.importTable);
        this.router.post('/calculations/annuity', this.actuarialController.calculateAnnuity);
    }
}
exports.ApiRouter = ApiRouter;
