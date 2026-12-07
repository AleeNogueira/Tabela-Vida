import { ActuarialController } from './controllers/ActuarialController';
import { CatalogoController } from './controllers/CatalogoController';
import { CenarioController } from './controllers/CenarioController';
import { ColetaController } from './controllers/ColetaController';

/** Application composition root; Next.js App Router owns the HTTP server lifecycle. */
export class AppServer {
    public readonly atuarial = new ActuarialController();
    public readonly catalogo = new CatalogoController();
    public readonly cenarios = new CenarioController();
    public readonly coletas = new ColetaController();
}

export const appServer = new AppServer();
