"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CatalogoRepository = void 0;
const DatabaseConnection_1 = require("../config/DatabaseConnection");
class CatalogoRepository {
    db;
    constructor() {
        this.db = DatabaseConnection_1.DatabaseConnection.getInstance().getClient();
    }
    async listarCulturas() {
        const { data, error } = await this.db
            .from('culturas')
            .select('id, nome, nome_cientifico, familia, descricao, imagem, criado_em')
            .order('nome', { ascending: true });
        if (error) {
            throw new Error(`Erro ao listar culturas no Supabase: ${error.message}`);
        }
        return data || [];
    }
    async encontrarCulturaPorId(id) {
        const { data, error } = await this.db
            .from('culturas')
            .select('id, nome, nome_cientifico, familia, descricao, imagem, criado_em')
            .eq('id', id)
            .maybeSingle();
        if (error) {
            throw new Error(`Erro ao buscar cultura no Supabase: ${error.message}`);
        }
        return data || null;
    }
    async encontrarPragaPorId(id) {
        const { data, error } = await this.db
            .from('pragas')
            .select('id, cultura_id, nome_comum, nome_cientifico, ordem, fase_critica_tipica, descricao, imagem, criado_em')
            .eq('id', id)
            .maybeSingle();
        if (error) {
            throw new Error(`Erro ao buscar praga no Supabase: ${error.message}`);
        }
        return data || null;
    }
    async listarPragasPorCultura(culturaId) {
        const { data, error } = await this.db
            .from('pragas')
            .select('id, cultura_id, nome_comum, nome_cientifico, ordem, fase_critica_tipica, descricao, imagem, criado_em')
            .eq('cultura_id', culturaId)
            .order('nome_comum', { ascending: true });
        if (error) {
            throw new Error(`Erro ao listar pragas no Supabase: ${error.message}`);
        }
        return data || [];
    }
    async contarPragasPorCultura() {
        const { data, error } = await this.db.from('pragas').select('cultura_id');
        if (error) {
            throw new Error(`Erro ao contar pragas no Supabase: ${error.message}`);
        }
        const contagem = new Map();
        for (const row of data || []) {
            const culturaId = row.cultura_id;
            contagem.set(culturaId, (contagem.get(culturaId) || 0) + 1);
        }
        return contagem;
    }
    async listarAreasUnirv() {
        const { data, error } = await this.db.from('areas_experimentais')
            .select('*').order('nome_curto', { ascending: true });
        if (error)
            throw new Error(`Erro ao listar áreas experimentais UniRV no Supabase: ${error.message}`);
        return data || [];
    }
}
exports.CatalogoRepository = CatalogoRepository;
