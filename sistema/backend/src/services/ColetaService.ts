import { CatalogoService } from './CatalogoService';
import { CenarioRepository } from '../repositories/CenarioRepository';
import { ColetaRepository } from '../repositories/ColetaRepository';
import { LifeTableMathEngine, type CompleteAnalysisResult, type CorrelationMatrixResult, type LinearRegressionAnovaResult, type MeanLifeTableResult } from '../domain/LifeTableMathEngine';
import { ApiError } from '../middlewares/ApiError';

export interface FaseColetaDto {
    id: string;
    nome: string;
}

export interface PontoAmostralDto {
    numero: number;
    latitude: number | null;
    longitude: number | null;
    contagens: Record<string, number | null>;
}

export interface TalhaoColetaDto {
    numero: number;
    areaExperimentalId?: string | null;
    pontos: PontoAmostralDto[];
}

export interface ColetaCenarioDto {
    cenarioId: string;
    fases: FaseColetaDto[];
    talhoes: TalhaoColetaDto[];
    atualizadoEm: string | null;
}

export class ColetaService {
    private readonly coletas = new ColetaRepository();
    private readonly cenarios = new CenarioRepository();
    private readonly catalogo = new CatalogoService();
    private readonly lifeTableMath = new LifeTableMathEngine();

    public async obter(cenarioId: string): Promise<ColetaCenarioDto> {
        const cenario = await this.cenarios.encontrarPorId(cenarioId);
        if (!cenario) this.naoEncontrado(`Cenário '${cenarioId}' não encontrado.`);

        const salva = await this.coletas.encontrar(cenarioId);
        if (salva) return {
            ...salva.dados,
            cenarioId,
            atualizadoEm: salva.atualizado_em,
            talhoes: salva.dados.talhoes.map((talhao) => ({ ...talhao, areaExperimentalId: talhao.areaExperimentalId ?? null })),
        };

        const praga = await this.catalogo.obterPragaDaCultura(cenario.cultura_id, cenario.praga_id);
        if (!praga) this.naoEncontrado(`Praga do cenário '${cenarioId}' não encontrada no catálogo.`);

        const fases = praga.fasesCicloVida.map((nome, index) => ({ id: `fase-inicial-${index + 1}`, nome }));
        const talhoes = Array.from({ length: cenario.num_talhoes }, (_, i) => ({
            numero: i + 1,
            areaExperimentalId: null,
            pontos: Array.from({ length: cenario.num_amostras_por_talhao }, (_unused, j) => ({
                numero: j + 1,
                latitude: null,
                longitude: null,
                contagens: Object.fromEntries(fases.map((fase) => [fase.id, null])),
            })),
        }));
        return { cenarioId, fases, talhoes, atualizadoEm: null };
    }

    public async salvar(cenarioId: string, dados: ColetaCenarioDto): Promise<ColetaCenarioDto> {
        const cenario = await this.cenarios.encontrarPorId(cenarioId);
        if (!cenario) this.naoEncontrado(`Cenário '${cenarioId}' não encontrado.`);
        this.validar(dados);
        const registro: ColetaCenarioDto = { ...dados, cenarioId, atualizadoEm: null };
        const salvo = await this.coletas.salvar(cenarioId, registro);
        return { ...salvo.dados, atualizadoEm: salvo.atualizado_em };
    }

    public async obterTabelaMedia(cenarioId: string): Promise<MeanLifeTableResult> {
        const coleta = await this.obter(cenarioId);
        const talhoes = coleta.talhoes.map((talhao) => ({
            talhao: talhao.numero,
            fases: coleta.fases.map((fase) => ({
                fase: fase.nome,
                lx: !talhao.pontos.length || talhao.pontos.some((ponto) =>
                    ponto.contagens[fase.id] === null || ponto.contagens[fase.id] === undefined
                )
                    ? null
                    : talhao.pontos.reduce((soma, ponto) => soma + (ponto.contagens[fase.id] ?? 0), 0),
            })),
        }));
        return this.lifeTableMath.computeMeanLifeTable(talhoes);
    }

