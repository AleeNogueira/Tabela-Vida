import { Request, Response, NextFunction } from 'express';

export class ErrorHandlerMiddleware {
    public static handle(
        err: any,
        _req: Request,
        res: Response,
        _next: NextFunction
    ): void {
        const statusCode = err.statusCode || 500;
        const message = err.message || 'Erro interno no servidor.';

        console.error(`[Error ${statusCode}]: ${message}`);

        res.status(statusCode).json({
            status: 'error',
            statusCode,
            message,
        });
    }
}