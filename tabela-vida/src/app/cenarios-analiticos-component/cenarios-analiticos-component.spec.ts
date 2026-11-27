import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CenariosAnaliticosComponent } from './cenarios-analiticos-component';
import type {
  CenarioAnalitico,
  EventoAcaoCenario,
  EventoEdicaoCenario,
} from './cenarios-analiticos.model';

describe('CenariosAnaliticosComponent', () => {
  let fixture: ComponentFixture<CenariosAnaliticosComponent>;
  const cenario: CenarioAnalitico = {
    id: 'scenario-1',
    nomeCenario: 'Soja - percevejo-marrom',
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
      nomeVulgar: 'Percevejo-marrom',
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
    observacoes: 'Monitorar bordadura norte',
    registrosLx: [],
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CenariosAnaliticosComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(CenariosAnaliticosComponent);
    fixture.componentRef.setInput('cenarios', [
      cenario,
      {
        ...cenario,
        id: 'scenario-2',
        nomeCenario: 'Milho - lagarta-do-cartucho',
        ativo: false,
        observacoes: 'Inspecionar folhas novas',
      },
    ]);
  });

  it('renders a compact active scenario row and expands its details', () => {
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('ATIVO');
    expect(fixture.nativeElement.textContent).toContain('Soja - percevejo-marrom');
    expect(fixture.nativeElement.textContent).toContain('Abrir Coleta');

    fixture.nativeElement.querySelector('.scenario-summary').click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Prévia de Lx por Talhão e Fase');
    expect(fixture.nativeElement.textContent).toContain('Ainda não há contagens de campo');
    expect(fixture.nativeElement.textContent).toContain('Estágio Crítico');
  });

  it('emits the selected scenario action without mutating its data', () => {
    fixture.detectChanges();

    let emitted: EventoAcaoCenario | undefined;
    const subscription = fixture.componentInstance.acaoCenario.subscribe((evento) => {
      emitted = evento;
    });

    fixture.nativeElement.querySelector('.open-collection-button').click();

    expect(emitted?.acao).toBe('abrir-coleta');
    expect(emitted?.cenario.id).toBe(cenario.id);
    expect(cenario.ativo).toBe(true);
    subscription.unsubscribe();
  });

  it('expands visible scenarios in bulk, searches notes, and collapses all', () => {
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.toolbar-action').click();
    fixture.detectChanges();
    const summaries = fixture.nativeElement.querySelectorAll('.scenario-summary');
    expect(Array.from(summaries).every((summary) => summary.getAttribute('aria-expanded') === 'true')).toBe(true);
    const labelledHeadings = fixture.nativeElement.querySelectorAll('.detail-panel h2');
    expect(new Set(Array.from(labelledHeadings, (heading) => heading.id)).size).toBe(4);

    const search = fixture.nativeElement.querySelector('input[type="search"]');
    search.value = 'bordadura norte';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Soja - percevejo-marrom');

    fixture.nativeElement.querySelectorAll('.toolbar-action')[1].click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.scenario-summary').getAttribute('aria-expanded')).toBe('false');
  });

  it('emits a validated inline edit with its local date converted to ISO', () => {
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.scenario-summary').click();
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.scenario-actions button').click();
    fixture.detectChanges();

    let emitted: EventoEdicaoCenario | undefined;
    const subscription = fixture.componentInstance.salvarEdicao.subscribe((evento) => {
      emitted = evento;
    });
    const form = fixture.nativeElement.querySelector('.scenario-edit-form');
    const inputs = form.querySelectorAll('input');
    inputs[0].value = 'Marcha revisada';
    inputs[0].dispatchEvent(new Event('input'));
    inputs[1].value = 'Ana Agrônoma';
    inputs[1].dispatchEvent(new Event('input'));
    inputs[2].value = '2026-11-26T15:30';
    inputs[2].dispatchEvent(new Event('input'));
    form.querySelector('textarea').value = 'Amostragem após chuva';
    form.querySelector('textarea').dispatchEvent(new Event('input'));
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    expect(emitted?.cenario.id).toBe(cenario.id);
    expect(emitted?.edicao.nomeCenario).toBe('Marcha revisada');
    expect(emitted?.edicao.criadoPor).toBe('Ana Agrônoma');
    expect(emitted?.edicao.criadoEm).toContain('2026-11-26T');
    expect(emitted?.edicao.observacoes).toBe('Amostragem após chuva');
    subscription.unsubscribe();
  });
});
