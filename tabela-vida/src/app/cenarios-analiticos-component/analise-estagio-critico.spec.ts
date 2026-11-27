import { analisarEstagioCritico } from './analise-estagio-critico';
import type { CenarioAnalitico } from './cenarios-analiticos.model';

function criarCenario(registrosLx: CenarioAnalitico['registrosLx']): CenarioAnalitico {
  return {
    id: 'scenario-1',
    nomeCenario: 'Soja - percevejo',
    criadoPor: 'Equipe de campo',
    cultura: {
      id: 1,
      nomeComum: 'Soja',
      nomeCientifico: 'Glycine max',
      familiaBotanica: 'Fabaceae',
      descricaoAgronomica: 'Soja',
      quantidadePragas: 1,
      imagemUrl: null,
    },
    praga: {
      id: 1,
      nomeVulgar: 'Percevejo',
      nomeCientifico: 'Euschistus heros',
      ordemTaxonomica: 'Hemiptera',
      familiaTaxonomica: 'Pentatomidae',
      descricaoDanoEconomico: 'Dano em vagens.',
      nivelImportancia: 'PRINCIPAL_CHAVE',
      fasesCicloVida: ['Ovo', 'Ninfa', 'Adulto'],
      imagemUrl: null,
    },
    quantidadeTalhoes: 2,
    amostrasPorTalhao: 5,
    quantidadeFases: 3,
    totalPontosGeorreferenciados: 10,
    totalCelulasContagem: 30,
    modoInicio: 'planilha_zerada',
    ativo: true,
    criadoEm: '2026-11-26T12:00:00.000Z',
    registrosLx,
  };
}

describe('analisarEstagioCritico', () => {
  it('soma MIx por estágio entre talhões and selects the greatest positive MIx', () => {
    const analise = analisarEstagioCritico(
      criarCenario([
        { talhao: 1, fase: 'Ovo', quantidadeVivos: 100 },
        { talhao: 1, fase: 'Ninfa', quantidadeVivos: 50 },
        { talhao: 1, fase: 'Adulto', quantidadeVivos: 10 },
        { talhao: 2, fase: 'Ovo', quantidadeVivos: 50 },
        { talhao: 2, fase: 'Ninfa', quantidadeVivos: 25 },
        { talhao: 2, fase: 'Adulto', quantidadeVivos: 5 },
      ]),
    );

    expect(analise.estado).toBe('calculado');
    expect(analise.linhasLx[0].valores).toEqual([100, 50, 10]);
    expect(analise.linhasLx[1].valores).toEqual([50, 25, 5]);
    expect(analise.mortalidadePorEstagio[0].mi).toBeCloseTo(15);
    expect(analise.mortalidadePorEstagio[1].mi).toBeCloseTo(60);
    expect(analise.estagioCritico?.fase).toBe('Ninfa');
    expect(analise.estagioCritico?.proximaFase).toBe('Adulto');
    expect(analise.kTotal).toBeCloseTo(2);
  });

  it('does not diagnose when Lx is incomplete or a transition formula is undefined', () => {
    const incompleta = analisarEstagioCritico(
      criarCenario([
        { talhao: 1, fase: 'Ovo', quantidadeVivos: 10 },
        { talhao: 1, fase: 'Adulto', quantidadeVivos: 2 },
        { talhao: 2, fase: 'Ovo', quantidadeVivos: 8 },
      ]),
    );
    const zeroNaTransicao = analisarEstagioCritico(
      criarCenario([
        { talhao: 1, fase: 'Ovo', quantidadeVivos: 10 },
        { talhao: 1, fase: 'Ninfa', quantidadeVivos: 0 },
        { talhao: 1, fase: 'Adulto', quantidadeVivos: 0 },
        { talhao: 2, fase: 'Ovo', quantidadeVivos: 8 },
        { talhao: 2, fase: 'Ninfa', quantidadeVivos: 4 },
        { talhao: 2, fase: 'Adulto', quantidadeVivos: 2 },
      ]),
    );

    expect(incompleta.estado).toBe('incompleto');
    expect(incompleta.estagioCritico).toBeNull();
    expect(zeroNaTransicao.estado).toBe('indisponivel');
    expect(zeroNaTransicao.estagioCritico).toBeNull();
  });
});
