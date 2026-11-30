import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { todayIso } from '@template/shared/domain/calendar-date.util';
import { type Widget } from '@template/shared/schemas/dashboard-board.schema';

import {
  CELLS_FIXTURE,
  widgetFixture,
  widgetResultFixture,
} from '../../../../lib/utils/dashboard-fixture.util';
import {
  AzuosBoardWidget,
  type AzuosBoardWidgetProps,
  measureOf,
} from './azuos-board-widget.component';
import { toHeatmap, toSankey, toStacked } from './widget-pairs.util';

function makeProps(widget: Partial<Widget> = {}, isEditing = false): AzuosBoardWidgetProps {
  return {
    data: {
      widget: widgetFixture({
        kind: 'list',
        title: 'Por quem cadastrou',
        groupBy: 'createdBy',
        ...widget,
      }),
      result: widgetResultFixture(),
      filterName: null,
    },
    state: { isEditing },
    actions: { onEdit: vi.fn(), onRemove: vi.fn() },
  };
}

describe('AzuosBoardWidget', () => {
  // feliz
  it('lists the groups in order, with what it counts and the scope as chips', () => {
    const props = makeProps({ onlyMine: true, period: '7d' });
    render(<AzuosBoardWidget {...props} data={{ ...props.data, filterName: 'Atrasadas' }} />);

    expect(screen.getByRole('heading', { name: 'Por quem cadastrou' })).toBeInTheDocument();
    expect(screen.getByText('Contagem de tarefas por quem cadastrou')).toBeInTheDocument();
    for (const chip of ['12 tarefas', 'Só os meus', 'Últimos 7 dias', 'Atrasadas']) {
      expect(screen.getByText(chip)).toBeInTheDocument();
    }
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      '1ºConcluída7',
      '2ºEm andamento3',
      '3ºA fazer2',
    ]);
  });

  // feliz
  it('shows one card per group when grouped, and one total card otherwise', () => {
    const { rerender } = render(
      <AzuosBoardWidget {...makeProps({ kind: 'stats', groupBy: 'status' })} />,
    );
    expect(screen.getByText('Concluída')).toBeInTheDocument();

    rerender(<AzuosBoardWidget {...makeProps({ kind: 'stats', groupBy: null, title: 'Total' })} />);
    expect(screen.getByText('Total')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
  });

  // feliz
  it('offers handle and configure while editing, and removes only on a second click', () => {
    const props = makeProps({}, true);
    render(<AzuosBoardWidget {...props} />);

    expect(screen.getByRole('button', { name: 'Arrastar Por quem cadastrou' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Configurar Por quem cadastrou' }));
    fireEvent.click(screen.getByRole('button', { name: 'Remover Por quem cadastrou' }));
    expect(props.actions.onRemove).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Remover?' }));

    expect(props.actions.onEdit).toHaveBeenCalledWith('w1');
    expect(props.actions.onRemove).toHaveBeenCalledWith('w1');
  });

  // feliz
  it('shows the block weight only while the board is being built', () => {
    const { rerender } = render(<AzuosBoardWidget {...makeProps({ kind: 'heatmap' }, true)} />);
    expect(screen.getByLabelText('Peso: 4 pontos')).toHaveTextContent('4 pontos');

    rerender(<AzuosBoardWidget {...makeProps({ kind: 'heatmap' }, false)} />);
    expect(screen.queryByLabelText(/^Peso:/)).not.toBeInTheDocument();
  });

  // feliz
  it('switches the chart from the card itself, with the current one checked', () => {
    const props = makeProps({}, true);
    const onChangeKind = vi.fn();
    render(<AzuosBoardWidget {...props} actions={{ ...props.actions, onChangeKind }} />);

    fireEvent.click(screen.getByRole('button', { name: 'Trocar o gráfico de Por quem cadastrou' }));
    expect(screen.getByRole('radio', { name: 'Ranking' })).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(screen.getByRole('radio', { name: 'Rosca' }));

    expect(onChangeKind).toHaveBeenCalledWith('w1', 'donut');
  });

  // feliz
  it('puts up to four cards, one per group, inside the Zuzu hero', () => {
    const props = makeProps({ kind: 'hero', title: 'Tarefas', groupBy: 'status' });
    render(<AzuosBoardWidget {...props} />);

    // O nome do bloco vai embaixo do total, e não numa linha própria: cabe em dois andares.
    expect(screen.getByRole('region', { name: '12 tarefas' })).toHaveTextContent('Tarefas');
    for (const label of ['Concluída', 'Em andamento', 'A fazer']) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });

  // feliz
  it('opens the chart full screen from "Ver" in the block menu', () => {
    render(<AzuosBoardWidget {...makeProps()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Menu de Por quem cadastrou' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Ver' }));

    expect(screen.getByRole('dialog', { name: 'Por quem cadastrou' })).toBeInTheDocument();
  });

  // feliz
  it('offers edit, duplicate and remove in the block menu to whoever can build the board', () => {
    const props = makeProps();
    const onDuplicate = vi.fn();
    render(
      <AzuosBoardWidget
        {...props}
        state={{ isEditing: false, canEdit: true }}
        actions={{ ...props.actions, onDuplicate }}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Menu de Por quem cadastrou' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Duplicar' }));

    expect(onDuplicate).toHaveBeenCalledWith(props.data.widget.id);
  });

  // triste
  it('has no block menu inside the editor preview', () => {
    const props = makeProps();
    render(<AzuosBoardWidget {...props} state={{ isEditing: false, isPreview: true }} />);

    expect(screen.queryByRole('button', { name: /^Menu de/ })).not.toBeInTheDocument();
  });

  // feliz
  it('renders the newer charts without breaking (gauge, radar, treemap and pair charts)', () => {
    for (const kind of ['radial', 'radar', 'treemap', 'stacked', 'heatmap', 'sankey'] as const) {
      const props = makeProps({ kind, title: kind });
      const { unmount } = render(
        <AzuosBoardWidget
          {...props}
          data={{ ...props.data, result: widgetResultFixture({ cells: CELLS_FIXTURE }) }}
        />,
      );
      expect(screen.getByRole('heading', { name: kind })).toBeInTheDocument();
      unmount();
    }
  });

  // feliz
  it('draws the ring card as a card: the count, "de" the total, and the count again in the ring', () => {
    render(
      <AzuosBoardWidget {...makeProps({ kind: 'ringCard', title: 'Atrasadas', groupBy: null })} />,
    );

    expect(screen.getByText('Atrasadas')).toBeInTheDocument();
    expect(screen.getByText('de 20 tarefas')).toBeInTheDocument();
    expect(screen.getAllByText('12')).toHaveLength(2);
    expect(screen.getByText('de 20')).toBeInTheDocument();
    // Card é superfície: sem a moldura de gráfico (nem o botão de expandir).
    expect(screen.queryByRole('button', { name: /^Expandir/ })).not.toBeInTheDocument();
  });

  // triste
  it('shows a dash in the ring when the source is empty', () => {
    const props = makeProps({ kind: 'ringCard', title: 'Atrasadas', groupBy: null });
    render(
      <AzuosBoardWidget
        {...props}
        data={{ ...props.data, result: widgetResultFixture({ total: 0, grandTotal: 0 }) }}
      />,
    );

    expect(screen.getByText('—')).toBeInTheDocument();
    expect(screen.queryByText('de 0')).not.toBeInTheDocument();
  });

  // triste
  it('shows the query error in place of the chart, and offers no edit outside edit mode', () => {
    const props = makeProps({ kind: 'column', groupBy: 'status' });
    render(
      <AzuosBoardWidget
        {...props}
        data={{ ...props.data, result: { data: null, isLoading: false, error: 'Filtro inválido' } }}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Filtro inválido');
    expect(screen.queryByRole('button', { name: /Editar/ })).not.toBeInTheDocument();
  });

  // triste
  it('says an empty list has nothing, and describes the measure without the numbers', () => {
    const props = makeProps();
    render(
      <AzuosBoardWidget
        {...props}
        data={{ ...props.data, result: widgetResultFixture({ total: 0, series: [] }) }}
      />,
    );

    expect(screen.getByText('Nada para mostrar.')).toBeInTheDocument();
    expect(measureOf({ ...props.data, result: { data: null, isLoading: true, error: null } })).toBe(
      'Contagem de tarefas por quem cadastrou',
    );
  });
});

