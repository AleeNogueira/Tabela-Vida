import { Component, computed, effect, input, output, signal } from '@angular/core';
import { analisarEstagioCritico } from './analise-estagio-critico';
import type { AnaliseEstagioCritico } from './analise-estagio-critico';
import type {
  AcaoCenarioAnalitico,
  CenarioAnalitico,
  EdicaoCenarioAnalitico,
  EventoAcaoCenario,
  EventoEdicaoCenario,
} from './cenarios-analiticos.model';

@Component({
  standalone: true,
  imports: [],
  selector: 'app-cenarios-analiticos-component',
  templateUrl: './cenarios-analiticos-component.html',
})
export class CenariosAnaliticosComponent {
  readonly cenarios = input.required<CenarioAnalitico[]>();
  readonly mensagem = input<string | null>(null);
  readonly carregando = input(false);
  readonly cenarioPendente = input<string | null>(null);
  readonly edicaoSalva = input<{ id: string; revisao: number } | null>(null);

  readonly novoCenario = output<void>();
  readonly acaoCenario = output<EventoAcaoCenario>();
  readonly salvarEdicao = output<EventoEdicaoCenario>();
  protected readonly busca = signal('');
  protected readonly cenariosExpandidos = signal<Set<string>>(new Set());
  protected readonly cenarioEditandoId = signal<string | null>(null);
  protected readonly formularioEdicao = signal<EdicaoCenarioAnalitico>({
    nomeCenario: '',
    criadoPor: '',
    criadoEm: '',
    observacoes: '',
  });
  protected readonly erroValidacaoEdicao = signal<string | null>(null);
  protected readonly cenariosVisiveis = computed(() => {
    const normalizar = (valor: string) =>
      valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
    const termo = normalizar(this.busca().trim());
    if (!termo) {
      return this.cenarios();
    }

    return this.cenarios().filter((cenario) =>
      normalizar([
        cenario.nomeCenario,
        cenario.criadoPor,
        cenario.cultura.nomeComum,
        cenario.cultura.nomeCientifico,
        cenario.praga.nomeVulgar,
        cenario.praga.nomeCientifico,
        cenario.praga.familiaTaxonomica,
        cenario.observacoes ?? '',
      ]
        .join(' '))
        .includes(termo),
    );
  });
  protected readonly diagnosticos = computed(
    () =>
      new Map<string, AnaliseEstagioCritico>(
        this.cenarios().map((cenario) => [
          cenario.id,
          analisarEstagioCritico(cenario),
        ] as const),
      ),
  );

  constructor() {
    let revisaoAnterior = this.edicaoSalva()?.revisao ?? 0;
    effect(() => {
      const resultado = this.edicaoSalva();
      if (resultado && resultado.revisao !== revisaoAnterior) {
        revisaoAnterior = resultado.revisao;
        if (this.cenarioEditandoId() === resultado.id) {
          this.cenarioEditandoId.set(null);
          this.erroValidacaoEdicao.set(null);
        }
      }
    });
  }

  protected alternarExpansao(id: string): void {
    this.cenariosExpandidos.update((atuais) => {
      const novos = new Set(atuais);
      if (novos.has(id)) {
        novos.delete(id);
      } else {
        novos.add(id);
      }
      return novos;
    });
  }

  protected estaExpandido(id: string): boolean {
    return this.cenariosExpandidos().has(id);
  }

  protected expandirTodos(): void {
    this.cenariosExpandidos.set(new Set(this.cenariosVisiveis().map((cenario) => cenario.id)));
  }

  protected recolherTodos(): void {
    this.cenariosExpandidos.set(new Set());
  }

  protected atualizarBusca(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.busca.set(target.value);
    }
  }

  protected emitirAcao(acao: AcaoCenarioAnalitico, cenario: CenarioAnalitico): void {
    this.acaoCenario.emit({ acao, cenario });
  }

  protected iniciarEdicao(cenario: CenarioAnalitico): void {
    this.cenarioEditandoId.set(cenario.id);
    this.erroValidacaoEdicao.set(null);
    this.formularioEdicao.set({
      nomeCenario: cenario.nomeCenario,
      criadoPor: cenario.criadoPor,
      criadoEm: this.paraDataHoraLocal(cenario.criadoEm),
      observacoes: cenario.observacoes ?? '',
    });
  }

  protected cancelarEdicao(): void {
    this.cenarioEditandoId.set(null);
    this.erroValidacaoEdicao.set(null);
  }

  protected atualizarCampoEdicao(campo: keyof EdicaoCenarioAnalitico, event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
      this.formularioEdicao.update((formulario) => ({
        ...formulario,
        [campo]: target.value,
      }));
    }
  }

  protected submeterEdicao(event: Event, cenario: CenarioAnalitico): void {
    event.preventDefault();
    const formulario = this.formularioEdicao();
    const instante = new Date(formulario.criadoEm);
    if (
      !formulario.nomeCenario.trim() ||
      !formulario.criadoPor.trim() ||
      Number.isNaN(instante.getTime())
    ) {
      this.erroValidacaoEdicao.set('Informe nome, responsável técnico e data/hora válidos.');
      return;
    }

    this.erroValidacaoEdicao.set(null);
    this.salvarEdicao.emit({
      cenario,
      edicao: {
        ...formulario,
        nomeCenario: formulario.nomeCenario.trim(),
        criadoPor: formulario.criadoPor.trim(),
        criadoEm: instante.toISOString(),
      },
    });
  }

  private paraDataHoraLocal(data: string): string {
    const instante = new Date(data);
    if (Number.isNaN(instante.getTime())) {
      return '';
    }
    instante.setMinutes(instante.getMinutes() - instante.getTimezoneOffset());
    return instante.toISOString().slice(0, 16);
  }

  protected formatarData(data: string): string {
    const instante = new Date(data);
    if (Number.isNaN(instante.getTime())) {
      return 'Data indisponível';
    }

    return new Intl.DateTimeFormat('pt-BR', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(instante);
  }

  protected formatarNumero(valor: number | null, casasDecimais = 0): string {
    if (valor === null || !Number.isFinite(valor)) {
      return '—';
    }

    return valor.toLocaleString('pt-BR', {
      maximumFractionDigits: casasDecimais,
      minimumFractionDigits: casasDecimais,
    });
  }
}
