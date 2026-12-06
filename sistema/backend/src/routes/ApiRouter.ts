import { Router } from 'express';
import { ActuarialController } from '../controllers/ActuarialController';
import { CatalogoController } from '../controllers/CatalogoController';
import { CenarioController } from '../controllers/CenarioController';
import { ColetaController } from '../controllers/ColetaController';

export class ApiRouter {
    public router: Router;
    private actuarialController: ActuarialController;
    private catalogoController: CatalogoController;
    private cenarioController: CenarioController;
    private coletaController: ColetaController;

    constructor() {
        this.router = Router();
        this.actuarialController = new ActuarialController();
        this.catalogoController = new CatalogoController();
        this.cenarioController = new CenarioController();
        this.coletaController = new ColetaController();
        this.initializeRoutes();
    }

    private initializeRoutes(): void {
        // Healthcheck
        this.router.get('/health', (_req, res) => {
            res.status(200).json({ status: 'online', database: 'supabase' });
        });

        // Catálogo agrícola (culturas e pragas)
        this.router.get('/catalogo/culturas', this.catalogoController.listarCulturas);
        this.router.get('/catalogo/areas-unirv', this.catalogoController.listarAreasUnirv);
        this.router.get(
            '/catalogo/culturas/:id/pragas',
            this.catalogoController.listarPragasDaCultura
        );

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
