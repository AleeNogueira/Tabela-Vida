import { Component, computed, input, signal } from '@angular/core';
import type { ColetaCenario } from '../coleta-dados-component/coleta-dados.model';
import { computeCorrelationMatrix, linearRegressionAnova } from './life-table.math';

@Component({
  standalone: true,
  selector: 'app-correlacao-regressao-component',
  templateUrl: './correlacao-regressao-component.html',
  styleUrl: './correlacao-regressao-component.scss',
})
export class CorrelacaoRegressaoComponent {
  readonly coleta = input.required<ColetaCenario>();
  protected readonly resultado = computed(() => computeCorrelationMatrix(this.coleta()));
  protected readonly regressao = computed(() => linearRegressionAnova(this.coleta()));
  protected readonly faseSelecionada = signal<string | null>(null);
  protected readonly regressaoSelecionada = computed(() => {
    const regressoes = this.regressao().regressoes;
    return regressoes.find((item) => item.fase === this.faseSelecionada()) ?? regressoes[0] ?? null;
  });

  protected selecionarFase(fase: string): void {
    this.faseSelecionada.set(fase);
  }

  protected formatar(valor: number | null, casas = 4): string {
    return valor === null || !Number.isFinite(valor)
      ? '—'
      : valor.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
  }

  protected formatarT(valor: number | null): string {
    if (valor === Number.POSITIVE_INFINITY) return '+∞';
    if (valor === Number.NEGATIVE_INFINITY) return '−∞';
    return this.formatar(valor);
  }

  protected formatarP(valor: number | null): string {
    if (valor === null) return '—';
    if (valor === 0) return '< 0,000001';
    if (valor < 0.0001) return valor.toExponential(2).replace('.', ',');
    return valor.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
  }

  protected equacao(intercepto: number | null, inclinacao: number | null): string {
    if (intercepto === null || inclinacao === null) return 'Ŷ = —';
    const sinal = inclinacao < 0 ? ' − ' : ' + ';
    return 'Ŷ = ' + this.formatar(intercepto, 4) + sinal + this.formatar(Math.abs(inclinacao), 4) + 'X';
  }
}