describe('pair chart cells', () => {
  // feliz
  it('turns into stacked series, heatmap cells and sankey links', () => {
    const stacked = toStacked(CELLS_FIXTURE);
    expect(stacked.series.map((series) => series.label)).toEqual([
      'Alterou a tarefa',
      'Cadastrou a tarefa',
    ]);
    expect(stacked.categories).toEqual([
      { label: 'Ana', values: { 'task.updated': 9, 'task.created': 3 } },
      { label: 'Bia', values: { 'task.updated': 5, 'task.created': 4 } },
    ]);
    expect(toHeatmap(CELLS_FIXTURE)).toMatchObject({
      rows: ['Ana', 'Bia'],
      columns: ['Alterou a tarefa', 'Cadastrou a tarefa'],
    });
    const sankey = toSankey(CELLS_FIXTURE);
    expect(sankey.nodes).toHaveLength(4);
    expect(sankey.links[0]).toEqual({ from: 'a:ana', to: 'b:task.updated', value: 9 });
  });

  // triste
  it('has nothing to draw without cells', () => {
    expect(toStacked([])).toEqual({ series: [], categories: [] });
    expect(toSankey([])).toEqual({ nodes: [], links: [] });
  });
});

describe('the calendar widget', () => {
  const today = todayIso();

  function calendarProps(widget: Partial<Widget>) {
    const props = makeProps({ kind: 'agenda', source: 'activity', groupBy: 'day', ...widget });

    return {
      ...props,
      data: {
        ...props.data,
        result: widgetResultFixture({
          total: 5,
          series: [{ key: today, label: today, value: 5 }],
        }),
        holidays: [{ date: today, name: 'Feriado de teste' }],
      },
      actions: { ...props.actions, onOpenItem: vi.fn() },
    };
  }

  // feliz
  /* A agenda é o calendário da casa (o do paralegal): o dia com o número, e o clique abre a tela. */
  it('opens the screen of the day clicked, with the holiday painted on the day', () => {
    const props = calendarProps({});
    render(<AzuosBoardWidget {...props} />);

    expect(screen.getAllByText('Feriado de teste').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: /5 movimentos/ }));

    expect(props.actions.onOpenItem).toHaveBeenCalledWith(
      props.data.widget,
      expect.objectContaining({ key: today }),
    );
  });

  // feliz
  /* O calendário de calor abre no ano (o pico salta aos olhos), salvo outra escolha. */
  it('opens the heat calendar on the year by default', () => {
    render(<AzuosBoardWidget {...calendarProps({ kind: 'calendar' })} />);

    expect(screen.getByRole('button', { name: 'Ano' })).toHaveAttribute('aria-pressed', 'true');
  });

  // feliz
  it('opens in the view chosen for the widget', () => {
    render(<AzuosBoardWidget {...calendarProps({ calendarView: 'list' })} />);

    expect(screen.getByRole('button', { name: 'Lista' })).toHaveAttribute('aria-pressed', 'true');
  });

  // triste
  it('stays read-only when the widget was set not clickable', () => {
    render(<AzuosBoardWidget {...calendarProps({ isClickable: false })} />);

    expect(screen.queryByRole('button', { name: /5 movimentos/ })).not.toBeInTheDocument();
  });

  // triste
  it('promises no click while the board is being built', () => {
    const props = calendarProps({});
    render(<AzuosBoardWidget {...props} actions={{ ...props.actions, onOpenItem: undefined }} />);

    expect(screen.queryByRole('button', { name: /5 movimentos/ })).not.toBeInTheDocument();
  });
});
