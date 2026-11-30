import { type Meta, type StoryObj } from '@storybook/react';
import { fn } from 'storybook/test';

import { AzuosSegmentedControl } from './azuos-segmented-control.component';

const options = [
  { value: 'all', label: 'Todas as empresas' },
  { value: 'missing_documents', label: 'Faltam documentos' },
  { value: 'missing_statements', label: 'Faltam extratos' },
  { value: 'ready_to_conclude', label: 'Prontas para concluir' },
  { value: 'concluded', label: 'Ano em dia' },
];

const meta = {
  title: 'Formulários/AzuosSegmentedControl',
  component: AzuosSegmentedControl,
  args: {
    data: { value: 'all', options },
    ui: { ariaLabel: 'Recorte' },
    actions: { onChange: fn() },
  },
} satisfies Meta<typeof AzuosSegmentedControl>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const OtherOptionOn: Story = {
  args: { data: { value: 'ready_to_conclude', options } },
};

export const Disabled: Story = {
  args: { state: { isDisabled: true } },
};

/** Caso limite: duas opções só. */
export const TwoOptions: Story = {
  args: { data: { value: 'all', options: options.slice(0, 2) } },
};

/** Caso limite: tela de celular — o trilho rola por dentro numa linha só, a página não rola de lado. */
export const OnPhone: Story = {
  render: (args) => (
    <div className="w-[360px]">
      <AzuosSegmentedControl {...args} />
    </div>
  ),
};

/**
 * Caso limite: MUITAS opções num lugar estreito (o diálogo "Corrigir manutenção"). O trilho fica
 * numa linha só e rola por dentro, sem barra à vista; as setas pequenas ao lado mostram de que
 * lado há mais opções. A escolhida nasce à vista, mesmo lá no fim.
 */
export const ManyOptionsInADialog: Story = {
  args: {
    data: {
      value: 'emergency',
      options: [
        { value: 'preventive', label: 'Preventiva' },
        { value: 'corrective', label: 'Corretiva' },
        { value: 'predictive', label: 'Preditiva' },
        { value: 'install', label: 'Instalação' },
        { value: 'removal', label: 'Remoção' },
        { value: 'inspection', label: 'Inspeção' },
        { value: 'emergency', label: 'Emergencial fora do horário comercial com deslocamento' },
      ],
    },
    ui: { ariaLabel: 'Tipo de manutenção' },
  },
  render: (args) => (
    <div className="rounded-dialog bg-card shadow-card w-[24rem] p-6">
      <AzuosSegmentedControl {...args} />
    </div>
  ),
};
