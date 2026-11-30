import {
  TASK_STATUS_LABELS,
  taskStatusTone,
} from '@template/shared/domain/task-status.util';
import { type Task } from '@template/shared/schemas/task.schema';
import {
  CalendarPlus,
  Check,
  CheckCircle2,
  Circle,
  Hourglass,
  ListChecks,
  Loader,
  Pencil,
  PenOff,
  Plus,
  RotateCcw,
  FileQuestionMark,
  Trash2,
  UserPen,
} from 'lucide-react';

import { type ListPagingView } from '../../hooks/use-list-paging/use-list-paging';
import { formatDateTime } from '../../utils/format-date.util';
import { AzuosActionButton } from '../azuos-action-button/azuos-action-button.component';
import {
  AzuosActionMenu,
  type AzuosActionMenuItem,
} from '../azuos-action-menu/azuos-action-menu.component';
import { AzuosContentCard } from '../azuos-content-card/azuos-content-card.component';
import {
  type AzuosDataViewCard,
  AzuosDataView,
} from '../azuos-data-view/azuos-data-view.component';
import { AzuosErrorState } from '../azuos-error-state/azuos-error-state.component';
import { AzuosFilterField } from '../azuos-filter-field/azuos-filter-field.component';
import { type AzuosIndicatorChip } from '../azuos-indicator-chips/azuos-indicator-chips.component';
import { AzuosPersonAvatar } from '../azuos-person-avatar/azuos-person-avatar.component';
import {
  AzuosPersonPickerField,
  type AzuosPersonPickerPerson,
} from '../azuos-person-picker-field/azuos-person-picker-field.component';
import { AzuosSelectField } from '../azuos-select-field/azuos-select-field.component';
import { AzuosStatusBadge } from '../azuos-status-badge/azuos-status-badge.component';
import {
  AzuosTable,
  AzuosTableActionsCell,
  AzuosTableActionsHead,
  AzuosTableBody,
  AzuosTableCell,
  AzuosTableHead,
  AzuosTableHeader,
  AzuosTableRow,
  AzuosTableText,
} from '../azuos-table/azuos-table.component';

/**
 * A TELA DE TAREFAS — a feature de exemplo do template, e o MOLDE DE TODA TELA DE DADOS
 * (skill `ui-standards`, "Tela de dados"). Ela só escolhe o que é de Tarefas e entrega ao
 * `AzuosDataView`, que monta a tela inteira na ordem do grupo:
 *
 *   - os QUATRO CARDS PRINCIPAIS: A fazer, Em andamento, Concluídas e Paradas há 30 dias;
 *   - os OUTROS INDICADORES: Novas na semana, Sem descrição, Nunca alteradas e Alteradas por outra
 *     pessoa;
 *   - o FILTRO EM DESTAQUE: Criada por (a pessoa, com a foto);
 *   - os FILTROS DO PAINEL: Alterada por, Criada em e Alterada em;
 *   - a lista em CARDS (por padrão, paginados) ou em LINHAS (rolagem infinita), e o card e a linha
 *     inteiros abrem a tarefa. A ação da linha é SÓ ÍCONE: o concluir como botão-ícone com o nome no
 *     balão, e o resto no menu de três pontinhos.
 *
 * Tudo sai do que a tarefa já tem (`task-data-view.util.ts`). Função pura de props: nenhum hook de
 * dado aqui (CONTRIBUTING §3) — o estado vem do `useTaskListModel`, que usa o `useDataView`.
 */
export type AzuosTaskListViewProps = {
  data: {
    /** Todas as que vieram da API — para o aviso de lista cortada. */
    tasks: Task[];
    /** O pedaço da lista que vai para a tela (a página dos cards, ou o que a tabela já rolou). */
    visibleTasks: Task[];
    /** O formato e os números da barra da lista (`useListPaging`). */
    paging: ListPagingView;
    total: number;
    /** O que a barra, o painel, os cards e os indicadores estão mostrando (`useDataView`). */
    view: {
      search: string;
      featuredValue: string;
      panelValues: Record<string, string>;
      panelActiveCount: number;
      cardKey: string | null;
      cardCounts: Record<string, number>;
      indicatorKeys: string[];
      indicatorCounts: Record<string, number>;
    };
    /** Quem criou e quem alterou alguma tarefa — as pessoas dos filtros. */
    authors: string[];
    editors: string[];
  };
  state: {
    isLoading: boolean;
    isRefetching?: boolean;
    isEmpty: boolean;
    isFilteredOut: boolean;
    hasFilter: boolean;
    isTruncated?: boolean;
    error: string | null;
    updatingTaskId?: number | null;
    updateError?: string | null;
    canEdit?: boolean;
    canDelete?: boolean;
  };
  actions: {
    onCreate: () => void;
    onEdit: (task: Task) => void;
    onToggleDone: (task: Task) => void;
    onAskDelete: (task: Task) => void;
    onSearchChange: (search: string) => void;
    onFeaturedChange: (value: string) => void;
    onPanelFilterChange: (key: string, value: string) => void;
    onClearPanel: () => void;
    onCardToggle: (key: string) => void;
    onIndicatorToggle: (key: string) => void;
    onClearFilters: () => void;
    onRetry: () => void;
    onPageChange: (page: number) => void;
    onLoadMore: () => void;
  };
};

