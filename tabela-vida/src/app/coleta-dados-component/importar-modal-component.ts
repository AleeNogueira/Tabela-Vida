import { Component, input, output, signal } from '@angular/core';
import type { ColetaCenario } from './coleta-dados.model';
import {
  analisarMatrizesContagem,
  type BlocoMatrizImportada,
  type ModoImportacaoMatriz,
  type SolicitacaoImportacaoMatriz,
} from './importacao-matriz';

@Component({
  standalone: true,
  selector: 'app-importar-modal-component',
  templateUrl: './importar-modal-component.html',
  styleUrl: './importar-modal-component.scss',
})
export class ImportarModalComponent {
  readonly coleta = input.required<ColetaCenario>();
  readonly importando = input(false);
  readonly fechar = output<void>();
  readonly importar = output<SolicitacaoImportacaoMatriz>();

  protected readonly modo = signal<ModoImportacaoMatriz>('substituir');
  protected readonly texto = signal('');
  protected readonly talhaoNumero = signal<number | null>(null);
  protected readonly erro = signal<string | null>(null);

  protected definirTexto(event: Event): void {
    if (event.target instanceof HTMLTextAreaElement) {
      this.texto.set(event.target.value);
      this.erro.set(null);
    }
  }

  protected definirModo(event: Event): void {
    if (!(event.target instanceof HTMLSelectElement)) return;
    const valor = event.target.value;
    if (valor !== 'substituir' && valor !== 'adicionar' && valor !== 'talhao') return;
    this.modo.set(valor);
    this.erro.set(null);
  }

  protected definirTalhao(event: Event): void {
    if (!(event.target instanceof HTMLSelectElement)) return;
    this.talhaoNumero.set(Number(event.target.value));
    this.erro.set(null);
  }

  protected preencherExemplo(): void {
    const fases = this.coleta().fases;
    const colunas = ['Fase', 'A1', 'A2', 'A3'];
    const exemplo = fases.map((fase, indice) =>
      [fase.nome, 18 - indice * 3, 14 - indice * 2, 10 - indice].join('\t'),
    );
    this.texto.set(`# Talhão 1\n${colunas.join('\t')}\n${exemplo.join('\n')}`);
    this.erro.set(null);
  }

  protected submeter(event: Event): void {
    event.preventDefault();
    if (this.importando()) return;
    let blocos: BlocoMatrizImportada[];
    try {
      blocos = analisarMatrizesContagem(this.texto(), this.coleta().fases);
    } catch (erro: unknown) {
      this.erro.set(erro instanceof Error ? erro.message : 'Não foi possível interpretar a matriz.');
      return;
    }

    const modo = this.modo();
    const talhaoNumero = modo === 'talhao' ? this.talhaoNumero() : null;
    let mensagemErro: string | null = null;
    if (modo === 'talhao' && !talhaoNumero) {
      mensagemErro = 'Selecione o talhão que receberá as contagens.';
    } else if (modo === 'talhao' && blocos.length !== 1) {
      mensagemErro = 'Importar em um único talhão aceita somente um bloco de matriz.';
    } else if (modo !== 'talhao' && blocos.length > 50) {
      mensagemErro = 'A importação não pode conter mais de 50 blocos de talhão.';
    } else if (modo === 'adicionar' && blocos.length > 50 - this.coleta().talhoes.length) {
      mensagemErro = 'A importação excede o limite de 50 talhões do cenário.';
    } else if (modo === 'talhao') {
      const talhao = this.coleta().talhoes.find((item) => item.numero === talhaoNumero);
      if (!talhao || blocos[0].quantidadeAmostras > talhao.pontos.length) {
        mensagemErro = 'A matriz contém mais amostras do que o talhão selecionado.';
      }
    }

    if (mensagemErro) {
      this.erro.set(mensagemErro);
      return;
    }
    this.importar.emit({ modo, talhaoNumero, blocos });
  }
}
