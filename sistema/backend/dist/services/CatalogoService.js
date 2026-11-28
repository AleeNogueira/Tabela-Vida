"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CatalogoService = void 0;
const CatalogoRepository_1 = require("../repositories/CatalogoRepository");
class CatalogoService {
    repository;
    constructor() {
        this.repository = new CatalogoRepository_1.CatalogoRepository();
    }
    async listarCulturas() {
        const [rows, contagem] = await Promise.all([
            this.repository.listarCulturas(),
            this.repository.contarPragasPorCultura(),
        ]);
        return rows.map((row) => this.mapCultura(row, contagem.get(row.id) || 0));
    }
    async listarPragasDaCultura(culturaId) {
        const cultura = await this.repository.encontrarCulturaPorId(culturaId);
        if (!cultura) {
            const error = new Error(`Cultura '${culturaId}' não encontrada.`);
            error.statusCode = 404;
            throw error;
        }
        const rows = await this.repository.listarPragasPorCultura(culturaId);
        return rows.map((row) => this.mapPraga(row));
    }
    async obterCultura(id) {
        const row = await this.repository.encontrarCulturaPorId(id);
        if (!row) {
            return null;
        }
        const contagem = await this.repository.contarPragasPorCultura();
        return this.mapCultura(row, contagem.get(row.id) || 0);
    }
    async obterPraga(id) {
        const row = await this.repository.encontrarPragaPorId(id);
        return row ? this.mapPraga(row) : null;
    }
    async obterPragaDaCultura(culturaId, pragaId) {
        const row = await this.repository.encontrarPragaPorId(pragaId);
        if (!row || row.cultura_id !== culturaId) {
            return null;
        }
        return this.mapPraga(row);
    }
    async listarAreasUnirv() {
        const rows = await this.repository.listarAreasUnirv();
        return rows.map((row) => ({
            id: row.id,
            nomeEstacao: row.nome_curto || row.nome,
            localizacao: [row.dms_lat, row.dms_lng, 'Rio Verde, GO'].filter(Boolean).join(' · '),
            latitude: Number(row.latitude),
            longitude: Number(row.longitude),
            hectares: row.area_hectares == null ? null : Number(row.area_hectares),
        }));
    }
    mapCultura(row, quantidadePragas) {
        return {
            id: row.id,
            nomeComum: row.nome,
            nomeCientifico: row.nome_cientifico,
            familiaBotanica: row.familia,
            descricaoAgronomica: row.descricao,
            quantidadePragas,
            imagemUrl: row.imagem || null,
        };
    }
    mapPraga(row) {
        const { ordem, familia } = this.separarTaxonomia(row.ordem);
        return {
            id: row.id,
            nomeVulgar: row.nome_comum,
            nomeCientifico: row.nome_cientifico,
            ordemTaxonomica: ordem,
            familiaTaxonomica: familia,
            descricaoDanoEconomico: row.descricao,
            nivelImportancia: 'PRINCIPAL_CHAVE',
            fasesCicloVida: this.fasesPorOrdem(ordem),
            imagemUrl: row.imagem || null,
        };
    }
    separarTaxonomia(ordemBruta) {
        const partes = ordemBruta.split(':').map((parte) => parte.trim());
        return {
            ordem: partes[0] || ordemBruta,
            familia: partes[1] || '',
        };
    }
    fasesPorOrdem(ordem) {
        const chave = ordem.toLowerCase();
        if (chave.includes('lepidoptera') || chave.includes('coleoptera') || chave.includes('diptera')) {
            return ['Ovo', 'Larva', 'Pupa', 'Adulto'].map((fase, index) => chave.includes('lepidoptera') && index === 1 ? 'Lagarta' : fase);
        }
        if (chave.includes('hemiptera') || chave.includes('thysanoptera')) {
            return ['Ovo', 'Ninfa', 'Adulto'];
        }
        return ['Ovo', 'Ninfa', 'Adulto'];
    }
}
exports.CatalogoService = CatalogoService;
