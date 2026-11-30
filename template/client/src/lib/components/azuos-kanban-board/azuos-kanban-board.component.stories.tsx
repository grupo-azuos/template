import { type Meta, type StoryObj } from '@storybook/react';
import { fn } from 'storybook/test';

import {
  AzuosKanbanColumn,
  type AzuosKanbanColumnTone,
} from '../azuos-kanban-column/azuos-kanban-column.component';
import { AzuosKanbanBoard } from './azuos-kanban-board.component';

const STAGES: { title: string; tone: AzuosKanbanColumnTone; cards: number }[] = [
  { title: 'Entrada', tone: 'neutral', cards: 3 },
  { title: 'Em análise', tone: 'info', cards: 5 },
  { title: 'Aguardando cliente', tone: 'warning', cards: 2 },
  { title: 'Em execução', tone: 'brand', cards: 12 },
  { title: 'Revisão', tone: 'plum', cards: 1 },
  { title: 'Concluído', tone: 'success', cards: 4 },
  { title: 'Cancelado', tone: 'danger', cards: 0 },
];

function Card({ text }: { text: string }) {
  return (
    <div draggable className="rounded-box bg-card shadow-card cursor-grab p-3 text-sm">
      {text}
    </div>
  );
}

function Columns({ count }: { count: number }) {
  return (
    <>
      {STAGES.slice(0, count).map((stage) => (
        <AzuosKanbanColumn
          key={stage.title}
          data={{ title: stage.title, count: stage.cards }}
          ui={{ tone: stage.tone }}
          actions={{ onDropItem: fn(), onAdd: fn() }}
        >
          {Array.from({ length: stage.cards }, (_, index) => (
            <Card key={index} text={`${stage.title} ${index + 1}`} />
          ))}
        </AzuosKanbanColumn>
      ))}
    </>
  );
}

const meta = {
  title: 'Listas e tabelas/AzuosKanbanBoard',
  component: AzuosKanbanBoard,
  args: { ui: { ariaLabel: 'Quadro de solicitações' } },
} satisfies Meta<typeof AzuosKanbanBoard>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * Sete colunas, mais do que cabem: a barra nativa some; acima do quadro, à direita, as setas (só do
 * lado que tem mais colunas) e o indicador de posição — a pílula escura é coluna à vista. Arraste o
 * fundo com o mouse para rolar; a rolagem para sempre numa coluna inteira. O quadro vai até o fim
 * da tela, e a coluna comprida ("Em execução") rola por dentro.
 */
export const ManyColumns: Story = {
  render: (args) => (
    <AzuosKanbanBoard {...args}>
      <Columns count={7} />
    </AzuosKanbanBoard>
  ),
};

/** Poucas colunas, todas à vista: não há o que navegar, e a barra de setas nem aparece. */
export const FewColumns: Story = {
  render: (args) => (
    <AzuosKanbanBoard {...args}>
      <Columns count={2} />
    </AzuosKanbanBoard>
  ),
};

/** Com o que a tela põe na barra de cima (a legenda), à esquerda das setas. */
export const WithToolbar: Story = {
  render: (args) => (
    <AzuosKanbanBoard
      {...args}
      ui={{
        ...args.ui,
        toolbar: <span className="text-muted-foreground text-sm">27 solicitações</span>,
      }}
    >
      <Columns count={7} />
    </AzuosKanbanBoard>
  ),
};

/** Caso limite: altura de quem chama (um painel de 24rem), em vez de ir até o fim da tela. */
export const FixedHeight: Story = {
  render: (args) => (
    <div className="h-96">
      <AzuosKanbanBoard {...args} ui={{ ...args.ui, isFillingHeight: false, className: 'h-full' }}>
        <Columns count={7} />
      </AzuosKanbanBoard>
    </div>
  ),
};