    public async obterMatrizCorrelacao(cenarioId: string): Promise<CorrelationMatrixResult> {
        const coleta = await this.obter(cenarioId);
        const talhoes = coleta.talhoes.map((talhao) => ({
            talhao: talhao.numero,
            fases: coleta.fases.map((fase) => ({
                fase: fase.nome,
                lx: !talhao.pontos.length || talhao.pontos.some((ponto) =>
                    ponto.contagens[fase.id] === null || ponto.contagens[fase.id] === undefined
                )
                    ? null
                    : talhao.pontos.reduce((soma, ponto) => soma + (ponto.contagens[fase.id] ?? 0), 0),
            })),
        }));
        return this.lifeTableMath.computeCorrelationMatrix(talhoes);
    }

    public async obterRegressaoAnova(cenarioId: string): Promise<LinearRegressionAnovaResult> {
        const coleta = await this.obter(cenarioId);
        const talhoes = coleta.talhoes.map((talhao) => ({
            talhao: talhao.numero,
            fases: coleta.fases.map((fase) => ({
                fase: fase.nome,
                lx: !talhao.pontos.length || talhao.pontos.some((ponto) =>
                    ponto.contagens[fase.id] === null || ponto.contagens[fase.id] === undefined
                )
                    ? null
                    : talhao.pontos.reduce((soma, ponto) => soma + (ponto.contagens[fase.id] ?? 0), 0),
            })),
        }));
        return this.lifeTableMath.linearRegressionAnova(talhoes);
    }

    public async obterAnaliseCompleta(cenarioId: string): Promise<CompleteAnalysisResult> {
        const coleta = await this.obter(cenarioId);
        const talhoes = coleta.talhoes.map((talhao) => ({
            talhao: talhao.numero,
            fases: coleta.fases.map((fase) => ({
                fase: fase.nome,
                lx: !talhao.pontos.length || talhao.pontos.some((ponto) =>
                    ponto.contagens[fase.id] === null || ponto.contagens[fase.id] === undefined
                )
                    ? null
                    : talhao.pontos.reduce((soma, ponto) => soma + (ponto.contagens[fase.id] ?? 0), 0),
            })),
        }));
        return this.lifeTableMath.computeCompleteAnalysis(talhoes);
    }

    public async moverRegiaoTalhao(cenarioId: string, talhaoNumero: number, latitude: number, longitude: number): Promise<ColetaCenarioDto> {
        if (!Number.isInteger(talhaoNumero) || talhaoNumero < 1) this.badRequest('O número do talhão é inválido.');
        this.validarCoordenada(latitude, -90, 90, 'latitude');
        this.validarCoordenada(longitude, -180, 180, 'longitude');
        const coleta = await this.obter(cenarioId);
        const talhao = coleta.talhoes.find((item) => item.numero === talhaoNumero);
        if (!talhao) this.naoEncontrado(`Talhão ${talhaoNumero} não encontrado no cenário '${cenarioId}'.`);

        const georreferenciados = talhao.pontos.filter((ponto) => ponto.latitude !== null && ponto.longitude !== null);
        let pontosAtualizados;
        if (georreferenciados.length === 0) {
            pontosAtualizados = talhao.pontos.map((ponto) => ({ ...ponto, latitude, longitude }));
        } else {
            const centroLatitude = georreferenciados.reduce((soma, ponto) => soma + ponto.latitude!, 0) / georreferenciados.length;
            const centroLongitude = georreferenciados.reduce((soma, ponto) => soma + ponto.longitude!, 0) / georreferenciados.length;
            const deltaLatitude = latitude - centroLatitude;
            const deltaLongitude = longitude - centroLongitude;
            pontosAtualizados = talhao.pontos.map((ponto) => ({
                ...ponto,
                latitude: ponto.latitude === null ? latitude : ponto.latitude + deltaLatitude,
                longitude: ponto.longitude === null ? longitude : ponto.longitude + deltaLongitude,
            }));
        }

        const areas = await this.catalogo.listarAreasUnirv();
        const areaMaisProxima = areas.reduce<(typeof areas)[number] | null>((maisProxima, area) => {
            if (!maisProxima) return area;
            return this.distanciaMetros(latitude, longitude, area.latitude, area.longitude) <
                this.distanciaMetros(latitude, longitude, maisProxima.latitude, maisProxima.longitude)
                ? area : maisProxima;
        }, null);

        const atualizada: ColetaCenarioDto = {
            ...coleta,
            atualizadoEm: null,
            talhoes: coleta.talhoes.map((item) => item.numero === talhaoNumero
                ? { ...item, areaExperimentalId: areaMaisProxima?.id ?? null, pontos: pontosAtualizados }
                : item),
        };
        return this.salvar(cenarioId, atualizada);
    }

