import type { Meta, StoryObj } from '@storybook/react';
import { fn } from 'storybook/test';

import { AzuosFilterField } from '../azuos-filter-field/azuos-filter-field.component';
import { AzuosSegmentedControl } from '../azuos-segmented-control/azuos-segmented-control.component';
import { AzuosSelectField } from '../azuos-select-field/azuos-select-field.component';
import { AzuosFilterPanel } from './azuos-filter-panel.component';

/**
 * O botão "Filtros" da barra da tela de dados e o painel "Todos os filtros" que ele abre: duas
 * colunas com TODOS os filtros que não são a busca nem o filtro em destaque, e o "Limpar tudo".
 * Use em toda tela de dados com mais de um filtro além da busca. Não use para a busca nem para o
 * filtro em destaque (esses ficam à vista na barra).
 */
const PERIOD_OPTIONS = [
  { value: '', label: 'Qualquer data' },
  { value: '7d', label: 'Últimos 7 dias' },
  { value: '30d', label: 'Últimos 30 dias' },
];

const STATUS_OPTIONS = [
  { value: '', label: 'Todas as situações' },
  { value: 'todo', label: 'A fazer' },
  { value: 'done', label: 'Concluída' },
];

const fields = (
  <>
    <AzuosFilterField data={{ label: 'Criada em' }}>
      <AzuosSelectField
        data={{ value: '', options: PERIOD_OPTIONS }}
        ui={{ ariaLabel: 'Criada em', className: 'w-full' }}
        actions={{ onChange: fn() }}
      />
    </AzuosFilterField>
    <AzuosFilterField data={{ label: 'Situação' }}>
      <AzuosSelectField
        data={{ value: 'todo', options: STATUS_OPTIONS }}
        ui={{ ariaLabel: 'Situação', className: 'w-full' }}
        actions={{ onChange: fn() }}
      />
    </AzuosFilterField>
    <AzuosFilterField data={{ label: 'Arquivadas' }}>
      <AzuosSegmentedControl
        data={{
          value: 'hide',
          options: [
            { value: 'hide', label: 'Ocultar' },
            { value: 'show', label: 'Mostrar' },
          ],
        }}
        ui={{ ariaLabel: 'Arquivadas' }}
        actions={{ onChange: fn() }}
      />
    </AzuosFilterField>
  </>
);

const meta = {
  title: 'Composers/AzuosFilterPanel',
  component: AzuosFilterPanel,
  parameters: { layout: 'centered' },
  args: {
    data: { activeCount: 0 },
    actions: { onClear: fn() },
    children: fields,
  },
} satisfies Meta<typeof AzuosFilterPanel>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Nenhum filtro do painel valendo: "Filtros" sem número e o "Limpar tudo" apagado. */
export const Default: Story = {};

/** Dois filtros valendo: o número no botão, que fica no azul claro. */
export const WithActiveFilters: Story = {
  args: { data: { activeCount: 2 } },
};

/** Caso limite: título próprio e um filtro só (a segunda coluna fica vazia). */
export const SingleFilter: Story = {
  args: {
    data: { activeCount: 1, title: 'Filtros dos contratos' },
    children: (
      <AzuosFilterField data={{ label: 'Situação' }}>
        <AzuosSelectField
          data={{ value: 'todo', options: STATUS_OPTIONS }}
          ui={{ ariaLabel: 'Situação', className: 'w-full' }}
          actions={{ onChange: fn() }}
        />
      </AzuosFilterField>
    ),
  },
};
