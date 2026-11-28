import { Request, Response, NextFunction } from 'express';
import { CatalogoService } from '../services/CatalogoService';

export class CatalogoController {
    private service: CatalogoService;

    constructor() {
        this.service = new CatalogoService();
    }

    public listarCulturas = async (
        _req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const culturas = await this.service.listarCulturas();
            res.status(200).json(culturas);
        } catch (error) {
            next(error);
        }
    };

    public listarPragasDaCultura = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const id = String(req.params.id || '');
            const pragas = await this.service.listarPragasDaCultura(id);
            res.status(200).json(pragas);
        } catch (error) {
            next(error);
        }
    };

    public listarAreasUnirv = async (
        _req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            res.status(200).json(await this.service.listarAreasUnirv());
        } catch (error) {
            next(error);
        }
    };
}
