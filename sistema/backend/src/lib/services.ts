import { ActuarialService } from '../services/ActuarialService';
import { CatalogoService } from '../services/CatalogoService';
import { CenarioService } from '../services/CenarioService';
import { ColetaService } from '../services/ColetaService';

export class ServicesContainer {
  private actuarialService?: ActuarialService;
  private catalogoService?: CatalogoService;
  private cenarioService?: CenarioService;
  private coletaService?: ColetaService;

  public getActuarialService(): ActuarialService {
    return this.actuarialService ??= new ActuarialService();
  }

  public getCatalogoService(): CatalogoService {
    return this.catalogoService ??= new CatalogoService();
  }

  public getCenarioService(): CenarioService {
    return this.cenarioService ??= new CenarioService();
  }

  public getColetaService(): ColetaService {
    return this.coletaService ??= new ColetaService();
  }
}

export const servicesContainer = new ServicesContainer();

export const getActuarialService = (): ActuarialService => servicesContainer.getActuarialService();
export const getCatalogoService = (): CatalogoService => servicesContainer.getCatalogoService();
export const getCenarioService = (): CenarioService => servicesContainer.getCenarioService();
export const getColetaService = (): ColetaService => servicesContainer.getColetaService();
