import {
  TASK_STATUS_LABELS,
  TASK_STATUSES,
  type TaskProgress,
  type TaskStatus,
  taskStatusTone,
} from '@template/shared/domain/task-status.util';
import { type Task } from '@template/shared/schemas/task.schema';
import { Check, ListChecks, Pencil, Plus, RotateCcw, SearchX, Trash2 } from 'lucide-react';

import { type ListPagingView } from '../../hooks/use-list-paging/use-list-paging';
import { formatDateTime } from '../../utils/format-date.util';
import { Skeleton } from '../ui/skeleton';
import { AzuosActionButton } from '../azuos-action-button/azuos-action-button.component';
import {
  AzuosActionMenu,
  type AzuosActionMenuItem,
} from '../azuos-action-menu/azuos-action-menu.component';
import { AzuosCollapsibleFilters } from '../azuos-collapsible-filters/azuos-collapsible-filters.component';
import { AzuosEmptyState } from '../azuos-empty-state/azuos-empty-state.component';
import { AzuosErrorState } from '../azuos-error-state/azuos-error-state.component';
import { AzuosFilterField } from '../azuos-filter-field/azuos-filter-field.component';
import { AzuosInfiniteScrollFooter } from '../azuos-infinite-scroll-footer/azuos-infinite-scroll-footer.component';
import { AzuosListToolbar } from '../azuos-list-toolbar/azuos-list-toolbar.component';
import { AzuosPageHeader } from '../azuos-page-header/azuos-page-header.component';
import { AzuosPersonAvatar } from '../azuos-person-avatar/azuos-person-avatar.component';
import { AzuosProgressBar } from '../azuos-progress-bar/azuos-progress-bar.component';
import { AzuosContentCard } from '../azuos-content-card/azuos-content-card.component';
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
import { AzuosTextField } from '../azuos-text-field/azuos-text-field.component';

/**
 * A TELA DE TAREFAS — a feature de exemplo do template, e o molde de toda tela de lista.
 *
 * Função pura de props: nenhum hook de dado aqui (CONTRIBUTING §3). A ordem de retorno é a
 * mesma em toda tela, e é o early return da seção 2 aplicado ao JSX:
 *
 *   1. carregando → esqueleto (nunca "nenhum registro" enquanto carrega)
 *   2. erro → o motivo, em vermelho, com "tentar de novo"
 *   3. vazio de verdade → o próximo passo é cadastrar
 *   4. filtro escondeu tudo → o próximo passo é limpar o filtro
 *   5. a lista, nos DOIS MODOS do grupo (design-governance §8): grade de cards paginada ou tabela
 *      que rola, alternadas pelo `AzuosTableViewToggle` na barra da lista (`AzuosListToolbar`).
 *
 * O molde de tela: cabeçalho → filtros (`AzuosCollapsibleFilters`) → resumo (o progresso) →
 * barra da lista → conteúdo → páginas no pé dos cards. A ação da linha da tabela é SÓ ÍCONE: o
 * concluir como botão-ícone com o nome no balão, e o resto no menu de três pontinhos.
 */
export type AzuosTaskListViewProps = {
  data: {
    tasks: Task[];
    /** O pedaço da lista que vai para a tela (a página dos cards, ou o que a tabela já rolou). */
    visibleTasks: Task[];
    /** O formato e os números da barra da lista (`useListPaging`). */
    paging: ListPagingView;
    total: number;
    progress: TaskProgress;
    filter: { search: string; status: TaskStatus | '' };
  };
  state: {
    isLoading: boolean;
    isRefetching?: boolean;
    isEmpty: boolean;
    isFilteredOut: boolean;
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
    onStatusChange: (status: TaskStatus | '') => void;
    onClearFilters: () => void;
    onRetry: () => void;
    onPageChange: (page: number) => void;
    onLoadMore: () => void;
  };
};

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'Todas as situações' },
  ...TASK_STATUSES.map((status) => ({ value: status, label: TASK_STATUS_LABELS[status] })),
];

export function AzuosTaskListView({ data, state, actions }: AzuosTaskListViewProps) {
  const canEdit = state.canEdit ?? true;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 pb-10 sm:px-6">
      <AzuosPageHeader
        data={{ title: 'Tarefas', description: 'O que precisa ser feito, e em que pé está.' }}
      >
        {canEdit ? (
          <AzuosActionButton
            data={{ label: 'Nova tarefa' }}
            ui={{ icon: Plus }}
            actions={{ onClick: actions.onCreate }}
          />
        ) : null}
      </AzuosPageHeader>

      <FilterBar data={data} actions={actions} />

      {state.updateError ? (
        <AzuosErrorState data={{ message: state.updateError }} ui={{ variant: 'inline' }} />
      ) : null}

      <TaskListBody data={data} state={state} actions={actions} />
    </div>
  );
}

