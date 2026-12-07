import {
  Component,
  HostListener,
  OnInit,
  computed,
  inject,
  output,
  signal,
} from '@angular/core';
import { finalize } from 'rxjs';
import { CatalogoCulturasService } from '../catalogo-culturas.service';
import type { Subscription } from 'rxjs';
import type {
  ConfiguracaoCenarioAnalitico,
  CulturaAgricola,
  NivelImportancia,
  ModoInicioCenario,
  PragaAgricola,
} from '../catalogo-culturas.service';

@Component({
  standalone: true,
  imports: [],
  selector: 'app-tela-inicial-selecao-component',
  templateUrl: './tela-inicial-selecao-component.html',
})
export class TelaInicialSelecaoComponent implements OnInit {
  private readonly catalogo = inject(CatalogoCulturasService);
  private requisicaoAtual?: Subscription;

  protected readonly etapa = signal<1 | 2 | 3>(1);
  protected readonly culturas = signal<CulturaAgricola[]>([]);
  protected readonly pragas = signal<PragaAgricola[]>([]);
  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);
  protected readonly culturaAtiva = signal<CulturaAgricola | null>(null);
  protected readonly pragaAtiva = signal<PragaAgricola | null>(null);
  protected readonly cenarioIniciado = output<ConfiguracaoCenarioAnalitico>();
  protected readonly dispensada = output<void>();
  protected readonly talhoes = signal(10);
  protected readonly amostrasPorTalhao = signal(10);
  protected readonly nomeCenario = signal('');
  protected readonly criadoPor = signal('');
  protected readonly atalhosTalhoes = [5, 7, 10, 12, 15, 20];
  protected readonly atalhosAmostras = [5, 10, 15, 20, 25, 30];
  protected readonly quantidadeFases = computed(
    () => this.pragaAtiva()?.fasesCicloVida.length ?? 0,
  );
  protected readonly totalPontosGeorreferenciados = computed(
    () => this.talhoes() * this.amostrasPorTalhao(),
  );
  protected readonly totalCelulasContagem = computed(
    () => this.totalPontosGeorreferenciados() * this.quantidadeFases(),
  );
  protected readonly formularioValido = computed(
    () =>
      this.nomeCenario().trim().length > 0 &&
      this.criadoPor().trim().length > 0 &&
      this.quantidadeFases() > 0,
  );

  ngOnInit(): void {
    this.carregarCulturas();
  }

  protected carregarCulturas(): void {
    this.requisicaoAtual?.unsubscribe();
    this.carregando.set(true);
    this.erro.set(null);

    this.requisicaoAtual = this.catalogo
      .listarCulturas()
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: (culturas) => {
          if (!Array.isArray(culturas)) {
            this.erro.set('O catálogo retornou dados em um formato inválido.');
            return;
          }

          this.culturas.set(culturas);
        },
        error: () => {
          this.erro.set(
            'Não foi possível carregar as culturas. Verifique a conexão com o serviço e tente novamente.',
          );
        },
      });
  }

  protected selecionarCultura(cultura: CulturaAgricola): void {
    this.culturaAtiva.set(cultura);
    this.pragaAtiva.set(null);
    this.pragas.set([]);
    this.etapa.set(2);
    this.carregarPragas(cultura);
  }

  protected trocarCultura(): void {
    this.requisicaoAtual?.unsubscribe();
    this.etapa.set(1);
    this.pragaAtiva.set(null);
    this.pragas.set([]);
    this.nomeCenario.set('');
    this.criadoPor.set('');
    this.erro.set(null);
    this.carregando.set(false);
  }

  protected carregarPragasDaCulturaAtiva(): void {
    const cultura = this.culturaAtiva();
    if (cultura) {
      this.carregarPragas(cultura);
    }
  }

  protected tentarNovamente(): void {
    if (this.etapa() === 1) {
      this.carregarCulturas();
    } else {
      this.carregarPragasDaCulturaAtiva();
    }
  }

  private carregarPragas(cultura: CulturaAgricola): void {
    this.requisicaoAtual?.unsubscribe();
    this.carregando.set(true);
    this.erro.set(null);

    this.requisicaoAtual = this.catalogo
      .listarPragasDaCultura(cultura.id)
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: (pragas) => {
          if (!Array.isArray(pragas)) {
            this.erro.set('O catálogo de pragas retornou dados em um formato inválido.');
            return;
          }

          this.pragas.set(pragas);
        },
        error: () => {
          this.erro.set(
            'Não foi possível carregar as pragas desta cultura. Verifique a conexão com o serviço e tente novamente.',
          );
        },
      });
  }

  protected selecionarPraga(praga: PragaAgricola): void {
    const pragaAnterior = this.pragaAtiva();
    if (pragaAnterior && pragaAnterior.id !== praga.id) {
      this.nomeCenario.set('');
    }
    this.pragaAtiva.set(praga);
  }

  protected rotuloImportancia(nivel: NivelImportancia): string {
    return nivel === 'PRINCIPAL_CHAVE' ? 'Principal / Chave' : 'Secundária';
  }

  protected continuar(): void {
    const cultura = this.culturaAtiva();
    const praga = this.pragaAtiva();
    if (cultura && praga) {
      if (!this.nomeCenario().trim()) {
        this.nomeCenario.set(`Tabela de vida - ${praga.nomeVulgar} em ${cultura.nomeComum}`);
      }
      this.etapa.set(3);
    }
  }

  protected voltarParaPragas(): void {
    this.etapa.set(2);
  }

  protected definirNomeCenario(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.nomeCenario.set(target.value);
    }
  }

  protected definirCriadoPor(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.criadoPor.set(target.value);
    }
  }

  protected definirTalhoes(event: Event): void {
    this.talhoes.set(this.lerQuantidade(event, this.talhoes(), 2, 50));
  }

  protected definirAmostras(event: Event): void {
    this.amostrasPorTalhao.set(this.lerQuantidade(event, this.amostrasPorTalhao(), 1, 100));
  }

  protected alterarTalhoes(incremento: number): void {
    this.talhoes.update((valor) => Math.min(50, Math.max(2, valor + incremento)));
  }

  protected alterarAmostras(incremento: number): void {
    this.amostrasPorTalhao.update((valor) => Math.min(100, Math.max(1, valor + incremento)));
  }

  protected selecionarAtalhoTalhoes(valor: number): void {
    this.talhoes.set(valor);
  }

  protected selecionarAtalhoAmostras(valor: number): void {
    this.amostrasPorTalhao.set(valor);
  }

  protected iniciarCenario(modoInicio: ModoInicioCenario): void {
    const cultura = this.culturaAtiva();
    const praga = this.pragaAtiva();
    const nomeCenario = this.nomeCenario().trim();
    const criadoPor = this.criadoPor().trim();

    if (!cultura || !praga || !nomeCenario || !criadoPor || this.quantidadeFases() === 0) {
      return;
    }

    this.cenarioIniciado.emit({
      cultura,
      praga,
      nomeCenario,
      criadoPor,
      quantidadeTalhoes: this.talhoes(),
      amostrasPorTalhao: this.amostrasPorTalhao(),
      quantidadeFases: this.quantidadeFases(),
      totalPontosGeorreferenciados: this.totalPontosGeorreferenciados(),
      totalCelulasContagem: this.totalCelulasContagem(),
      modoInicio,
    });
  }

  private lerQuantidade(event: Event, atual: number, minimo: number, maximo: number): number {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return atual;
    }

    const entrada = Number(target.value);
    if (!Number.isFinite(entrada)) {
      target.value = String(atual);
      return atual;
    }

    const valor = Math.min(maximo, Math.max(minimo, Math.round(entrada)));
    target.value = String(valor);
    return valor;
  }

  protected fechar(): void {
    this.dispensada.emit();
  }

  @HostListener('document:keydown.escape')
  protected aoPressionarEscape(): void {
    this.fechar();
  }
}
