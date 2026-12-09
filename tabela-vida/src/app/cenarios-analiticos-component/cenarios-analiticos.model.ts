import type { ConfiguracaoCenarioAnalitico } from '../catalogo-culturas.service';

export interface RegistroLx {
  talhao: number;
  fase: string;
  quantidadeVivos: number;
}

export interface CenarioAnalitico extends ConfiguracaoCenarioAnalitico {
  id: string;
  ativo: boolean;
  criadoEm: string;
  observacoes?: string;
  registrosLx: RegistroLx[];
  catalogoCompleto?: boolean;
}

export type AcaoCenarioAnalitico = 'abrir-coleta' | 'duplicar' | 'excluir';

export interface EdicaoCenarioAnalitico {
  nomeCenario: string;
  criadoPor: string;
  criadoEm: string;
  observacoes: string;
}

export interface EventoAcaoCenario {
  acao: AcaoCenarioAnalitico;
  cenario: CenarioAnalitico;
}

export interface EventoEdicaoCenario {
  cenario: CenarioAnalitico;
  edicao: EdicaoCenarioAnalitico;
}