/** Os quatro cards principais: o rótulo, o ícone e o tom de cada chave do `task-data-view`. */
const CARDS: Omit<AzuosDataViewCard, 'value'>[] = [
  { key: 'todo', label: 'A fazer', icon: Circle, tone: 'slate' },
  { key: 'doing', label: 'Em andamento', icon: Loader, tone: 'blue' },
  { key: 'done', label: 'Concluídas', icon: CheckCircle2, tone: 'green' },
  { key: 'stale', label: 'Paradas há 30 dias', icon: Hourglass, tone: 'red' },
];

const INDICATORS: Omit<AzuosIndicatorChip, 'count'>[] = [
  { key: 'new', label: 'Novas na semana', icon: CalendarPlus, tone: 'blue' },
  { key: 'no-description', label: 'Sem descrição', icon: FileQuestionMark, tone: 'yellow' },
  { key: 'never-edited', label: 'Nunca alteradas', icon: PenOff, tone: 'slate' },
  { key: 'edited-by-other', label: 'Alteradas por outra pessoa', icon: UserPen, tone: 'plum' },
];

/* Os períodos dos filtros de data — as chaves são as do `task-data-view.util.ts`. */
const PERIOD_OPTIONS = [
  { value: '', label: 'Qualquer data' },
  { value: 'today', label: 'Hoje' },
  { value: '7d', label: 'Últimos 7 dias' },
  { value: '30d', label: 'Últimos 30 dias' },
  { value: 'older', label: 'Há mais de 30 dias' },
];

const ALL_PEOPLE = [{ value: '', label: 'Todas as pessoas' }];

/** As pessoas do filtro: quem aparece nas tarefas, pelo login gravado (o rosto acha a foto). */
function peopleOf(logins: string[]): AzuosPersonPickerPerson[] {
  return logins.map((login) => ({ id: login, name: login, photo: null }));
}

export function AzuosTaskListView({ data, state, actions }: AzuosTaskListViewProps) {
  const canEdit = state.canEdit ?? true;
  const newTask = canEdit ? (
    <AzuosActionButton
      data={{ label: 'Nova tarefa' }}
      ui={{ icon: Plus }}
      actions={{ onClick: actions.onCreate }}
    />
  ) : null;

  return (
    <AzuosDataView
      data={{
        title: 'Tarefas',
        description: 'O que precisa ser feito, e em que pé está.',
        noun: ['tarefa', 'tarefas'],
        gender: 'feminine',
        cards: CARDS.map((card) => ({ ...card, value: data.view.cardCounts[card.key] ?? 0 })),
        selectedCardKey: data.view.cardKey,
        indicators: INDICATORS.map((item) => ({
          ...item,
          count: data.view.indicatorCounts[item.key] ?? 0,
        })),
        selectedIndicatorKeys: data.view.indicatorKeys,
        search: { value: data.view.search, placeholder: 'Título, descrição, situação ou pessoa' },
        panelActiveCount: data.view.panelActiveCount,
        paging: data.paging,
        empty: {
          title: 'Nenhuma tarefa ainda',
          description: 'Cadastre a primeira para começar a acompanhar o trabalho.',
        },
      }}
      ui={{
        headerActions: newTask,
        emptyAction: newTask,
        emptyIcon: ListChecks,
        featuredFilter: <AuthorFilter data={data} actions={actions} />,
        panelFilters: <PanelFilters data={data} actions={actions} />,
        notice: <TaskListNotice data={data} state={state} />,
        renderCards: () =>
          data.visibleTasks.map((task) => (
            <TaskItem key={task.id} data={{ task }} state={state} actions={actions} />
          )),
        renderTable: () => <TaskTable data={data} state={state} actions={actions} />,
      }}
      state={state}
      actions={{ ...actions, onClearAll: actions.onClearFilters }}
    />
  );
}

type FilterProps = Pick<AzuosTaskListViewProps, 'data' | 'actions'>;

/** O filtro em destaque, à vista na barra: quem criou (a pessoa, com a foto). */
function AuthorFilter({ data, actions }: FilterProps) {
  return (
    <AzuosFilterField data={{ label: 'Criada por' }}>
      <AzuosPersonPickerField
        data={{ value: data.view.featuredValue, people: peopleOf(data.authors), leading: ALL_PEOPLE }}
        ui={{ ariaLabel: 'Criada por', placeholder: 'Todas as pessoas' }}
        actions={{ onChange: actions.onFeaturedChange }}
      />
    </AzuosFilterField>
  );
}

