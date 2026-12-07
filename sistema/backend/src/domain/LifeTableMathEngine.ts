import { LifeTableRow } from '../repositories/LifeTableRepository';

export interface MeanLifeTableStage {
    fase: string;
    lx: number | null;
}

export interface MeanLifeTableField {
    talhao: number;
    fases: MeanLifeTableStage[];
}

export interface MeanLifeTableRow {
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

export interface MeanLifeTableResult {
    linhas: MeanLifeTableRow[];
    l0: number | null;
    sobreviventesAdultos: number | null;
    sobrevivenciaGlobal: number | null;
    maiorK: MeanLifeTableRow | null;
    maiorMi: MeanLifeTableRow | null;
    incompleta: boolean;
}

export interface CorrelationPairResult {
    fase: string;
    r: number | null;
    r2: number | null;
    t: number | null;
    p: number | null;
    n: number;
    gl: number | null;
    significancia: '1%' | '5%' | 'ns' | null;
}

export interface CorrelationMatrixResult {
    variaveis: string[];
    matriz: (number | null)[][];
    analisesPorFase: CorrelationPairResult[];
    n: number;
    gl: number | null;
}

export interface RegressionCoefficientResult {
    nome: string;
    valor: number | null;
    erroPadrao: number | null;
    t: number | null;
    p: number | null;
    limiteInferior: number | null;
    limiteSuperior: number | null;
}

export interface RegressionAnovaRowResult {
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
    anova: RegressionAnovaRowResult[];
    coeficientes: RegressionCoefficientResult[];
}

export interface LinearRegressionAnovaResult {
    regressoes: LinearRegressionResult[];
    n: number;
}

export interface CompleteStageAnalysis {
    fase: string;
    lxMedio: number | null;
    dxMedio: number | null;
    qxMedio: number | null;
    miMedio: number | null;
    sxMedio: number | null;
    potencialAumento: number | null;
    kxMedio: number | null;
    bi: number | null;
    participacaoBi: number | null;
    r: number | null;
    r2: number | null;
    f: number | null;
    p: number | null;
    n: number;
}

export interface CompleteAnalysisResult {
    tabelaMedia: MeanLifeTableResult;
    matrizCorrelacao: CorrelationMatrixResult;
    regressaoAnova: LinearRegressionAnovaResult;
    estagiosCriticos: CompleteStageAnalysis[];
    n: number;
}

interface CorrelationObservation {
    values: number[];
}

export class LifeTableMathEngine {
    public computeCompleteAnalysis(talhoes: MeanLifeTableField[]): CompleteAnalysisResult {
        const tabelaMedia = this.computeMeanLifeTable(talhoes);
        const matrizCorrelacao = this.computeCorrelationMatrix(talhoes);
        const regressaoAnova = this.linearRegressionAnova(talhoes);
        const fases = talhoes[0].fases.slice(0, -1).map((fase) => fase.fase);
        const observacoes = talhoes.flatMap((talhao) => {
            const populacoes = talhao.fases.map((fase) => fase.lx);
            if (populacoes.some((valor) => valor === null)) return [];
            const valores = populacoes as number[];
            const kx = valores.slice(0, -1).map((atual, index) => {
                const seguinte = valores[index + 1];
                return atual > 0 && seguinte > 0 ? Math.log10(atual) - Math.log10(seguinte) : null;
            });
            if (kx.some((valor) => valor === null)) return [];
            const parciais = kx as number[];
            return [{
                talhao: talhao.talhao,
                populacoes: valores,
                kx: parciais,
                kTotal: parciais.reduce((soma, valor) => soma + valor, 0),
            }];
        });
        const n = observacoes.length;
        const media = (valores: number[]) => valores.length
            ? valores.reduce((soma, valor) => soma + valor, 0) / valores.length
            : null;
        const preliminares = fases.map((fase, index) => {
            const xs = observacoes.map((observacao) => observacao.kx[index]);
            const ys = observacoes.map((observacao) => observacao.kTotal);
            const mediaX = media(xs);
            const mediaY = media(ys);
            const sxx = mediaX === null ? 0 : xs.reduce((soma, valor) => soma + (valor - mediaX) ** 2, 0);
            const sxy = mediaX === null || mediaY === null ? 0 : xs.reduce(
                (soma, valor, row) => soma + (valor - mediaX) * (ys[row] - mediaY),
                0,
            );
            const bi = n >= 2 && sxx > 0 ? sxy / sxx : null;
            const r = this.pearson(xs, ys);
            const r2 = r === null ? null : r ** 2;
            const gl = n - 2;
            const f = r2 === null || gl < 1 ? null
                : r2 === 1 ? Number.POSITIVE_INFINITY
                    : (r2 / (1 - r2)) * gl;
            const p = f === null ? null
                : Number.isFinite(f) ? this.studentTwoTailedP(Math.sqrt(f), gl) : 0;
            const populacoes = observacoes.map((observacao) => observacao.populacoes[index]);
            const dxx = observacoes.map((observacao) => observacao.populacoes[index] - observacao.populacoes[index + 1]);
            const qxx = observacoes.map((observacao) => observacao.populacoes[index] > 0
                ? ((observacao.populacoes[index] - observacao.populacoes[index + 1]) / observacao.populacoes[index]) * 100
                : null).filter((valor): valor is number => valor !== null);
            const mix = observacoes.map((observacao) => {
                const atual = observacao.populacoes[index];
                const seguinte = observacao.populacoes[index + 1];
                return atual > 0 && seguinte > 0
                    ? observacao.populacoes[observacao.populacoes.length - 1] * (atual - seguinte) / seguinte
                    : null;
            }).filter((valor): valor is number => valor !== null);
            const sobrevivencias = observacoes.map((observacao) => observacao.populacoes[index] > 0
                ? observacao.populacoes[index + 1] / observacao.populacoes[index]
                : null).filter((valor): valor is number => valor !== null);
            const potencial = observacoes.map((observacao) => observacao.populacoes[index + 1] > 0
                ? observacao.populacoes[index] / observacao.populacoes[index + 1]
                : null).filter((valor): valor is number => valor !== null);
            return {
                fase,
                lxMedio: media(populacoes),
                dxMedio: media(dxx),
                qxMedio: media(qxx),
                miMedio: media(mix),
                sxMedio: media(sobrevivencias),
                potencialAumento: media(potencial),
                kxMedio: media(xs),
                bi,
                r,
                r2,
                f,
                p,
                n,
            };
        });
        const somaBi = preliminares.reduce((soma, estagio) => soma + (estagio.bi ?? 0), 0);
        const estagiosCriticos = preliminares.map((estagio): CompleteStageAnalysis => ({
            ...estagio,
            participacaoBi: estagio.bi === null || somaBi === 0 ? null : estagio.bi / somaBi,
        }));
        return { tabelaMedia, matrizCorrelacao, regressaoAnova, estagiosCriticos, n };
    }

