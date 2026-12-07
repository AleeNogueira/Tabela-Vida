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

export interface KSummaryColumn {
  fase: string;
  soma: number | null;
  media: number | null;
  desvioPadrao: number | null;
  erroPadrao: number | null;
  participacaoPercentual: number | null;
}

export interface LinhaMatrizK {
  talhao: number;
  valores: (number | null)[];
  kTotal: number | null;
  maiorKIndex: number | null;
}

export interface KSummaryStats {
  linhas: LinhaMatrizK[];
  colunas: KSummaryColumn[];
  fases: string[];
  menorTalhao: LinhaMatrizK | null;
  maiorTalhao: LinhaMatrizK | null;
  incompleta: boolean;
}

export type CorrelationSignificance = '1%' | '5%' | 'ns' | null;

export interface CorrelationPair {
  fase: string;
  r: number | null;
  r2: number | null;
  t: number | null;
  p: number | null;
  n: number;
  gl: number | null;
  significancia: CorrelationSignificance;
}

export interface CorrelationMatrix {
  variaveis: string[];
  matriz: (number | null)[][];
  analisesPorFase: CorrelationPair[];
  n: number;
  gl: number | null;
}

export interface RegressionCoefficient {
  nome: string;
  valor: number | null;
  erroPadrao: number | null;
  t: number | null;
  p: number | null;
  limiteInferior: number | null;
  limiteSuperior: number | null;
}

export interface RegressionAnovaRow {
  fonte: 'Regressão' | 'Resíduo' | 'Total';
  gl: number | null;
  somaQuadrados: number | null;
  quadradoMedio: number | null;
  f: number | null;
  p: number | null;
}

export interface LinearRegressionResult {
  fase: string;
  n: number;
  disponivel: boolean;
  rMultiplo: number | null;
  r2: number | null;
  r2Ajustado: number | null;
  erroPadraoEstimativa: number | null;
  intercepto: number | null;
  inclinacao: number | null;
  anova: RegressionAnovaRow[];
  coeficientes: RegressionCoefficient[];
}

export interface LinearRegressionAnova {
  regressoes: LinearRegressionResult[];
  n: number;
}

export interface CriticalStageMetric {
  fase: string;
  bi: number | null;
  scatterIntercept: number | null;
  scatterSlope: number | null;
  participacao: number | null;
  r: number | null;
  r2: number | null;
  f: number | null;
  n: number;
  valoresKx: number[];
}

export interface CriticalStageField {
  talhao: number;
  kx: number[];
  kTotal: number;
}

export interface CriticalStageAnalysis {
  fases: string[];
  talhoes: CriticalStageField[];
  metricas: CriticalStageMetric[];
  maiorInclinacao: number | null;
  somaBi: number;
}

export type RankingCriterion = 'podoler-rogers' | 'mi' | 'potential' | 'r2-f';

export interface CriticalityRankedStage {
  posicao: number;
  fase: string;
  indiceCriticidade: number;
  bi: number | null;
  participacaoBi: number | null;
  lxMedio: number | null;
  dxMedio: number | null;
  qxMedio: number | null;
  miMedio: number | null;
  sxMedio: number | null;
  potencialAumento: number | null;
  kxMedio: number | null;
  r: number | null;
  r2: number | null;
  f: number | null;
  p: number | null;
  n: number;
  justificativa: string;
  recomendacaoMip: string;
}

export interface CriticalityRanking {
  criterio: RankingCriterion;
  n: number;
  totalTalhoes: number;
  incompleta: boolean;
  estagios: CriticalityRankedStage[];
}

