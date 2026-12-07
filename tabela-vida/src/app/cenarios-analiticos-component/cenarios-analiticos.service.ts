import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import type { CenarioAnalitico, EdicaoCenarioAnalitico } from './cenarios-analiticos.model';
import type { ConfiguracaoCenarioAnalitico } from '../catalogo-culturas.service';
import type { ColetaCenario } from '../coleta-dados-component/coleta-dados.model';
import type { CompleteAnalysisResponse, CorrelationMatrix, LinearRegressionAnova, MeanLifeTableResponse } from '../tabela-vida-component/life-table.math';

@Injectable({ providedIn: 'root' })
export class CenariosAnaliticosService {
  private readonly http = inject(HttpClient);

  listar(): Observable<CenarioAnalitico[]> {
    return this.http.get<CenarioAnalitico[]>('/api/cenarios');
  }

  criar(configuracao: ConfiguracaoCenarioAnalitico): Observable<CenarioAnalitico> {
    return this.http.post<CenarioAnalitico>('/api/cenarios', {
      ...configuracao,
      culturaId: configuracao.cultura.id,
      pragaId: configuracao.praga.id,
    });
  }

  ativar(id: string): Observable<CenarioAnalitico> {
    return this.http.post<CenarioAnalitico>(`${this.urlCenario(id)}/ativar`, {});
  }

  obterColeta(id: string): Observable<ColetaCenario> {
    return this.http.get<ColetaCenario>(`${this.urlCenario(id)}/coleta`);
  }

  obterTabelaMedia(id: string): Observable<MeanLifeTableResponse> {
    return this.http.get<MeanLifeTableResponse>(`${this.urlCenario(id)}/coleta/tabela-media`);
  }

  obterMatrizCorrelacao(id: string): Observable<CorrelationMatrix> {
    return this.http.get<CorrelationMatrix>(this.urlCenario(id) + '/coleta/correlacao');
  }

  obterRegressaoAnova(id: string): Observable<LinearRegressionAnova> {
    return this.http.get<LinearRegressionAnova>(this.urlCenario(id) + '/coleta/regressao');
  }

  obterAnaliseCompleta(id: string): Observable<CompleteAnalysisResponse> {
    return this.http.get<CompleteAnalysisResponse>(this.urlCenario(id) + '/coleta/analise-completa');
  }

  salvarColeta(id: string, coleta: ColetaCenario): Observable<ColetaCenario> {
    return this.http.put<ColetaCenario>(`${this.urlCenario(id)}/coleta`, coleta);
  }

  moverTalhao(id: string, talhaoNumero: number, latitude: number, longitude: number): Observable<ColetaCenario> {
    const numero = encodeURIComponent(talhaoNumero);
    return this.http.post<ColetaCenario>(`${this.urlCenario(id)}/talhoes/${numero}/mover-regiao`, { latitude, longitude });
  }

  atualizar(id: string, edicao: EdicaoCenarioAnalitico): Observable<CenarioAnalitico | null> {
    return this.http.put<CenarioAnalitico | null>(this.urlCenario(id), edicao);
  }

  duplicar(id: string): Observable<CenarioAnalitico> {
    return this.http.post<CenarioAnalitico>(`${this.urlCenario(id)}/duplicar`, {});
  }

  excluir(id: string): Observable<void> {
    return this.http.delete<void>(this.urlCenario(id));
  }

  private urlCenario(id: string): string {
    return `/api/cenarios/${encodeURIComponent(id)}`;
  }
}
