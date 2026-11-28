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

export class LifeTableMathEngine {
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