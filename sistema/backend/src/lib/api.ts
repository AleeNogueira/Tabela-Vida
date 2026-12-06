type ApiAction<T> = () => Promise<T>;

export async function apiResponse<T>(action: ApiAction<T>, status = 200): Promise<Response> {
  try {
    return Response.json(await action(), { status });
  } catch (error: unknown) {
    const apiError = error as { statusCode?: number; message?: string };
    const statusCode = apiError.statusCode ?? 500;
    const message = apiError.message ?? 'Erro interno no servidor.';
    console.error('[Error ' + statusCode + ']: ' + message);
    return Response.json({ status: 'error', statusCode, message }, { status: statusCode });
  }
}

export function apiEmptyResponse(status = 204): Response {
  return new Response(null, { status });
}

export async function apiNoContent(action: ApiAction<unknown>): Promise<Response> {
  try {
    await action();
    return apiEmptyResponse();
  } catch (error: unknown) {
    const apiError = error as { statusCode?: number; message?: string };
    const statusCode = apiError.statusCode ?? 500;
    const message = apiError.message ?? 'Erro interno no servidor.';
    console.error('[Error ' + statusCode + ']: ' + message);
    return Response.json({ status: 'error', statusCode, message }, { status: statusCode });
  }
}

export function optionsResponse(): Response {
  return new Response(null, { status: 204 });
}

export async function readJson<T>(request: Request): Promise<T> {
  try {
    return await request.json() as T;
  } catch {
    throw Object.assign(new Error('O corpo da requisição deve conter um JSON válido.'), { statusCode: 400 });
  }
}
