import { ApiError } from './ApiError';

export class ErrorHandlerMiddleware {
    public async execute<T>(action: () => Promise<T>, status = 200): Promise<Response> {
        try {
            return this.json(await action(), status);
        } catch (error: unknown) {
            const statusCode = error instanceof ApiError ? error.statusCode : 500;
            const message = error instanceof ApiError ? error.message : 'Erro interno no servidor.';
            if (statusCode === 500) console.error('[Erro interno da API]', error);
            return this.json({ status: 'error', statusCode, message }, statusCode);
        }
    }

    public async executeNoContent(action: () => Promise<unknown>): Promise<Response> {
        try {
            await action();
            return this.empty();
        } catch (error: unknown) {
            const statusCode = error instanceof ApiError ? error.statusCode : 500;
            const message = error instanceof ApiError ? error.message : 'Erro interno no servidor.';
            if (statusCode === 500) console.error('[Erro interno da API]', error);
            return this.json({ status: 'error', statusCode, message }, statusCode);
        }
    }

    public json<T>(body: T, status = 200): Response {
        return Response.json(body, { status, headers: this.headers(true) });
    }

    public empty(): Response {
        return new Response(null, { status: 204, headers: this.headers(false) });
    }

    public options(): Response {
        return new Response(null, { status: 204, headers: this.headers(false) });
    }

    private headers(json: boolean): Headers {
        const headers = new Headers({
            'Access-Control-Allow-Origin': process.env.CORS_ALLOWED_ORIGIN ?? 'http://localhost:4200',
            'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        });
        if (json) headers.set('Content-Type', 'application/json; charset=utf-8');
        return headers;
    }
}
