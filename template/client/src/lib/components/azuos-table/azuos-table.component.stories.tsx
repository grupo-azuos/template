import { type Meta, type StoryObj } from '@storybook/react';
import { Check, Pencil, Trash2 } from 'lucide-react';
import { fn } from 'storybook/test';

import { AzuosActionButton } from '../azuos-action-button/azuos-action-button.component';
import { AzuosActionMenu } from '../azuos-action-menu/azuos-action-menu.component';
import { AzuosStatusBadge } from '../azuos-status-badge/azuos-status-badge.component';
import {
  AzuosTable,
  AzuosTableActionsCell,
  AzuosTableActionsHead,
  AzuosTableBody,
  AzuosTableCell,
  AzuosTableHead,
  AzuosTableHeader,
  AzuosTableRow,
  AzuosTableText,
} from './azuos-table.component';

const meta = {
  title: 'Listas e tabelas/AzuosTable',
  component: AzuosTable,
} satisfies Meta<typeof AzuosTable>;

export default meta;

type Story = StoryObj<typeof meta>;

const ROWS = [
  { title: 'Revisar contrato', owner: 'Mariana Ribeiro', status: 'Em andamento', tone: 'info' },
  { title: 'Fechar o mês', owner: 'Caio Prado', status: 'Concluída', tone: 'success' },
  { title: 'Responder o cliente', owner: 'Ana Luz', status: 'A fazer', tone: 'neutral' },
] as const;

function Head() {
  return (
    <AzuosTableHeader>
      <AzuosTableRow>
        <AzuosTableHead>Tarefa</AzuosTableHead>
        <AzuosTableHead>Responsável</AzuosTableHead>
        <AzuosTableHead>Situação</AzuosTableHead>
        <AzuosTableActionsHead />
      </AzuosTableRow>
    </AzuosTableHeader>
  );
}

/**
 * A ação da linha é SÓ ÍCONE, na coluna estreita presa à direita: a principal como botão-ícone
 * com o nome no balão, e as outras no menu de três pontinhos.
 */
function RowActions({ title }: { title: string }) {
  return (
    <AzuosTableActionsCell>
      <AzuosActionButton
        data={{ label: `Concluir ${title}` }}
        ui={{ variant: 'ghost', size: 'sm', icon: Check, isIconOnly: true }}
        actions={{ onClick: fn() }}
      />
      <AzuosActionMenu
        data={{
          label: `Ações da tarefa ${title}`,
          items: [
            { id: 'edit', label: 'Editar', icon: Pencil },
            { id: 'delete', label: 'Excluir', icon: Trash2, isDestructive: true },
          ],
        }}
        ui={{ isIconOnly: true }}
        actions={{ onSelect: fn() }}
      />
    </AzuosTableActionsCell>
  );
}

function Rows() {
  return (
    <AzuosTableBody>
      {ROWS.map((row) => (
        <AzuosTableRow key={row.title}>
          <AzuosTableCell className="font-medium">{row.title}</AzuosTableCell>
          <AzuosTableCell>{row.owner}</AzuosTableCell>
          <AzuosTableCell>
            <AzuosStatusBadge data={{ label: row.status }} ui={{ tone: row.tone, size: 'sm' }} />
          </AzuosTableCell>
          <RowActions title={row.title} />
        </AzuosTableRow>
      ))}
    </AzuosTableBody>
  );
}

export const Default: Story = {
  render: () => (
    <AzuosTable>
      <Head />
      <Rows />
    </AzuosTable>
  ),
};

/** Com rodapé: a fonte do dado à esquerda, a contagem à direita. */
export const WithFooter: Story = {
  render: () => (
    <AzuosTable
      footer={
        <>
          <span>Atualizado agora</span>
          <span>3 tarefas</span>
        </>
      }
    >
      <Head />
      <Rows />
    </AzuosTable>
  ),
};

/** Caso limite: texto longo numa coluna. Ele QUEBRA, em vez de alargar a tabela. */
export const LongTextWraps: Story = {
  render: () => (
    <div className="w-[36rem]">
      <AzuosTable>
        <Head />
        <AzuosTableBody>
          <AzuosTableRow>
            <AzuosTableCell className="font-medium">
              Revisar o contrato de prestação de serviços do segundo semestre com o time jurídico
            </AzuosTableCell>
            <AzuosTableCell>Mariana Ribeiro</AzuosTableCell>
            <AzuosTableCell>
              <AzuosStatusBadge
                data={{ label: 'Em andamento' }}
                ui={{ tone: 'info', size: 'sm' }}
              />
            </AzuosTableCell>
            <RowActions title="Revisar o contrato" />
          </AzuosTableRow>
        </AzuosTableBody>
      </AzuosTable>
    </div>
  ),
};

