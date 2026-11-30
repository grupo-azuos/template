import type { Meta, StoryObj } from '@storybook/react';
import {
  CalendarPlus,
  CheckCircle2,
  Circle,
  Clock,
  FileQuestion,
  ListChecks,
  Loader,
  Plus,
} from 'lucide-react';
import { fn } from 'storybook/test';

import { AzuosActionButton } from '../azuos-action-button/azuos-action-button.component';
import { AzuosContentCard } from '../azuos-content-card/azuos-content-card.component';
import { AzuosFilterField } from '../azuos-filter-field/azuos-filter-field.component';
import { AzuosSelectField } from '../azuos-select-field/azuos-select-field.component';
import {
  AzuosTable,
  AzuosTableBody,
  AzuosTableCell,
  AzuosTableHead,
  AzuosTableHeader,
  AzuosTableRow,
} from '../azuos-table/azuos-table.component';
import { AzuosDataView } from './azuos-data-view.component';

/**
 * A TELA DE DADOS do grupo — toda tela que lista registros é esta montagem: cabeçalho → cards
 * principais → outros indicadores → barra (busca + filtro em destaque + "Filtros") → Lista/Cards,
 * com Cards por padrão. Use em toda tela de lista. Não use para a ficha de um registro (é tela de
 * detalhe) nem para o Dashboard (tem o motor próprio). O estado vem do `useDataView`.
 */
const RECORDS = [
  { id: 1, title: 'Ligar para o cliente', status: 'Em andamento', tone: 'info' as const },
  { id: 2, title: 'Revisar contrato', status: 'A fazer', tone: 'neutral' as const },
  { id: 3, title: 'Enviar proposta', status: 'Concluída', tone: 'success' as const },
];

const PERIOD_OPTIONS = [
  { value: '', label: 'Qualquer data' },
  { value: '7d', label: 'Últimos 7 dias' },
];

function paging(layout: 'table' | 'card') {
  return {
    layout,
    scroll: { loaded: 3, totalItems: 3, hasMore: false },
    pages: { page: 1, pageSize: 12, totalItems: 3, totalPages: 1 },
  } as const;
}

