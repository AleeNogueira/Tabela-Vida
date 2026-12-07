import { DecimalPipe } from '@angular/common';
import { Component, computed, input, signal } from '@angular/core';
import type { ColetaCenario } from '../coleta-dados-component/coleta-dados.model';
import {
  calcularTabelaVida,
  type ConvencaoMortalidadeReal,
} from './tabela-vida.model';

@Component({
  standalone: true,
  imports: [DecimalPipe],
  selector: 'app-tabela-vida-component',
  templateUrl: './tabela-vida-component.html',
  styleUrl: './tabela-vida-component.scss',
})
export class TabelaVidaComponent {
  readonly coleta = input.required<ColetaCenario>();
  protected readonly talhaoSelecionado = signal<number | null>(null);
  protected readonly convencao = signal<ConvencaoMortalidadeReal>('ecologica');
  protected readonly talhaoAtual = computed(() => {
    const coleta = this.coleta();
    const numero = this.talhaoSelecionado() ?? coleta.talhoes[0]?.numero;
    return coleta.talhoes.find((talhao) => talhao.numero === numero) ?? coleta.talhoes[0] ?? null;
  });

  protected readonly tabela = computed(() => {
    const talhao = this.talhaoAtual();
    return talhao ? calcularTabelaVida(this.coleta(), talhao, this.convencao()) : null;
  });

  protected selecionarTalhao(numero: number): void {
    this.talhaoSelecionado.set(numero);
  }

  protected definirConvencao(event: Event): void {
    if (!(event.target instanceof HTMLSelectElement)) return;
    const valor = event.target.value;
    if (valor === 'ecologica' || valor === 'planilha') this.convencao.set(valor);
  }

  protected larguraBarra(valor: number | null): number {
    return valor === null || !Number.isFinite(valor) ? 0 : Math.max(0, Math.min(100, valor));
  }

  protected formatar(valor: number | null, casas = 2): string {
    return valor === null || !Number.isFinite(valor)
      ? '—'
      : valor.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
  }

  protected get temMaiorK(): boolean {
    const linhas = this.tabela()?.linhas.slice(0, -1) ?? [];
    const maior = Math.max(...linhas.map((linha) => linha.kx ?? Number.NEGATIVE_INFINITY));
    return Number.isFinite(maior) && maior > 0;
  }

  protected ehMaiorK(kx: number | null): boolean {
    if (kx === null || kx <= 0 || !this.temMaiorK) return false;
    const valores = this.tabela()?.linhas.slice(0, -1).map((linha) => linha.kx) ?? [];
    const maior = Math.max(...valores.map((valor) => valor ?? Number.NEGATIVE_INFINITY));
    return kx === maior;
  }
}
