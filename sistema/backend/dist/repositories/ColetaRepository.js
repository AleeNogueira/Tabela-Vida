"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ColetaRepository = void 0;
const DatabaseConnection_1 = require("../config/DatabaseConnection");
class ColetaRepository {
    db;
    tableName = 'coletas_cenarios';
    constructor() {
        this.db = DatabaseConnection_1.DatabaseConnection.getInstance().getClient();
    }
    async encontrar(cenarioId) {
        const { data, error } = await this.db.from(this.tableName)
            .select('cenario_id, dados, atualizado_em').eq('cenario_id', cenarioId).maybeSingle();
        if (error && this.tabelaAusente(error))
            return null;
        if (error)
            throw new Error(`Erro ao carregar coleta no Supabase: ${error.message}`);
        return data || null;
    }
    async salvar(cenarioId, dados) {
        const { data, error } = await this.db.from(this.tableName).upsert({
            cenario_id: cenarioId,
            dados,
            atualizado_em: new Date().toISOString(),
        }, { onConflict: 'cenario_id' }).select('cenario_id, dados, atualizado_em').single();
        if (error && this.tabelaAusente(error)) {
            throw new Error('A persistência de coleta ainda não está configurada. Execute sistema/backend/migrations/002_coletas_cenarios.sql no Supabase.');
        }
        if (error)
            throw new Error(`Erro ao salvar coleta no Supabase: ${error.message}`);
        return data;
    }
    tabelaAusente(error) {
        return error.code === 'PGRST205' || error.code === '42P01' || /coletas_cenarios.*(not found|does not exist)|relation .*coletas_cenarios.*does not exist/i.test(error.message || '');
    }
}
exports.ColetaRepository = ColetaRepository;