export interface CompleteAnalysisResponse {
  tabelaMedia: TabelaVidaMedia;
  matrizCorrelacao: CorrelationMatrix;
  regressaoAnova: LinearRegressionAnova;
  estagiosCriticos: Array<Pick<CriticalityRankedStage,
    'fase' | 'lxMedio' | 'dxMedio' | 'qxMedio' | 'miMedio' | 'sxMedio' | 'potencialAumento' | 'kxMedio' | 'bi' | 'participacaoBi' | 'r' | 'r2' | 'f' | 'p' | 'n'>>;
  n: number;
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

/** Builds the kx matrix from each field's own stage totals (not from mean populations). */
export function computeKSummaryStats(coleta: ColetaCenario): KSummaryStats {
  const fases = coleta.fases.slice(0, -1).map((fase) => fase.nome);
  const linhas = coleta.talhoes.map((talhao): LinhaMatrizK => {
    const populacoes = obterPopulacoes(coleta, talhao);
    const valores = fases.map((_, index) => {
      const atual = populacoes[index];
      const seguinte = populacoes[index + 1];
      return atual !== null && seguinte !== null && atual > 0 && seguinte > 0
        ? Math.log10(atual) - Math.log10(seguinte)
        : null;
    });
    const completo = valores.length > 0 && valores.every((valor) => valor !== null);
    const kTotal = completo ? valores.reduce<number>((soma, valor) => soma + (valor ?? 0), 0) : null;
    const maior = valores.reduce<{ index: number; valor: number } | null>(
      (resultado, valor, index) => valor !== null && (resultado === null || valor > resultado.valor)
        ? { index, valor }
        : resultado,
      null,
    );
    return {
      talhao: talhao.numero,
      valores,
      kTotal,
      maiorKIndex: maior?.index ?? null,
    };
  });

  const totalK = linhas.every((linha) => linha.kTotal !== null)
    ? linhas.reduce<number>((soma, linha) => soma + (linha.kTotal ?? 0), 0)
    : null;
  const valoresPorColuna = [...fases.map((_, index) => linhas.map((linha) => linha.valores[index])), linhas.map((linha) => linha.kTotal)];
  const nomesColunas = [...fases, 'K total'];
  const colunas = nomesColunas.map((fase, index): KSummaryColumn => {
    const valores = valoresPorColuna[index];
    const completos = valores.length > 0 && valores.every((valor) => valor !== null);
    if (!completos) return { fase, soma: null, media: null, desvioPadrao: null, erroPadrao: null, participacaoPercentual: null };
    const numeros = valores as number[];
    const soma = numeros.reduce((acumulado, valor) => acumulado + valor, 0);
    const media = soma / numeros.length;
    const desvioPadrao = numeros.length > 1
      ? Math.sqrt(numeros.reduce((acumulado, valor) => acumulado + (valor - media) ** 2, 0) / (numeros.length - 1))
      : null;
    return {
      fase,
      soma,
      media,
      desvioPadrao,
      erroPadrao: desvioPadrao === null ? null : desvioPadrao / Math.sqrt(numeros.length),
      participacaoPercentual: index === fases.length
        ? (totalK !== null && totalK !== 0 ? 100 : null)
        : (totalK !== null && totalK !== 0 ? (soma / totalK) * 100 : null),
    };
  });
  const elegiveis = linhas.filter((linha) => linha.kTotal !== null);
  const menorTalhao = elegiveis.reduce<LinhaMatrizK | null>(
    (atual, linha) => atual === null || (linha.kTotal ?? Infinity) < (atual.kTotal ?? Infinity) ? linha : atual,
    null,
  );
  const maiorTalhao = elegiveis.reduce<LinhaMatrizK | null>(
    (atual, linha) => atual === null || (linha.kTotal ?? -Infinity) > (atual.kTotal ?? -Infinity) ? linha : atual,
    null,
  );

  return { linhas, colunas, fases, menorTalhao, maiorTalhao, incompleta: linhas.some((linha) => linha.kTotal === null) };
}

function logGamma(z: number): number {
  const coeficientes = [
    676.5203681218851, -1259.1392167224028, 771.3234287776531,
    -176.6150291621406, 12.507343278686905, -0.13857109526572012,
    9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (z < 0.5) return Math.log(Math.PI) - Math.log(Math.sin(Math.PI * z)) - logGamma(1 - z);
  const ajustado = z - 1;
  let soma = 0.99999999999980993;
  coeficientes.forEach((coeficiente, index) => { soma += coeficiente / (ajustado + index + 1); });
  const t = ajustado + coeficientes.length - 0.5;
  return 0.9189385332046727 + (ajustado + 0.5) * Math.log(t) - t + Math.log(soma);
}

function betaContinuedFraction(a: number, b: number, x: number): number {
  const limite = 200;
  const epsilon = 3e-14;
  const fpmin = 1e-300;
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - qab * x / qap;
  if (Math.abs(d) < fpmin) d = fpmin;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= limite; m++) {
    const m2 = 2 * m;
    let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < fpmin) d = fpmin;
    c = 1 + aa / c;
    if (Math.abs(c) < fpmin) c = fpmin;
    d = 1 / d;
    h *= d * c;
    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < fpmin) d = fpmin;
    c = 1 + aa / c;
    if (Math.abs(c) < fpmin) c = fpmin;
    d = 1 / d;
    const delta = d * c;
    h *= delta;
    if (Math.abs(delta - 1) < epsilon) break;
  }
  return h;
}

