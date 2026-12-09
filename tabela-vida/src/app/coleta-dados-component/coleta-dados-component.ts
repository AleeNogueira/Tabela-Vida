import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { CenariosAnaliticosService } from '../cenarios-analiticos-component/cenarios-analiticos.service';
import type { CenarioAnalitico } from '../cenarios-analiticos-component/cenarios-analiticos.model';
import type { ColetaCenario, FaseColeta, TalhaoColeta } from './coleta-dados.model';
import { MapaColetaComponent } from '../mapa-coleta-component/mapa-coleta-component';
import { ImportarModalComponent } from './importar-modal-component';
import type { SolicitacaoImportacaoMatriz } from './importacao-matriz';
import { TabelaVidaComponent } from '../tabela-vida-component/tabela-vida-component';
import { TabelaMediaComponent } from '../tabela-vida-component/tabela-media-component';
import { MatrizKComponent } from '../tabela-vida-component/matriz-k-component';
import { CorrelacaoRegressaoComponent } from '../tabela-vida-component/correlacao-regressao-component';
import { GraficosEstagioCriticoComponent } from '../tabela-vida-component/graficos-estagio-critico-component';
import { RankingCriticidadeComponent } from '../tabela-vida-component/ranking-criticidade-component';

@Component({
  standalone: true, imports: [DecimalPipe, MapaColetaComponent, ImportarModalComponent, TabelaVidaComponent, TabelaMediaComponent, MatrizKComponent, CorrelacaoRegressaoComponent, GraficosEstagioCriticoComponent, RankingCriticidadeComponent], selector: 'app-coleta-dados-component', templateUrl: './coleta-dados-component.html', styleUrl: './coleta-dados-component.scss' })
export class ColetaDadosComponent {
  readonly cenario = input.required<CenarioAnalitico>();
  readonly coleta = input.required<ColetaCenario>();
  readonly voltar = output<void>();
  readonly dadosSalvos = output<ColetaCenario>();
  protected readonly dados = signal<ColetaCenario | null>(null);
  protected readonly talhaoSelecionado = signal(1);
  protected readonly novaFase = signal('');
  protected readonly salvando = signal(false);
  protected readonly alterado = signal(false);
  protected readonly mensagem = signal<string | null>(null);
  protected readonly coordenadasAbertas = signal(false);
  protected readonly importacaoAberta = signal(false);
  protected readonly abaAtiva = signal<'coleta' | 'tabela-vida' | 'tabela-media' | 'matriz-k' | 'correlacao' | 'graficos' | 'ranking'>('coleta');
  private readonly api = inject(CenariosAnaliticosService);
  private proximoIdFase = 1;

  protected readonly talhaoAtual = computed(() => this.dados()?.talhoes.find((talhao) => talhao.numero === this.talhaoSelecionado()) ?? null);

  constructor() {
    effect(() => {
      const coleta = this.coleta();
      this.dados.set(this.clonar(coleta));
      this.talhaoSelecionado.set(coleta.talhoes[0]?.numero ?? 1);
      this.alterado.set(false);
      this.mensagem.set(null);
    });
  }

  protected definirNovaFase(event: Event): void {
    if (event.target instanceof HTMLInputElement) this.novaFase.set(event.target.value);
  }

  protected adicionarFase(): void {
    const nome = this.novaFase().trim();
    const dados = this.dados();
    if (!dados || !nome) return;
    if (dados.fases.some((fase) => fase.nome.trim().toLocaleLowerCase('pt-BR') === nome.toLocaleLowerCase('pt-BR'))) {
      this.mensagem.set('Essa fase já existe no ciclo de vida.');
      return;
    }
    if (dados.fases.length >= 30) { this.mensagem.set('O limite é de 30 fases por cenário.'); return; }
    const fase: FaseColeta = { id: `fase-nova-${Date.now()}-${this.proximoIdFase++}`, nome };
    this.atualizarDados({
      ...dados,
      fases: [...dados.fases, fase],
      talhoes: dados.talhoes.map((talhao) => ({ ...talhao, pontos: talhao.pontos.map((ponto) => ({ ...ponto, contagens: { ...ponto.contagens, [fase.id]: null } })) })),
    });
    this.novaFase.set('');
    this.mensagem.set(null);
  }

