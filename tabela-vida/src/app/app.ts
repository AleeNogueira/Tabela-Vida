import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import type { ConfiguracaoCenarioAnalitico } from './catalogo-culturas.service';
import { CenariosAnaliticosComponent } from './cenarios-analiticos-component/cenarios-analiticos-component';
import { CenariosAnaliticosService } from './cenarios-analiticos-component/cenarios-analiticos.service';
import type {
  CenarioAnalitico,
  EventoEdicaoCenario,
  EventoAcaoCenario,
} from './cenarios-analiticos-component/cenarios-analiticos.model';
import { TelaInicialSelecaoComponent } from './tela-inicial-selecao-component/tela-inicial-selecao-component';

@Component({
  imports: [CenariosAnaliticosComponent, TelaInicialSelecaoComponent],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App implements OnInit {
  private readonly cenariosService = inject(CenariosAnaliticosService);
  protected readonly assistenteAberto = signal(true);
  protected readonly cenarios = signal<CenarioAnalitico[]>([]);
  protected readonly mensagemAcao = signal<string | null>(null);
  protected readonly carregandoCenarios = signal(true);
  protected readonly cenarioPendente = signal<string | null>(null);
  protected readonly edicaoSalva = signal<{ id: string; revisao: number } | null>(null);
  private readonly idsCenariosPersistidos = new Set<string>();
  private proximoIdCenario = 1;
  private revisaoEdicao = 0;

  ngOnInit(): void {
    this.cenariosService.listar().subscribe({
      next: (cenarios) => {
        cenarios.forEach((cenario) => this.idsCenariosPersistidos.add(cenario.id));
        const locais = this.cenarios().filter(
          (cenario) => !this.idsCenariosPersistidos.has(cenario.id),
        );
        this.cenarios.set([...cenarios, ...locais]);
        this.carregandoCenarios.set(false);
      },
      error: (erro: unknown) => {
        this.carregandoCenarios.set(false);
        this.mensagemAcao.set(
          `Não foi possível carregar os cenários do servidor. ${this.descreverErro(erro)}`,
        );
      },
    });
  }

  protected abrirAssistente(): void {
    this.mensagemAcao.set(null);
    this.assistenteAberto.set(true);
  }

  protected fecharAssistente(): void {
    this.assistenteAberto.set(false);
  }

  protected iniciarCenario(cenario: ConfiguracaoCenarioAnalitico): void {
    const novoCenario: CenarioAnalitico = {
      ...cenario,
      id: `local-${this.proximoIdCenario++}`,
      ativo: true,
      criadoEm: new Date().toISOString(),
      observacoes: '',
      registrosLx: [],
    };

    this.cenarios.update((atuais) => [
      ...atuais.map((atual) => ({ ...atual, ativo: false })),
      novoCenario,
    ]);
    this.mensagemAcao.set(
      'Cenário criado nesta sessão. Os valores Lx e o diagnóstico estarão disponíveis após o registro dos dados de campo.',
    );
    this.assistenteAberto.set(false);
  }

  protected tratarAcao(evento: EventoAcaoCenario): void {
    if (evento.acao === 'abrir-coleta') {
      this.cenarios.update((atuais) =>
        atuais.map((cenario) => ({ ...cenario, ativo: cenario.id === evento.cenario.id })),
      );
      this.mensagemAcao.set(
        `Coleta de “${evento.cenario.nomeCenario}” selecionada. A tela de coleta ainda não está disponível.`,
      );
      return;
    }

    if (evento.acao === 'excluir') {
      if (
        !window.confirm(
          `Excluir o cenário “${evento.cenario.nomeCenario}”? Esta ação não pode ser desfeita.`,
        )
      ) {
        return;
      }
      this.excluirCenario(evento.cenario);
      return;
    }

    this.duplicarCenario(evento.cenario);
  }

  protected salvarEdicao(evento: EventoEdicaoCenario): void {
    if (!this.idsCenariosPersistidos.has(evento.cenario.id)) {
      this.atualizarCenarioLocal(evento);
      return;
    }

    if (!this.iniciarOperacao(evento.cenario.id)) {
      return;
    }

    this.cenariosService.atualizar(evento.cenario.id, evento.edicao).subscribe({
      next: (atualizado) => {
        const cenarioAtualizado = atualizado ?? {
          ...evento.cenario,
          ...evento.edicao,
        };
        this.cenarios.update((atuais) =>
          atuais.map((cenario) =>
            cenario.id === evento.cenario.id
              ? { ...cenarioAtualizado, ativo: cenario.ativo }
              : cenario,
          ),
        );
        this.finalizarOperacao(
          `Alterações de “${cenarioAtualizado.nomeCenario}” salvas no servidor.`,
        );
        this.edicaoSalva.set({ id: evento.cenario.id, revisao: ++this.revisaoEdicao });
      },
      error: (erro: unknown) => {
        this.finalizarOperacao(
          `Não foi possível salvar as alterações. ${this.descreverErro(erro)}`,
        );
      },
    });
  }

  private atualizarCenarioLocal(evento: EventoEdicaoCenario): void {
    this.cenarios.update((atuais) =>
      atuais.map((cenario) =>
        cenario.id === evento.cenario.id
          ? { ...cenario, ...evento.edicao }
          : cenario,
      ),
    );
    this.mensagemAcao.set(`Alterações de “${evento.edicao.nomeCenario}” atualizadas nesta sessão.`);
    this.edicaoSalva.set({ id: evento.cenario.id, revisao: ++this.revisaoEdicao });
  }

  private duplicarCenario(cenario: CenarioAnalitico): void {
    if (!this.idsCenariosPersistidos.has(cenario.id)) {
      const copia: CenarioAnalitico = {
        ...cenario,
        id: `local-${this.proximoIdCenario++}`,
        nomeCenario: `${cenario.nomeCenario} (cópia)`,
        ativo: false,
        criadoEm: new Date().toISOString(),
        registrosLx: cenario.registrosLx.map((registro) => ({ ...registro })),
      };
      this.cenarios.update((atuais) => [copia, ...atuais]);
      this.mensagemAcao.set(`“${cenario.nomeCenario}” duplicado nesta sessão.`);
      return;
    }

    if (!this.iniciarOperacao(cenario.id)) {
      return;
    }
    this.cenariosService.duplicar(cenario.id).subscribe({
      next: (copia) => {
        this.idsCenariosPersistidos.add(copia.id);
        this.cenarios.update((atuais) => [{ ...copia, ativo: false }, ...atuais]);
        this.finalizarOperacao(`“${cenario.nomeCenario}” foi duplicado no servidor.`);
      },
      error: (erro: unknown) => {
        this.finalizarOperacao(
          `Não foi possível duplicar o cenário. ${this.descreverErro(erro)}`,
        );
      },
    });
  }

  private excluirCenario(cenario: CenarioAnalitico): void {
    if (!this.idsCenariosPersistidos.has(cenario.id)) {
      this.cenarios.update((atuais) =>
        atuais.filter((atual) => atual.id !== cenario.id),
      );
      this.mensagemAcao.set(`“${cenario.nomeCenario}” removido desta sessão.`);
      return;
    }

    if (!this.iniciarOperacao(cenario.id)) {
      return;
    }
    this.cenariosService.excluir(cenario.id).subscribe({
      next: () => {
        this.idsCenariosPersistidos.delete(cenario.id);
        this.cenarios.update((atuais) =>
          atuais.filter((atual) => atual.id !== cenario.id),
        );
        this.finalizarOperacao(`“${cenario.nomeCenario}” excluído do servidor.`);
      },
      error: (erro: unknown) => {
        this.finalizarOperacao(
          `Não foi possível excluir o cenário. ${this.descreverErro(erro)}`,
        );
      },
    });
  }

  private iniciarOperacao(id: string): boolean {
    const pendente = this.cenarioPendente();
    if (pendente) {
      const cenarioPendente = this.cenarios().find((cenario) => cenario.id === pendente);
      this.mensagemAcao.set(
        `Aguarde a conclusão da operação em “${cenarioPendente?.nomeCenario ?? 'outro cenário'}”.`,
      );
      return false;
    }
    this.cenarioPendente.set(id);
    this.mensagemAcao.set(null);
    return true;
  }

  private finalizarOperacao(mensagem: string): void {
    this.cenarioPendente.set(null);
    this.mensagemAcao.set(mensagem);
  }

  private descreverErro(erro: unknown): string {
    if (erro instanceof HttpErrorResponse) {
      return erro.status === 0
        ? 'Não foi possível conectar à API.'
        : `A API respondeu com erro ${erro.status}.`;
    }
    return 'Ocorreu um erro inesperado.';
  }
}
