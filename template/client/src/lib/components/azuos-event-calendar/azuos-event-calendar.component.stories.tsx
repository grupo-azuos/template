import { type Meta, type StoryObj } from '@storybook/react';
import { fn } from 'storybook/test';

import { type AzuosCalendarEvent, AzuosEventCalendar } from './azuos-event-calendar.component';

const meta = {
  title: 'Gráficos e números/AzuosEventCalendar',
  component: AzuosEventCalendar,
  args: {
    actions: {
      onEventClick: fn(),
      onDateClick: fn(),
      onRangeChange: fn(),
      onHolidayStateChange: fn(),
    },
  },
} satisfies Meta<typeof AzuosEventCalendar>;

export default meta;

type Story = StoryObj<typeof meta>;

/* Dados fictícios: tarefas inventadas, e as cores pelos tons da marca (a cor escolhida por uma
   pessoa chega em hexadecimal, e o texto por cima se decide sozinho — ver o teste). */
const HUE = { contrastColor: 'var(--on-hue)' };

const EVENTS: AzuosCalendarEvent[] = [
  {
    id: 'r-1',
    title: 'Ligar para o cliente · A fazer',
    start: '2026-11-10T09:00',
    color: 'var(--hue-blue)',
    ...HUE,
  },
  {
    id: 'r-2',
    title: 'Revisar contrato · Em andamento',
    start: '2026-11-10T09:30',
    color: 'var(--hue-yellow)',
    ...HUE,
  },
  {
    id: 'r-3',
    title: 'Fechar o mês · Concluída',
    start: '2026-11-12T10:00',
    color: 'var(--hue-green)',
    ...HUE,
  },
  { id: 'r-4', title: 'Enviar proposta · Sem situação', start: '2026-11-18' },
  { id: 'r-5', title: '12 tarefas', start: '2026-11-24', color: 'var(--chart-1)' },
];

const HOLIDAYS = [
  { date: '2026-11-02', name: 'Finados' },
  { date: '2026-11-15', name: 'Proclamação da República' },
  { date: '2026-11-20', name: 'Dia da Consciência Negra' },
];

const HOLIDAY_STATE = {
  value: 'GO',
  options: [
    { value: 'GO', label: 'Goiás (GO)' },
    { value: 'SP', label: 'São Paulo (SP)' },
  ],
};

const BASE = {
  data: {
    events: EVENTS,
    holidays: HOLIDAYS,
    holidayState: HOLIDAY_STATE,
    initialDate: '2026-11-10',
  },
};

export const Default: Story = {
  args: { ...BASE, ui: { ariaLabel: 'Calendário' } },
};

export const Week: Story = {
  args: { ...BASE, ui: { ariaLabel: 'Calendário', initialView: 'week' } },
};

export const Day: Story = {
  args: { ...BASE, ui: { ariaLabel: 'Calendário', initialView: 'day' } },
};

export const List: Story = {
  args: { ...BASE, ui: { ariaLabel: 'Calendário', initialView: 'list' } },
};

export const Year: Story = {
  args: { ...BASE, ui: { ariaLabel: 'Calendário', initialView: 'year' } },
};

/** Sem `onEventClick`: o evento é um bloco parado, sem mãozinha. */
export const ReadOnly: Story = {
  args: { ...BASE, ui: { ariaLabel: 'Calendário' }, actions: {} },
};

/** Uma visualização só: a barra fica sem os botões de visualização. */
export const SingleView: Story = {
  args: { ...BASE, ui: { ariaLabel: 'Calendário', views: ['month'] } },
};

/** A janela de um bloco do painel: fora dela não se navega nem se clica. */
export const WithValidRange: Story = {
  args: {
    data: { ...BASE.data, validRange: { from: '2026-11-01', to: '2027-01-31' } },
    ui: { ariaLabel: 'Calendário' },
  },
};

export const Loading: Story = {
  args: { ...BASE, ui: { ariaLabel: 'Calendário' }, state: { isLoading: true } },
};

export const Empty: Story = {
  args: {
    data: { events: [], initialDate: '2026-11-10' },
    ui: { ariaLabel: 'Calendário', initialView: 'list' },
  },
};

/** Caso limite: muitos eventos no mesmo dia viram "+N mais" no mês e faixas lado a lado no dia. */
export const CrowdedDay: Story = {
  args: {
    data: {
      initialDate: '2026-11-10',
      events: Array.from({ length: 9 }, (_, index) => ({
        id: `c-${index}`,
        title: `Tarefa fictícia ${index + 1}`,
        start: `2026-11-10T${String(8 + Math.floor(index / 3)).padStart(2, '0')}:${String((index % 3) * 15).padStart(2, '0')}`,
      })),
    },
    ui: { ariaLabel: 'Calendário' },
  },
};
