import { type Meta, type StoryObj } from '@storybook/react';
import { fn } from 'storybook/test';

import { AzuosTimeField } from './azuos-time-field.component';

const meta = {
  title: 'Formulários/AzuosTimeField',
  component: AzuosTimeField,
  decorators: [
    (Story) => (
      <div className="w-56">
        <Story />
      </div>
    ),
  ],
  args: {
    data: { label: 'Hora', name: 'time', value: '09:30', isRequired: true },
    actions: { onChange: fn() },
  },
} satisfies Meta<typeof AzuosTimeField>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Empty: Story = {
  args: { data: { label: 'Hora', name: 'time', value: '' } },
};

/** Um minuto fora do passo de 5, vindo de antes: continua na lista. */
export const OffStepMinute: Story = {
  args: { data: { label: 'Hora', name: 'time', value: '09:37' } },
};

export const WithError: Story = {
  args: { data: { label: 'Hora', name: 'time', value: '' }, state: { error: 'Informe a hora' } },
};

export const Disabled: Story = { args: { state: { isDisabled: true } } };

/** Hora opcional: apagar o texto deixa o campo vazio, e a solicitação fica sem hora. */
export const Clearable: Story = {
  args: {
    data: { label: 'Hora (opcional)', name: 'time', value: '20:00' },
    ui: { isClearable: true },
  },
};
