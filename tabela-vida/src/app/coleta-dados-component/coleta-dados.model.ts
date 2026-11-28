export interface FaseColeta {
  id: string;
  nome: string;
}

export interface PontoAmostral {
  numero: number;
  latitude: number | null;
  longitude: number | null;
  contagens: Record<string, number | null>;
}

export interface TalhaoColeta {
  numero: number;
  areaExperimentalId: string | null;
  pontos: PontoAmostral[];
}

export interface ColetaCenario {
  cenarioId: string;
  fases: FaseColeta[];
  talhoes: TalhaoColeta[];
  atualizadoEm: string | null;
}