/** O resto, no painel "Todos os filtros": quem alterou e as duas datas. */
function PanelFilters({ data, actions }: FilterProps) {
  const panel = data.view.panelValues;

  return (
    <>
      <AzuosFilterField data={{ label: 'Alterada por' }}>
        <AzuosPersonPickerField
          data={{ value: panel.updatedBy ?? '', people: peopleOf(data.editors), leading: ALL_PEOPLE }}
          ui={{ ariaLabel: 'Alterada por', placeholder: 'Todas as pessoas' }}
          actions={{ onChange: (value) => actions.onPanelFilterChange('updatedBy', value) }}
        />
      </AzuosFilterField>
      <AzuosFilterField data={{ label: 'Criada em' }}>
        <AzuosSelectField
          data={{ value: panel.createdIn ?? '', options: PERIOD_OPTIONS }}
          ui={{ ariaLabel: 'Criada em', placeholder: 'Qualquer data', className: 'w-full' }}
          actions={{ onChange: (value) => actions.onPanelFilterChange('createdIn', value) }}
        />
      </AzuosFilterField>
      <AzuosFilterField data={{ label: 'Alterada em' }}>
        <AzuosSelectField
          data={{ value: panel.updatedIn ?? '', options: PERIOD_OPTIONS }}
          ui={{ ariaLabel: 'Alterada em', placeholder: 'Qualquer data', className: 'w-full' }}
          actions={{ onChange: (value) => actions.onPanelFilterChange('updatedIn', value) }}
        />
      </AzuosFilterField>
    </>
  );
}

/** Entre a barra e a lista: a falha de concluir/reabrir e o aviso de lista cortada. */
function TaskListNotice({ data, state }: Pick<AzuosTaskListViewProps, 'data' | 'state'>) {
  if (!state.updateError && !state.isTruncated) return null;

  return (
    <>
      {state.updateError ? (
        <AzuosErrorState data={{ message: state.updateError }} ui={{ variant: 'inline' }} />
      ) : null}
      {state.isTruncated ? (
        <p className="text-warning-ink text-xs">
          Mostrando só as primeiras {data.tasks.length} de {data.total}: a busca e os filtros valem
          sobre elas.
        </p>
      ) : null}
    </>
  );
}

/**
 * A MESMA LISTA EM LINHAS, para comparar situação, autor e data em coluna. O título vai no
 * `AzuosTableText` (corta com "…" numa linha, o inteiro no balão) e a ação da linha é só ícone.
 */
function TaskTable({ data, state, actions }: AzuosTaskListViewProps) {
  const canEdit = state.canEdit ?? true;

  return (
    <AzuosTable>
      <AzuosTableHeader>
        <AzuosTableRow>
          <AzuosTableHead>Tarefa</AzuosTableHead>
          <AzuosTableHead>Situação</AzuosTableHead>
          <AzuosTableHead>Criada por</AzuosTableHead>
          <AzuosTableHead>Criada em</AzuosTableHead>
          {canEdit ? <AzuosTableActionsHead /> : null}
        </AzuosTableRow>
      </AzuosTableHeader>
      <AzuosTableBody>
        {data.visibleTasks.map((task) => (
          <TaskRow key={task.id} data={{ task }} state={state} actions={actions} />
        ))}
      </AzuosTableBody>
    </AzuosTable>
  );
}

function TaskRow({
  data,
  state,
  actions,
}: {
  data: { task: Task };
  state: AzuosTaskListViewProps['state'];
  actions: AzuosTaskListViewProps['actions'];
}) {
  const { task } = data;
  const canEdit = state.canEdit ?? true;

  const open = canEdit ? () => actions.onEdit(task) : undefined;

  return (
    /* A linha INTEIRA abre a tarefa, como o card — mouse em qualquer ponto, e pelo teclado Tab até
       ela e Enter ou Espaço (o `AzuosTableRow` cuida disso). A coluna de ações não abre junto. */
    <AzuosTableRow
      aria-label={open ? `Abrir a tarefa ${task.title}` : undefined}
      actions={{ onOpen: open }}
    >
      <AzuosTableCell className="text-ink-900 font-medium">
        <AzuosTableText data={{ text: task.title }} ui={{ className: 'max-w-72' }} />
      </AzuosTableCell>
      <AzuosTableCell>
        <AzuosStatusBadge
          data={{ label: TASK_STATUS_LABELS[task.status] }}
          ui={{ tone: taskStatusTone(task.status), size: 'sm' }}
        />
      </AzuosTableCell>
      <AzuosTableCell className="text-ink-700">
        <span className="flex min-w-0 items-center gap-2">
          <AzuosPersonAvatar name={task.createdBy} />
          <AzuosTableText data={{ text: task.createdBy }} ui={{ className: 'max-w-48' }} />
        </span>
      </AzuosTableCell>
      <AzuosTableCell className="text-ink-500 whitespace-nowrap tabular-nums">
        {formatDateTime(task.createdAt)}
      </AzuosTableCell>
      {canEdit ? (
        <AzuosTableActionsCell>
          <TaskRowActions data={data} state={state} actions={actions} />
        </AzuosTableActionsCell>
      ) : null}
    </AzuosTableRow>
  );
}

