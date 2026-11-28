import type { ColetaCenario, TalhaoColeta } from '../coleta-dados-component/coleta-dados.model';

export type ConvencaoMortalidadeReal = 'ecologica' | 'planilha';

export interface LinhaTabelaVida {
  fase: string;
  lx: number | null;
  dx: number | null;
  lxPercentual: number | null;
  qxPercentual: number | null;
  rxPercentual: number | null;
  sxPercentual: number | null;
  kx: number | null;
}

export interface TabelaVidaEcologica {
  linhas: LinhaTabelaVida[];
  l0: number | null;
  sobreviventesAdultos: number | null;
  totalMortes: number | null;
  kTotal: number | null;
  incompleta: boolean;
}

export function calcularTabelaVida(
  coleta: ColetaCenario,
  talhao: TalhaoColeta,
  convencao: ConvencaoMortalidadeReal,
): TabelaVidaEcologica {
  const populacoes = coleta.fases.map((fase) => {
    if (!talhao.pontos.length || talhao.pontos.some((ponto) =>
      ponto.contagens[fase.id] === null || ponto.contagens[fase.id] === undefined,
    )) return null;
    return talhao.pontos.reduce((soma, ponto) => soma + (ponto.contagens[fase.id] ?? 0), 0);
  });
  const l0 = populacoes[0] ?? null;
  const sobreviventesAdultos = populacoes[populacoes.length - 1] ?? null;
  const incompleta = populacoes.some((populacao) => populacao === null);

  const linhas = coleta.fases.map((fase, index): LinhaTabelaVida => {
    const lx = populacoes[index];
    const proximaPopulacao = populacoes[index + 1];
    const temTransicao = index < coleta.fases.length - 1;
    if (lx === null || l0 === null || l0 === 0) {
      return {
        fase: fase.nome,
        lx,
        dx: temTransicao && lx !== null && proximaPopulacao !== null ? lx - proximaPopulacao : null,
        lxPercentual: null,
        qxPercentual: null,
        rxPercentual: null,
        sxPercentual: null,
        kx: null,
      };
    }

    const lxPercentual = (lx / l0) * 100;
    if (!temTransicao || proximaPopulacao === null) {
      return {
        fase: fase.nome,
        lx,
        dx: null,
        lxPercentual,
        qxPercentual: null,
        rxPercentual: null,
        sxPercentual: null,
        kx: null,
      };
    }

    const dx = lx - proximaPopulacao;
    const qxPercentual = lx > 0 ? (dx / lx) * 100 : null;
    const sxPercentual = lx > 0 ? (proximaPopulacao / lx) * 100 : null;
    const rxPercentual = convencao === 'ecologica'
      ? (dx / l0) * 100
      : qxPercentual === null
        ? null
        : (qxPercentual * lxPercentual) / 100;
    const kx = lx > 0 && proximaPopulacao > 0
      ? Math.log10(lx) - Math.log10(proximaPopulacao)
      : null;

    return { fase: fase.nome, lx, dx, lxPercentual, qxPercentual, rxPercentual, sxPercentual, kx };
  });

  const kx = linhas.slice(0, -1).map((linha) => linha.kx);
  const kTotal = incompleta || coleta.fases.length < 2 || kx.some((valor) => valor === null)
    ? null
    : kx.reduce<number>((soma, valor) => soma + (valor ?? 0), 0);

  return {
    linhas,
    l0,
    sobreviventesAdultos,
    totalMortes: incompleta ? null : linhas.slice(0, -1).reduce(
      (soma, linha) => soma + (linha.dx ?? 0),
      0,
    ),
    kTotal,
    incompleta,
  };
}
