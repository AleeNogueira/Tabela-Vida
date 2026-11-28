"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CenarioService = void 0;
const CatalogoService_1 = require("./CatalogoService");
const CenarioRepository_1 = require("../repositories/CenarioRepository");
const ColetaRepository_1 = require("../repositories/ColetaRepository");
const crypto_1 = require("crypto");
class CenarioService {
    repository;
    coletaRepository;
    catalogo;
    constructor() {
        this.repository = new CenarioRepository_1.CenarioRepository();
        this.coletaRepository = new ColetaRepository_1.ColetaRepository();
        this.catalogo = new CatalogoService_1.CatalogoService();
    }
    async criarCenario(payload) {
        const nomeCenario = String(payload.nomeCenario || '').trim();
        const criadoPor = String(payload.criadoPor || '').trim();
        const quantidadeTalhoes = Number(payload.quantidadeTalhoes);
        const amostrasPorTalhao = Number(payload.amostrasPorTalhao);
        const modoInicio = payload.modoInicio;
        const culturaId = String(payload.culturaId || payload.cultura?.id || '').trim();
        const pragaId = String(payload.pragaId || payload.praga?.id || '').trim();
        this.validarCamposObrigatorios({
            nomeCenario,
            criadoPor,
            quantidadeTalhoes,
            amostrasPorTalhao,
            modoInicio,
            culturaId,
            pragaId,
        });
        const cultura = await this.catalogo.obterCultura(culturaId);
        if (!cultura) {
            const error = new Error(`Cultura '${culturaId}' não encontrada.`);
            error.statusCode = 404;
            throw error;
        }
        const praga = await this.catalogo.obterPragaDaCultura(culturaId, pragaId);
        if (!praga) {
            const error = new Error(`Praga '${pragaId}' não encontrada para a cultura '${culturaId}'.`);
            error.statusCode = 404;
            throw error;
        }
        const usuarioId = await this.repository.encontrarUsuarioIdPorNome(criadoPor);
        const id = this.gerarId(culturaId, pragaId);
        const row = await this.repository.inserir({
            id,
            nome: nomeCenario,
            usuario_id: usuarioId,
            usuario_nome: criadoPor,
            cultura_id: culturaId,
            praga_id: pragaId,
            // This FK is optional. Do not invent an area ID when the wizard has
            // not asked the user to select one.
            area_experimental_id: payload.areaExperimentalId || null,
            num_talhoes: quantidadeTalhoes,
            num_amostras_por_talhao: amostrasPorTalhao,
            observacoes: payload.observacoes ?? null,
            ativo: true,
            modo_inicio: modoInicio,
        });
        await this.repository.desativarOutros();
        const cenarioAtivo = await this.repository.ativar(row.id);
        if (!cenarioAtivo) {
            const error = new Error('O cenário foi criado, mas não foi possível ativá-lo.');
            error.statusCode = 500;
            throw error;
        }
        const quantidadeFases = praga.fasesCicloVida.length;
        const totalPontosGeorreferenciados = quantidadeTalhoes * amostrasPorTalhao;
        const totalCelulasContagem = totalPontosGeorreferenciados * quantidadeFases;
        const registrosLx = [];
        return {
            id: cenarioAtivo.id,
            nomeCenario: cenarioAtivo.nome,
            criadoPor: cenarioAtivo.usuario_nome,
            quantidadeTalhoes: cenarioAtivo.num_talhoes,
            amostrasPorTalhao: cenarioAtivo.num_amostras_por_talhao,
            quantidadeFases,
            totalPontosGeorreferenciados,
            totalCelulasContagem,
            modoInicio,
            cultura,
            praga,
            ativo: cenarioAtivo.ativo,
            criadoEm: cenarioAtivo.criado_em,
            observacoes: cenarioAtivo.observacoes || '',
            registrosLx,
        };
    }
    async listarCenarios() {
        const rows = await this.repository.listar();
        return Promise.all(rows.map((row) => this.mapearCenario(row)));
    }
    async atualizarCenario(id, payload) {
        const existente = await this.repository.encontrarPorId(id);
        if (!existente)
            return null;
        const campos = {};
        if (payload.nomeCenario !== undefined)
            campos.nome = this.validarTexto(payload.nomeCenario, 'O nome do cenário é obrigatório.');
        if (payload.criadoPor !== undefined)
            campos.usuario_nome = this.validarTexto(payload.criadoPor, 'O campo "criado por" é obrigatório.');
        if (payload.criadoEm !== undefined) {
            const data = new Date(payload.criadoEm);
            if (Number.isNaN(data.getTime()))
                this.badRequest('A data de criação é inválida.');
            campos.criado_em = data.toISOString();
        }
        if (payload.observacoes !== undefined)
            campos.observacoes = payload.observacoes || null;
        const row = await this.repository.atualizar(id, campos);
        return row ? this.mapearCenario(row) : null;
    }
    async excluirCenario(id) { return this.repository.excluir(id); }
    async ativarCenario(id) {
        const row = await this.repository.ativar(id);
        return row ? this.mapearCenario(row) : null;
    }
    async duplicarCenario(id) {
        const original = await this.repository.encontrarPorId(id);
        if (!original)
            return null;
        const row = await this.repository.inserir({
            id: this.gerarId(original.cultura_id, original.praga_id),
            nome: `${original.nome} (cópia)`, usuario_id: original.usuario_id,
            usuario_nome: original.usuario_nome, cultura_id: original.cultura_id,
            praga_id: original.praga_id, area_experimental_id: original.area_experimental_id,
            num_talhoes: original.num_talhoes,
            num_amostras_por_talhao: original.num_amostras_por_talhao, ativo: false,
            observacoes: original.observacoes,
            modo_inicio: original.modo_inicio || 'planilha_zerada',
        });
        const coletaOriginal = await this.coletaRepository.encontrar(id);
        if (coletaOriginal) {
            await this.coletaRepository.salvar(row.id, {
                ...coletaOriginal.dados,
                cenarioId: row.id,
                atualizadoEm: null,
            });
        }
        return this.mapearCenario(row);
    }
    async mapearCenario(row) {
        const [cultura, pragaCatalogo, coletaSalva] = await Promise.all([
            this.catalogo.obterCultura(row.cultura_id),
            this.catalogo.obterPragaDaCultura(row.cultura_id, row.praga_id),
            this.coletaRepository.encontrar(row.id),
        ]);
        const praga = pragaCatalogo && coletaSalva
            ? { ...pragaCatalogo, fasesCicloVida: coletaSalva.dados.fases.map((fase) => fase.nome) }
            : pragaCatalogo;
        if (!cultura || !praga) {
            const error = new Error(`Catálogo associado ao cenário '${row.id}' não foi encontrado.`);
            error.statusCode = 409;
            throw error;
        }
        const quantidadeFases = praga.fasesCicloVida.length;
        const quantidadeTalhoes = coletaSalva?.dados.talhoes.length ?? row.num_talhoes;
        const amostrasPorTalhao = coletaSalva?.dados.talhoes[0]?.pontos.length ?? row.num_amostras_por_talhao;
        const totalPontosGeorreferenciados = quantidadeTalhoes * amostrasPorTalhao;
        const registrosLx = [];
        for (const talhao of coletaSalva?.dados.talhoes ?? []) {
            for (const fase of coletaSalva?.dados.fases ?? []) {
                if (talhao.pontos.some((ponto) => ponto.contagens[fase.id] === null || ponto.contagens[fase.id] === undefined))
                    continue;
                registrosLx.push({
                    talhao: talhao.numero,
                    fase: fase.nome,
                    quantidadeVivos: talhao.pontos.reduce((soma, ponto) => soma + (ponto.contagens[fase.id] ?? 0), 0),
                });
            }
        }
        return {
            id: row.id, nomeCenario: row.nome, criadoPor: row.usuario_nome,
            quantidadeTalhoes, amostrasPorTalhao,
            quantidadeFases, totalPontosGeorreferenciados,
            totalCelulasContagem: totalPontosGeorreferenciados * quantidadeFases,
            modoInicio: row.modo_inicio || 'planilha_zerada', cultura, praga,
            ativo: row.ativo, criadoEm: row.criado_em, observacoes: row.observacoes || '', registrosLx,
        };
    }
    validarTexto(valor, mensagem) {
        const texto = String(valor || '').trim();
        if (!texto)
            this.badRequest(mensagem);
        return texto;
    }
    validarCamposObrigatorios(input) {
        if (!input.nomeCenario) {
            this.badRequest('O nome do cenário é obrigatório.');
        }
        if (!input.criadoPor) {
            this.badRequest('O campo "criado por" é obrigatório.');
        }
        if (!Number.isInteger(input.quantidadeTalhoes) || input.quantidadeTalhoes < 2 || input.quantidadeTalhoes > 50) {
            this.badRequest('A quantidade de talhões deve ser um inteiro entre 2 e 50.');
        }
        if (!Number.isInteger(input.amostrasPorTalhao) ||
            input.amostrasPorTalhao < 1 ||
            input.amostrasPorTalhao > 100) {
            this.badRequest('A quantidade de amostras por talhão deve ser um inteiro entre 1 e 100.');
        }
        if (input.modoInicio !== 'experimental' && input.modoInicio !== 'planilha_zerada') {
            this.badRequest('O modo de início deve ser "experimental" ou "planilha_zerada".');
        }
        if (!input.culturaId) {
            this.badRequest('A cultura é obrigatória.');
        }
        if (!input.pragaId) {
            this.badRequest('A praga é obrigatória.');
        }
    }
    badRequest(message) {
        const error = new Error(message);
        error.statusCode = 400;
        throw error;
    }
    gerarId(culturaId, pragaId) {
        return `cen-${(0, crypto_1.randomUUID)()}`;
    }
}
exports.CenarioService = CenarioService;
