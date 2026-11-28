import type { ColetaCenario, TalhaoColeta } from '../coleta-dados-component/coleta-dados.model';

export interface LinhaTabelaMedia {
  fase: string;
  lx: number | null;
  dx: number | null;
  lxPercentual: number | null;
  qxPercentual: number | null;
  rxPercentual: number | null;
  sxPercentual: number | null;
  kx: number | null;
  mi: number | null;
  percentualMi: number | null;
}

export interface TabelaVidaMedia {
  linhas: LinhaTabelaMedia[];
  l0: number | null;
  sobreviventesAdultos: number | null;
  sobrevivenciaGlobal: number | null;
  maiorK: LinhaTabelaMedia | null;
  maiorMi: LinhaTabelaMedia | null;
  incompleta: boolean;
}

export type MeanLifeTableResponse = TabelaVidaMedia;

function obterPopulacoes(coleta: ColetaCenario, talhao: TalhaoColeta): (number | null)[] {
  return coleta.fases.map((fase) => {
    if (!talhao.pontos.length || talhao.pontos.some((ponto) =>
      ponto.contagens[fase.id] === null || ponto.contagens[fase.id] === undefined,
    )) return null;
    return talhao.pontos.reduce((soma, ponto) => soma + (ponto.contagens[fase.id] ?? 0), 0);
  });
}

export function computeMeanLifeTable(coleta: ColetaCenario): TabelaVidaMedia {
  const populacoesPorTalhao = coleta.talhoes.map((talhao) => obterPopulacoes(coleta, talhao));
  const mediaPorFase = coleta.fases.map((_, faseIndex) => {
    const valores = populacoesPorTalhao.map((populacoes) => populacoes[faseIndex]);
    if (!valores.length || valores.some((valor) => valor === null || valor === undefined)) return null;
    return valores.reduce<number>((soma, valor) => soma + (valor ?? 0), 0) / valores.length;
  });
  const l0 = mediaPorFase[0] ?? null;
  const sobreviventesAdultos = mediaPorFase[mediaPorFase.length - 1] ?? null;
  const incompleta = mediaPorFase.some((valor) => valor === null);

  const linhas = coleta.fases.map((fase, index): LinhaTabelaMedia => {
    const lx = mediaPorFase[index];
    const lxSeguinte = mediaPorFase[index + 1];
    const temTransicao = index < coleta.fases.length - 1;
    if (lx === null || l0 === null || l0 <= 0) {
      return {
        fase: fase.nome,
        lx,
        dx: temTransicao && lx !== null && lxSeguinte !== null ? lx - lxSeguinte : null,
        lxPercentual: null,
        qxPercentual: null,
        rxPercentual: null,
        sxPercentual: null,
        kx: null,
        mi: null,
        percentualMi: null,
      };
    }

    const lxPercentual = (lx / l0) * 100;
    if (!temTransicao || lxSeguinte === null) {
      return {
        fase: fase.nome,
        lx,
        dx: null,
        lxPercentual,
        qxPercentual: null,
        rxPercentual: null,
        sxPercentual: null,
        kx: null,
        mi: null,
        percentualMi: null,
      };
    }

    const dx = lx - lxSeguinte;
    const qxPercentual = lx > 0 ? (dx / lx) * 100 : null;
    const sxPercentual = lx > 0 ? (lxSeguinte / lx) * 100 : null;
    const rxPercentual = (dx / l0) * 100;
    const kx = lx > 0 && lxSeguinte > 0
      ? Math.log10(lx) - Math.log10(lxSeguinte)
      : null;
    const mi = sobreviventesAdultos !== null && qxPercentual !== null && qxPercentual < 100
      ? sobreviventesAdultos * (qxPercentual / (100 - qxPercentual))
      : null;
    const percentualMi = mi !== null ? (mi / l0) * 100 : null;

    return { fase: fase.nome, lx, dx, lxPercentual, qxPercentual, rxPercentual, sxPercentual, kx, mi, percentualMi };
  });

  const transicoes = linhas.slice(0, -1);
  const maiorK = transicoes.reduce<LinhaTabelaMedia | null>(
    (maior, linha) => linha.kx !== null && (maior === null || linha.kx > (maior.kx ?? Number.NEGATIVE_INFINITY))
      ? linha
      : maior,
    null,
  );
  const maiorMi = transicoes.reduce<LinhaTabelaMedia | null>(
    (maior, linha) => linha.mi !== null && (maior === null || linha.mi > (maior.mi ?? Number.NEGATIVE_INFINITY))
      ? linha
      : maior,
    null,
  );

  return {
    linhas,
    l0,
    sobreviventesAdultos,
    sobrevivenciaGlobal: l0 !== null && l0 > 0 && sobreviventesAdultos !== null
      ? (sobreviventesAdultos / l0) * 100
      : null,
    maiorK,
    maiorMi,
    incompleta,
  };
}
