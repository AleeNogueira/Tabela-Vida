"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CenarioRepository = void 0;
const DatabaseConnection_1 = require("../config/DatabaseConnection");
class CenarioRepository {
    db;
    tableName = 'cenarios_analiticos';
    constructor() {
        this.db = DatabaseConnection_1.DatabaseConnection.getInstance().getClient();
    }
    async inserir(cenario) {
        const agora = new Date().toISOString();
        const registro = {
            ...cenario,
            observacoes: cenario.observacoes ?? null,
            criado_em: agora,
            atualizado_em: agora,
        };
        let { data, error } = await this.db
            .from(this.tableName)
            .insert(registro)
            .select('*')
            .single();
        // Keep scenario creation available when the optional mode migration has
        // not yet been applied to an existing Supabase project.
        if (error && this.colunaModoAusente(error)) {
            const { modo_inicio: _modoInicio, ...registroCompativel } = registro;
            ({ data, error } = await this.db
                .from(this.tableName)
                .insert(registroCompativel)
                .select('*')
                .single());
        }
        if (error) {
            throw new Error(`Erro ao criar cenário no Supabase: ${error.message}`);
        }
        return data;
    }
    colunaModoAusente(error) {
        return ['42703', 'PGRST204'].includes(error.code || '') ||
            /modo_inicio.*(column|schema cache)|column.*modo_inicio/i.test(error.message || '');
    }
    async listar() {
        const { data, error } = await this.db.from(this.tableName).select('*').order('criado_em', { ascending: false });
        if (error)
            throw new Error(`Erro ao listar cenários no Supabase: ${error.message}`);
        return (data || []);
    }
    async encontrarPorId(id) {
        const { data, error } = await this.db.from(this.tableName).select('*').eq('id', id).maybeSingle();
        if (error)
            throw new Error(`Erro ao buscar cenário no Supabase: ${error.message}`);
        return data || null;
    }
    async atualizar(id, campos) {
        const { data, error } = await this.db.from(this.tableName)
            .update({ ...campos, atualizado_em: new Date().toISOString() }).eq('id', id).select('*').maybeSingle();
        if (error)
            throw new Error(`Erro ao atualizar cenário no Supabase: ${error.message}`);
        return data || null;
    }
    async excluir(id) {
        const { data, error } = await this.db.from(this.tableName).delete().eq('id', id).select('id').maybeSingle();
        if (error)
            throw new Error(`Erro ao excluir cenário no Supabase: ${error.message}`);
        return !!data;
    }
    async ativar(id) {
        const existente = await this.encontrarPorId(id);
        if (!existente)
            return null;
        const { error: desativacaoErro } = await this.db.from(this.tableName)
            .update({ ativo: false, atualizado_em: new Date().toISOString() }).eq('ativo', true);
        if (desativacaoErro)
            throw new Error(`Erro ao desativar cenário ativo: ${desativacaoErro.message}`);
        const { data, error } = await this.db.from(this.tableName)
            .update({ ativo: true, atualizado_em: new Date().toISOString() }).eq('id', id).select('*').maybeSingle();
        if (error)
            throw new Error(`Erro ao ativar cenário: ${error.message}`);
        return data || null;
    }
    async encontrarUsuarioIdPorNome(nome) {
        const { data, error } = await this.db
            .from('usuarios')
            .select('id, nome')
            .ilike('nome', nome.trim());
        if (error) {
            throw new Error(`Erro ao buscar usuário no Supabase: ${error.message}`);
        }
        const exact = (data || []).find((usuario) => String(usuario.nome).trim().toLowerCase() === nome.trim().toLowerCase());
        return exact ? Number(exact.id) : null;
    }
    async desativarOutros() {
        const { error } = await this.db
            .from(this.tableName)
            .update({ ativo: false, atualizado_em: new Date().toISOString() })
            .eq('ativo', true);
        if (error) {
            throw new Error(`Erro ao desativar cenários ativos: ${error.message}`);
        }
    }
}
exports.CenarioRepository = CenarioRepository;
