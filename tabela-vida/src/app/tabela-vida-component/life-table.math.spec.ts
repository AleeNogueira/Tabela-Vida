import { describe, expect, it } from 'vitest';
import type { ColetaCenario } from '../coleta-dados-component/coleta-dados.model';
import { computeMeanLifeTable } from './life-table.math';

const coleta: ColetaCenario = {
  cenarioId: 'cenario-1',
  atualizadoEm: null,
  fases: [
    { id: 'ovo', nome: 'Ovo' },
    { id: 'ninfa', nome: 'Ninfa' },
    { id: 'adulto', nome: 'Adulto' },
  ],
  talhoes: [
    {
      numero: 1,
      areaExperimentalId: null,
      pontos: [
        { numero: 1, latitude: null, longitude: null, contagens: { ovo: 70, ninfa: 35, adulto: 14 } },
        { numero: 2, latitude: null, longitude: null, contagens: { ovo: 30, ninfa: 15, adulto: 6 } },
      ],
    },
    {
      numero: 2,
      areaExperimentalId: null,
      pontos: [
        { numero: 1, latitude: null, longitude: null, contagens: { ovo: 25, ninfa: 10, adulto: 2 } },
        { numero: 2, latitude: null, longitude: null, contagens: { ovo: 25, ninfa: 15, adulto: 3 } },
      ],
    },
  ],
};

describe('computeMeanLifeTable', () => {
  it('calcula médias demográficas e MIx a partir dos totais por talhão', () => {
    const tabela = computeMeanLifeTable(coleta);
    expect(tabela.linhas.map((linha) => linha.lx)).toEqual([75, 37.5, 12.5]);
    expect(tabela.linhas.map((linha) => linha.dx)).toEqual([37.5, 25, null]);
    expect(tabela.linhas[0].qxPercentual).toBe(50);
    expect(tabela.linhas[0].mi).toBeCloseTo(12.5);
    expect(tabela.linhas[0].percentualMi).toBeCloseTo(16.6666667);
    expect(tabela.sobrevivenciaGlobal).toBeCloseTo(16.6666667);
    expect(tabela.maiorK?.fase).toBe('Ninfa');
    expect(tabela.maiorMi?.fase).toBe('Ninfa');
  });

  it('não infere médias de talhões ou estágios incompletos', () => {
    const coletaIncompleta: ColetaCenario = {
      ...coleta,
      talhoes: coleta.talhoes.map((talhao, index) => index === 1 ? ({
        ...talhao,
        pontos: talhao.pontos.map((ponto) => ({
          ...ponto,
          contagens: { ...ponto.contagens, ninfa: null },
        })),
      }) : talhao),
    };
    const tabela = computeMeanLifeTable(coletaIncompleta);
    expect(tabela.incompleta).toBe(true);
    expect(tabela.linhas[0].lx).toBe(75);
    expect(tabela.linhas[1].lx).toBeNull();
    expect(tabela.linhas[0].mi).toBeNull();
    expect(tabela.sobrevivenciaGlobal).toBeCloseTo(16.6666667);
  });

  it('deixa taxas e MI indefinidos quando não há L0 ou a mortalidade é total', () => {
    const coletaZero: ColetaCenario = {
      ...coleta,
      talhoes: coleta.talhoes.map((talhao) => ({
        ...talhao,
        pontos: talhao.pontos.map((ponto) => ({
          ...ponto,
          contagens: { ovo: 0, ninfa: 0, adulto: 0 },
        })),
      })),
    };
    const tabela = computeMeanLifeTable(coletaZero);
    expect(tabela.linhas[0].lxPercentual).toBeNull();
    expect(tabela.linhas[0].mi).toBeNull();
    expect(tabela.sobrevivenciaGlobal).toBeNull();
  });
});