function regularizedBeta(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const front = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log1p(-x));
  return x < (a + 1) / (a + b + 2)
    ? front * betaContinuedFraction(a, b, x) / a
    : 1 - front * betaContinuedFraction(b, a, 1 - x) / b;
}

function studentTwoTailedP(t: number, gl: number): number {
  const x = gl / (gl + t * t);
  return regularizedBeta(x, gl / 2, 0.5);
}

function studentCriticalValue(gl: number, alpha = 0.05): number {
  let inferior = 0;
  let superior = 1;
  while (studentTwoTailedP(superior, gl) > alpha) superior *= 2;
  for (let index = 0; index < 80; index++) {
    const meio = (inferior + superior) / 2;
    if (studentTwoTailedP(meio, gl) > alpha) inferior = meio;
    else superior = meio;
  }
  return (inferior + superior) / 2;
}

function pearson(x: number[], y: number[]): number | null {
  if (x.length < 2 || x.length !== y.length) return null;
  const mediaX = x.reduce((soma, valor) => soma + valor, 0) / x.length;
  const mediaY = y.reduce((soma, valor) => soma + valor, 0) / y.length;
  let somaXY = 0;
  let somaX2 = 0;
  let somaY2 = 0;
  for (let i = 0; i < x.length; i++) {
    const dx = x[i] - mediaX;
    const dy = y[i] - mediaY;
    somaXY += dx * dy;
    somaX2 += dx * dx;
    somaY2 += dy * dy;
  }
  const denominador = Math.sqrt(somaX2 * somaY2);
  return denominador === 0 ? null : Math.max(-1, Math.min(1, somaXY / denominador));
}

export function computeCorrelationMatrix(coleta: ColetaCenario): CorrelationMatrix {
  const fasesImaturas = coleta.fases.slice(0, -1);
  const variaveis = [...fasesImaturas.map((fase) => fase.nome), 'K total'];
  const observacoes = coleta.talhoes.flatMap((talhao) => {
    const populacoes = obterPopulacoes(coleta, talhao);
    if (populacoes.some((valor) => valor === null)) return [];
    const numeros = populacoes as number[];
    const kx = numeros.slice(0, -1).map((atual, index) => {
      const seguinte = numeros[index + 1];
      return atual > 0 && seguinte > 0 ? Math.log10(atual) - Math.log10(seguinte) : null;
    });
    if (kx.some((valor) => valor === null)) return [];
    return [[...numeros.slice(0, -1), (kx as number[]).reduce((soma, valor) => soma + valor, 0)]];
  });
  const n = observacoes.length;
  const colunas = variaveis.map((_, index) => observacoes.map((linha) => linha[index]));
  const matriz = variaveis.map((_, linha) => variaveis.map((_nome, coluna) => (
    coluna > linha ? null : pearson(colunas[linha], colunas[coluna])
  )));
  const gl = n >= 3 ? n - 2 : null;
  const analisesPorFase = fasesImaturas.map((fase, index): CorrelationPair => {
    const r = pearson(colunas[index], colunas[colunas.length - 1]);
    const t = r === null || gl === null
      ? null
      : Math.abs(r) === 1 ? (r < 0 ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY) : r * Math.sqrt(gl / (1 - r * r));
    const p = t === null ? null : Number.isFinite(t) ? studentTwoTailedP(t, gl!) : 0;
    return {
      fase: fase.nome,
      r,
      r2: r === null ? null : r * r,
      t,
      p,
      n,
      gl,
      significancia: p === null ? null : p < 0.01 ? '1%' : p < 0.05 ? '5%' : 'ns',
    };
  });
  return { variaveis, matriz, analisesPorFase, n, gl };
}

