import { describe, expect, it } from 'vitest';
import type { ColetaCenario } from '../coleta-dados-component/coleta-dados.model';
import { calcularTabelaVida } from './tabela-vida.model';

const coleta: ColetaCenario = {
  cenarioId: 'cenario-1',
  atualizadoEm: null,
  fases: [
    { id: 'ovo', nome: 'Ovo' },
    { id: 'ninfa', nome: 'Ninfa' },
    { id: 'adulto', nome: 'Adulto' },
  ],
  talhoes: [{
    numero: 1,
    areaExperimentalId: null,
    pontos: [
      { numero: 1, latitude: null, longitude: null, contagens: { ovo: 70, ninfa: 35, adulto: 14 } },
      { numero: 2, latitude: null, longitude: null, contagens: { ovo: 30, ninfa: 15, adulto: 6 } },
    ],
  }],
};

describe('calcularTabelaVida', () => {
  it('calcula indicadores por transição, resumo e K total', () => {
    const tabela = calcularTabelaVida(coleta, coleta.talhoes[0], 'ecologica');
    expect(tabela.l0).toBe(100);
    expect(tabela.sobreviventesAdultos).toBe(20);
    expect(tabela.totalMortes).toBe(80);
    expect(tabela.kTotal).toBeCloseTo(Math.log10(5));
    expect(tabela.linhas[0]).toMatchObject({
      lx: 100,
      dx: 50,
      lxPercentual: 100,
      qxPercentual: 50,
      rxPercentual: 50,
      sxPercentual: 50,
    });
    expect(tabela.linhas[1].kx).toBeCloseTo(Math.log10(2.5));
    expect(tabela.linhas[2].dx).toBeNull();
  });

  it('aplica a mortalidade real encadeada e marca coleta incompleta', () => {
    const encadeada = calcularTabelaVida(coleta, coleta.talhoes[0], 'planilha');
    expect(encadeada.linhas[1].rxPercentual).toBeCloseTo(30);

    const incompleta: ColetaCenario = {
      ...coleta,
      talhoes: [{
        ...coleta.talhoes[0],
        pontos: [{
          ...coleta.talhoes[0].pontos[0],
          contagens: { ovo: 10, ninfa: null, adulto: 2 },
        }],
      }],
    };
    const tabela = calcularTabelaVida(incompleta, incompleta.talhoes[0], 'ecologica');
    expect(tabela.incompleta).toBe(true);
    expect(tabela.linhas[1].lx).toBeNull();
    expect(tabela.kTotal).toBeNull();
    expect(tabela.totalMortes).toBeNull();
  });

  it('não calcula taxas quando a população inicial é zero', () => {
    const semPopulacao: ColetaCenario = {
      ...coleta,
      talhoes: [{
        ...coleta.talhoes[0],
        pontos: coleta.talhoes[0].pontos.map((ponto) => ({
          ...ponto,
          contagens: { ovo: 0, ninfa: 0, adulto: 0 },
        })),
      }],
    };
    const tabela = calcularTabelaVida(semPopulacao, semPopulacao.talhoes[0], 'ecologica');
    expect(tabela.l0).toBe(0);
    expect(tabela.linhas[0].lxPercentual).toBeNull();
    expect(tabela.kTotal).toBeNull();
  });
});
