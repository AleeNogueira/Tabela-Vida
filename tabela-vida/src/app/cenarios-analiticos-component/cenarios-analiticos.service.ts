import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import type { CenarioAnalitico, EdicaoCenarioAnalitico } from './cenarios-analiticos.model';

@Injectable({ providedIn: 'root' })
export class CenariosAnaliticosService {
  private readonly http = inject(HttpClient);

  listar(): Observable<CenarioAnalitico[]> {
    return this.http.get<CenarioAnalitico[]>('/api/cenarios');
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
