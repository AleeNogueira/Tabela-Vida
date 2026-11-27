import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CenariosAnaliticosService } from './cenarios-analiticos.service';
import type { CenarioAnalitico, EdicaoCenarioAnalitico } from './cenarios-analiticos.model';

describe('CenariosAnaliticosService', () => {
  let service: CenariosAnaliticosService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CenariosAnaliticosService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTestingController.verify());

  it('lists scenarios from the confirmed endpoint', () => {
    service.listar().subscribe((cenarios) => expect(cenarios).toEqual([]));

    httpTestingController.expectOne({
      method: 'GET',
      url: '/api/cenarios',
    }).flush([]);
  });

  it('updates, duplicates, and deletes the requested scenario', () => {
    const edicao: EdicaoCenarioAnalitico = {
      nomeCenario: 'Nova marcha',
      criadoPor: 'Responsável',
      criadoEm: '2026-11-26T14:00:00.000Z',
      observacoes: 'Anotação de campo',
    };
    const cenario = criarCenario();
    service.atualizar('id com espaço', edicao).subscribe((atualizado) => {
      expect(atualizado?.nomeCenario).toBe(cenario.nomeCenario);
    });
    const put = httpTestingController.expectOne({
      method: 'PUT',
      url: '/api/cenarios/id%20com%20espa%C3%A7o',
    });
    expect(put.request.body).toEqual(edicao);
    put.flush(cenario);

    service.duplicar('42').subscribe((copia) => expect(copia.id).toBe(cenario.id));
    const post = httpTestingController.expectOne({
      method: 'POST',
      url: '/api/cenarios/42/duplicar',
    });
    post.flush(cenario);

    service.excluir('42').subscribe();
    httpTestingController.expectOne({
      method: 'DELETE',
      url: '/api/cenarios/42',
    }).flush(null);
  });

  function criarCenario(): CenarioAnalitico {
    return {
      id: 'scenario-42',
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
      ativo: false,
      criadoEm: '2026-11-26T12:00:00.000Z',
      observacoes: 'Anotação de campo',
      registrosLx: [],
    };
  }
});
