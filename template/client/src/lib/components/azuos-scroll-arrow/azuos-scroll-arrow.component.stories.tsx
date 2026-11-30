import { type Meta, type StoryObj } from '@storybook/react';
import { fn } from 'storybook/test';

import { AzuosScrollArrow } from './azuos-scroll-arrow.component';

const meta = {
  title: 'Navegação e estrutura/AzuosScrollArrow',
  component: AzuosScrollArrow,
  args: {
    data: { label: 'Ver próximas colunas' },
    ui: { direction: 'next' },
    state: { isShown: true },
    actions: { onClick: fn() },
  },
} satisfies Meta<typeof AzuosScrollArrow>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Há mais coisa à direita: a seta aparece. */
export const Default: Story = {};

export const Previous: Story = {
  args: { data: { label: 'Ver colunas anteriores' }, ui: { direction: 'previous' } },
};

/** Caso limite: nada mais daquele lado — some, mas guarda o lugar (a fileira não pula). */
export const Hidden: Story = {
  args: { state: { isShown: false } },
  render: (args) => (
    <div className="flex items-center gap-2">
      <AzuosScrollArrow {...args} />
      <span className="text-muted-foreground text-sm">a fileira começa aqui</span>
    </div>
  ),
};
