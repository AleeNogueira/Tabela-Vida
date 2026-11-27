import type { CenarioAnalitico } from './cenarios-analiticos.model';

export interface LinhaLxPorTalhao {
  talhao: number;
  valores: Array<number | null>;
}

export interface MetricaMortalidade {
  fase: string;
  proximaFase: string;
  dx: number;
  sobrevivencia: number | null;
  mortalidadeAparente: number | null;
  mortalidadeReal: number | null;
  kx: number | null;
  mi: number | null;
  percentualMi: number | null;
}

export interface DiagnosticoTalhao {
  talhao: number;
  lxInicial: number;
  kTotal: number | null;
  metricas: MetricaMortalidade[];
}

export interface ResumoMortalidadeEstagio {
  fase: string;
  proximaFase: string;
  mi: number;
  percentualMi: number | null;
  kx: number | null;
}

export type EstadoDiagnostico =
  | 'sem-dados'
  | 'incompleto'
  | 'indisponivel'
  | 'calculado'
  | 'sem-mortalidade';

export interface AnaliseEstagioCritico {
  estado: EstadoDiagnostico;
  motivo: string | null;
  linhasLx: LinhaLxPorTalhao[];
  diagnosticosPorTalhao: DiagnosticoTalhao[];
  mortalidadePorEstagio: ResumoMortalidadeEstagio[];
  estagioCritico: ResumoMortalidadeEstagio | null;
  kTotal: number | null;
}

function resultadoIndisponivel(
  estado: EstadoDiagnostico,
  motivo: string,
  linhasLx: LinhaLxPorTalhao[] = [],
): AnaliseEstagioCritico {
  return {
    estado,
    motivo,
    linhasLx,
    diagnosticosPorTalhao: [],
    mortalidadePorEstagio: [],
    estagioCritico: null,
    kTotal: null,
  };
}

