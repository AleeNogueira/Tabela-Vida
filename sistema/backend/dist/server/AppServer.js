"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppServer = void 0;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const ApiRouter_1 = require("../routes/ApiRouter");
const ErrorHandlerMiddleware_1 = require("../middlewares/ErrorHandlerMiddleware");
const DatabaseConnection_1 = require("../config/DatabaseConnection");
class AppServer {
    app;
    port;
    constructor(port = 3000) {
        this.app = (0, express_1.default)();
        this.port = port;
        this.configureMiddlewares();
        this.configureRoutes();
        this.configureErrorHandling();
    }
    configureMiddlewares() {
        this.app.use((0, cors_1.default)());
        this.app.use(express_1.default.json());
    }
    configureRoutes() {
        const apiRouter = new ApiRouter_1.ApiRouter();
        this.app.use('/api', apiRouter.router);
    }
    configureErrorHandling() {
        this.app.use(ErrorHandlerMiddleware_1.ErrorHandlerMiddleware.handle);
    }
    async start() {
        try {
            await DatabaseConnection_1.DatabaseConnection.getInstance().testConnection();
            this.app.listen(this.port, () => {
                console.log(`🚀 Servidor rodando em http://localhost:${this.port}/api`);
            });
        }
        catch (error) {
            console.error('❌ Falha crítica ao iniciar o servidor:', error);
            process.exit(1);
        }
    }
}
exports.AppServer = AppServer;