  protected removerFase(faseId: string): void {
    const dados = this.dados();
    if (!dados || dados.fases.length <= 1) { this.mensagem.set('A coleta precisa manter pelo menos uma fase.'); return; }
    const fase = dados.fases.find((item) => item.id === faseId);
    if (!fase) return;
    const possuiContagens = dados.talhoes.some((talhao) => talhao.pontos.some((ponto) => ponto.contagens[faseId] !== null && ponto.contagens[faseId] !== undefined));
    if (possuiContagens && !window.confirm(`Remover “${fase.nome}” também apagará suas contagens. Continuar?`)) return;
    this.atualizarDados({
      ...dados,
      fases: dados.fases.filter((item) => item.id !== faseId),
      talhoes: dados.talhoes.map((talhao) => ({ ...talhao, pontos: talhao.pontos.map((ponto) => { const contagens = { ...ponto.contagens }; delete contagens[faseId]; return { ...ponto, contagens }; }) })),
    });
    this.mensagem.set(null);
  }

  protected adicionarTalhao(): void {
    const dados = this.dados();
    if (!dados || dados.talhoes.length >= 50) { this.mensagem.set('O limite é de 50 talhões por cenário.'); return; }
    const numero = Math.max(0, ...dados.talhoes.map((item) => item.numero)) + 1;
    const pontos = Array.from({ length: this.cenario().amostrasPorTalhao }, (_, index) => ({ numero: index + 1, latitude: null, longitude: null, contagens: Object.fromEntries(dados.fases.map((fase) => [fase.id, null])) as Record<string, number | null> }));
    this.atualizarDados({ ...dados, talhoes: [...dados.talhoes, { numero, areaExperimentalId: null, pontos }] });
    this.talhaoSelecionado.set(numero);
    this.mensagem.set(null);
  }

  protected excluirTalhaoSelecionado(): void {
    const dados = this.dados();
    const numero = this.talhaoSelecionado();
    if (!dados || dados.talhoes.length <= 1) {
      this.mensagem.set('O cenário precisa manter pelo menos um talhão.');
      return;
    }
    const talhao = dados.talhoes.find((item) => item.numero === numero);
    if (!talhao) return;

    const possuiDados = talhao.pontos.some((ponto) =>
      ponto.latitude !== null || ponto.longitude !== null ||
      Object.values(ponto.contagens).some((quantidade) => quantidade !== null && quantidade !== undefined),
    );
    const confirmacao = possuiDados
      ? `Excluir o Talhão ${numero} e todas as suas contagens e coordenadas? Essa ação será aplicada ao servidor ao salvar a coleta.`
      : `Excluir o Talhão ${numero}? Essa ação será aplicada ao servidor ao salvar a coleta.`;
    if (!window.confirm(confirmacao)) return;

    const talhoes = dados.talhoes.filter((item) => item.numero !== numero);
    this.atualizarDados({ ...dados, talhoes });
    this.talhaoSelecionado.set(talhoes[0].numero);
    this.mensagem.set(`Talhão ${numero} removido. Salve a coleta para confirmar a exclusão no servidor.`);
  }

  protected selecionarTalhao(numero: number): void { this.talhaoSelecionado.set(numero); }

  protected selecionarAba(aba: 'coleta' | 'tabela-vida' | 'tabela-media' | 'matriz-k' | 'correlacao' | 'graficos' | 'ranking'): void {
    this.abaAtiva.set(aba);
  }

  protected coletaMovida(coleta: ColetaCenario): void {
    this.dados.set(this.clonar(coleta));
    this.alterado.set(false);
    this.mensagem.set(`Talhão ${this.talhaoSelecionado()} realocado e salvo.`);
    this.dadosSalvos.emit(coleta);
  }

  protected alternarEdicaoCoordenadas(): void {
    this.coordenadasAbertas.update((aberta) => !aberta);
  }

  protected alterarContagem(talhaoNumero: number, pontoNumero: number, faseId: string, event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return;
    const quantidade = target.value.trim() === '' ? null : Number(target.value);
    if (quantidade !== null && (!Number.isInteger(quantidade) || quantidade < 0)) { target.setCustomValidity('Informe um inteiro igual ou maior que zero.'); target.reportValidity(); return; }
    target.setCustomValidity('');
    this.atualizarPonto(talhaoNumero, pontoNumero, (ponto) => ({ ...ponto, contagens: { ...ponto.contagens, [faseId]: quantidade } }));
  }

