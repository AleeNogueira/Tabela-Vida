import { Component, computed, input, signal } from '@angular/core';
import type { ColetaCenario } from '../coleta-dados-component/coleta-dados.model';
import {
  computeCriticalityRanking,
  type CriticalityRankedStage,
  type RankingCriterion,
} from './life-table.math';

@Component({
  standalone: true,
  selector: 'app-ranking-criticidade-component',
  templateUrl: './ranking-criticidade-component.html',
  styleUrl: './ranking-criticidade-component.scss',
})
export class RankingCriticidadeComponent {
  readonly coleta = input.required<ColetaCenario>();
  protected readonly criterio = signal<RankingCriterion>('podoler-rogers');
  protected readonly resultado = computed(() => computeCriticalityRanking(this.coleta(), this.criterio()));

  protected rankedStages(): CriticalityRankedStage[] {
    return this.resultado().estagios;
  }

  protected selectCriterion(criterion: RankingCriterion): void {
    this.criterio.set(criterion);
  }

  protected rotuloCriterio(): string {
    switch (this.criterio()) {
      case 'podoler-rogers': return 'bᵢ + |r|';
      case 'mi': return 'MIₓ';
      case 'potential': return '1/Sₓ';
      case 'r2-f': return 'R² + F';
    }
  }

  protected formatar(valor: number | null, casas = 3): string {
    if (valor === null) return '—';
    if (valor === Number.POSITIVE_INFINITY) return '+∞';
    if (valor === Number.NEGATIVE_INFINITY) return '−∞';
    return Number.isFinite(valor)
      ? valor.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })
      : '—';
  }

  protected formatarPercentual(valor: number | null, casas = 1): string {
    return valor === null ? '—' : this.formatar(valor, casas) + '%';
  }

  protected formatarP(valor: number | null): string {
    if (valor === null) return '—';
    if (valor === 0) return '< 0,000001';
    if (valor < 0.0001) return valor.toExponential(2).replace('.', ',');
    return valor.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
  }

  protected justificativaPodio(stage: CriticalityRankedStage): string {
    return stage.justificativa;
  }
}
