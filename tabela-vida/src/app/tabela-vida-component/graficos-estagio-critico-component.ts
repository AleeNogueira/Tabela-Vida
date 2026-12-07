import { Component, computed, input, signal } from '@angular/core';
import type { ColetaCenario } from '../coleta-dados-component/coleta-dados.model';
import { computeCriticalStageAnalysis, type CriticalStageMetric } from './life-table.math';

interface CriticalBar {
  fase: string;
  participacao: number;
  y: number;
  x: number;
  largura: number;
  xZero: number;
  cor: string;
}

interface SvgPoint {
  talhao: number;
  x: number;
  y: number;
  valor: number;
}

interface SvgSeries {
  fase: string;
  cor: string;
  path: string;
  pontos: SvgPoint[];
}

interface ScatterPoint {
  talhao: number;
  kTotal: number;
  kx: number;
  x: number;
  y: number;
}

interface ScatterPlot {
  fase: string;
  bi: number | null;
  participacao: number | null;
  r: number | null;
  r2: number | null;
  n: number;
  intercepto: number | null;
  inclinacao: number | null;
  equacao: string;
  critico: boolean;
  cor: string;
  pontos: ScatterPoint[];
  reta: { x1: number; y1: number; x2: number; y2: number } | null;
  xMin: string;
  xMax: string;
  yMin: string;
  yMax: string;
}

@Component({
  standalone: true,
  selector: 'app-graficos-estagio-critico-component',
  templateUrl: './graficos-estagio-critico-component.html',
  styleUrl: './graficos-estagio-critico-component.scss',
})
export class GraficosEstagioCriticoComponent {
  readonly coleta = input.required<ColetaCenario>();
  protected readonly analise = computed(() => computeCriticalStageAnalysis(this.coleta()));
  protected readonly faseFocada = signal<string | null>(null);
  protected readonly fasesVisiveis = signal<Set<string> | null>(null);
  protected readonly larguraGrafico = 800;
  protected readonly alturaGrafico = 300;
  protected readonly cores = ['#586b49', '#bd8a43', '#6e8291', '#a96754', '#8b7294', '#4c8b83', '#9b9851', '#776d62'];

  protected criticalStages(): CriticalStageMetric[] {
    return this.analise().metricas;
  }

  protected criticalStage(): CriticalStageMetric | null {
    const maior = this.analise().maiorInclinacao;
    return maior === null ? null : this.analise().metricas.find((metrica) => metrica.bi === maior) ?? null;
  }

  protected metricaDaFase(fase: string): CriticalStageMetric | null {
    return this.criticalStages().find((metrica) => metrica.fase === fase) ?? null;
  }

  protected criticalBars(): CriticalBar[] {
    const metricas = this.criticalStages();
    const valores = metricas.map((item) => item.participacao).filter((valor): valor is number => valor !== null);
    const menor = Math.min(0, ...valores);
    const maior = Math.max(0, ...valores);
    const amplitude = maior - menor || 1;
    const plotX = 190;
    const plotWidth = 500;
    const xZero = plotX + ((0 - menor) / amplitude) * plotWidth;
    return metricas.flatMap((item, index) => {
      if (item.participacao === null) return [];
      const x = plotX + ((Math.min(0, item.participacao) - menor) / amplitude) * plotWidth;
      const fim = plotX + ((Math.max(0, item.participacao) - menor) / amplitude) * plotWidth;
      return [{
        fase: item.fase,
        participacao: item.participacao,
        y: 24 + index * 38,
        x,
        largura: Math.max(1, fim - x),
        xZero,
        cor: this.cores[index % this.cores.length],
      }];
    });
  }

  protected svgSeries(): SvgSeries[] {
    const { talhoes, metricas } = this.analise();
    if (!talhoes.length) return [];
    const todosValores = [...talhoes.map((talhao) => talhao.kTotal), ...talhoes.flatMap((talhao) => talhao.kx)];
    let minimo = Math.min(0, ...todosValores);
    let maximo = Math.max(0, ...todosValores);
    if (minimo === maximo) { minimo -= 0.5; maximo += 0.5; }
    const left = 55;
    const right = 18;
    const top = 18;
    const bottom = 38;
    const plotHeight = this.alturaGrafico - top - bottom;
    const plotWidth = this.larguraGrafico - left - right;
    const x = (index: number) => talhoes.length === 1 ? left + plotWidth / 2 : left + (index / (talhoes.length - 1)) * plotWidth;
    const y = (valor: number) => top + ((maximo - valor) / (maximo - minimo)) * plotHeight;
    const series: SvgSeries[] = metricas.map((metrica, index) => {
      const pontos = talhoes.map((talhao, row): SvgPoint => ({
        talhao: talhao.talhao,
        x: x(row),
        y: y(talhao.kx[index]),
        valor: talhao.kx[index],
      }));
      return {
        fase: metrica.fase,
        cor: this.cores[index % this.cores.length],
        pontos,
        path: pontos.map((ponto, i) => (i === 0 ? 'M' : 'L') + ' ' + ponto.x.toFixed(2) + ' ' + ponto.y.toFixed(2)).join(' '),
      };
    });
    const pontosK = talhoes.map((talhao, row): SvgPoint => ({
      talhao: talhao.talhao,
      x: x(row),
      y: y(talhao.kTotal),
      valor: talhao.kTotal,
    }));
    series.push({
      fase: 'K total',
      cor: '#34372d',
      pontos: pontosK,
      path: pontosK.map((ponto, i) => (i === 0 ? 'M' : 'L') + ' ' + ponto.x.toFixed(2) + ' ' + ponto.y.toFixed(2)).join(' '),
    });
    return series;
  }