    public linearRegressionAnova(talhoes: MeanLifeTableField[]): LinearRegressionAnovaResult {
        if (!Array.isArray(talhoes) || talhoes.length < 1) {
            throw new Error('Informe pelo menos um talhão para calcular a ANOVA da regressão.');
        }
        const fases = talhoes[0]?.fases;
        if (!Array.isArray(fases) || fases.length < 2) {
            throw new Error('A regressão precisa de pelo menos duas fases.');
        }
        const nomesFases = fases.map((fase) => String(fase?.fase ?? '').trim());
        if (nomesFases.some((fase) => !fase)) throw new Error('Todas as fases precisam ter um nome válido.');
        for (const talhao of talhoes) {
            if (!Array.isArray(talhao?.fases) || talhao.fases.length !== nomesFases.length) {
                throw new Error('Todos os talhões devem conter as mesmas fases.');
            }
            talhao.fases.forEach((fase, index) => {
                if (String(fase?.fase ?? '').trim() !== nomesFases[index]) {
                    throw new Error('A ordem e os nomes das fases devem ser iguais em todos os talhões.');
                }
                if (fase.lx !== null && (!Number.isFinite(fase.lx) || fase.lx < 0)) {
                    throw new Error('As populações Lx devem ser números não negativos ou null.');
                }
            });
        }

        const observacoes = talhoes.flatMap((talhao) => {
            const populacoes = talhao.fases.map((fase) => fase.lx);
            if (populacoes.some((valor) => valor === null)) return [];
            const numeros = populacoes as number[];
            const kx = numeros.slice(0, -1).map((atual, index) => {
                const seguinte = numeros[index + 1];
                return atual > 0 && seguinte > 0 ? Math.log10(atual) - Math.log10(seguinte) : null;
            });
            if (kx.some((valor) => valor === null)) return [];
            return [{ fases: numeros.slice(0, -1), kTotal: (kx as number[]).reduce((soma, valor) => soma + valor, 0) }];
        });
        const n = observacoes.length;
        const regressoes = nomesFases.slice(0, -1).map((fase, faseIndex): LinearRegressionResult => {
            const xs = observacoes.map((linha) => linha.fases[faseIndex]);
            const ys = observacoes.map((linha) => linha.kTotal);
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
            const previsoes = inclinacao !== null && intercepto !== null ? xs.map((valor) => intercepto + inclinacao * valor) : [];
            const sse = previsoes.length ? ys.reduce((soma, valor, index) => soma + (valor - previsoes[index]) ** 2, 0) : null;
            const ssr = sxy ** 2 / (sxx || 1);
            const mse = disponivel && sse !== null ? sse / (n - 2) : null;
            const erroPadraoEstimativa = mse === null ? null : Math.sqrt(mse);
            const f = mse !== null && mse > 0 ? ssr / mse : mse === 0 && ssr > 0 ? Number.POSITIVE_INFINITY : null;
            const pModelo = f === null ? null : Number.isFinite(f) ? this.studentTwoTailedP(Math.sqrt(f), n - 2) : 0;
            const r2Ajustado = r2 === null || !disponivel ? null : 1 - (1 - r2) * (n - 1) / (n - 2);
            const tCritico = disponivel ? this.studentCriticalValue(n - 2) : null;
            const seInclinacao = erroPadraoEstimativa !== null ? erroPadraoEstimativa / Math.sqrt(sxx) : null;
            const seIntercepto = erroPadraoEstimativa !== null && mediaX !== null
                ? erroPadraoEstimativa * Math.sqrt(1 / n + mediaX ** 2 / sxx)
                : null;
            const criarCoeficiente = (nome: string, valor: number | null, erro: number | null): RegressionCoefficientResult => {
                const t = disponivel && valor !== null && erro !== null
                    ? erro === 0 ? valor === 0 ? null : (valor < 0 ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY) : valor / erro
                    : null;
                const p = t === null ? null : Number.isFinite(t) ? this.studentTwoTailedP(t, n - 2) : 0;
                return {
                    nome, valor, erroPadrao: erro, t, p,
                    limiteInferior: tCritico !== null && valor !== null && erro !== null ? valor - tCritico * erro : null,
                    limiteSuperior: tCritico !== null && valor !== null && erro !== null ? valor + tCritico * erro : null,
                };
            };
            const anova: RegressionAnovaRowResult[] = [
                { fonte: 'Regressão', gl: 1, somaQuadrados: disponivel ? ssr : null, quadradoMedio: disponivel ? ssr : null, f, p: pModelo },
                { fonte: 'Resíduo', gl: n >= 3 ? n - 2 : null, somaQuadrados: disponivel ? sse : null, quadradoMedio: mse, f: null, p: null },
                { fonte: 'Total', gl: n >= 2 ? n - 1 : null, somaQuadrados: n >= 2 ? syy : null, quadradoMedio: null, f: null, p: null },
            ];
            return {
                fase, n, disponivel, rMultiplo: r === null ? null : Math.abs(r), r2,
                r2Ajustado, erroPadraoEstimativa, intercepto, inclinacao, anova,
                coeficientes: [
                    criarCoeficiente('Interseção (a)', intercepto, seIntercepto),
                    criarCoeficiente('Inclinação (b)', inclinacao, seInclinacao),
                ],
            };
        });
        return { regressoes, n };
    }