export function analisarEstagioCritico(cenario: CenarioAnalitico): AnaliseEstagioCritico {
  const fases = cenario.praga.fasesCicloVida;

  if (cenario.registrosLx.length === 0) {
    return resultadoIndisponivel('sem-dados', 'Ainda não há registros de indivíduos vivos (Lx).');
  }

  if (!Number.isInteger(cenario.quantidadeTalhoes) || cenario.quantidadeTalhoes < 1) {
    return resultadoIndisponivel('indisponivel', 'A quantidade de talhões do cenário é inválida.');
  }

  if (fases.length < 2) {
    return resultadoIndisponivel(
      'indisponivel',
      'São necessárias pelo menos duas fases para calcular as transições de mortalidade.',
    );
  }

  const indicesFase = new Map(fases.map((fase, index) => [fase, index]));
  const somas = new Map<string, number>();

  for (const registro of cenario.registrosLx) {
    if (
      !Number.isInteger(registro.talhao) ||
      registro.talhao < 1 ||
      registro.talhao > cenario.quantidadeTalhoes ||
      !Number.isInteger(registro.quantidadeVivos) ||
      registro.quantidadeVivos < 0 ||
      !indicesFase.has(registro.fase)
    ) {
      return resultadoIndisponivel(
        'indisponivel',
        'Há registros Lx inválidos; verifique talhão, fase e quantidade de indivíduos.',
      );
    }

    const chave = `${registro.talhao}\u0000${registro.fase}`;
    somas.set(chave, (somas.get(chave) ?? 0) + registro.quantidadeVivos);
  }

  const linhasLx = Array.from({ length: cenario.quantidadeTalhoes }, (_, index) => {
    const talhao = index + 1;
    return {
      talhao,
      valores: fases.map((fase) => somas.get(`${talhao}\u0000${fase}`) ?? null),
    };
  });

  if (linhasLx.some((linha) => linha.valores.some((valor) => valor === null))) {
    return resultadoIndisponivel(
      'incompleto',
      'O diagnóstico aguarda Lx registrado em todas as fases de todos os talhões.',
      linhasLx,
    );
  }

  const diagnosticosPorTalhao: DiagnosticoTalhao[] = [];

  for (const linha of linhasLx) {
    const valores = linha.valores as number[];
    const lxInicial = valores[0];
    const lxFinal = valores[valores.length - 1];

    if (lxInicial <= 0) {
      return resultadoIndisponivel(
        'indisponivel',
        `O L₀ do Talhão ${linha.talhao} precisa ser maior que zero para calcular %MIₓ.`,
        linhasLx,
      );
    }

    const metricas = fases.slice(0, -1).map((fase, index): MetricaMortalidade => {
      const lx = valores[index];
      const lxSeguinte = valores[index + 1];
      const dx = lx - lxSeguinte;
      const sobrevivencia = lx > 0 ? lxSeguinte / lx : null;
      const mortalidadeAparente = lx > 0 ? (dx / lx) * 100 : null;
      const mortalidadeReal = lxInicial > 0 ? (dx / lxInicial) * 100 : null;
      const kx = lx > 0 && lxSeguinte > 0 ? Math.log10(lx) - Math.log10(lxSeguinte) : null;
      const denominadorMi = mortalidadeAparente === null ? null : 100 - mortalidadeAparente;
      const mi =
        mortalidadeAparente !== null && denominadorMi !== null && denominadorMi !== 0
          ? lxFinal * (mortalidadeAparente / denominadorMi)
          : null;
      const percentualMi = mi !== null && lxInicial > 0 ? (mi / lxInicial) * 100 : null;

      return {
        fase,
        proximaFase: fases[index + 1],
        dx,
        sobrevivencia,
        mortalidadeAparente,
        mortalidadeReal,
        kx,
        mi,
        percentualMi,
      };
    });

    if (metricas.some((metrica) => metrica.mi === null || metrica.kx === null)) {
      return resultadoIndisponivel(
        'indisponivel',
        `As fórmulas de kₓ ou MIₓ são indefinidas em uma transição do Talhão ${linha.talhao}; não foi emitido diagnóstico.`,
        linhasLx,
      );
    }

    diagnosticosPorTalhao.push({
      talhao: linha.talhao,
      lxInicial,
      kTotal: metricas.reduce((total, metrica) => total + (metrica.kx ?? 0), 0),
      metricas,
    });
  }

  const mortalidadePorEstagio = fases.slice(0, -1).map((fase, index) => {
    const metricas = diagnosticosPorTalhao.map((diagnostico) => diagnostico.metricas[index]);
    const mi = metricas.reduce((total, metrica) => total + (metrica.mi ?? 0), 0);
    const lxInicialTotal = diagnosticosPorTalhao.reduce(
      (total, diagnostico) => total + diagnostico.lxInicial,
      0,
    );
    const kx = metricas.reduce((total, metrica) => total + (metrica.kx ?? 0), 0);

    return {
      fase,
      proximaFase: fases[index + 1],
      mi,
      percentualMi: lxInicialTotal > 0 ? (mi / lxInicialTotal) * 100 : null,
      kx,
    };
  });

  const estagioCritico =
    mortalidadePorEstagio
      .filter((estagio) => estagio.mi > 0)
      .reduce<ResumoMortalidadeEstagio | null>(
        (maior, estagio) => (maior === null || estagio.mi > maior.mi ? estagio : maior),
        null,
      );

  return {
    estado: estagioCritico ? 'calculado' : 'sem-mortalidade',
    motivo: estagioCritico
      ? null
      : 'Nenhuma transição apresentou MIₓ positiva para identificar um estágio crítico.',
    linhasLx,
    diagnosticosPorTalhao,
    mortalidadePorEstagio,
    estagioCritico,
    kTotal: diagnosticosPorTalhao.reduce(
      (total, diagnostico) => total + (diagnostico.kTotal ?? 0),
      0,
    ),
  };
}
