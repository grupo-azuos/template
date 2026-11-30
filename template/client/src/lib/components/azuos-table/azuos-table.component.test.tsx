import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  AzuosTable,
  AzuosTableActions,
  AzuosTableActionsCell,
  AzuosTableActionsHead,
  AzuosTableBody,
  AzuosTableCell,
  AzuosTableHead,
  AzuosTableHeader,
  AzuosTableRow,
  AzuosTableText,
  rowOpensFrom,
} from './azuos-table.component';
import tokensCss from '../../theme/tokens.css?raw';

function renderTable(props: Parameters<typeof AzuosTable>[0] = {}) {
  return render(
    <AzuosTable {...props}>
      <AzuosTableHeader>
        <AzuosTableRow>
          <AzuosTableHead>Tarefa</AzuosTableHead>
          <AzuosTableHead>Responsável</AzuosTableHead>
        </AzuosTableRow>
      </AzuosTableHeader>
      <AzuosTableBody>
        <AzuosTableRow>
          <AzuosTableCell>Revisar contrato</AzuosTableCell>
          <AzuosTableCell>
            <AzuosTableActions>
              <button type="button">Editar</button>
            </AzuosTableActions>
          </AzuosTableCell>
        </AzuosTableRow>
      </AzuosTableBody>
    </AzuosTable>,
  );
}

describe('AzuosTable', () => {
  // feliz
  it('draws a real table, with header cells a screen reader can announce', () => {
    renderTable();

    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Tarefa' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Revisar contrato' })).toBeInTheDocument();
  });

  /* A superfície mora AQUI, e não editada dentro de `ui/table` — onde o próximo `shadcn add` a
     apagaria sem erro nenhum no console. */
  it('wraps the table in the house surface', () => {
    const { container } = renderTable();

    const surface = container.querySelector('[data-slot="table-surface"]');

    expect(surface?.className).toContain('rounded-surface');
    expect(surface?.className).toContain('shadow-card');
  });

  it('shows the footer when there is one', () => {
    renderTable({ footer: <span>3 tarefas</span> });

    expect(screen.getByText('3 tarefas')).toBeInTheDocument();
  });

  it('lets the surface be undone, for the table that already lives inside a card', () => {
    const { container } = renderTable({ containerClassName: 'border-0 shadow-none' });

    expect(container.querySelector('[data-slot="table-surface"]')?.className).toContain('border-0');
  });

  // triste
  /* Sem rodapé a faixa não existe: uma barra vazia embaixo da tabela parece um total que ninguém
     calculou. */
  it('draws no footer strip when there is no footer', () => {
    const { container } = renderTable();

    expect(container.querySelectorAll('[data-slot="table-surface"] > div')).toHaveLength(1);
  });

  /* A célula com botão fica numa linha só: um par de botões quebrado em duas linhas desalinha a
     coluna de ações da tabela inteira. */
  it('keeps the actions cell on a single line', () => {
    renderTable();

    const cell = screen.getByRole('button', { name: 'Editar' }).closest('td');

    expect(cell?.className).toContain('[&:has(button)]:whitespace-nowrap');
  });

  it('hovers a row with the same veil as the cards', () => {
    renderTable();

    expect(screen.getByRole('cell', { name: 'Revisar contrato' }).closest('tr')).toHaveClass(
      'hover:bg-hover-veil',
    );
  });
});

