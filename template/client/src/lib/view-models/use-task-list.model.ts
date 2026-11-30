import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type BoardDrill } from '@template/shared/schemas/board-drill.schema';
import { MAX_PAGE_SIZE } from '@template/shared/schemas/pagination.schema';
import { type Task } from '@template/shared/schemas/task.schema';
import { useState } from 'react';

import { readError } from '../api/http-client';
import { tasksApi } from '../api/tasks.api';
import { type DataViewModel, useDataView } from '../hooks/use-data-view/use-data-view';
import { type ListPagingView } from '../hooks/use-list-paging/use-list-paging';
import { type BoardDrillModel, useBoardDrillModel } from './use-board-drill.model';
import { distinctPeople, taskDataViewConfig } from './task-data-view.util';

/** O que a barra, o painel, os cards e os indicadores estão mostrando (o `useDataView`). */
export type TaskListView = Omit<DataViewModel<Task>['data'], 'rows' | 'visibleRows' | 'paging'>;

export type TaskListModel = {
  data: {
    /** Todas as que vieram da API (o recorte do Painel já aplicado no servidor). */
    tasks: Task[];
    /** As que passaram na busca, nos filtros, no card e nos indicadores. */
    filteredTasks: Task[];
    /** O pedaço que vai para a tela: a página dos cards, ou o que a tabela já rolou. */
    visibleTasks: Task[];
    /** Cards ou lista, e os números da barra da lista. */
    paging: ListPagingView;
    /** Quantas existem no servidor — pode ser mais do que as que vieram. */
    total: number;
    view: TaskListView;
    /** Quem criou e quem alterou alguma tarefa: as pessoas dos filtros. */
    authors: string[];
    editors: string[];
    /** A tarefa que está sendo confirmada para exclusão. */
    pendingDelete: Task | null;
    /** A faixa do recorte do Painel, quando a lista veio de um clique num bloco. */
    drillBanner: BoardDrillModel['banner'];
  };
  state: {
    isLoading: boolean;
    isRefetching: boolean;
    /** Não existe tarefa nenhuma: o próximo passo é cadastrar. */
    isEmpty: boolean;
    /** Existem tarefas, mas os filtros esconderam todas: o próximo passo é limpar. */
    isFilteredOut: boolean;
    /** Algum recorte da tela está valendo. */
    hasFilter: boolean;
    isTruncated: boolean;
    error: string | null;
    updatingTaskId: number | null;
    updateError: string | null;
    isDeleting: boolean;
    deleteError: string | null;
  };
  actions: Omit<DataViewModel<Task>['actions'], 'onClearAll'> & {
    onClearFilters: () => void;
    onRetry: () => void;
    onToggleDone: (task: Task) => void;
    onAskDelete: (task: Task) => void;
    onCancelDelete: () => void;
    onConfirmDelete: () => void;
    /** "Limpar recorte": a lista volta aos filtros dela. */
    onClearDrill: () => void;
    onBackToBoard: () => void;
  };
};

export const TASKS_QUERY_KEY = ['tasks'] as const;

/**
 * Estado, consultas e handlers da lista de tarefas. ZERO JSX — a view recebe tudo por props e
 * não sabe de onde o dado veio (CONTRIBUTING §3).
 *
 * É o MOLDE DA TELA DE DADOS: a lista vem inteira da API (até `MAX_PAGE_SIZE`, com o recorte do
 * Painel), e a busca avançada, o filtro em destaque, os filtros do painel, os cards principais e os
 * indicadores são aplicados aqui, pelo `useDataView`, com a definição de `task-data-view.util.ts`.
 * As contagens dos cards e dos selos saem da mesma lista — nenhuma consulta a mais.
 *
 * Abrir o formulário de criar/editar NÃO está aqui: ele tem o próprio view-model
 * (`use-task-form.model.ts`), e a rota compõe os dois.
 */
