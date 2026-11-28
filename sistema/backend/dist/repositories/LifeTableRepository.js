"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LifeTableRepository = void 0;
const DatabaseConnection_1 = require("../config/DatabaseConnection");
class LifeTableRepository {
    db;
    tableName = 'life_tables';
    constructor() {
        this.db = DatabaseConnection_1.DatabaseConnection.getInstance().getClient();
    }
    async findAllFromTable(dynamicTableName) {
        const { data, error } = await this.db
            .from(dynamicTableName)
            .select('*');
        if (error) {
            throw new Error(`Erro no Supabase: ${error.message}`);
        }
        return data || [];
    }
    async findByTableName(name) {
        const { data, error } = await this.db
            .from(this.tableName)
            .select('*')
            .eq('name', name)
            .order('age', { ascending: true });
        if (error) {
            throw new Error(`Erro no Supabase (findByTableName): ${error.message}`);
        }
        return data || [];
    }
    async findByAge(name, age) {
        const { data, error } = await this.db
            .from(this.tableName)
            .select('*')
            .eq('name', name)
            .eq('age', age)
            .single();
        if (error && error.code !== 'PGRST116') { // PGRST116 = nenhum registro encontrado
            throw new Error(`Erro no Supabase (findByAge): ${error.message}`);
        }
        return data || null;
    }
    async insertBulk(rows) {
        const { data, error } = await this.db
            .from(this.tableName)
            .insert(rows)
            .select();
        if (error) {
            throw new Error(`Erro ao inserir tábua no Supabase: ${error.message}`);
        }
        return data || [];
    }
}
exports.LifeTableRepository = LifeTableRepository;
