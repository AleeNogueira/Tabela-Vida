import { Request, Response, NextFunction } from 'express';
import { ColetaService } from '../services/ColetaService';

export class ColetaController {
    private readonly service = new ColetaService();

    public obter = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try { res.status(200).json(await this.service.obter(String(req.params.id))); }
        catch (error) { next(error); }
    };

    public obterTabelaMedia = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try { res.status(200).json(await this.service.obterTabelaMedia(String(req.params.id))); }
        catch (error) { next(error); }
    };

    public obterMatrizCorrelacao = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try { res.status(200).json(await this.service.obterMatrizCorrelacao(String(req.params.id))); }
        catch (error) { next(error); }
    };

    public obterRegressaoAnova = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try { res.status(200).json(await this.service.obterRegressaoAnova(String(req.params.id))); }
        catch (error) { next(error); }
    };

    public salvar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try { res.status(200).json(await this.service.salvar(String(req.params.id), req.body)); }
        catch (error) { next(error); }
    };
}
