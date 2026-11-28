import type { FaseColeta } from './coleta-dados.model';

export type ModoImportacaoMatriz = 'substituir' | 'adicionar' | 'talhao';

export interface LinhaMatrizImportada {
  fase: string;
  contagens: (number | null)[];
}

export interface BlocoMatrizImportada {
  numeroTalhao: number;
  quantidadeAmostras: number;
  linhas: LinhaMatrizImportada[];
}

export interface SolicitacaoImportacaoMatriz {
  modo: ModoImportacaoMatriz;
  talhaoNumero: number | null;
  blocos: BlocoMatrizImportada[];
}

export function analisarMatrizesContagem(
  texto: string,
  fasesDisponiveis: FaseColeta[],
): BlocoMatrizImportada[] {
  const conteudo = texto.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  if (!conteudo.trim()) {
    throw new Error('Cole uma matriz de contagens para importar.');
  }

  const blocos: { numero: number; linhas: string[] }[] = [];
  let atual: { numero: number; linhas: string[] } | null = null;
  let proximoNumero = 1;

  for (const linha of conteudo.split('\n')) {
    const marcador = linha.match(/^\s*#\s*talh[aã]o\s+(\d+)\s*$/i);
    if (marcador) {
      if (atual?.linhas.length) blocos.push(atual);
      const numero = Number(marcador[1]);
      if (!Number.isSafeInteger(numero) || numero < 1) {
        throw new Error('Os marcadores de talhão devem conter números inteiros positivos.');
      }
      atual = { numero, linhas: [] };
      proximoNumero = Math.max(proximoNumero, numero + 1);
      continue;
    }

    if (!linha.trim()) {
      if (atual?.linhas.length) {
        blocos.push(atual);
        atual = null;
      }
      continue;
    }

    if (!atual) atual = { numero: proximoNumero++, linhas: [] };
    atual.linhas.push(linha);
  }
  if (atual?.linhas.length) blocos.push(atual);
  if (!blocos.length) throw new Error('Nenhuma matriz de contagens válida foi encontrada.');

  const numeros = new Set<number>();
  return blocos.map((bloco) => {
    if (numeros.has(bloco.numero)) {
      throw new Error(`O Talhão ${bloco.numero} aparece mais de uma vez na importação.`);
    }
    numeros.add(bloco.numero);
    return interpretarBloco(bloco.numero, bloco.linhas, fasesDisponiveis);
  });
}

function interpretarBloco(
  numeroTalhao: number,
  linhas: string[],
  fasesDisponiveis: FaseColeta[],
): BlocoMatrizImportada {
  const delimitador = detectarDelimitador(linhas[0]);
  const primeiraLinha = separarLinha(linhas[0], delimitador, fasesDisponiveis);
  const possuiCabecalho = ehCabecalho(primeiraLinha);
  const nomesColunas = possuiCabecalho ? primeiraLinha.slice(1) : [];
  const indicesColunas = nomesColunas
    .map((nome, index) => ({ nome, index }))
    .filter(({ nome }) => !ehColunaAgregada(nome))
    .map(({ index }) => index);
  const linhasDados = possuiCabecalho ? linhas.slice(1) : linhas;
  if (!linhasDados.length) {
    throw new Error(`O Talhão ${numeroTalhao} contém apenas cabeçalho, sem contagens.`);
  }
  if (possuiCabecalho && !indicesColunas.length) {
    throw new Error(`O cabeçalho do Talhão ${numeroTalhao} não contém colunas de amostra.`);
  }

  const linhasImportadas = linhasDados.map((linha, indice) => {
    const celulas = separarLinha(linha, delimitador, fasesDisponiveis);
    if (celulas.length < 2) {
      throw new Error(`A linha ${indice + 1} do Talhão ${numeroTalhao} não contém contagens.`);
    }
    const nomeFase = celulas[0].trim();
    const fase = fasesDisponiveis.find(
      (item) => normalizar(item.nome) === normalizar(nomeFase),
    );
    if (!fase) {
      throw new Error(`A fase "${nomeFase}" do Talhão ${numeroTalhao} não existe na coleta.`);
    }

    const valores = (possuiCabecalho
      ? indicesColunas.map((index) => celulas[index + 1] ?? '')
      : celulas.slice(1)
    ).map((valor) => {
      const textoValor = valor.trim();
      if (!textoValor) return null;
      if (!/^\d+$/.test(textoValor)) {
        throw new Error(
          `Contagem inválida na fase "${fase.nome}" do Talhão ${numeroTalhao}: "${textoValor}". Use inteiros não negativos ou células vazias.`,
        );
      }
      const quantidade = Number(textoValor);
      if (!Number.isSafeInteger(quantidade)) {
        throw new Error(`A contagem "${textoValor}" excede o limite numérico permitido.`);
      }
      return quantidade;
    });

    return { fase: fase.nome, contagens: valores };
  });

  const fasesRepetidas = new Set<string>();
  for (const linha of linhasImportadas) {
    const chave = normalizar(linha.fase);
    if (fasesRepetidas.has(chave)) {
      throw new Error(`A fase "${linha.fase}" está repetida no Talhão ${numeroTalhao}.`);
    }
    fasesRepetidas.add(chave);
  }

  const quantidadeAmostras = linhasImportadas[0].contagens.length;
  if (quantidadeAmostras < 1 || quantidadeAmostras > 100) {
    throw new Error(`O Talhão ${numeroTalhao} deve conter entre 1 e 100 amostras.`);
  }
  if (linhasImportadas.some((linha) => linha.contagens.length !== quantidadeAmostras)) {
    throw new Error(`As linhas do Talhão ${numeroTalhao} devem conter a mesma quantidade de amostras.`);
  }
  return { numeroTalhao, quantidadeAmostras, linhas: linhasImportadas };
}

type Delimitador = '\t' | ';' | ',' | ' ';

function detectarDelimitador(linha: string): Delimitador {
  if (linha.includes('\t')) return '\t';
  if (linha.includes(';')) return ';';
  if (linha.includes(',')) return ',';
  return ' ';
}

function separarLinha(
  linha: string,
  delimitador: Delimitador,
  fasesDisponiveis: FaseColeta[],
): string[] {
  if (delimitador === ' ') {
    const cabecalho = linha.trim().match(
      /^(fase(?:\s+do\s+ciclo)?|fases|etapa|est[aá]gio(?:\s+do\s+ciclo)?)\s+(.+)$/i,
    );
    if (cabecalho) return [cabecalho[1], ...cabecalho[2].split(/\s+/)];

    const celulas = linha.trim().split(/\s+/);
    const faseCorrespondente = [...fasesDisponiveis]
      .sort((a, b) => b.nome.length - a.nome.length)
      .find((fase) => {
        const quantidadePalavras = fase.nome.trim().split(/\s+/).length;
        return normalizar(celulas.slice(0, quantidadePalavras).join(' ')) === normalizar(fase.nome);
      });
    if (faseCorrespondente) {
      const quantidadePalavras = faseCorrespondente.nome.trim().split(/\s+/).length;
      return [faseCorrespondente.nome, ...celulas.slice(quantidadePalavras)];
    }
    return celulas;
  }

  const celulas: string[] = [];
  let celula = '';
  let entreAspas = false;
  for (let indice = 0; indice < linha.length; indice += 1) {
    const caractere = linha[indice];
    if (caractere === '"') {
      if (entreAspas && linha[indice + 1] === '"') {
        celula += '"';
        indice += 1;
      } else {
        entreAspas = !entreAspas;
      }
    } else if (caractere === delimitador && !entreAspas) {
      celulas.push(celula.trim());
      celula = '';
    } else {
      celula += caractere;
    }
  }
  if (entreAspas) throw new Error('Há uma aspa sem fechamento na matriz importada.');
  celulas.push(celula.trim());
  return celulas;
}

function ehCabecalho(celulas: string[]): boolean {
  const primeira = normalizar(celulas[0] ?? '');
  if (/^(fase|fases|etapa|estagio|fase do ciclo|estagio do ciclo)$/.test(primeira)) {
    return true;
  }
  const colunas = celulas.slice(1);
  return colunas.length > 0 && colunas.every((coluna) =>
    /^(?:a\d+|s\d+|amostra\s*\d+|ponto\s*\d+|lx|total|soma|delta|variacao|[σ∑δ]\s*(?:lx|total|fase\s+seguinte)?)$/i.test(coluna.trim()),
  );
}

function ehColunaAgregada(nome: string): boolean {
  const normalizado = normalizar(nome).replace(/^[σ∑δ]\s*/, '').trim();
  return /^(?:lx|total(?:\s+lx)?|soma(?:\s+lx)?|delta(?:\s+fase\s+seguinte)?|variacao(?:\s+fase\s+seguinte)?|fase\s+seguinte)$/.test(normalizado);
}

function normalizar(valor: string): string {
  return valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLocaleLowerCase('pt-BR');
}
