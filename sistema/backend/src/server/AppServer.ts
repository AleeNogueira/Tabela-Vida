import express, { Application } from 'express';
import cors from 'cors';
import { ApiRouter } from '../routes/ApiRouter';
import { ErrorHandlerMiddleware } from '../middlewares/ErrorHandlerMiddleware';
import { DatabaseConnection } from '../config/DatabaseConnection';

export class AppServer {
    private app: Application;
    private port: number;

    constructor(port: number = 3000) {
        this.app = express();
        this.port = port;
        this.configureMiddlewares();
        this.configureRoutes();
        this.configureErrorHandling();
    }

    private configureMiddlewares(): void {
        this.app.use(cors());
        this.app.use(express.json());
    }

    private configureRoutes(): void {
        const apiRouter = new ApiRouter();
        this.app.use('/api', apiRouter.router);
    }

    private configureErrorHandling(): void {
        this.app.use(ErrorHandlerMiddleware.handle);
    }

    public async start(): Promise<void> {
        try {
            await DatabaseConnection.getInstance().testConnection();
            this.app.listen(this.port, () => {
                console.log(`🚀 Servidor rodando em http://localhost:${this.port}/api`);
            });
        } catch (error) {
            console.error('❌ Falha crítica ao iniciar o servidor:', error);
            process.exit(1);
        }
    }
}