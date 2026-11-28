import { SupabaseClient } from '@supabase/supabase-js';
import { DatabaseConnection } from '../config/DatabaseConnection';

export interface CulturaRow {
    id: string;
    nome: string;
    nome_cientifico: string;
    familia: string;
    descricao: string;
    imagem: string | null;
    criado_em?: string;
}

export interface PragaRow {
    id: string;
    cultura_id: string;
    nome_comum: string;
    nome_cientifico: string;
    ordem: string;
    fase_critica_tipica: string | null;
    descricao: string;
    imagem: string | null;
    criado_em?: string;
}

export interface AreaUniRVRow {
    id: string;
    nome: string;
    nome_curto: string | null;
    descricao: string | null;
    dms_lat: string | null;
    dms_lng: string | null;
    latitude: number;
    longitude: number;
    area_hectares?: number | null;
}

export class CatalogoRepository {
    private db: SupabaseClient;

    constructor() {
        this.db = DatabaseConnection.getInstance().getClient();
    }

    public async listarCulturas(): Promise<CulturaRow[]> {
        const { data, error } = await this.db
            .from('culturas')
            .select('id, nome, nome_cientifico, familia, descricao, imagem, criado_em')
            .order('nome', { ascending: true });

        if (error) {
            throw new Error(`Erro ao listar culturas no Supabase: ${error.message}`);
        }

        return (data as CulturaRow[]) || [];
    }

    public async encontrarCulturaPorId(id: string): Promise<CulturaRow | null> {
        const { data, error } = await this.db
            .from('culturas')
            .select('id, nome, nome_cientifico, familia, descricao, imagem, criado_em')
            .eq('id', id)
            .maybeSingle();

        if (error) {
            throw new Error(`Erro ao buscar cultura no Supabase: ${error.message}`);
        }

        return (data as CulturaRow) || null;
    }

    public async encontrarPragaPorId(id: string): Promise<PragaRow | null> {
        const { data, error } = await this.db
            .from('pragas')
            .select(
                'id, cultura_id, nome_comum, nome_cientifico, ordem, fase_critica_tipica, descricao, imagem, criado_em'
            )
            .eq('id', id)
            .maybeSingle();

        if (error) {
            throw new Error(`Erro ao buscar praga no Supabase: ${error.message}`);
        }

        return (data as PragaRow) || null;
    }

    public async listarPragasPorCultura(culturaId: string): Promise<PragaRow[]> {
        const { data, error } = await this.db
            .from('pragas')
            .select(
                'id, cultura_id, nome_comum, nome_cientifico, ordem, fase_critica_tipica, descricao, imagem, criado_em'
            )
            .eq('cultura_id', culturaId)
            .order('nome_comum', { ascending: true });

        if (error) {
            throw new Error(`Erro ao listar pragas no Supabase: ${error.message}`);
        }

        return (data as PragaRow[]) || [];
    }

    public async contarPragasPorCultura(): Promise<Map<string, number>> {
        const { data, error } = await this.db.from('pragas').select('cultura_id');

        if (error) {
            throw new Error(`Erro ao contar pragas no Supabase: ${error.message}`);
        }

        const contagem = new Map<string, number>();
        for (const row of data || []) {
            const culturaId = (row as { cultura_id: string }).cultura_id;
            contagem.set(culturaId, (contagem.get(culturaId) || 0) + 1);
        }
        return contagem;
    }

    public async listarAreasUnirv(): Promise<AreaUniRVRow[]> {
        const { data, error } = await this.db.from('areas_experimentais')
            .select('*').order('nome_curto', { ascending: true });
        if (error) throw new Error(`Erro ao listar áreas experimentais UniRV no Supabase: ${error.message}`);
        return (data as AreaUniRVRow[]) || [];
    }
}
