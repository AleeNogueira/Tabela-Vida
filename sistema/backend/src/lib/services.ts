import { ActuarialService } from '../services/ActuarialService';
import { CatalogoService } from '../services/CatalogoService';
import { CenarioService } from '../services/CenarioService';
import { ColetaService } from '../services/ColetaService';

let actuarialService: ActuarialService | undefined;
let catalogoService: CatalogoService | undefined;
let cenarioService: CenarioService | undefined;
let coletaService: ColetaService | undefined;

export function getActuarialService(): ActuarialService {
  return actuarialService ??= new ActuarialService();
}

export function getCatalogoService(): CatalogoService {
  return catalogoService ??= new CatalogoService();
}

export function getCenarioService(): CenarioService {
  return cenarioService ??= new CenarioService();
}

export function getColetaService(): ColetaService {
  return coletaService ??= new ColetaService();
}
