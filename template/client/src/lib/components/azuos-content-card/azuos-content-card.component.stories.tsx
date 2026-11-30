import { type Meta, type StoryObj } from '@storybook/react';
import { Building2, CalendarDays, Pencil, Trash2 } from 'lucide-react';

import { AzuosContentCard } from './azuos-content-card.component';

const meta = {
  title: 'Cards/AzuosContentCard',
  component: AzuosContentCard,
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
  args: {
    data: {
      label: 'Abrir Padaria Bom Dia',
      title: 'Padaria Bom Dia',
      code: '12.345.678/0001-90',
      meta: 'Simples Nacional',
      status: { label: 'Ativa', tone: 'green' },
      tags: [{ label: 'Matriz' }],
      metrics: [
        { key: 'open', label: 'Abertos', value: '3', tone: 'blue' },
        { key: 'late', label: 'Atrasados', value: '0', tone: 'red', isOn: false },
        { key: 'kind', label: 'Regime', value: 'Simples', isText: true },
      ],
      footer: {
        title: 'Ana Souza',
        subtitle: 'Responsável',
        person: { id: 'p-ana', name: 'Ana Souza' },
      },
      openLabel: 'Abrir',
      menu: {
        label: 'Ações da empresa',
        items: [
          { id: 'edit', label: 'Editar', icon: Pencil },
          {
            id: 'delete',
            label: 'Excluir',
            icon: Trash2,
            isDestructive: true,
            separatorBefore: true,
          },
        ],
      },
    },
    ui: { icon: Building2, iconTone: 'blue' },
    actions: { onOpen: () => {}, onMenuSelect: () => {} },
  },
} satisfies Meta<typeof AzuosContentCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** O card padrão: faixa, cabeçalho com ícone, números e o rodapé com o rosto (com a foto). */
export const Default: Story = {};

/** A pendência: o selo vermelho que pisca, com a explicação no balão. */
export const WithAlert: Story = {
  args: { data: { ...meta.args.data, alert: { count: 4, message: '4 obrigações vencidas' } } },
};

/** A foto do registro no lugar do ícone. */
export const WithThumbnail: Story = {
  args: { ui: { thumbnailUrl: 'https://picsum.photos/seed/azuos/96' } },
};

/** Com ícone no rodapé, o rosto da pessoa vai para depois do texto. */
export const WithFooterIcon: Story = {
  args: {
    data: {
      ...meta.args.data,
      footer: { title: 'Vence em 28/11/2026', person: { id: 'p-ana', name: 'Ana Souza' } },
    },
    ui: { icon: Building2, iconTone: 'blue', footerIcon: CalendarDays },
  },
};

/** Caso limite: título longo (corta em duas linhas) e só o cabeçalho, sem faixa nem rodapé. */
export const Minimal: Story = {
  args: {
    data: {
      label: 'Abrir registro',
      title:
        'Associação Comercial e Industrial dos Lojistas do Centro-Oeste e Entorno do Distrito Federal',
    },
    actions: {},
  },
};

/** O card de painel: o número grande abaixo do cabeçalho, com a ressalva ao lado. */
export const Dashboard: Story = {
  args: {
    data: {
      label: 'Abertos 12: filtrar a lista',
      title: 'Chamados abertos',
      highlight: { value: 12, hint: 'exclui 3 arquivados' },
    },
    ui: { icon: Building2, iconTone: 'blue' },
    actions: { onOpen: () => {} },
  },
};

/** O card de painel escolhido: o filtro que ele liga já está valendo. */
export const DashboardSelected: Story = {
  args: {
    data: { label: 'Atrasados', title: 'Atrasados', highlight: { value: 4 } },
    ui: { icon: CalendarDays, iconTone: 'red' },
    state: { isSelected: true },
    actions: { onOpen: () => {} },
  },
};

/** Carregando: o esqueleto no lugar do número. */
export const DashboardLoading: Story = {
  args: {
    data: { label: 'Abertos', title: 'Chamados abertos', highlight: { value: 0 } },
    ui: { icon: Building2, iconTone: 'blue' },
    state: { isLoading: true },
  },
};

/** O bloco de conteúdo: título e explicação no cabeçalho, o recorte no canto, o conteúdo livre. */
export const Block: Story = {
  args: {
    data: { label: 'Receitas por mês', title: 'Receitas por mês', meta: 'Os últimos 12 meses' },
    ui: {
      tools: <span className="text-muted-foreground text-xs">Semana</span>,
      body: <p className="text-muted-foreground text-sm">O gráfico ou a lista do bloco.</p>,
    },
  },
};

const GRID_NAMES = [
  'Padaria Bom Dia',
  'Controle Fiscal e Tributário das filiais do grupo econômico de Uberlândia e região',
  'Oficina Central',
];

/**
 * Caso limite: a GRADE com nomes de tamanhos diferentes e um registro sem linha de apoio. Os três
 * cards têm a mesma largura e a MESMA ALTURA, alinhados no topo; o título reserva duas linhas
 * (o comprido corta com "…", inteiro no balão), a linha de apoio reserva uma (`meta: null`), e as
 * caixinhas de número e o rodapé ficam na mesma altura nos três.
 */
export const GridSameSize: Story = {
  decorators: [
    (Story) => (
      <div className="w-[56rem]">
        <Story />
      </div>
    ),
  ],
  render: (args) => (
    <ul className="card-grid">
      {GRID_NAMES.map((title, index) => (
        <li key={title}>
          <AzuosContentCard
            {...args}
            data={{
              ...args.data,
              label: `Abrir ${title}`,
              title,
              meta: index === 2 ? null : args.data.meta,
            }}
          />
        </li>
      ))}
    </ul>
  ),
};
