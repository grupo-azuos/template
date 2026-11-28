import { type Meta, type StoryObj } from '@storybook/react';
import { Archive, ExternalLink, Pencil, Trash2 } from 'lucide-react';

import { AzuosActionMenu } from './azuos-action-menu.component';

const meta = {
  title: 'Ações/AzuosActionMenu',
  component: AzuosActionMenu,
  args: {
    data: {
      label: 'Ações',
      items: [
        { id: 'edit', label: 'Editar', icon: Pencil },
        { id: 'archive', label: 'Arquivar', icon: Archive },
        {
          id: 'delete',
          label: 'Excluir',
          icon: Trash2,
          isDestructive: true,
          separatorBefore: true,
        },
      ],
    },
    actions: { onSelect: () => {} },
  },
} satisfies Meta<typeof AzuosActionMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

/** O botão cinza com o rótulo. */
export const Default: Story = {};

/** Só os três pontinhos: o menu da linha de tabela e do card. */
export const IconOnly: Story = { args: { ui: { isIconOnly: true } } };

/** Travado enquanto a linha salva. */
export const Disabled: Story = { args: { state: { isDisabled: true } } };

/** Um item que é LINK ("Abrir no portal", em outra aba) e um travado, enquanto a ação anda. */
export const WithLinkAndDisabled: Story = {
  args: {
    ui: { isIconOnly: true },
    data: {
      label: 'Ações da tarefa Fechar o mês',
      items: [
        { id: 'edit', label: 'Editar', icon: Pencil },
        { id: 'archive', label: 'Arquivar', icon: Archive, isDisabled: true },
        {
          id: 'portal',
          label: 'Abrir no portal',
          icon: ExternalLink,
          href: 'https://example.com',
          target: '_blank',
        },
      ],
    },
  },
};

/** Caso limite: o menu na célula estreita da tabela — o quadrado não encolhe nem sai do meio. */
export const InNarrowCell: Story = {
  args: { ui: { isIconOnly: true } },
  render: (args) => (
    <div className="flex w-10 justify-end">
      <AzuosActionMenu {...args} />
    </div>
  ),
};
