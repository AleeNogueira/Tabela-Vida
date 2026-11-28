import { describe, expect, it } from 'vitest';
import { analisarMatrizesContagem } from './importacao-matriz';
import type { FaseColeta } from './coleta-dados.model';

const fases: FaseColeta[] = [
  { id: 'ovo', nome: 'Ovo' },
  { id: 'ninfa-1', nome: 'Ninfa 1' },
];

describe('analisarMatrizesContagem', () => {
  it('lê matrizes TSV com cabeçalho e blocos indicados por talhão', () => {
    const resultado = analisarMatrizesContagem(
      '# Talhão 3\nFase\tA1\tA2\nOvo\t12\t\nNinfa 1\t8\t5\n\n# Talhão 4\nOvo\t2\t4',
      fases,
    );

    expect(resultado).toEqual([
      {
        numeroTalhao: 3,
        quantidadeAmostras: 2,
        linhas: [
          { fase: 'Ovo', contagens: [12, null] },
          { fase: 'Ninfa 1', contagens: [8, 5] },
        ],
      },
      {
        numeroTalhao: 4,
        quantidadeAmostras: 2,
        linhas: [{ fase: 'Ovo', contagens: [2, 4] }],
      },
    ]);
  });

  it('ignora colunas agregadas de totais no cabeçalho', () => {
    const resultado = analisarMatrizesContagem(
      'Fase\tA1\tA2\tΣ Lx\tΔ fase seguinte\nOvo\t12\t8\t20\t-10',
      fases,
    );
    expect(resultado[0].quantidadeAmostras).toBe(2);
    expect(resultado[0].linhas[0].contagens).toEqual([12, 8]);
  });

  it('aceita CSV, separador ponto e vírgula e separação por espaços', () => {
    expect(analisarMatrizesContagem('Ovo,3,4', fases)[0].linhas[0].contagens).toEqual([3, 4]);
    expect(analisarMatrizesContagem('Ovo;3;4', fases)[0].linhas[0].contagens).toEqual([3, 4]);
    expect(analisarMatrizesContagem('Ninfa 1 3 4', fases)[0].linhas[0]).toEqual({
      fase: 'Ninfa 1',
      contagens: [3, 4],
    });
    expect(analisarMatrizesContagem('Fase do ciclo A1 A2\nNinfa 1 3 4', fases)[0].linhas[0].contagens).toEqual([3, 4]);
  });

  it('informa dados inválidos com mensagem compreensível', () => {
    expect(() => analisarMatrizesContagem('Ovo\t-1', fases)).toThrow('Contagem inválida');
    expect(() => analisarMatrizesContagem('Adulto\t3', fases)).toThrow('não existe na coleta');
  });
});