/** Fits K total (Y) against each immature-stage population (X), one regression per stage. */
export function linearRegressionAnova(coleta: ColetaCenario): LinearRegressionAnova {
  const linhas = coleta.talhoes.flatMap((talhao) => {
    const populacoes = obterPopulacoes(coleta, talhao);
    if (populacoes.some((valor) => valor === null)) return [];
    const valores = populacoes as number[];
    const kx = valores.slice(0, -1).map((atual, index) => {
      const seguinte = valores[index + 1];
      return atual > 0 && seguinte > 0 ? Math.log10(atual) - Math.log10(seguinte) : null;
    });
    if (kx.some((valor) => valor === null)) return [];
    return [{ fases: valores.slice(0, -1), kTotal: (kx as number[]).reduce((soma, valor) => soma + valor, 0) }];
  });
  const n = linhas.length;
  const regressoes = coleta.fases.slice(0, -1).map((fase, faseIndex): LinearRegressionResult => {
    const xs = linhas.map((linha) => linha.fases[faseIndex]);
    const ys = linhas.map((linha) => linha.kTotal);
    const mediaX = n ? xs.reduce((soma, valor) => soma + valor, 0) / n : null;
    const mediaY = n ? ys.reduce((soma, valor) => soma + valor, 0) / n : null;
    const sxx = mediaX === null ? 0 : xs.reduce((soma, valor) => soma + (valor - mediaX) ** 2, 0);
    const syy = mediaY === null ? 0 : ys.reduce((soma, valor) => soma + (valor - mediaY) ** 2, 0);
    const sxy = mediaX === null || mediaY === null ? 0 : xs.reduce((soma, valor, index) => soma + (valor - mediaX) * (ys[index] - mediaY), 0);
    const disponivel = n >= 3 && sxx > 0;
    const inclinacao = sxx > 0 ? sxy / sxx : null;
    const intercepto = inclinacao !== null && mediaX !== null && mediaY !== null ? mediaY - inclinacao * mediaX : null;
    const r = syy > 0 && sxx > 0 ? Math.max(-1, Math.min(1, sxy / Math.sqrt(sxx * syy))) : null;
    const r2 = r === null ? null : r ** 2;
    const previsoes = inclinacao !== null && intercepto !== null
      ? xs.map((valor) => intercepto + inclinacao * valor)
      : [];
    const sse = previsoes.length ? ys.reduce((soma, valor, index) => soma + (valor - previsoes[index]) ** 2, 0) : null;
    const ssr = sxy ** 2 / (sxx || 1);
    const mse = disponivel && sse !== null ? sse / (n - 2) : null;
    const erroPadraoEstimativa = mse === null ? null : Math.sqrt(mse);
    const f = mse !== null && mse > 0 ? ssr / mse : mse === 0 && ssr > 0 ? Number.POSITIVE_INFINITY : null;
    const pModelo = f === null ? null : Number.isFinite(f) ? studentTwoTailedP(Math.sqrt(f), n - 2) : 0;
    const r2Ajustado = r2 === null || !disponivel ? null : 1 - (1 - r2) * (n - 1) / (n - 2);
    const tCritico = disponivel ? studentCriticalValue(n - 2) : null;
    const seInclinacao = erroPadraoEstimativa !== null ? erroPadraoEstimativa / Math.sqrt(sxx) : null;
    const seIntercepto = erroPadraoEstimativa !== null && mediaX !== null
      ? erroPadraoEstimativa * Math.sqrt(1 / n + mediaX ** 2 / sxx)
      : null;
    const criarCoeficiente = (nome: string, valor: number | null, erro: number | null): RegressionCoefficient => {
      const t = disponivel && valor !== null && erro !== null
        ? erro === 0 ? valor === 0 ? null : (valor < 0 ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY) : valor / erro
        : null;
      const p = t === null ? null : Number.isFinite(t) ? studentTwoTailedP(t, n - 2) : 0;
      return {
        nome,
        valor,
        erroPadrao: erro,
        t,
        p,
        limiteInferior: tCritico !== null && valor !== null && erro !== null ? valor - tCritico * erro : null,
        limiteSuperior: tCritico !== null && valor !== null && erro !== null ? valor + tCritico * erro : null,
      };
    };
    const anova: RegressionAnovaRow[] = [
      { fonte: 'Regressão', gl: 1, somaQuadrados: disponivel ? ssr : null, quadradoMedio: disponivel ? ssr : null, f, p: pModelo },
      { fonte: 'Resíduo', gl: n >= 3 ? n - 2 : null, somaQuadrados: disponivel ? sse : null, quadradoMedio: mse, f: null, p: null },
      { fonte: 'Total', gl: n >= 2 ? n - 1 : null, somaQuadrados: n >= 2 ? syy : null, quadradoMedio: null, f: null, p: null },
    ];
    return {
      fase: fase.nome,
      n,
      disponivel,
      rMultiplo: r === null ? null : Math.abs(r),
      r2,
      r2Ajustado,
      erroPadraoEstimativa,
      intercepto,
      inclinacao,
      anova,
      coeficientes: [
        criarCoeficiente('Interseção (a)', intercepto, seIntercepto),
        criarCoeficiente('Inclinação (b)', inclinacao, seInclinacao),
      ],
    };
  });
  return { regressoes, n };
}