    private studentCriticalValue(gl: number, alpha = 0.05): number {
        let inferior = 0;
        let superior = 1;
        while (this.studentTwoTailedP(superior, gl) > alpha) superior *= 2;
        for (let index = 0; index < 80; index++) {
            const meio = (inferior + superior) / 2;
            if (this.studentTwoTailedP(meio, gl) > alpha) inferior = meio;
            else superior = meio;
        }
        return (inferior + superior) / 2;
    }

    public computeCorrelationMatrix(talhoes: MeanLifeTableField[]): CorrelationMatrixResult {
        if (!Array.isArray(talhoes) || talhoes.length < 1) {
            throw new Error('Informe pelo menos um talhão para calcular a matriz de correlação.');
        }
        const fases = talhoes[0]?.fases;
        if (!Array.isArray(fases) || fases.length < 2) {
            throw new Error('A matriz de correlação precisa de pelo menos duas fases.');
        }
        const nomesFases = fases.map((fase) => String(fase?.fase ?? '').trim());
        if (nomesFases.some((fase) => !fase)) throw new Error('Todas as fases precisam ter um nome válido.');
        for (const talhao of talhoes) {
            if (!Array.isArray(talhao?.fases) || talhao.fases.length !== nomesFases.length) {
                throw new Error('Todos os talhões devem conter as mesmas fases.');
            }
            talhao.fases.forEach((fase, index) => {
                if (String(fase?.fase ?? '').trim() !== nomesFases[index]) {
                    throw new Error('A ordem e os nomes das fases devem ser iguais em todos os talhões.');
                }
                if (fase.lx !== null && (!Number.isFinite(fase.lx) || fase.lx < 0)) {
                    throw new Error('As populações Lx devem ser números não negativos ou null.');
                }
            });
        }

        const observacoes: CorrelationObservation[] = talhoes.flatMap((talhao) => {
            const populacoes = talhao.fases.map((fase) => fase.lx);
            if (populacoes.some((valor) => valor === null)) return [];
            const numeros = populacoes as number[];
            const kx = numeros.slice(0, -1).map((atual, index) => {
                const seguinte = numeros[index + 1];
                return atual > 0 && seguinte > 0 ? Math.log10(atual) - Math.log10(seguinte) : null;
            });
            if (kx.some((valor) => valor === null)) return [];
            return [{ values: [...numeros.slice(0, -1), (kx as number[]).reduce((soma, valor) => soma + valor, 0)] }];
        });
        const variaveis = [...nomesFases.slice(0, -1), 'K total'];
        const n = observacoes.length;
        const colunas = variaveis.map((_nome, index) => observacoes.map((linha) => linha.values[index]));
        const matriz = variaveis.map((_nome, linha) => variaveis.map((_coluna, coluna) =>
            coluna > linha ? null : this.pearson(colunas[linha], colunas[coluna])
        ));
        const gl = n >= 3 ? n - 2 : null;
        const analisesPorFase = nomesFases.slice(0, -1).map((fase, index): CorrelationPairResult => {
            const r = this.pearson(colunas[index], colunas[colunas.length - 1]);
            const t = r === null || gl === null
                ? null
                : Math.abs(r) === 1 ? (r < 0 ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY) : r * Math.sqrt(gl / (1 - r * r));
            const p = t === null ? null : Number.isFinite(t) ? this.studentTwoTailedP(t, gl!) : 0;
            return {
                fase, r, r2: r === null ? null : r * r, t, p, n, gl,
                significancia: p === null ? null : p < 0.01 ? '1%' : p < 0.05 ? '5%' : 'ns',
            };
        });
        return { variaveis, matriz, analisesPorFase, n, gl };
    }