  protected alterarCoordenada(talhaoNumero: number, pontoNumero: number, campo: 'latitude' | 'longitude', event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return;
    const coordenada = target.value.trim() === '' ? null : Number(target.value);
    const minimo = campo === 'latitude' ? -90 : -180;
    const maximo = campo === 'latitude' ? 90 : 180;
    if (coordenada !== null && (!Number.isFinite(coordenada) || coordenada < minimo || coordenada > maximo)) {
      target.setCustomValidity(`${campo === 'latitude' ? 'Latitude' : 'Longitude'} deve estar entre ${minimo} e ${maximo}.`);
      target.reportValidity();
      return;
    }
    target.setCustomValidity('');
    this.atualizarPonto(talhaoNumero, pontoNumero, (ponto) => ({ ...ponto, [campo]: coordenada }));
  }

  protected totalFase(talhao: TalhaoColeta, faseId: string): number | null {
    if (!talhao.pontos.length || talhao.pontos.some((ponto) => ponto.contagens[faseId] === null || ponto.contagens[faseId] === undefined)) return null;
    return talhao.pontos.reduce((total, ponto) => total + (ponto.contagens[faseId] ?? 0), 0);
  }

  protected variacaoProximaFase(talhao: TalhaoColeta, faseIndex: number): number | null {
    const fases = this.dados()?.fases;
    if (!fases || faseIndex >= fases.length - 1) return null;
    const atual = this.totalFase(talhao, fases[faseIndex].id);
    const seguinte = this.totalFase(talhao, fases[faseIndex + 1].id);
    return atual === null || seguinte === null || atual === 0 ? null : ((seguinte - atual) / atual) * 100;
  }

  protected totalObservado(talhao: TalhaoColeta): number {
    return talhao.pontos.reduce<number>((soma, ponto) => soma + Object.values(ponto.contagens).reduce<number>((subtotal, valor) => subtotal + (valor ?? 0), 0), 0);
  }

  protected salvar(): void {
    const dados = this.dados();
    if (!dados || this.salvando() || !this.alterado()) return;
    this.salvando.set(true);
    this.mensagem.set(null);
    this.api.salvarColeta(this.cenario().id, dados).subscribe({
      next: (salva) => { this.dados.set(this.clonar(salva)); this.alterado.set(false); this.salvando.set(false); this.mensagem.set('Coleta salva.'); this.dadosSalvos.emit(salva); },
      error: (erro: { error?: { message?: string } }) => { this.salvando.set(false); this.mensagem.set(erro.error?.message ?? 'Não foi possível salvar a coleta.'); },
    });
  }

  protected abrirImportacao(): void {
    if (this.salvando()) return;
    this.mensagem.set(null);
    this.importacaoAberta.set(true);
  }

  protected fecharImportacao(): void {
    this.importacaoAberta.set(false);
  }

  protected importarMatrizes(solicitacao: SolicitacaoImportacaoMatriz): void {
    const dados = this.dados();
    if (!dados || this.salvando()) return;

    let atualizado: ColetaCenario;
    try {
      atualizado = this.aplicarImportacao(dados, solicitacao);
    } catch (erro: unknown) {
      this.mensagem.set(erro instanceof Error ? erro.message : 'Não foi possível aplicar a matriz.');
      return;
    }

    this.importacaoAberta.set(false);
    this.dados.set(atualizado);
    const talhaoSelecionado = atualizado.talhoes.find((talhao) => talhao.numero === this.talhaoSelecionado())
      ?? atualizado.talhoes[0];
    if (talhaoSelecionado) this.talhaoSelecionado.set(talhaoSelecionado.numero);
    this.alterado.set(true);
    this.salvando.set(true);
    this.mensagem.set('Matriz importada. Sincronizando com o servidor…');
    this.api.salvarColeta(this.cenario().id, atualizado).subscribe({
      next: (salva) => {
        this.dados.set(this.clonar(salva));
        this.alterado.set(false);
        this.salvando.set(false);
        this.mensagem.set('Matriz importada e sincronizada com o servidor.');
        this.dadosSalvos.emit(salva);
      },
      error: (erro: { error?: { message?: string } }) => {
        this.salvando.set(false);
        this.mensagem.set(
          `A matriz foi aplicada localmente, mas não foi sincronizada. ${erro.error?.message ?? 'Tente salvar novamente.'}`,
        );
      },
    });
  }

  protected sair(): void {
    if (this.alterado() && !window.confirm('Há alterações de coleta sem salvar. Sair mesmo assim?')) return;
    this.voltar.emit();
  }

