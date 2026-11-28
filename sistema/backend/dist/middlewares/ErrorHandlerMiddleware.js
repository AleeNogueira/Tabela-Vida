"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ErrorHandlerMiddleware = void 0;
class ErrorHandlerMiddleware {
    static handle(err, _req, res, _next) {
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
exports.ErrorHandlerMiddleware = ErrorHandlerMiddleware;
