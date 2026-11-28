import { SupabaseClient } from '@supabase/supabase-js';
import { DatabaseConnection } from '../config/DatabaseConnection';
import type { ColetaCenarioDto } from '../services/ColetaService';

interface ColetaRow {
    cenario_id: string;
    dados: ColetaCenarioDto;
    atualizado_em: string;
}

export class ColetaRepository {
    private readonly db: SupabaseClient;
    private readonly tableName = 'coletas_cenarios';

    constructor() {
        this.db = DatabaseConnection.getInstance().getClient();
    }

    public async encontrar(cenarioId: string): Promise<ColetaRow | null> {
        const { data, error } = await this.db.from(this.tableName)
            .select('cenario_id, dados, atualizado_em').eq('cenario_id', cenarioId).maybeSingle();
        if (error && this.tabelaAusente(error)) return null;
        if (error) throw new Error(`Erro ao carregar coleta no Supabase: ${error.message}`);
        return (data as ColetaRow) || null;
    }

    public async salvar(cenarioId: string, dados: ColetaCenarioDto): Promise<ColetaRow> {
        const { data, error } = await this.db.from(this.tableName).upsert({
            cenario_id: cenarioId,
            dados,
            atualizado_em: new Date().toISOString(),
        }, { onConflict: 'cenario_id' }).select('cenario_id, dados, atualizado_em').single();
        if (error && this.tabelaAusente(error)) {
            throw new Error('A persistência de coleta ainda não está configurada. Execute sistema/backend/migrations/002_coletas_cenarios.sql no Supabase.');
        }
        if (error) throw new Error(`Erro ao salvar coleta no Supabase: ${error.message}`);
        return data as ColetaRow;
    }

    private tabelaAusente(error: { code?: string; message?: string }): boolean {
        return error.code === 'PGRST205' || error.code === '42P01' || /coletas_cenarios.*(not found|does not exist)|relation .*coletas_cenarios.*does not exist/i.test(error.message || '');
    }
}
