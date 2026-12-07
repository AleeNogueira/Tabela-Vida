import { ApiError } from '../middlewares/ApiError';
import { ErrorHandlerMiddleware } from '../middlewares/ErrorHandlerMiddleware';

type ApiAction<T> = () => Promise<T>;
const errorHandler = new ErrorHandlerMiddleware();

export function apiResponse<T>(action: ApiAction<T>, status = 200): Promise<Response> {
  return errorHandler.execute(action, status);
}

export function apiEmptyResponse(): Response {
  return errorHandler.empty();
}

export function apiNoContent(action: ApiAction<unknown>): Promise<Response> {
  return errorHandler.executeNoContent(action);
}

export function optionsResponse(): Response {
  return errorHandler.options();
}

export async function readJson<T>(request: Request): Promise<T> {
  try {
    return await request.json() as T;
  } catch {
    throw new ApiError('O corpo da requisição deve conter um JSON válido.', 400);
  }
}
