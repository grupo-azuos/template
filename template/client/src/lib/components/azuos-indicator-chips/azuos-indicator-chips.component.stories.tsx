import type { Meta, StoryObj } from '@storybook/react';
import { CalendarPlus, Clock, FileQuestion, PenLine, Sparkles, TriangleAlert } from 'lucide-react';
import { fn } from 'storybook/test';

import { AzuosIndicatorChips, type AzuosIndicatorChip } from './azuos-indicator-chips.component';

/**
 * Os "Outros indicadores" da tela de dados: selos coloridos no tom do assunto, logo abaixo dos
 * cards principais. Clicar filtra e marca; clicar de novo desmarca. Use quando a tela sabe contar
 * mais recortes do que cabem nos quatro cards. Não use para escolha de valor (isso é filtro do
 * painel "Todos os filtros") nem para status de um registro (isso é o `AzuosStatusBadge`).
 */
const ITEMS: AzuosIndicatorChip[] = [
  { key: 'new', label: 'Novas na semana', count: 8, tone: 'blue', icon: CalendarPlus },
  { key: 'no-description', label: 'Sem descrição', count: 14, tone: 'yellow', icon: FileQuestion },
  { key: 'never-edited', label: 'Nunca alteradas', count: 31, tone: 'slate', icon: PenLine },
  { key: 'stale', label: 'Paradas há 30 dias', count: 5, tone: 'red', icon: Clock },
];

const meta = {
  title: 'Composers/AzuosIndicatorChips',
  component: AzuosIndicatorChips,
  parameters: { layout: 'padded' },
  args: {
    data: { items: ITEMS, selectedKeys: [] },
    actions: { onToggle: fn() },
  },
} satisfies Meta<typeof AzuosIndicatorChips>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Dois marcados: o tom cheio e o "✓" no lugar do ícone. */
export const WithSelected: Story = {
  args: { data: { items: ITEMS, selectedKeys: ['no-description', 'stale'] } },
};

/** As contagens ainda não chegaram: os selos aparecem, sem número e sem clique. */
export const Loading: Story = {
  args: { state: { isLoading: true } },
};

/** Caso limite: muitos selos numa coluna estreita — quebram linha, nada some à direita. */
export const ManyWrapping: Story = {
  args: {
    data: {
      selectedKeys: ['urgent'],
      items: [
        ...ITEMS,
        { key: 'urgent', label: 'Urgentes', count: 2, tone: 'red', icon: TriangleAlert },
        { key: 'mine', label: 'Criadas por mim', count: 120, tone: 'plum', icon: Sparkles },
        { key: 'zero', label: 'Sem nenhuma pendência registrada', count: 0, tone: 'green' },
      ],
    },
  },
  decorators: [
    (Story) => (
      <div className="max-w-sm">
        <Story />
      </div>
    ),
  ],
};
