import { type Meta, type StoryObj } from '@storybook/react';
import { fn } from 'storybook/test';

import { AzuosListToolbar } from './azuos-list-toolbar.component';

const meta = {
  title: 'Listas e tabelas/AzuosListToolbar',
  component: AzuosListToolbar,
  parameters: { layout: 'padded' },
  args: {
    data: {
      layout: 'card',
      scroll: { loaded: 30, totalItems: 605 },
      pages: { page: 1, pageSize: 12, totalItems: 605 },
      noun: ['tarefa', 'tarefas'],
      gender: 'feminine',
    },
    actions: { onPageChange: fn() },
  },
} satisfies Meta<typeof AzuosListToolbar>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Cartões: o formato à esquerda e as páginas à direita, numa linha só. */
export const Default: Story = {};

/** Tabela: no lugar das páginas, a contagem do que já está à vista (ela rola). */
export const Table: Story = {
  args: { data: { ...meta.args.data, layout: 'table' } },
};

/** O pé dos cartões: só as páginas, para trocar sem rolar de volta. */
export const Bottom: Story = { args: { ui: { position: 'bottom' } } };

/** Carregando: os botões de página travam enquanto a lista chega. */
export const Loading: Story = { args: { state: { isLoading: true } } };

/** Caso limite: uma página só — só o total, sem anterior e próxima. */
export const SinglePage: Story = {
  args: {
    data: {
      ...meta.args.data,
      scroll: { loaded: 7, totalItems: 7 },
      pages: { page: 1, pageSize: 12, totalItems: 7 },
    },
  },
};