/** Podoler & Rogers: regress total K on each stage-specific kx across complete fields. */
export function computeCriticalStageAnalysis(coleta: ColetaCenario): CriticalStageAnalysis {
  const fases = coleta.fases.slice(0, -1).map((fase) => fase.nome);
  const talhoes = coleta.talhoes.flatMap((talhao): CriticalStageField[] => {
    const populacoes = obterPopulacoes(coleta, talhao);
    if (populacoes.some((valor) => valor === null)) return [];
    const numeros = populacoes as number[];
    const kx = numeros.slice(0, -1).map((atual, index) => {
      const seguinte = numeros[index + 1];
      return atual > 0 && seguinte > 0 ? Math.log10(atual) - Math.log10(seguinte) : null;
    });
    if (kx.some((valor) => valor === null)) return [];
    const valoresKx = kx as number[];
    return [{ talhao: talhao.numero, kx: valoresKx, kTotal: valoresKx.reduce((soma, valor) => soma + valor, 0) }];
  }).sort((a, b) => a.talhao - b.talhao);
  const ys = talhoes.map((talhao) => talhao.kTotal);
  const mediaY = ys.length ? ys.reduce((soma, valor) => soma + valor, 0) / ys.length : 0;
  const somaQuadradosKTotal = ys.reduce((soma, valor) => soma + (valor - mediaY) ** 2, 0);
  const preliminares = fases.map((fase, index) => {
    const xs = talhoes.map((talhao) => talhao.kx[index]);
    const mediaX = xs.length ? xs.reduce((soma, valor) => soma + valor, 0) / xs.length : 0;
    const sxx = xs.reduce((soma, valor) => soma + (valor - mediaX) ** 2, 0);
    const sxy = xs.reduce((soma, valor, row) => soma + (valor - mediaX) * (ys[row] - mediaY), 0);
    const bi = talhoes.length >= 2 && sxx > 0 ? sxy / sxx : null;
    const mediaKx = xs.length ? xs.reduce((soma, valor) => soma + valor, 0) / xs.length : 0;
    const covariacaoKxKTotal = xs.reduce((soma, valor, row) => soma + (ys[row] - mediaY) * (valor - mediaKx), 0);
    const scatterSlope = talhoes.length >= 2 && somaQuadradosKTotal > 0
      ? covariacaoKxKTotal / somaQuadradosKTotal
      : null;
    const scatterIntercept = scatterSlope === null ? null : mediaKx - scatterSlope * mediaY;
    const r = pearson(xs, ys);
    return { fase, bi, scatterIntercept, scatterSlope, r, r2: r === null ? null : r ** 2, xs };
  });
  const somaBi = preliminares.reduce((soma, metrica) => soma + (metrica.bi ?? 0), 0);
  const glResiduais = talhoes.length - 2;
  const metricas = preliminares.map((metrica): CriticalStageMetric => ({
    fase: metrica.fase,
    bi: metrica.bi,
    scatterIntercept: metrica.scatterIntercept,
    scatterSlope: metrica.scatterSlope,
    participacao: metrica.bi === null || somaBi === 0 ? null : metrica.bi / somaBi,
    r: metrica.r,
    r2: metrica.r2,
    f: metrica.r2 === null || glResiduais < 1
      ? null
      : metrica.r2 === 1 ? Number.POSITIVE_INFINITY : (metrica.r2 / (1 - metrica.r2)) * glResiduais,
    n: talhoes.length,
    valoresKx: metrica.xs,
  }));
  const maiorInclinacao = metricas.reduce<number | null>(
    (maior, metrica) => metrica.bi !== null && (maior === null || metrica.bi > maior) ? metrica.bi : maior,
    null,
  );
  return { fases, talhoes, metricas, maiorInclinacao, somaBi };
}