    private pearson(x: number[], y: number[]): number | null {
        if (x.length < 2 || x.length !== y.length) return null;
        const mediaX = x.reduce((soma, valor) => soma + valor, 0) / x.length;
        const mediaY = y.reduce((soma, valor) => soma + valor, 0) / y.length;
        let somaXY = 0;
        let somaX2 = 0;
        let somaY2 = 0;
        for (let index = 0; index < x.length; index++) {
            const dx = x[index] - mediaX;
            const dy = y[index] - mediaY;
            somaXY += dx * dy;
            somaX2 += dx * dx;
            somaY2 += dy * dy;
        }
        const denominador = Math.sqrt(somaX2 * somaY2);
        return denominador === 0 ? null : Math.max(-1, Math.min(1, somaXY / denominador));
    }

    private studentTwoTailedP(t: number, gl: number): number {
        return this.regularizedBeta(gl / (gl + t * t), gl / 2, 0.5);
    }

    private regularizedBeta(x: number, a: number, b: number): number {
        if (x <= 0) return 0;
        if (x >= 1) return 1;
        const front = Math.exp(this.logGamma(a + b) - this.logGamma(a) - this.logGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
        return x < (a + 1) / (a + b + 2)
            ? front * this.betaContinuedFraction(a, b, x) / a
            : 1 - front * this.betaContinuedFraction(b, a, 1 - x) / b;
    }

    private betaContinuedFraction(a: number, b: number, x: number): number {
        const fpmin = 1e-300;
        const qab = a + b;
        const qap = a + 1;
        const qam = a - 1;
        let c = 1;
        let d = 1 - qab * x / qap;
        if (Math.abs(d) < fpmin) d = fpmin;
        d = 1 / d;
        let h = d;
        for (let m = 1; m <= 200; m++) {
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
            if (Math.abs(delta - 1) < 3e-14) break;
        }
        return h;
    }

    private logGamma(z: number): number {
        const coefficients = [
            676.5203681218851, -1259.1392167224028, 771.3234287776531,
            -176.6150291621406, 12.507343278686905, -0.13857109526572012,
            9.9843695780195716e-6, 1.5056327351493116e-7,
        ];
        if (z < 0.5) return Math.log(Math.PI) - Math.log(Math.sin(Math.PI * z)) - this.logGamma(1 - z);
        const adjusted = z - 1;
        let sum = 0.99999999999980993;
        coefficients.forEach((coefficient, index) => { sum += coefficient / (adjusted + index + 1); });
        const t = adjusted + coefficients.length - 0.5;
        return 0.9189385332046727 + (adjusted + 0.5) * Math.log(t) - t + Math.log(sum);
    }

    public computeMeanLifeTable(talhoes: MeanLifeTableField[]): MeanLifeTableResult {
        if (!Array.isArray(talhoes) || talhoes.length < 1) {
            throw new Error('Informe pelo menos um talhão para calcular a tabela média.');
        }

        const fases = talhoes[0]?.fases;
        if (!Array.isArray(fases) || fases.length < 1) {
            throw new Error('A tabela média precisa conter pelo menos uma fase.');
        }
        const nomesFases = fases.map((fase) => String(fase?.fase ?? '').trim());
        if (nomesFases.some((fase) => !fase)) {
            throw new Error('Todas as fases precisam ter um nome válido.');
        }

        for (const talhao of talhoes) {
            if (!Array.isArray(talhao?.fases) || talhao.fases.length !== nomesFases.length) {
                throw new Error('Todos os talhões devem conter as mesmas fases.');
            }
            talhao.fases.forEach((fase, index) => {
                if (String(fase?.fase ?? '').trim() !== nomesFases[index]) {
                    throw new Error('A ordem e os nomes das fases devem ser iguais em todos os talhões.');
                }
                if (fase.lx !== null && (!Number.isFinite(fase.lx) || fase.lx < 0)) {
                    throw new Error('As populações Lx devem ser números não negativos ou null.');
                }
            });
        }

        const populacoesMedias = fases.map((_fase, index) => {
            const valores = talhoes.map((talhao) => talhao.fases[index].lx);
            if (valores.some((valor) => valor === null)) return null;
            return valores.reduce<number>((soma, valor) => soma + (valor ?? 0), 0) / valores.length;
        });
        const l0 = populacoesMedias[0] ?? null;
        const sobreviventesAdultos = populacoesMedias[populacoesMedias.length - 1] ?? null;
        const incompleta = populacoesMedias.some((valor) => valor === null);

        const linhas = fases.map((fase, index): MeanLifeTableRow => {
            const lx = populacoesMedias[index];
            const lxSeguinte = populacoesMedias[index + 1];
            const temTransicao = index < fases.length - 1;
            if (lx === null || l0 === null || l0 <= 0) {
                return {
                    fase: nomesFases[index], lx,
                    dx: temTransicao && lx !== null && lxSeguinte !== null ? lx - lxSeguinte : null,
                    lxPercentual: null, qxPercentual: null, rxPercentual: null,
                    sxPercentual: null, kx: null, mi: null, percentualMi: null,
                };
            }

            const lxPercentual = (lx / l0) * 100;
            if (!temTransicao || lxSeguinte === null) {
                return {
                    fase: nomesFases[index], lx, dx: null, lxPercentual,
                    qxPercentual: null, rxPercentual: null, sxPercentual: null,
                    kx: null, mi: null, percentualMi: null,
                };
            }

            const dx = lx - lxSeguinte;
            const qxPercentual = lx > 0 ? (dx / lx) * 100 : null;
            const rxPercentual = (dx / l0) * 100;
            const sxPercentual = lx > 0 ? (lxSeguinte / lx) * 100 : null;
            const kx = lx > 0 && lxSeguinte > 0
                ? Math.log10(lx) - Math.log10(lxSeguinte)
                : null;
            const mi = sobreviventesAdultos !== null && qxPercentual !== null && qxPercentual < 100
                ? sobreviventesAdultos * (qxPercentual / (100 - qxPercentual))
                : null;

            return {
                fase: nomesFases[index], lx, dx, lxPercentual, qxPercentual,
                rxPercentual, sxPercentual, kx, mi,
                percentualMi: mi !== null ? (mi / l0) * 100 : null,
            };
        });

        const transicoes = linhas.slice(0, -1);
        const maiorK = transicoes.reduce<MeanLifeTableRow | null>(
            (maior, linha) => linha.kx !== null && (maior === null || linha.kx > (maior.kx ?? Number.NEGATIVE_INFINITY))
                ? linha : maior,
            null,
        );
        const maiorMi = transicoes.reduce<MeanLifeTableRow | null>(
            (maior, linha) => linha.mi !== null && (maior === null || linha.mi > (maior.mi ?? Number.NEGATIVE_INFINITY))
                ? linha : maior,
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

    /**
     * Calcula a probabilidade de sobrevivência por n anos (nPx = l_{x+n} / l_x)
     */
    public calculateSurvivalProbability(lxStart: number, lxEnd: number): number {
        if (lxStart <= 0) {
            throw new Error('O número inicial de sobreviventes (lx) deve ser maior que zero.');
        }
        return Number((lxEnd / lxStart).toFixed(6));
    }

    /**
     * Calcula a anuidade vitalícia imediata (ax) dada uma taxa de juros anual (i)
     */
    public calculateWholeLifeAnnuity(
        rows: LifeTableRow[],
        startAge: number,
        interestRate: number
    ): number {
        const baseRow = rows.find((r) => r.age === startAge);
        if (!baseRow || baseRow.lx <= 0) {
            throw new Error(`Idade inicial ${startAge} inválida ou sem sobreviventes na tábua.`);
        }

        const v = 1 / (1 + interestRate); // Fator de desconto financeiro
        let ax = 0;

        for (const row of rows) {
            if (row.age > startAge) {
                const t = row.age - startAge;
                const tPx = row.lx / baseRow.lx;
                ax += Math.pow(v, t) * tPx;
            }
        }

        return Number(ax.toFixed(6));
    }
}