describe('AzuosTableText', () => {
  const NAME = 'AF DE OLIVEIRA LOJA DAS CADEIRAS - FILIAL UBERLANDIA';

  /* O jsdom não mede: a largura de dentro e a de fora são ditas aqui, como o navegador diria. */
  function measured(scrollWidth: number, clientWidth: number) {
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(scrollWidth);
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(clientWidth);
  }

  afterEach(() => vi.restoreAllMocks());

  // feliz
  /* REGRESSÃO: o nome comprido passava por cima da coluna do CNPJ. */
  it('cuts the text on one line, with the column limit, and shows the whole of it on hover', async () => {
    measured(420, 180);
    render(<AzuosTableText data={{ text: NAME }} ui={{ className: 'max-w-72' }} />);
    const text = screen.getByText(NAME);

    expect(text).toHaveClass('block', 'min-w-0', 'truncate', 'max-w-72');
    fireEvent.mouseEnter(text);

    expect(await screen.findByRole('tooltip')).toHaveTextContent(NAME);
  });

  // triste
  it('gives no tooltip to a text that fits', () => {
    measured(120, 180);
    render(<AzuosTableText data={{ text: 'Goiânia' }} />);

    fireEvent.mouseEnter(screen.getByText('Goiânia'));

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  // triste
  it('shows the dash for an empty value, or the text asked for', () => {
    const { rerender } = render(<AzuosTableText data={{ text: '  ' }} />);
    expect(screen.getByText('-')).toBeInTheDocument();

    rerender(<AzuosTableText data={{ text: null, empty: 'Sem grupo' }} />);
    expect(screen.getByText('Sem grupo')).toBeInTheDocument();
  });
});

describe('AzuosTableHead', () => {
  // feliz
  /* O cabeçalho é frase, em cinza (design-governance §5): caixa alta espaçada é do visual antigo. */
  it('writes the header as a sentence, without capitals or letter spacing', () => {
    renderTable();
    const head = screen.getByRole('columnheader', { name: 'Tarefa' });

    expect(head).toHaveClass('text-ink-500', 'font-medium');
    expect(head.className).not.toContain('uppercase');
    expect(head.className).not.toContain('tracking-');
  });
});

describe('AzuosTableActionsCell', () => {
  function renderActions() {
    return render(
      <AzuosTable>
        <AzuosTableHeader>
          <AzuosTableRow>
            <AzuosTableHead>Tarefa</AzuosTableHead>
            <AzuosTableActionsHead />
          </AzuosTableRow>
        </AzuosTableHeader>
        <AzuosTableBody>
          <AzuosTableRow>
            <AzuosTableCell>Revisar contrato</AzuosTableCell>
            <AzuosTableActionsCell>
              <button type="button" aria-label="Ações da tarefa Revisar contrato" />
            </AzuosTableActionsCell>
          </AzuosTableRow>
        </AzuosTableBody>
      </AzuosTable>,
    );
  }

  // feliz
  it('keeps the actions column narrow, on one line and stuck to the right', () => {
    renderActions();
    const cell = screen
      .getByRole('button', { name: 'Ações da tarefa Revisar contrato' })
      .closest('td');

    expect(cell).toHaveClass('w-px', 'whitespace-nowrap', 'table-sticky-end');
  });

  // triste
  /* A coluna não tem título à vista — "Ações" alargava a tabela —, mas o leitor de tela ouve. */
  it('names the actions column only for screen readers', () => {
    renderActions();

    expect(screen.getByRole('columnheader', { name: 'Ações' })).toHaveClass('w-px');
    expect(screen.getByText('Ações')).toHaveClass('sr-only');
  });

  // triste
  /* A linha abre o registro no clique: concluir pela coluna de ações não pode abrir junto. */
  it('keeps the click on the actions column from reaching the clickable row', async () => {
    const onRow = vi.fn();
    const onAction = vi.fn();
    render(
      <AzuosTable>
        <AzuosTableBody>
          <AzuosTableRow onClick={onRow}>
            <AzuosTableCell>Revisar contrato</AzuosTableCell>
            <AzuosTableActionsCell>
              <button type="button" onClick={onAction}>
                Concluir
              </button>
            </AzuosTableActionsCell>
          </AzuosTableRow>
        </AzuosTableBody>
      </AzuosTable>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Concluir' }));

    expect(onAction).toHaveBeenCalledOnce();
    expect(onRow).not.toHaveBeenCalled();
  });
});

/* A célula presa à direita tem fundo opaco. Se ela não acompanhar a linha — mesma cor, mesma
   transição, mesmos estados —, o hover aparece em duas camadas e a célula acende fora de hora. */
describe('AzuosTableRow with the sticky actions cell', () => {
  const stickyRule = /@utility table-sticky-end \{([\s\S]*?)\n\}/.exec(tokensCss)?.[1] ?? '';

  // feliz
  it('lights the row and the sticky cell as one surface, with the same transition', () => {
    expect(stickyRule).toContain('tr:hover > &');
    expect(stickyRule).toContain("tr:has([aria-expanded='true']) > &");
    expect(stickyRule).toContain('background-color: var(--hover-surface)');
    expect(stickyRule).toContain('transition-property: background-color');
    expect(stickyRule).toContain('var(--default-transition-duration');
    /* O véu antigo era uma imagem de fundo: não anima, e por isso acendia antes da linha. */
    expect(stickyRule).not.toContain('background-image');
    expect(tokensCss).toMatch(
      /--hover-surface: color-mix\(in srgb, var\(--foreground\) 5%, var\(--card\)\)/,
    );
  });

  // triste
  /* O shadcn pinta a linha com o menu aberto noutro cinza (`bg-muted/50`), que a célula presa não
     tem: a linha usa o mesmo véu do hover. */
  it('does not use a second gray for the row with the menu open', () => {
    render(
      <AzuosTable>
        <AzuosTableBody>
          <AzuosTableRow>
            <AzuosTableCell>Revisar contrato</AzuosTableCell>
          </AzuosTableRow>
        </AzuosTableBody>
      </AzuosTable>,
    );
    const row = screen.getByText('Revisar contrato').closest('tr');

    expect(row).toHaveClass('hover:bg-hover-veil', 'has-aria-expanded:bg-hover-veil');
    expect(row?.className).not.toContain('bg-muted/50');
  });
});

/* Na tabela que abre o registro, a LINHA inteira é clicável — mouse e teclado —, e o que tem
   clique próprio dentro dela não abre junto. */
describe('AzuosTableRow that opens the record', () => {
  function renderRow(onOpen = vi.fn()) {
    render(
      <AzuosTable>
        <AzuosTableBody>
          <AzuosTableRow aria-label="Abrir Revisar contrato" actions={{ onOpen }}>
            <AzuosTableCell>Revisar contrato</AzuosTableCell>
            <AzuosTableCell>Mariana Ribeiro</AzuosTableCell>
            <AzuosTableCell>
              <a href="#contrato">Contrato</a>
            </AzuosTableCell>
            <AzuosTableActionsCell>
              <button type="button">Concluir</button>
            </AzuosTableActionsCell>
          </AzuosTableRow>
        </AzuosTableBody>
      </AzuosTable>,
    );

    return onOpen;
  }

  // feliz
  it('opens from a click anywhere on the row, and by Enter or Space on the focused row', () => {
    const onOpen = renderRow();
    const row = screen.getByRole('row', { name: 'Abrir Revisar contrato' });

    fireEvent.click(screen.getByText('Mariana Ribeiro'));
    expect(onOpen).toHaveBeenCalledTimes(1);

    expect(row).toHaveAttribute('tabindex', '0');
    expect(row).toHaveClass('cursor-pointer');
    fireEvent.keyDown(row, { key: 'Enter' });
    fireEvent.keyDown(row, { key: ' ' });
    expect(onOpen).toHaveBeenCalledTimes(3);
  });

  // triste
  it('does not open from the actions column, a link inside it, or a key on an inner button', () => {
    const onOpen = renderRow();

    fireEvent.click(screen.getByRole('button', { name: 'Concluir' }));
    fireEvent.click(screen.getByRole('link', { name: 'Contrato' }));
    fireEvent.keyDown(screen.getByRole('button', { name: 'Concluir' }), { key: 'Enter' });

    expect(onOpen).not.toHaveBeenCalled();
  });

  // triste
  /* Um menu aberto no `portal` (fora da linha na página) não abre o registro pelo clique dele. */
  it('does not open from something outside the row on the page', () => {
    const row = document.createElement('tr');
    const outside = document.createElement('div');

    expect(rowOpensFrom(outside, row)).toBe(false);
  });

  // triste
  it('is a plain row without onOpen: no focus stop, no pointer', () => {
    render(
      <AzuosTable>
        <AzuosTableBody>
          <AzuosTableRow>
            <AzuosTableCell>Revisar contrato</AzuosTableCell>
          </AzuosTableRow>
        </AzuosTableBody>
      </AzuosTable>,
    );
    const row = screen.getByText('Revisar contrato').closest('tr');

    expect(row).not.toHaveAttribute('tabindex');
    expect(row).not.toHaveClass('cursor-pointer');
  });
});
