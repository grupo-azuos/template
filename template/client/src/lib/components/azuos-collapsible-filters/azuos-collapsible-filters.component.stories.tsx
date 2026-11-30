import type { Meta, StoryObj } from '@storybook/react';
import { fn } from 'storybook/test';

import { AzuosTextField } from '../azuos-text-field/azuos-text-field.component';
import { AzuosCollapsibleFilters } from './azuos-collapsible-filters.component';

const field = (label: string, name: string) => (
  <AzuosTextField
    data={{ label, name, value: '', placeholder: label }}
    actions={{ onChange: fn() }}
  />
);

const meta = {
  title: 'Primitives/AzuosCollapsibleFilters',
  component: AzuosCollapsibleFilters,
  parameters: { layout: 'padded' },
  args: {
    data: {
      label: 'Filtros das tarefas',
      activeCount: 0,
      primary: (
        <>
          {field('Buscar', 'search')}
          {field('Responsável', 'owner')}
        </>
      ),
      toggles: <span className="text-muted-foreground text-sm">Mostrar: Da equipe · Em uso</span>,
    },
    state: { hasFilter: false },
    actions: { onClear: fn() },
    children: (
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {field('Período', 'period')}
        {field('Tipo', 'type')}
        {field('Status', 'status')}
      </div>
    ),
  },
} satisfies Meta<typeof AzuosCollapsibleFilters>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Fechado: só a busca, a pessoa e o botão. */
export const Default: Story = {};

/** Com dois filtros escondidos valendo: nasce aberto, com o número no botão e o "Limpar". */
export const WithActiveFilters: Story = {
  args: {
    data: { ...meta.args.data, activeCount: 2 },
    state: { hasFilter: true },
  },
};

/** Só a busca na linha de cima, sem a faixa de baixo — a tela de avisos. */
export const SearchOnly: Story = {
  args: {
    data: { label: 'Filtros dos avisos', activeCount: 0, primary: field('Buscar', 'search') },
  },
};

/** Só o que fica sempre à vista: sem filtros escondidos, sem o botão "Filtros" (a lista de Tarefas). */
export const WithoutMoreFilters: Story = {
  args: {
    data: { label: 'Filtros das tarefas', activeCount: 0, primary: field('Buscar', 'search') },
    state: { hasFilter: true },
    children: undefined,
  },
};