export function useTaskListModel(link: { drill?: BoardDrill } = {}): TaskListModel {
  const queryClient = useQueryClient();
  const [pendingDelete, setPendingDelete] = useState<Task | null>(null);
  /* "Agora" fica parado enquanto a tela está aberta: a tarefa não muda de card no meio da leitura. */
  const [now] = useState(() => Date.now());
  /* O recorte de um clique no Painel (`?drill=`): soma aos filtros da lista. */
  const drill = useBoardDrillModel(link.drill, '/tasks');
  const scope = { drill: drill.drill ?? undefined };

  const list = useQuery({
    queryKey: [...TASKS_QUERY_KEY, 'list', scope],
    queryFn: () => tasksApi.list({ ...scope, page: 1, pageSize: MAX_PAGE_SIZE }),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: TASKS_QUERY_KEY });

  const toggle = useMutation({
    mutationFn: (task: Task) =>
      tasksApi.update(task.id, { status: task.status === 'done' ? 'todo' : 'done' }),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (task: Task) => tasksApi.remove(task.id),
    onSuccess: async () => {
      setPendingDelete(null);
      await invalidate();
    },
  });

  const tasks = list.data?.items ?? [];
  const dataView = useDataView(tasks, taskDataViewConfig(now));
  const { rows, visibleRows, paging, ...view } = dataView.data;
  const { onClearAll, ...viewActions } = dataView.actions;
  const hasFilter = dataView.state.hasFilter || drill.drill !== null;

  return {
    data: {
      tasks,
      filteredTasks: rows,
      visibleTasks: visibleRows,
      paging,
      total: list.data?.total ?? 0,
      view,
      authors: distinctPeople(tasks.map((task) => task.createdBy)),
      editors: distinctPeople(tasks.map((task) => task.updatedBy)),
      pendingDelete,
      drillBanner: drill.banner,
    },
    state: buildState({ list, toggle, remove, filteredCount: rows.length, hasFilter }),
    actions: {
      ...viewActions,
      onClearFilters: onClearAll,
      onRetry: () => void list.refetch(),
      onToggleDone: (task) => toggle.mutate(task),
      onAskDelete: (task) => {
        remove.reset();
        setPendingDelete(task);
      },
      /* Cancelar durante a exclusão não desfaz a requisição que já saiu — então não fecha. */
      onCancelDelete: () => {
        if (remove.isPending) return;
        setPendingDelete(null);
      },
      onConfirmDelete: () => {
        if (!pendingDelete) return;
        remove.mutate(pendingDelete);
      },
      onClearDrill: drill.onClear,
      onBackToBoard: drill.onBack,
    },
  };
}

type TaskPage = { items: Task[]; total: number } | undefined;

/**
 * `state` sai numa função própria porque cada `??` conta como decisão — o hook passava do teto de
 * complexidade sem ter nenhuma decisão de verdade dentro.
 */
type ListQueryLike = {
  isPending: boolean;
  isSuccess: boolean;
  isRefetching: boolean;
  error: unknown;
  data: TaskPage;
};

type MutationLike<TVariables> = { isPending: boolean; variables?: TVariables; error: unknown };

function buildState(input: {
  list: ListQueryLike;
  toggle: MutationLike<Task>;
  remove: MutationLike<Task>;
  filteredCount: number;
  hasFilter: boolean;
}): TaskListModel['state'] {
  const { toggle, remove } = input;

  return {
    ...buildListState(input.list, input.filteredCount, input.hasFilter),
    updatingTaskId: toggle.isPending ? (toggle.variables?.id ?? null) : null,
    updateError: readError(toggle.error),
    isDeleting: remove.isPending,
    deleteError: readError(remove.error),
  };
}

function buildListState(
  list: ListQueryLike,
  filteredCount: number,
  /** Com filtro (ou recorte do Painel), a lista vazia é "nada casou", e não "não há tarefas". */
  hasFilter: boolean,
): Pick<
  TaskListModel['state'],
  'isLoading' | 'isRefetching' | 'isEmpty' | 'isFilteredOut' | 'hasFilter' | 'isTruncated' | 'error'
> {
  const count = list.data?.items.length ?? 0;
  /* Vazio só é vazio DEPOIS que a consulta terminou. Mostrar "nenhuma tarefa" durante o
     carregamento faz a pessoa achar que os dados sumiram — e recarregar. */
  const isSettledEmpty = list.isSuccess && filteredCount === 0;

  return {
    isLoading: list.isPending,
    isRefetching: list.isRefetching,
    isEmpty: isSettledEmpty && !hasFilter,
    isFilteredOut: isSettledEmpty && hasFilter,
    hasFilter,
    /* Veio menos do que existe: a tela precisa dizer, nunca truncar calada. */
    isTruncated: (list.data?.total ?? 0) > count,
    error: readError(list.error),
  };
}
