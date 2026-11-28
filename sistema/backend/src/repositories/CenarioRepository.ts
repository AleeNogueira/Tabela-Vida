import { SupabaseClient } from '@supabase/supabase-js';
import { DatabaseConnection } from '../config/DatabaseConnection';

export interface CenarioAnaliticoRow {
    id: string;
    nome: string;
    usuario_id: number | null;
    usuario_nome: string;
    cultura_id: string;
    praga_id: string;
    area_experimental_id: string | null;
    num_talhoes: number;
    num_amostras_por_talhao: number;
    observacoes: string | null;
    ativo: boolean;
    criado_em: string;
    atualizado_em: string;
    modo_inicio?: 'experimental' | 'planilha_zerada';
}

export interface NovoCenarioAnalitico {
    id: string;
    nome: string;
    usuario_id: number | null;
    usuario_nome: string;
    cultura_id: string;
    praga_id: string;
    area_experimental_id: string | null;
    num_talhoes: number;
    num_amostras_por_talhao: number;
    observacoes?: string | null;
    ativo: boolean;
    modo_inicio: 'experimental' | 'planilha_zerada';
}

export class CenarioRepository {
    private db: SupabaseClient;
    private readonly tableName = 'cenarios_analiticos';

    constructor() {
        this.db = DatabaseConnection.getInstance().getClient();
    }

    public async inserir(cenario: NovoCenarioAnalitico): Promise<CenarioAnaliticoRow> {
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

        return data as CenarioAnaliticoRow;
    }

    private colunaModoAusente(error: { code?: string; message?: string }): boolean {
        return ['42703', 'PGRST204'].includes(error.code || '') ||
            /modo_inicio.*(column|schema cache)|column.*modo_inicio/i.test(error.message || '');
    }

    public async listar(): Promise<CenarioAnaliticoRow[]> {
        const { data, error } = await this.db.from(this.tableName).select('*').order('criado_em', { ascending: false });
        if (error) throw new Error(`Erro ao listar cenários no Supabase: ${error.message}`);
        return (data || []) as CenarioAnaliticoRow[];
    }

    public async encontrarPorId(id: string): Promise<CenarioAnaliticoRow | null> {
        const { data, error } = await this.db.from(this.tableName).select('*').eq('id', id).maybeSingle();
        if (error) throw new Error(`Erro ao buscar cenário no Supabase: ${error.message}`);
        return (data as CenarioAnaliticoRow) || null;
    }

    public async atualizar(id: string, campos: Partial<Pick<CenarioAnaliticoRow, 'nome' | 'usuario_nome' | 'criado_em' | 'observacoes'>>): Promise<CenarioAnaliticoRow | null> {
        const { data, error } = await this.db.from(this.tableName)
            .update({ ...campos, atualizado_em: new Date().toISOString() }).eq('id', id).select('*').maybeSingle();
        if (error) throw new Error(`Erro ao atualizar cenário no Supabase: ${error.message}`);
        return (data as CenarioAnaliticoRow) || null;
    }

    public async excluir(id: string): Promise<boolean> {
        const { data, error } = await this.db.from(this.tableName).delete().eq('id', id).select('id').maybeSingle();
        if (error) throw new Error(`Erro ao excluir cenário no Supabase: ${error.message}`);
        return !!data;
    }

    public async ativar(id: string): Promise<CenarioAnaliticoRow | null> {
        const existente = await this.encontrarPorId(id);
        if (!existente) return null;
        const { error: desativacaoErro } = await this.db.from(this.tableName)
            .update({ ativo: false, atualizado_em: new Date().toISOString() }).eq('ativo', true);
        if (desativacaoErro) throw new Error(`Erro ao desativar cenário ativo: ${desativacaoErro.message}`);
        const { data, error } = await this.db.from(this.tableName)
            .update({ ativo: true, atualizado_em: new Date().toISOString() }).eq('id', id).select('*').maybeSingle();
        if (error) throw new Error(`Erro ao ativar cenário: ${error.message}`);
        return (data as CenarioAnaliticoRow) || null;
    }

    public async encontrarUsuarioIdPorNome(nome: string): Promise<number | null> {
        const { data, error } = await this.db
            .from('usuarios')
            .select('id, nome')
            .ilike('nome', nome.trim());

        if (error) {
            throw new Error(`Erro ao buscar usuário no Supabase: ${error.message}`);
        }

        const exact = (data || []).find(
            (usuario) => String(usuario.nome).trim().toLowerCase() === nome.trim().toLowerCase()
        );
        return exact ? Number(exact.id) : null;
    }

    public async desativarOutros(): Promise<void> {
        const { error } = await this.db
            .from(this.tableName)
            .update({ ativo: false, atualizado_em: new Date().toISOString() })
            .eq('ativo', true);

        if (error) {
            throw new Error(`Erro ao desativar cenários ativos: ${error.message}`);
        }
    }
}