/** Concluir (ou reabrir) como botão-ícone, e editar e excluir no menu. */
function TaskRowActions({
  data,
  state,
  actions,
}: {
  data: { task: Task };
  state: AzuosTaskListViewProps['state'];
  actions: AzuosTaskListViewProps['actions'];
}) {
  const { task } = data;
  const isDone = task.status === 'done';
  const isBusy = state.updatingTaskId === task.id;
  const menuItems = taskMenuItems(task, state.canDelete ?? true).filter(
    (item) => item.id !== 'toggle',
  );

  return (
    <>
      <AzuosActionButton
        data={{ label: `${isDone ? 'Reabrir' : 'Concluir'} a tarefa ${task.title}` }}
        ui={{ variant: 'ghost', size: 'sm', icon: isDone ? RotateCcw : Check, isIconOnly: true }}
        state={{ isLoading: isBusy }}
        actions={{ onClick: () => actions.onToggleDone(task) }}
      />
      <AzuosActionMenu
        data={{ label: `Ações da tarefa ${task.title}`, items: menuItems }}
        ui={{ isIconOnly: true }}
        state={{ isDisabled: isBusy }}
        actions={{ onSelect: (id) => TASK_MENU_ACTIONS[id]?.(actions, task) }}
      />
    </>
  );
}

/* O que cada item do menu do card faz — a ação de linha mora no menu (padrão do grupo). */
const TASK_MENU_ACTIONS: Record<
  string,
  (actions: AzuosTaskListViewProps['actions'], task: Task) => void
> = {
  toggle: (actions, task) => actions.onToggleDone(task),
  edit: (actions, task) => actions.onEdit(task),
  delete: (actions, task) => actions.onAskDelete(task),
};

/** O menu do card: concluir ou reabrir, editar e, para quem pode, excluir. */
export function taskMenuItems(task: Task, canDelete: boolean): AzuosActionMenuItem[] {
  const isDone = task.status === 'done';

  return [
    {
      id: 'toggle',
      label: isDone ? 'Reabrir tarefa' : 'Marcar como concluída',
      icon: isDone ? RotateCcw : Check,
    },
    { id: 'edit', label: 'Editar tarefa', icon: Pencil },
    ...(canDelete
      ? [
          {
            id: 'delete',
            label: 'Excluir tarefa',
            icon: Trash2,
            isDestructive: true,
            separatorBefore: true,
          },
        ]
      : []),
  ];
}

/**
 * A TAREFA no card padrão do grupo (`AzuosContentCard`): a situação na faixa, o título, a
 * descrição, e no rodapé quem criou (com a foto) e quando. Abrir o card edita a tarefa; concluir,
 * editar e excluir ficam no menu de três pontinhos.
 */
function TaskItem({
  data,
  state,
  actions,
}: {
  data: { task: Task };
  state: AzuosTaskListViewProps['state'];
  actions: AzuosTaskListViewProps['actions'];
}) {
  const { task } = data;
  const canEdit = state.canEdit ?? true;

  return (
    <li>
      <AzuosContentCard
        data={{
          label: `Abrir a tarefa ${task.title}`,
          title: task.title,
          status: { label: TASK_STATUS_LABELS[task.status], tone: taskStatusTone(task.status) },
          footer: {
            title: `Criada em ${formatDateTime(task.createdAt)}`,
            subtitle: task.createdBy,
            person: { name: task.createdBy },
          },
          menu: canEdit
            ? {
                label: `Ações da tarefa ${task.title}`,
                items: taskMenuItems(task, state.canDelete ?? true),
              }
            : null,
        }}
        ui={{
          icon: ListChecks,
          iconTone: taskStatusTone(task.status),
          className: 'w-full',
          body: task.description ? (
            <p className="text-muted-foreground line-clamp-3 text-sm [overflow-wrap:anywhere] break-words whitespace-pre-line">
              {task.description}
            </p>
          ) : null,
        }}
        state={{ isMenuDisabled: state.updatingTaskId === task.id }}
        actions={{
          onOpen: canEdit ? () => actions.onEdit(task) : undefined,
          onMenuSelect: (id) => TASK_MENU_ACTIONS[id]?.(actions, task),
        }}
      />
    </li>
  );
}