  private atualizarPonto(talhaoNumero: number, pontoNumero: number, atualizar: (ponto: TalhaoColeta['pontos'][number]) => TalhaoColeta['pontos'][number]): void {
    const dados = this.dados();
    if (!dados) return;
    this.atualizarDados({ ...dados, talhoes: dados.talhoes.map((talhao) => talhao.numero !== talhaoNumero ? talhao : ({ ...talhao, pontos: talhao.pontos.map((ponto) => ponto.numero === pontoNumero ? atualizar(ponto) : ponto) })) });
  }

  private atualizarDados(dados: ColetaCenario): void { this.dados.set(dados); this.alterado.set(true); }

  private aplicarImportacao(
    dados: ColetaCenario,
    solicitacao: SolicitacaoImportacaoMatriz,
  ): ColetaCenario {
    const criarTalhao = (
      bloco: SolicitacaoImportacaoMatriz['blocos'][number],
      numero: number,
      existente?: TalhaoColeta,
    ): TalhaoColeta => {
      const pontos = Array.from({ length: bloco.quantidadeAmostras }, (_, index) => {
        const numeroPonto = index + 1;
        const pontoExistente = existente?.pontos.find((ponto) => ponto.numero === numeroPonto);
        return {
          numero: numeroPonto,
          latitude: pontoExistente?.latitude ?? null,
          longitude: pontoExistente?.longitude ?? null,
          contagens: Object.fromEntries(dados.fases.map((fase) => [fase.id, null])) as Record<string, number | null>,
        };
      });

      for (const linha of bloco.linhas) {
        const fase = dados.fases.find((item) =>
          item.nome.trim().toLocaleLowerCase('pt-BR') === linha.fase.trim().toLocaleLowerCase('pt-BR'),
        );
        if (!fase) throw new Error(`A fase "${linha.fase}" não existe na coleta.`);
        linha.contagens.forEach((quantidade, index) => {
          pontos[index].contagens[fase.id] = quantidade;
        });
      }
      return { numero, areaExperimentalId: existente?.areaExperimentalId ?? null, pontos };
    };

    if (solicitacao.modo === 'substituir') {
      if (solicitacao.blocos.length > 50) throw new Error('O cenário não pode conter mais de 50 talhões.');
      return {
        ...dados,
        talhoes: solicitacao.blocos.map((bloco) =>
          criarTalhao(
            bloco,
            bloco.numeroTalhao,
            dados.talhoes.find((talhao) => talhao.numero === bloco.numeroTalhao),
          ),
        ),
      };
    }

    if (solicitacao.modo === 'adicionar') {
      if (dados.talhoes.length + solicitacao.blocos.length > 50) {
        throw new Error('A importação excede o limite de 50 talhões do cenário.');
      }
      let proximoNumero = Math.max(0, ...dados.talhoes.map((talhao) => talhao.numero)) + 1;
      return {
        ...dados,
        talhoes: [
          ...dados.talhoes,
          ...solicitacao.blocos.map((bloco) => criarTalhao(bloco, proximoNumero++)),
        ],
      };
    }

    const numero = solicitacao.talhaoNumero;
    const bloco = solicitacao.blocos[0];
    const existente = dados.talhoes.find((talhao) => talhao.numero === numero);
    if (!existente || !bloco) throw new Error('O talhão selecionado não está disponível.');
    if (bloco.quantidadeAmostras > existente.pontos.length) {
      throw new Error('A matriz contém mais amostras do que o talhão selecionado.');
    }

    const contagensPorFase = new Map<string, (number | null)[]>();
    for (const linha of bloco.linhas) {
      const fase = dados.fases.find((item) =>
        item.nome.trim().toLocaleLowerCase('pt-BR') === linha.fase.trim().toLocaleLowerCase('pt-BR'),
      );
      if (!fase) throw new Error(`A fase "${linha.fase}" não existe na coleta.`);
      contagensPorFase.set(fase.id, linha.contagens);
    }
    return {
      ...dados,
      talhoes: dados.talhoes.map((talhao) => talhao.numero !== numero ? talhao : ({
        ...talhao,
        pontos: talhao.pontos.map((ponto, index) => {
          const contagens = { ...ponto.contagens };
          for (const [faseId, valores] of contagensPorFase) {
            if (index < valores.length) contagens[faseId] = valores[index];
          }
          return { ...ponto, contagens };
        }),
      })),
    };
  }

  private clonar(dados: ColetaCenario): ColetaCenario {
    return { ...dados, fases: dados.fases.map((fase) => ({ ...fase })), talhoes: dados.talhoes.map((talhao) => ({ ...talhao, pontos: talhao.pontos.map((ponto) => ({ ...ponto, contagens: { ...ponto.contagens } })) })) };
  }
}
