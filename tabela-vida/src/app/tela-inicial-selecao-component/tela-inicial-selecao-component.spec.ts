import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TelaInicialSelecaoComponent } from './tela-inicial-selecao-component';

describe('TelaInicialSelecaoComponent', () => {
  let fixture: ComponentFixture<TelaInicialSelecaoComponent>;
  let httpTestingController: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TelaInicialSelecaoComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(TelaInicialSelecaoComponent);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('automatically loads the selected crop pests and displays their life cycles', () => {
    fixture.detectChanges();

    const cropRequest = httpTestingController.expectOne('/api/catalogo/culturas');
    expect(cropRequest.request.method).toBe('GET');
    cropRequest.flush([
      {
        id: 1,
        nomeComum: 'Soja',
        nomeCientifico: 'Glycine max',
        familiaBotanica: 'Fabaceae',
        descricaoAgronomica: 'Leguminosa cultivada em larga escala.',
        quantidadePragas: 4,
        imagemUrl: null,
      },
    ]);

    fixture.detectChanges();
    fixture.nativeElement.querySelector('.culture-card').click();
    fixture.detectChanges();

    const pestRequest = httpTestingController.expectOne('/api/catalogo/culturas/1/pragas');
    expect(pestRequest.request.method).toBe('GET');
    pestRequest.flush([
      {
        id: 10,
        nomeVulgar: 'Percevejo-marrom',
        nomeCientifico: 'Euschistus heros',
        ordemTaxonomica: 'Hemiptera',
        familiaTaxonomica: 'Pentatomidae',
        descricaoDanoEconomico: 'Ataca vagens e grãos em desenvolvimento.',
        nivelImportancia: 'PRINCIPAL_CHAVE',
        fasesCicloVida: ['Ovo', 'Ninfa 1', 'Ninfa 2', 'Adulto'],
        imagemUrl: null,
      },
    ]);

    fixture.detectChanges();

    const content = fixture.nativeElement.textContent;
    expect(content).toContain('Soja');
    expect(content).toContain('Selecione a Praga-Alvo');
    expect(content).toContain('Percevejo-marrom');
    expect(content).toContain('Euschistus heros');
    expect(content).toContain('Principal / Chave');
    expect(content).toContain('Ninfa 1');
    expect(content).toContain('Hemiptera');
  });

  it('shows an error and retry option when the catalog request fails', () => {
    fixture.detectChanges();
    httpTestingController
      .expectOne('/api/catalogo/culturas')
      .flush('Service unavailable', { status: 503, statusText: 'Service Unavailable' });

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Não foi possível carregar as culturas.',
    );
    expect(fixture.nativeElement.querySelector('.retry-button')).not.toBeNull();
  });

  it('calculates sampling effort and enables both start options after identification is filled', () => {
    fixture.detectChanges();
    httpTestingController.expectOne('/api/catalogo/culturas').flush([
      {
        id: 1,
        nomeComum: 'Soja',
        nomeCientifico: 'Glycine max',
        familiaBotanica: 'Fabaceae',
        descricaoAgronomica: 'Leguminosa cultivada em larga escala.',
        quantidadePragas: 4,
        imagemUrl: null,
      },
    ]);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.culture-card').click();
    fixture.detectChanges();
    httpTestingController.expectOne('/api/catalogo/culturas/1/pragas').flush([
      {
        id: 10,
        nomeVulgar: 'Percevejo-marrom',
        nomeCientifico: 'Euschistus heros',
        ordemTaxonomica: 'Hemiptera',
        familiaTaxonomica: 'Pentatomidae',
        descricaoDanoEconomico: 'Ataca vagens e grãos em desenvolvimento.',
        nivelImportancia: 'PRINCIPAL_CHAVE',
        fasesCicloVida: ['Ovo', 'Ninfa 1', 'Ninfa 2', 'Adulto'],
        imagemUrl: null,
      },
    ]);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.pest-card').click();
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.wizard-footer .continue-button').click();
    fixture.detectChanges();

    const presetLists = fixture.nativeElement.querySelectorAll('.preset-list');
    presetLists[0].querySelectorAll('button')[3].click();
    presetLists[1].querySelectorAll('button')[0].click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('60');
    expect(fixture.nativeElement.textContent).toContain('240');

    const ownerInput = fixture.nativeElement.querySelector(
      '#scenario-owner',
    ) as HTMLInputElement;
    ownerInput.value = 'Equipe de campo';
    ownerInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const startButtons = fixture.nativeElement.querySelectorAll('.completion-actions button');
    expect(startButtons.length).toBe(2);
    expect(startButtons[0].disabled).toBe(false);
    expect(startButtons[1].disabled).toBe(false);
  });
});