const rotulosCriterio: Record<RankingCriterion, string> = {
  'podoler-rogers': 'inclinação bᵢ de Podoler & Rogers, corroborada por |r| de Varley & Gradwell',
  mi: 'mortalidade indispensável MIₓ',
  potential: 'potencial de aumento 1/Sₓ',
  'r2-f': 'R² da regressão, com F da ANOVA',
};

export function computeCriticalityRanking(
  coleta: ColetaCenario,
  criterio: RankingCriterion = 'podoler-rogers',
): CriticalityRanking {
  const analise = computeCriticalStageAnalysis(coleta);
  const talhaoPorNumero = new Map(coleta.talhoes.map((talhao) => [talhao.numero, talhao]));
  const camposValidos = analise.talhoes.flatMap((campo) => {
    const talhao = talhaoPorNumero.get(campo.talhao);
    if (!talhao) return [];
    const populacoes = obterPopulacoes(coleta, talhao);
    return populacoes.some((valor) => valor === null) ? [] : [{ populacoes: populacoes as number[] }];
  });
  const naoClassificados = analise.metricas.map((metrica, index) => {
    const populacoesValidas = camposValidos.map(({ populacoes }) => populacoes);
    const lxs = populacoesValidas.map((populacoes) => populacoes[index]);
    const dxs = populacoesValidas.map((populacoes) => populacoes[index] - populacoes[index + 1]);
    const qxs = populacoesValidas.map((populacoes) => populacoes[index] > 0
      ? ((populacoes[index] - populacoes[index + 1]) / populacoes[index]) * 100
      : null).filter((valor): valor is number => valor !== null);
    const media = (valores: number[]) => valores.length
      ? valores.reduce((soma, valor) => soma + valor, 0) / valores.length
      : null;
    const n = analise.talhoes.length;
    const f = metrica.f;
    const p = f === null || n < 3
      ? null
      : Number.isFinite(f) ? studentTwoTailedP(Math.sqrt(f), n - 2) : 0;
    return {
      fase: metrica.fase,
      bi: metrica.bi,
      participacaoBi: metrica.participacao,
      lxMedio: media(lxs),
      dxMedio: media(dxs),
      qxMedio: media(qxs),
      miMedio: media(populacoesValidas.map((populacoes) => {
        const lx = populacoes[index];
        const seguinte = populacoes[index + 1];
        return lx > 0 && seguinte > 0 ? populacoes[populacoes.length - 1] * ((lx - seguinte) / seguinte) : 0;
      })),
      sxMedio: media(populacoesValidas.map((populacoes) => populacoes[index] > 0
        ? populacoes[index + 1] / populacoes[index] : 0)),
      potencialAumento: media(populacoesValidas.map((populacoes) => populacoes[index + 1] > 0
        ? populacoes[index] / populacoes[index + 1] : Number.POSITIVE_INFINITY)),
      kxMedio: media(metrica.valoresKx),
      r: metrica.r,
      r2: metrica.r2,
      f,
      p,
      n,
    };
  });
  const valorCriterio = (estagio: typeof naoClassificados[number]): number | null => {
    switch (criterio) {
      case 'podoler-rogers': return estagio.bi;
      case 'mi': return estagio.miMedio;
      case 'potential': return estagio.potencialAumento;
      case 'r2-f': return estagio.r2;
    }
  };
  const ordenados = [...naoClassificados].sort((a, b) => {
    const valorA = valorCriterio(a);
    const valorB = valorCriterio(b);
    if (valorA === null && valorB === null) return analise.fases.indexOf(a.fase) - analise.fases.indexOf(b.fase);
    if (valorA === null) return 1;
    if (valorB === null) return -1;
    const desempate = criterio === 'podoler-rogers'
      ? (Math.abs(b.r ?? 0) - Math.abs(a.r ?? 0))
      : criterio === 'r2-f' ? ((b.f ?? 0) - (a.f ?? 0)) : 0;
    return valorB - valorA || desempate || analise.fases.indexOf(a.fase) - analise.fases.indexOf(b.fase);
  });
  const valoresOrdenados = ordenados.map(valorCriterio).filter((valor): valor is number => valor !== null);
  const minimo = valoresOrdenados.length ? Math.min(...valoresOrdenados) : 0;
  const maximo = valoresOrdenados.length ? Math.max(...valoresOrdenados) : 0;
  const estagios = ordenados.map((estagio, index): CriticalityRankedStage => {
    const valor = valorCriterio(estagio);
    const indiceCriticidade = valor === null
      ? 0
      : maximo === minimo ? 100 : ((valor - minimo) / (maximo - minimo)) * 100;
    const valorTexto = valor === null ? 'sem estimativa disponível' : formatarValorRanking(valor);
    const justificativa = valor === null
      ? 'Dados insuficientes para estimar ' + rotulosCriterio[criterio] + ' neste estágio.'
      : index === 0
        ? 'Maior valor de ' + rotulosCriterio[criterio] + ' entre os estágios avaliados (' + valorTexto + ').'
        : (index + 1) + 'º lugar em ' + rotulosCriterio[criterio] + ' (' + valorTexto + '); índice relativo de '
          + indiceCriticidade.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%.';
    const recomendacaoMip = index === 0
      ? `Priorize a amostragem e a tomada de decisão de MIP em ${estagio.fase}: este estágio lidera pelo critério selecionado (${valorTexto}). Confirme a tendência em novos talhões antes de intervir.`
      : `Mantenha o monitoramento de ${estagio.fase}; sua prioridade relativa neste cenário é ${indiceCriticidade.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%.`;
    return { ...estagio, posicao: index + 1, indiceCriticidade, justificativa, recomendacaoMip };
  });
  return {
    criterio,
    n: analise.talhoes.length,
    totalTalhoes: coleta.talhoes.length,
    incompleta: analise.talhoes.length < coleta.talhoes.length,
    estagios,
  };
}

function formatarValorRanking(valor: number): string {
  return valor.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
}
