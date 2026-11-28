import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { AzuosEventCalendar, type AzuosEventCalendarProps } from './azuos-event-calendar.component';

const EVENTS = [
  { id: 'r-1', title: 'Padaria Exemplo · Aberta', start: '2026-11-10T09:00', color: '#2563eb' },
  { id: 'r-2', title: 'Oficina Modelo · Concluída', start: '2026-11-12' },
  { id: 'h-1', title: 'Proclamação da República', start: '2026-11-15', kind: 'holiday' as const },
];

function renderCalendar(overrides: Partial<AzuosEventCalendarProps> = {}) {
  return render(
    <AzuosEventCalendar
      data={{ events: EVENTS, initialDate: '2026-11-10', ...overrides.data }}
      ui={{ ariaLabel: 'Calendário de teste', ...overrides.ui }}
      state={overrides.state}
      actions={overrides.actions}
    />,
  );
}

describe('AzuosEventCalendar', () => {
  // feliz
  it('opens on the month asked for, and tells the screen which days it shows', () => {
    const onRangeChange = vi.fn();
    renderCalendar({ actions: { onRangeChange } });

    expect(screen.getByRole('heading', { name: 'novembro de 2026' })).toBeInTheDocument();
    expect(onRangeChange).toHaveBeenCalledWith({
      view: 'month',
      from: '2026-11-01',
      to: '2026-12-05',
    });
  });

  // feliz
  it('walks forward and back, and reports every new range', async () => {
    const onRangeChange = vi.fn();
    renderCalendar({ actions: { onRangeChange } });

    await userEvent.click(screen.getByRole('button', { name: 'Próximo: mês' }));
    expect(screen.getByRole('heading', { name: 'dezembro de 2026' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Anterior: mês' }));
    await userEvent.click(screen.getByRole('button', { name: 'Anterior: mês' }));
    expect(onRangeChange).toHaveBeenLastCalledWith({
      view: 'month',
      from: '2026-09-27',
      to: '2026-10-31',
    });
  });

  // feliz
  it('switches the view with the same segmented control as the rest of the system', async () => {
    const onRangeChange = vi.fn();
    renderCalendar({ actions: { onRangeChange } });

    await userEvent.click(screen.getByRole('button', { name: 'Semana' }));
    expect(screen.getByRole('heading', { name: '8 – 14 de nov de 2026' })).toBeInTheDocument();
    expect(onRangeChange).toHaveBeenLastCalledWith({
      view: 'week',
      from: '2026-11-08',
      to: '2026-11-14',
    });

    await userEvent.click(screen.getByRole('button', { name: 'Ano' }));
    expect(screen.getByRole('heading', { name: '2026' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Lista' }));
    expect(screen.getByText('Feriado · Proclamação da República')).toBeInTheDocument();
  });

  // feliz
  it('opens the event when it is clicked, and it looks clickable', async () => {
    const onEventClick = vi.fn();
    renderCalendar({ actions: { onEventClick } });

    const event = screen.getByRole('button', { name: /Padaria Exemplo · Aberta/ });
    expect(event).toHaveClass('cursor-pointer');
    expect(within(event).getByText('09:00')).toBeInTheDocument();

    await userEvent.click(event);
    expect(onEventClick).toHaveBeenCalledWith('r-1');
  });

  // triste
  it('promises no click on an event that opens nothing', () => {
    renderCalendar();

    expect(screen.queryByRole('button', { name: /Padaria Exemplo/ })).not.toBeInTheDocument();
    expect(screen.getByText('Padaria Exemplo · Aberta')).toBeInTheDocument();
  });

  // feliz
  it('shows the holiday on the day, and never as something to click', () => {
    renderCalendar({ actions: { onEventClick: vi.fn() } });

    expect(screen.getByText('Proclamação da República')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Proclamação/ })).not.toBeInTheDocument();
  });

  // feliz
  it('opens the day when its number is clicked', async () => {
    const onDateClick = vi.fn();
    renderCalendar({ actions: { onDateClick } });

    await userEvent.click(
      screen.getByRole('button', { name: 'Abrir quinta-feira, 12 de novembro' }),
    );

    expect(onDateClick).toHaveBeenCalledWith('2026-11-12');
    expect(
      screen.getByRole('heading', { name: 'quinta-feira, 12 de novembro de 2026' }),
    ).toBeInTheDocument();
    expect(screen.getByText('dia inteiro')).toBeInTheDocument();
  });

  // triste
  it('keeps the person inside the window of a dashboard block', async () => {
    renderCalendar({
      data: {
        events: [],
        initialDate: '2026-11-10',
        validRange: { from: '2026-11-01', to: '2026-11-30' },
      },
    });

    expect(screen.getByRole('button', { name: 'Próximo: mês' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Anterior: mês' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Abrir terça-feira, 1 de dezembro' })).toBeDisabled();
  });

  // triste
  it('offers no view buttons when the screen shows a single view', () => {
    renderCalendar({ ui: { ariaLabel: 'Só o ano', views: ['year'] } });

    expect(
      screen.queryByRole('group', { name: 'Visualização do calendário' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '2026' })).toBeInTheDocument();
  });

  // feliz
  it('lets the person pick the state of the holidays', async () => {
    const onHolidayStateChange = vi.fn();
    renderCalendar({
      data: {
        events: [],
        initialDate: '2026-11-10',
        holidayState: {
          value: 'GO',
          options: [
            { value: 'GO', label: 'Goiás (GO)' },
            { value: 'SP', label: 'São Paulo (SP)' },
          ],
        },
      },
      actions: { onHolidayStateChange },
    });

    await userEvent.click(screen.getByRole('combobox', { name: 'Estado dos feriados' }));
    await userEvent.click(await screen.findByRole('option', { name: 'São Paulo (SP)' }));

    expect(onHolidayStateChange).toHaveBeenCalledWith('SP');
  });

  // triste
  it('shows no state picker when the screen does not offer the choice', () => {
    renderCalendar();

    expect(screen.queryByRole('combobox', { name: 'Estado dos feriados' })).not.toBeInTheDocument();
  });

  // triste
  it('says it is loading while the new range arrives, and says when a month is empty', async () => {
    renderCalendar({ data: { events: [], initialDate: '2026-02-10' }, state: { isLoading: true } });

    expect(screen.getByRole('status')).toHaveTextContent('Carregando…');
    await userEvent.click(screen.getByRole('button', { name: 'Lista' }));
    expect(screen.getByText('Nada neste mês.')).toBeInTheDocument();
  });

  // triste
  it('folds a crowded day into "+N mais", which opens the day', async () => {
    const crowded = Array.from({ length: 5 }, (_, index) => ({
      id: `c-${index}`,
      title: `Pedido ${index}`,
      start: `2026-11-18T1${index}:00`,
    }));
    renderCalendar({ data: { events: crowded, initialDate: '2026-11-10' } });

    await userEvent.click(screen.getByRole('button', { name: '+2 mais' }));

    expect(
      screen.getByRole('heading', { name: 'quarta-feira, 18 de novembro de 2026' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Pedido 4')).toBeInTheDocument();
  });

  // feliz
  it('goes from a month of the year straight to that month', async () => {
    renderCalendar({ ui: { ariaLabel: 'Ano', initialView: 'year' } });

    await userEvent.click(screen.getByRole('button', { name: 'março' }));

    expect(screen.getByRole('heading', { name: 'março de 2026' })).toBeInTheDocument();
  });
});
