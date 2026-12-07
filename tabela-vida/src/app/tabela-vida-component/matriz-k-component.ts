import { Component, computed, input } from '@angular/core';
import type { ColetaCenario } from '../coleta-dados-component/coleta-dados.model';
import { computeKSummaryStats } from './life-table.math';

@Component({
  standalone: true,
  selector: 'app-matriz-k-component',
  templateUrl: './matriz-k-component.html',
  styleUrl: './matriz-k-component.scss',
})
export class MatrizKComponent {
  readonly coleta = input.required<ColetaCenario>();
  protected readonly resumo = computed(() => computeKSummaryStats(this.coleta()));

  protected formatar(valor: number | null, casas = 4): string {
    return valor === null || !Number.isFinite(valor)
      ? '—'
      : valor.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
  }
}