  protected scatterPlots(): ScatterPlot[] {
    const { talhoes, metricas } = this.analise();
    const critico = this.criticalStage()?.fase ?? null;
    const left = 43;
    const right = 14;
    const top = 14;
    const bottom = 34;
    const width = 360;
    const height = 230;
    return metricas.map((metrica, index) => {
      const observacoes = talhoes.map((talhao) => ({ talhao: talhao.talhao, kTotal: talhao.kTotal, kx: talhao.kx[index] }));
      const valoresX = observacoes.map((ponto) => ponto.kTotal);
      let minX = Math.min(0, ...valoresX);
      let maxX = Math.max(0, ...valoresX);
      if (minX === maxX) { minX -= 0.5; maxX += 0.5; }
      else { const pad = (maxX - minX) * 0.08; minX -= pad; maxX += pad; }
      const predicts = metrica.scatterIntercept !== null && metrica.scatterSlope !== null
        ? [metrica.scatterIntercept + metrica.scatterSlope * minX, metrica.scatterIntercept + metrica.scatterSlope * maxX]
        : [];
      const valoresY = [...observacoes.map((ponto) => ponto.kx), ...predicts];
      let minY = Math.min(0, ...valoresY);
      let maxY = Math.max(0, ...valoresY);
      if (minY === maxY) { minY -= 0.5; maxY += 0.5; }
      else { const pad = (maxY - minY) * 0.08; minY -= pad; maxY += pad; }
      const plotWidth = width - left - right;
      const plotHeight = height - top - bottom;
      const x = (value: number) => left + ((value - minX) / (maxX - minX)) * plotWidth;
      const y = (value: number) => top + ((maxY - value) / (maxY - minY)) * plotHeight;
      const pontos = observacoes.map((ponto): ScatterPoint => ({
        ...ponto,
        x: x(ponto.kTotal),
        y: y(ponto.kx),
      }));
      const reta = metrica.scatterIntercept === null || metrica.scatterSlope === null
        ? null
        : {
          x1: x(minX),
          y1: y(metrica.scatterIntercept + metrica.scatterSlope * minX),
          x2: x(maxX),
          y2: y(metrica.scatterIntercept + metrica.scatterSlope * maxX),
        };
      const sinal = (metrica.scatterSlope ?? 0) < 0 ? ' − ' : ' + ';
      const equacao = metrica.scatterIntercept === null || metrica.scatterSlope === null
        ? 'k̂ₓ = —'
        : 'k̂ₓ = ' + this.formatar(metrica.scatterIntercept) + sinal
          + this.formatar(Math.abs(metrica.scatterSlope)) + 'K total';
      return {
        fase: metrica.fase,
        bi: metrica.bi,
        participacao: metrica.participacao,
        r: metrica.r,
        r2: metrica.r2,
        n: metrica.n,
        intercepto: metrica.scatterIntercept,
        inclinacao: metrica.scatterSlope,
        equacao,
        critico: metrica.fase === critico,
        cor: this.cores[index % this.cores.length],
        pontos,
        reta,
        xMin: this.formatar(minX, 3),
        xMax: this.formatar(maxX, 3),
        yMin: this.formatar(minY, 3),
        yMax: this.formatar(maxY, 3),
      };
    });
  }

  protected yLabels(): string[] {
    const talhoes = this.analise().talhoes;
    if (!talhoes.length) return [];
    const values = [...talhoes.map((talhao) => talhao.kTotal), ...talhoes.flatMap((talhao) => talhao.kx)];
    let min = Math.min(0, ...values);
    let max = Math.max(0, ...values);
    if (min === max) { min -= 0.5; max += 0.5; }
    return Array.from({ length: 5 }, (_, index) => (max - (index / 4) * (max - min)).toLocaleString('pt-BR', { maximumFractionDigits: 3 }));
  }

  protected yGrid(index: number): number {
    return 18 + (index / 4) * (this.alturaGrafico - 56);
  }

  protected seriesVisivel(fase: string): boolean {
    const visiveis = this.fasesVisiveis();
    return visiveis === null || visiveis.has(fase);
  }

  protected alternarSerie(fase: string): void {
    this.fasesVisiveis.update((visiveis) => {
      const atuais = new Set(visiveis ?? this.svgSeries().map((serie) => serie.fase));
      if (atuais.has(fase)) atuais.delete(fase);
      else atuais.add(fase);
      return atuais;
    });
  }

  protected selecionarFase(fase: string): void {
    this.faseFocada.set(fase);
    this.fasesVisiveis.update((visiveis) => {
      if (visiveis === null || visiveis.has(fase)) return visiveis;
      return new Set([...visiveis, fase]);
    });
  }

  protected formatar(valor: number | null, casas = 4): string {
    if (valor === null) return '—';
    if (valor === Number.POSITIVE_INFINITY) return '+∞';
    if (valor === Number.NEGATIVE_INFINITY) return '−∞';
    return Number.isFinite(valor)
      ? valor.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })
      : '—';
  }

  protected labelContribuicao(valor: number | null): string {
    return valor === null ? '—' : (valor * 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%';
  }

  protected corDaFase(fase: string): string {
    const index = this.analise().fases.indexOf(fase);
    return fase === 'K total' ? '#34372d' : this.cores[(index < 0 ? 0 : index) % this.cores.length];
  }

  protected somaParticipacoes(): number | null {
    const participacoes = this.criticalStages().map((metrica) => metrica.participacao);
    return participacoes.some((valor) => valor === null)
      ? null
      : participacoes.reduce<number>((soma, valor) => soma + (valor ?? 0), 0);
  }
}
