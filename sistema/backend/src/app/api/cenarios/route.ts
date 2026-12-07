import { optionsResponse } from '../../../lib/api';
import { appServer } from '@/AppServer';

const controller = appServer.cenarios;

export function GET(): Promise<Response> {
  return controller.listar();
}

export async function POST(request: Request): Promise<Response> {
  return controller.criar(request);
}

export function OPTIONS(): Response {
  return optionsResponse();
}
