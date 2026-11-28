import { createClient, SupabaseClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

export class DatabaseConnection {
    private static instance: DatabaseConnection;
    private client: SupabaseClient;

    private constructor() {
        const supabaseUrl = process.env.SUPABASE_URL;
        const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

        if (!supabaseUrl || !supabaseKey) {
            throw new Error('Variáveis SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são obrigatórias.');
        }

        this.client = createClient(supabaseUrl, supabaseKey, {
            auth: {
                persistSession: false,
                autoRefreshToken: false,
            },
        });
    }

    public static getInstance(): DatabaseConnection {
        if (!DatabaseConnection.instance) {
            DatabaseConnection.instance = new DatabaseConnection();
        }
        return DatabaseConnection.instance;
    }

    public getClient(): SupabaseClient {
        return this.client;
    }

    public async testConnection(): Promise<void> {
        const { error } = await this.client.from('usuarios').select('id').limit(1);
        if (error) {
            throw new Error(`Falha ao conectar no Supabase: ${error.message}`);
        }
        console.log('✅ Conexão com Supabase estabelecida com sucesso.');
    }
}