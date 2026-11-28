import { Request, Response, NextFunction } from 'express';
import { CenarioService } from '../services/CenarioService';
import { ColetaService } from '../services/ColetaService';

export class CenarioController {
    private service: CenarioService;
    private coletaService: ColetaService;

    constructor() {
        this.service = new CenarioService();
        this.coletaService = new ColetaService();
    }

    public listarCenarios = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
        try { res.status(200).json(await this.service.listarCenarios()); } catch (error) { next(error); }
    };

    public atualizarCenario = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const cenario = await this.service.atualizarCenario(String(req.params.id), req.body || {});
            if (!cenario) { res.status(404).json({ status: 'error', message: 'Cenário não encontrado.' }); return; }
            res.status(200).json(cenario);
        } catch (error) { next(error); }
    };

    public duplicarCenario = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const cenario = await this.service.duplicarCenario(String(req.params.id));
            if (!cenario) { res.status(404).json({ status: 'error', message: 'Cenário não encontrado.' }); return; }
            res.status(201).json(cenario);
        } catch (error) { next(error); }
    };

    public excluirCenario = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            if (!(await this.service.excluirCenario(String(req.params.id)))) { res.status(404).json({ status: 'error', message: 'Cenário não encontrado.' }); return; }
            res.status(204).send();
        } catch (error) { next(error); }
    };

    public ativarCenario = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const cenario = await this.service.ativarCenario(String(req.params.id));
            if (!cenario) { res.status(404).json({ status: 'error', message: 'Cenário não encontrado.' }); return; }
            res.status(200).json(cenario);
        } catch (error) { next(error); }
    };

    public criarCenario = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const cenario = await this.service.criarCenario(req.body || {});
            res.status(201).json(cenario);
        } catch (error) {
            next(error);
        }
    };

    public moverRegiaoTalhao = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const coleta = await this.coletaService.moverRegiaoTalhao(
                String(req.params.id),
                Number(req.params.talhaoNumero),
                Number(req.body?.latitude),
                Number(req.body?.longitude),
            );
            res.status(200).json(coleta);
        } catch (error) {
            next(error);
        }
    };
}