/** O cartão de filtros do grupo: a busca e a situação à vista, e o "Limpar filtros" na linha. */
function FilterBar({
  data,
  actions,
}: Pick<AzuosTaskListViewProps, 'data'> & { actions: AzuosTaskListViewProps['actions'] }) {
  return (
    <AzuosCollapsibleFilters
      data={{
        label: 'Filtros das tarefas',
        activeCount: 0,
        primary: (
          <>
            <AzuosTextField
              data={{
                label: 'Buscar',
                name: 'search',
                value: data.filter.search,
                placeholder: 'Título ou descrição',
              }}
              actions={{ onChange: actions.onSearchChange }}
            />
            <AzuosFilterField data={{ label: 'Situação' }}>
              <AzuosSelectField
                data={{ value: data.filter.status, options: STATUS_FILTER_OPTIONS }}
                ui={{
                  ariaLabel: 'Situação',
                  placeholder: 'Todas as situações',
                  className: 'w-full',
                }}
                actions={{ onChange: (value) => actions.onStatusChange(value as TaskStatus | '') }}
              />
            </AzuosFilterField>
          </>
        ),
      }}
      state={{ hasFilter: data.filter.search.trim() !== '' || data.filter.status !== '' }}
      actions={{ onClear: actions.onClearFilters }}
    />
  );
}

function TaskListBody({ data, state, actions }: AzuosTaskListViewProps) {
  if (state.isLoading) return <TaskListSkeleton />;

  if (state.error) {
    return (
      <AzuosErrorState
        data={{ title: 'A lista de tarefas não carregou', message: state.error }}
        state={{ isRetrying: state.isRefetching }}
        actions={{ onRetry: actions.onRetry }}
      />
    );
  }

  if (state.isEmpty) {
    return (
      <AzuosEmptyState
        data={{
          title: 'Nenhuma tarefa ainda',
          description: 'Cadastre a primeira para começar a acompanhar o trabalho.',
        }}
        ui={{ icon: ListChecks }}
      >
        <AzuosActionButton
          data={{ label: 'Nova tarefa' }}
          ui={{ icon: Plus }}
          actions={{ onClick: actions.onCreate }}
        />
      </AzuosEmptyState>
    );
  }

  if (state.isFilteredOut) {
    return (
      <AzuosEmptyState
        data={{
          title: 'Nenhuma tarefa encontrada',
          description: 'Nada combina com a busca ou a situação escolhida.',
        }}
        ui={{ icon: SearchX }}
      >
        <AzuosActionButton
          data={{ label: 'Limpar filtros' }}
          ui={{ variant: 'secondary' }}
          actions={{ onClick: actions.onClearFilters }}
        />
      </AzuosEmptyState>
    );
  }

  return (
    <section className="flex flex-col gap-3" aria-label="Lista de tarefas">
      <AzuosProgressBar data={data.progress} ui={{ itemLabel: 'tarefas', className: 'w-56' }} />

      {state.isTruncated ? (
        <p className="text-warning-ink text-xs">
          Mostrando só as primeiras {data.tasks.length} de {data.total}. Use a busca para achar as
          outras.
        </p>
      ) : null}

      <AzuosListToolbar
        data={{ ...data.paging, noun: ['tarefa', 'tarefas'], gender: 'feminine' }}
        actions={{ onPageChange: actions.onPageChange }}
      />

      <TaskListContent data={data} state={state} actions={actions} />

      {/* CARD PAGINA, TABELA ROLA: no pé dos cards as páginas de novo; no da tabela, o rodapé
          que pede mais ao chegar no fim. */}
      {data.paging.layout === 'table' ? (
        <AzuosInfiniteScrollFooter
          data={data.paging.scroll}
          ui={{ itemNoun: { singular: 'tarefa', plural: 'tarefas' } }}
          state={{ isLoading: false, hasMore: data.paging.scroll.hasMore }}
          actions={{ onLoadMore: actions.onLoadMore }}
        />
      ) : (
        <AzuosListToolbar
          data={{ ...data.paging, noun: ['tarefa', 'tarefas'], gender: 'feminine' }}
          ui={{ position: 'bottom' }}
          actions={{ onPageChange: actions.onPageChange }}
        />
      )}
    </section>
  );
}

/** O conteúdo no formato da vez: a tabela que rola ou a grade de cards da página. */
function TaskListContent({ data, state, actions }: AzuosTaskListViewProps) {
  if (data.paging.layout === 'table') {
    return <TaskTable data={data} state={state} actions={actions} />;
  }

  /* A grade padrão do grupo (`card-grid`): de 1 a 4 por linha pelo espaço da lista, e todos os
     cards do mesmo tamanho — a grade estica os itens e o card ocupa o `<li>` inteiro. */
  return (
    <ul className="card-grid">
      {data.visibleTasks.map((task) => (
        <TaskItem key={task.id} data={{ task }} state={state} actions={actions} />
      ))}
    </ul>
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
    /* A linha inteira abre a tarefa, como o card; pelo teclado, Enter e Espaço fazem o mesmo. */
    <AzuosTableRow
      tabIndex={open ? 0 : undefined}
      aria-label={open ? `Abrir a tarefa ${task.title}` : undefined}
      onClick={open}
      onKeyDown={(event) => {
        if (!open || (event.key !== 'Enter' && event.key !== ' ')) return;
        event.preventDefault();
        open();
      }}
      className={open ? 'cursor-pointer' : undefined}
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

/** O esqueleto tem a FORMA da lista: sem isso, a tela pula quando o conteúdo chega. */
function TaskListSkeleton() {
  return (
    <div className="card-grid" aria-busy="true" aria-label="Carregando tarefas">
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="bg-card shadow-card rounded-surface flex flex-col gap-3 p-4">
          <Skeleton className="h-3 w-1/4" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="mt-4 h-6 w-1/2" />
        </div>
      ))}
    </div>
  );
}