    private distanciaMetros(lat1: number, lon1: number, lat2: number, lon2: number): number {
        const paraRad = (graus: number) => (graus * Math.PI) / 180;
        const dLat = paraRad(lat2 - lat1);
        const dLon = paraRad(lon2 - lon1);
        const a = Math.sin(dLat / 2) ** 2 + Math.cos(paraRad(lat1)) * Math.cos(paraRad(lat2)) * Math.sin(dLon / 2) ** 2;
        return 6_371_000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    private validar(dados: ColetaCenarioDto): void {
        if (!dados || !Array.isArray(dados.fases) || dados.fases.length < 1 || dados.fases.length > 30) {
            this.badRequest('A coleta deve conter entre 1 e 30 fases.');
        }
        const ids = new Set<string>();
        const nomes = new Set<string>();
        for (const fase of dados.fases) {
            const id = String(fase?.id || '').trim();
            const nome = String(fase?.nome || '').trim();
            if (!id || id.length > 100 || !nome || nome.length > 60) this.badRequest('Cada fase deve ter identificador e nome válidos (até 60 caracteres).');
            if (ids.has(id)) this.badRequest('Os identificadores das fases devem ser únicos.');
            if (nomes.has(nome.toLocaleLowerCase('pt-BR'))) this.badRequest('Não é possível cadastrar fases com o mesmo nome.');
            ids.add(id);
            nomes.add(nome.toLocaleLowerCase('pt-BR'));
        }
        if (!Array.isArray(dados.talhoes) || dados.talhoes.length < 1 || dados.talhoes.length > 50) {
            this.badRequest('A coleta deve conter entre 1 e 50 talhões.');
        }
        const numerosTalhao = new Set<number>();
        for (const talhao of dados.talhoes) {
            if (!Number.isInteger(talhao?.numero) || talhao.numero < 1 || numerosTalhao.has(talhao.numero)) {
                this.badRequest('Os números dos talhões devem ser inteiros positivos e únicos.');
            }
            numerosTalhao.add(talhao.numero);
            if (talhao.areaExperimentalId !== undefined && talhao.areaExperimentalId !== null && (typeof talhao.areaExperimentalId !== 'string' || talhao.areaExperimentalId.length > 100)) {
                this.badRequest(`A área experimental do Talhão ${talhao.numero} é inválida.`);
            }
            if (!Array.isArray(talhao.pontos) || talhao.pontos.length < 1 || talhao.pontos.length > 100) {
                this.badRequest(`O Talhão ${talhao.numero} deve conter entre 1 e 100 pontos amostrais.`);
            }
            const numerosPonto = new Set<number>();
            for (const ponto of talhao.pontos) {
                if (!Number.isInteger(ponto?.numero) || ponto.numero < 1 || numerosPonto.has(ponto.numero)) {
                    this.badRequest(`Os pontos do Talhão ${talhao.numero} devem ter números inteiros positivos e únicos.`);
                }
                numerosPonto.add(ponto.numero);
                this.validarCoordenada(ponto.latitude, -90, 90, 'latitude');
                this.validarCoordenada(ponto.longitude, -180, 180, 'longitude');
                if (!ponto.contagens || typeof ponto.contagens !== 'object') this.badRequest('Cada ponto precisa conter contagens por fase.');
                for (const [faseId, quantidade] of Object.entries(ponto.contagens)) {
                    if (!ids.has(faseId)) this.badRequest(`Contagem vinculada a uma fase inexistente: '${faseId}'.`);
                    if (quantidade !== null && (!Number.isInteger(quantidade) || quantidade < 0)) {
                        this.badRequest('As contagens devem ser inteiros maiores ou iguais a zero.');
                    }
                }
                for (const id of ids) {
                    if (!(id in ponto.contagens)) this.badRequest('Cada ponto deve ter uma contagem (ou campo vazio) para todas as fases.');
                }
            }
        }
    }

    private validarCoordenada(valor: number | null, minimo: number, maximo: number, nome: string): void {
        if (valor !== null && (!Number.isFinite(valor) || valor < minimo || valor > maximo)) {
            this.badRequest(`A ${nome} deve estar entre ${minimo} e ${maximo}.`);
        }
    }

    private badRequest(mensagem: string): never {
        throw new ApiError(mensagem, 400);
    }

    private naoEncontrado(mensagem: string): never {
        throw new ApiError(mensagem, 404);
    }
}
