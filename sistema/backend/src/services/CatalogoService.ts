import {
    CatalogoRepository,
    CulturaRow,
    PragaRow,
    AreaUniRVRow,
} from '../repositories/CatalogoRepository';

export interface CulturaAgricolaDto {
    id: string;
    nomeComum: string;
    nomeCientifico: string;
    familiaBotanica: string;
    descricaoAgronomica: string;
    quantidadePragas: number;
    imagemUrl: string | null;
}

export type NivelImportancia = 'PRINCIPAL_CHAVE' | 'SECUNDARIA';

export interface PragaAgricolaDto {
    id: string;
    nomeVulgar: string;
    nomeCientifico: string;
    ordemTaxonomica: string;
    familiaTaxonomica: string;
    descricaoDanoEconomico: string;
    nivelImportancia: NivelImportancia;
    fasesCicloVida: string[];
    imagemUrl: string | null;
}

export interface AreaUniRVDto {
    id: string;
    nomeEstacao: string;
    localizacao: string;
    latitude: number;
    longitude: number;
    hectares: number | null;
}

export class CatalogoService {
    private repository: CatalogoRepository;

    constructor() {
        this.repository = new CatalogoRepository();
    }

    public async listarCulturas(): Promise<CulturaAgricolaDto[]> {
        const [rows, contagem] = await Promise.all([
            this.repository.listarCulturas(),
            this.repository.contarPragasPorCultura(),
        ]);

        return rows.map((row) => this.mapCultura(row, contagem.get(row.id) || 0));
    }

    public async listarPragasDaCultura(culturaId: string): Promise<PragaAgricolaDto[]> {
        const cultura = await this.repository.encontrarCulturaPorId(culturaId);
        if (!cultura) {
            const error: any = new Error(`Cultura '${culturaId}' não encontrada.`);
            error.statusCode = 404;
            throw error;
        }

        const rows = await this.repository.listarPragasPorCultura(culturaId);
        return rows.map((row) => this.mapPraga(row));
    }

    public async obterCultura(id: string): Promise<CulturaAgricolaDto | null> {
        const row = await this.repository.encontrarCulturaPorId(id);
        if (!row) {
            return null;
        }
        const contagem = await this.repository.contarPragasPorCultura();
        return this.mapCultura(row, contagem.get(row.id) || 0);
    }

    public async obterPraga(id: string): Promise<PragaAgricolaDto | null> {
        const row = await this.repository.encontrarPragaPorId(id);
        return row ? this.mapPraga(row) : null;
    }

    public async obterPragaDaCultura(
        culturaId: string,
        pragaId: string
    ): Promise<PragaAgricolaDto | null> {
        const row = await this.repository.encontrarPragaPorId(pragaId);
        if (!row || row.cultura_id !== culturaId) {
            return null;
        }
        return this.mapPraga(row);
    }

    public async listarAreasUnirv(): Promise<AreaUniRVDto[]> {
        const rows = await this.repository.listarAreasUnirv();
        return rows.map((row: AreaUniRVRow) => ({
            id: row.id,
            nomeEstacao: row.nome_curto || row.nome,
            localizacao: [row.dms_lat, row.dms_lng, 'Rio Verde, GO'].filter(Boolean).join(' · '),
            latitude: Number(row.latitude),
            longitude: Number(row.longitude),
            hectares: row.area_hectares == null ? null : Number(row.area_hectares),
        }));
    }

    private mapCultura(row: CulturaRow, quantidadePragas: number): CulturaAgricolaDto {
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

    private mapPraga(row: PragaRow): PragaAgricolaDto {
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

    private separarTaxonomia(ordemBruta: string): { ordem: string; familia: string } {
        const partes = ordemBruta.split(':').map((parte) => parte.trim());
        return {
            ordem: partes[0] || ordemBruta,
            familia: partes[1] || '',
        };
    }

    private fasesPorOrdem(ordem: string): string[] {
        const chave = ordem.toLowerCase();

        if (chave.includes('lepidoptera') || chave.includes('coleoptera') || chave.includes('diptera')) {
            return ['Ovo', 'Larva', 'Pupa', 'Adulto'].map((fase, index) =>
                chave.includes('lepidoptera') && index === 1 ? 'Lagarta' : fase
            );
        }

        if (chave.includes('hemiptera') || chave.includes('thysanoptera')) {
            return ['Ovo', 'Ninfa', 'Adulto'];
        }

        return ['Ovo', 'Ninfa', 'Adulto'];
    }
}
