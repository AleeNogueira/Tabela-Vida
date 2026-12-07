import { Component, computed, input } from '@angular/core';
import type { ColetaCenario } from '../coleta-dados-component/coleta-dados.model';
import { computeMeanLifeTable } from './life-table.math';

@Component({
  standalone: true,
  imports: [],
  selector: 'app-tabela-media-component',
  templateUrl: './tabela-media-component.html',
  styleUrl: './tabela-media-component.scss',
})
export class TabelaMediaComponent {
  readonly coleta = input.required<ColetaCenario>();
  protected readonly resultado = computed(() => computeMeanLifeTable(this.coleta()));
  protected readonly maiorKFases = computed(() => this.fasesComMaior('kx'));
  protected readonly maiorMiFases = computed(() => this.fasesComMaior('mi'));

  protected formatar(valor: number | null, casas = 2): string {
    return valor === null || !Number.isFinite(valor)
      ? '—'
      : valor.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
  }

  protected fasesComMaior(indicador: 'kx' | 'mi'): string {
    const linhas = this.resultado().linhas.slice(0, -1);
    const valores = linhas.map((linha) => linha[indicador]).filter((valor): valor is number => valor !== null);
    if (!valores.length) return '—';
    const maior = Math.max(...valores);
    return linhas
      .filter((linha) => linha[indicador] === maior)
      .map((linha) => linha.fase)
      .join(', ');
  }
}
