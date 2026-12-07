import { SupabaseClient } from '@supabase/supabase-js';
import { DatabaseConnection } from '../config/DatabaseConnection';

export interface LifeTableRow {
    id?: string;
    name: string;
    age: number;
    qx: number;
    lx: number;
}

export class LifeTableRepository {
    private db: SupabaseClient;
    private readonly tableName = 'life_tables';

    constructor() {
        this.db = DatabaseConnection.getInstance().getClient();
    }

    public async findAllFromTable(tableName: string): Promise<LifeTableRow[]> {
        const { data, error } = await this.db
            .from(this.tableName)
            .select('*')
            .eq('name', tableName)
            .order('age', { ascending: true });

        if (error) {
            throw new Error(`Erro no Supabase: ${error.message}`);
        }

        return (data as LifeTableRow[]) || [];
    }

    public async findByTableName(name: string): Promise<LifeTableRow[]> {
        const { data, error } = await this.db
            .from(this.tableName)
            .select('*')
            .eq('name', name)
            .order('age', { ascending: true });

        if (error) {
            throw new Error(`Erro no Supabase (findByTableName): ${error.message}`);
        }

        return (data as LifeTableRow[]) || [];
    }

    public async findByAge(name: string, age: number): Promise<LifeTableRow | null> {
        const { data, error } = await this.db
            .from(this.tableName)
            .select('*')
            .eq('name', name)
            .eq('age', age)
            .single();

        if (error && error.code !== 'PGRST116') { // PGRST116 = nenhum registro encontrado
            throw new Error(`Erro no Supabase (findByAge): ${error.message}`);
        }

        return (data as LifeTableRow) || null;
    }

    public async insertBulk(rows: LifeTableRow[]): Promise<LifeTableRow[]> {
        const { data, error } = await this.db
            .from(this.tableName)
            .insert(rows)
            .select();

        if (error) {
            throw new Error(`Erro ao inserir tábua no Supabase: ${error.message}`);
        }

        return (data as LifeTableRow[]) || [];
    }
}
