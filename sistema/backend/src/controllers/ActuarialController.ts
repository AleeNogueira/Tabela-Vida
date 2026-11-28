import { Request, Response, NextFunction } from 'express';
import { ActuarialService } from '../services/ActuarialService';

export class ActuarialController {
    private service: ActuarialService;

    constructor() {
        this.service = new ActuarialService();
    }

    public getTable = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const { tableName } = req.params;
            const data = await this.service.getTable(tableName);
            res.status(200).json({ status: 'success', data });
        } catch (error) {
            next(error);
        }
    };

    public importTable = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const { entries } = req.body;
            const created = await this.service.createLifeTableEntries(entries);
            res.status(201).json({ status: 'success', count: created.length, data: created });
        } catch (error) {
            next(error);
        }
    };

    public calculateAnnuity = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const { tableName, age, interestRate } = req.body;
            const result = await this.service.computeAnnuity(
                String(tableName),
                Number(age),
                Number(interestRate)
            );
            res.status(200).json({ status: 'success', data: result });
        } catch (error) {
            next(error);
        }
    };
}