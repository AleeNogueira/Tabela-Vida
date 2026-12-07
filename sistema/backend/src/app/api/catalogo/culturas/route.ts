import { optionsResponse } from '../../../../lib/api';
import { appServer } from '@/AppServer';

const controller = appServer.catalogo;

export function GET(): Promise<Response> {
  return controller.culturas();
}

export function OPTIONS(): Response {
  return optionsResponse();
}
