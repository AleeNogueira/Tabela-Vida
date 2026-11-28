import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export interface CulturaAgricola {
  id: number | string;
  nomeComum: string;
  nomeCientifico: string;
  familiaBotanica: string;
  descricaoAgronomica: string;
  quantidadePragas: number;
  imagemUrl: string | null;
}

export type NivelImportancia = 'PRINCIPAL_CHAVE' | 'SECUNDARIA';

export interface PragaAgricola {
  id: number | string;
  nomeVulgar: string;
  nomeCientifico: string;
  ordemTaxonomica: string;
  familiaTaxonomica: string;
  descricaoDanoEconomico: string;
  nivelImportancia: NivelImportancia;
  fasesCicloVida: string[];
  imagemUrl: string | null;
}

export interface AreaUniRV {
  id: string;
  nomeEstacao: string;
  localizacao: string;
  latitude: number;
  longitude: number;
  hectares: number | null;
}

export interface CenarioSelecionado {
  cultura: CulturaAgricola;
  praga: PragaAgricola;
}

export type ModoInicioCenario = 'experimental' | 'planilha_zerada';

export interface ConfiguracaoCenarioAnalitico extends CenarioSelecionado {
  nomeCenario: string;
  criadoPor: string;
  quantidadeTalhoes: number;
  amostrasPorTalhao: number;
  quantidadeFases: number;
  totalPontosGeorreferenciados: number;
  totalCelulasContagem: number;
  modoInicio: ModoInicioCenario;
}

@Injectable({ providedIn: 'root' })
export class CatalogoCulturasService {
  private readonly http = inject(HttpClient);

  listarCulturas(): Observable<CulturaAgricola[]> {
    return this.http.get<CulturaAgricola[]>('/api/catalogo/culturas');
  }

  listarPragasDaCultura(idCultura: number | string): Observable<PragaAgricola[]> {
    const id = encodeURIComponent(idCultura);
    return this.http.get<PragaAgricola[]>(`/api/catalogo/culturas/${id}/pragas`);
  }

  listarAreasUnirv(): Observable<AreaUniRV[]> {
    return this.http.get<AreaUniRV[]>('/api/catalogo/areas-unirv');
  }
}