const meta = {
  title: 'Composers/AzuosDataView',
  component: AzuosDataView,
  parameters: { layout: 'fullscreen', fullBleed: true },
  args: {
    data: {
      title: 'Tarefas',
      description: 'O que precisa ser feito, e em que pé está.',
      noun: ['tarefa', 'tarefas'],
      gender: 'feminine',
      cards: [
        { key: 'todo', label: 'A fazer', value: 12, icon: Circle, tone: 'slate' },
        { key: 'doing', label: 'Em andamento', value: 5, icon: Loader, tone: 'blue' },
        { key: 'done', label: 'Concluídas', value: 31, icon: CheckCircle2, tone: 'green' },
        { key: 'stale', label: 'Paradas há 30 dias', value: 2, icon: Clock, tone: 'red' },
      ],
      selectedCardKey: null,
      indicators: [
        { key: 'new', label: 'Novas na semana', count: 4, tone: 'blue', icon: CalendarPlus },
        {
          key: 'no-description',
          label: 'Sem descrição',
          count: 9,
          tone: 'yellow',
          icon: FileQuestion,
        },
      ],
      selectedIndicatorKeys: [],
      search: { value: '', placeholder: 'Título, descrição ou pessoa' },
      panelActiveCount: 0,
      paging: paging('card'),
      empty: {
        title: 'Nenhuma tarefa ainda',
        description: 'Cadastre a primeira para começar a acompanhar o trabalho.',
      },
    },
    ui: {
      headerActions: (
        <AzuosActionButton
          data={{ label: 'Nova tarefa' }}
          ui={{ icon: Plus }}
          actions={{ onClick: fn() }}
        />
      ),
      featuredFilter: (
        <AzuosFilterField data={{ label: 'Criada por' }}>
          <AzuosSelectField
            data={{ value: '', options: [{ value: '', label: 'Todas as pessoas' }] }}
            ui={{ ariaLabel: 'Criada por', className: 'w-full' }}
            actions={{ onChange: fn() }}
          />
        </AzuosFilterField>
      ),
      panelFilters: (
        <AzuosFilterField data={{ label: 'Criada em' }}>
          <AzuosSelectField
            data={{ value: '', options: PERIOD_OPTIONS }}
            ui={{ ariaLabel: 'Criada em', className: 'w-full' }}
            actions={{ onChange: fn() }}
          />
        </AzuosFilterField>
      ),
      renderCards: () =>
        RECORDS.map((record) => (
          <li key={record.id}>
            <AzuosContentCard
              data={{
                label: `Abrir a tarefa ${record.title}`,
                title: record.title,
                status: { label: record.status, tone: record.tone },
              }}
              ui={{ icon: ListChecks, iconTone: record.tone, className: 'w-full' }}
              actions={{ onOpen: fn() }}
            />
          </li>
        )),
      renderTable: () => (
        <AzuosTable>
          <AzuosTableHeader>
            <AzuosTableRow>
              <AzuosTableHead>Tarefa</AzuosTableHead>
              <AzuosTableHead>Situação</AzuosTableHead>
            </AzuosTableRow>
          </AzuosTableHeader>
          <AzuosTableBody>
            {RECORDS.map((record) => (
              <AzuosTableRow
                key={record.id}
                aria-label={`Abrir a tarefa ${record.title}`}
                actions={{ onOpen: fn() }}
              >
                <AzuosTableCell>{record.title}</AzuosTableCell>
                <AzuosTableCell>{record.status}</AzuosTableCell>
              </AzuosTableRow>
            ))}
          </AzuosTableBody>
        </AzuosTable>
      ),
    },
    state: {
      isLoading: false,
      error: null,
      isEmpty: false,
      isFilteredOut: false,
      hasFilter: false,
    },
    actions: {
      onSearchChange: fn(),
      onCardToggle: fn(),
      onIndicatorToggle: fn(),
      onClearPanel: fn(),
      onClearAll: fn(),
      onRetry: fn(),
      onPageChange: fn(),
      onLoadMore: fn(),
    },
  },
} satisfies Meta<typeof AzuosDataView>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Cards por padrão: a grade paginada de cards clicáveis. */
export const Default: Story = {};

/** A lista (tabela) com rolagem infinita, para quem escolheu "Ver em tabela". */
export const ListMode: Story = {
  args: { data: { ...meta.args.data, paging: paging('table') } },
};

/** Dentro de uma tela maior (uma aba): sem o cabeçalho e sem a moldura de página. */
export const AsSection: Story = {
  args: { ui: { ...meta.args.ui, isSection: true } },
};

/** O cabeçalho com o ícone do item do menu, nas telas que já o tinham. */
export const WithIcon: Story = {
  args: { ui: { ...meta.args.ui, icon: ListChecks } },
};

/** Um card principal escolhido, um indicador marcado e um filtro do painel valendo. */
export const Filtered: Story = {
  args: {
    data: {
      ...meta.args.data,
      selectedCardKey: 'todo',
      selectedIndicatorKeys: ['no-description'],
      panelActiveCount: 1,
    },
    state: { ...meta.args.state, hasFilter: true },
  },
};

export const Loading: Story = {
  args: { state: { ...meta.args.state, isLoading: true } },
};

export const LoadFailed: Story = {
  args: { state: { ...meta.args.state, error: 'Sem conexão com o servidor.' } },
};

/** Não existe registro nenhum: o próximo passo é cadastrar. */
export const Empty: Story = {
  args: {
    state: { ...meta.args.state, isEmpty: true },
    ui: {
      ...meta.args.ui,
      emptyAction: (
        <AzuosActionButton
          data={{ label: 'Nova tarefa' }}
          ui={{ icon: Plus }}
          actions={{ onClick: fn() }}
        />
      ),
    },
  },
};

/** Caso limite: os filtros esconderam tudo — o próximo passo é limpar. */
export const FilteredOut: Story = {
  args: { state: { ...meta.args.state, isFilteredOut: true, hasFilter: true } },
};