/**
 * Caso limite: texto longo numa coluna de largura fixa, com o `AzuosTableText`. Ele CORTA com "…"
 * e nunca invade a coluna do lado; passe o mouse no nome cortado para ver o inteiro no balão. O
 * texto que cabe não ganha balão, e o vazio vira o traço.
 */
export const LongTextTruncates: Story = {
  render: () => (
    <div className="w-[36rem]">
      <AzuosTable>
        <Head />
        <AzuosTableBody>
          {['AF DE OLIVEIRA LOJA DAS CADEIRAS - FILIAL UBERLANDIA', 'Fechar o mês', null].map(
            (title) => (
              <AzuosTableRow key={title ?? 'empty'}>
                <AzuosTableCell className="font-medium">
                  <AzuosTableText data={{ text: title }} ui={{ className: 'max-w-40' }} />
                </AzuosTableCell>
                <AzuosTableCell>
                  <AzuosTableText
                    data={{ text: 'Mariana Ribeiro' }}
                    ui={{ className: 'max-w-32' }}
                  />
                </AzuosTableCell>
                <AzuosTableCell>
                  <AzuosStatusBadge
                    data={{ label: 'A fazer' }}
                    ui={{ tone: 'neutral', size: 'sm' }}
                  />
                </AzuosTableCell>
                <AzuosTableCell />
              </AzuosTableRow>
            ),
          )}
        </AzuosTableBody>
      </AzuosTable>
    </div>
  ),
};

/** Dentro de um cartão: a superfície em volta sai, para não virar caixa dentro de caixa. */
export const InsideACard: Story = {
  render: () => (
    <div className="rounded-surface bg-card shadow-card p-5">
      <AzuosTable containerClassName="border-0 shadow-none rounded-none">
        <Head />
        <Rows />
      </AzuosTable>
    </div>
  ),
};

const WIDE_COLUMNS = ['Cidade', 'Departamento', 'Prazo', 'Prioridade', 'Cliente', 'Contrato'];

/**
 * Caso limite: tabela LARGA (muitas colunas), que rola para o lado. A coluna de ações fica presa à
 * direita e, no hover — ou com o menu da linha aberto —, a linha inteira acende como UMA
 * superfície: a célula presa acende junto, no mesmo tom e no mesmo instante, sem segunda camada.
 * Passe o mouse de uma linha para a de baixo: a célula presa acompanha a linha, sem atraso.
 */
export const WideWithStickyActions: Story = {
  render: () => (
    <div className="w-[36rem]">
      <AzuosTable>
        <AzuosTableHeader>
          <AzuosTableRow>
            <AzuosTableHead>Tarefa</AzuosTableHead>
            {WIDE_COLUMNS.map((column) => (
              <AzuosTableHead key={column}>{column}</AzuosTableHead>
            ))}
            <AzuosTableActionsHead />
          </AzuosTableRow>
        </AzuosTableHeader>
        <AzuosTableBody>
          {ROWS.map((row) => (
            <AzuosTableRow key={row.title}>
              <AzuosTableCell className="font-medium whitespace-nowrap">{row.title}</AzuosTableCell>
              {WIDE_COLUMNS.map((column) => (
                <AzuosTableCell key={column} className="whitespace-nowrap">
                  {`${column} de ${row.owner}`}
                </AzuosTableCell>
              ))}
              <RowActions title={row.title} />
            </AzuosTableRow>
          ))}
        </AzuosTableBody>
      </AzuosTable>
    </div>
  ),
};

/**
 * A tabela que ABRE O REGISTRO: a linha inteira é clicável (`actions.onOpen`) — clique em qualquer
 * célula, ou Tab até a linha e Enter. A coluna de ações tem o clique dela e não abre junto.
 */
export const RowsThatOpen: Story = {
  render: () => (
    <AzuosTable>
      <Head />
      <AzuosTableBody>
        {ROWS.map((row) => (
          <AzuosTableRow
            key={row.title}
            aria-label={`Abrir a tarefa ${row.title}`}
            actions={{ onOpen: fn() }}
          >
            <AzuosTableCell className="font-medium">{row.title}</AzuosTableCell>
            <AzuosTableCell>{row.owner}</AzuosTableCell>
            <AzuosTableCell>
              <AzuosStatusBadge data={{ label: row.status }} ui={{ tone: row.tone, size: 'sm' }} />
            </AzuosTableCell>
            <RowActions title={row.title} />
          </AzuosTableRow>
        ))}
      </AzuosTableBody>
    </AzuosTable>
  ),
};
