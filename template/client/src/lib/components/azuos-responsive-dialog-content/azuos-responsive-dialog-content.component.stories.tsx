import { type Meta, type StoryObj } from '@storybook/react';

import { AzuosActionButton } from '../azuos-action-button/azuos-action-button.component';
import { AzuosSegmentedControl } from '../azuos-segmented-control/azuos-segmented-control.component';
import { Dialog, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../ui/dialog';
import { AzuosResponsiveDialogContent } from './azuos-responsive-dialog-content.component';

const meta = {
  title: 'Diálogos/AzuosResponsiveDialogContent',
  component: AzuosResponsiveDialogContent,
} satisfies Meta<typeof AzuosResponsiveDialogContent>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * Abra e diminua a janela da pré-visualização: acima de 640px é o modal centrado de sempre; abaixo,
 * ele nasce de baixo com a alça de arrastar.
 */
export const Default: Story = {
  args: {},
  render: () => (
    <Dialog>
      <DialogTrigger asChild>
        <AzuosActionButton data={{ label: 'Abrir' }} />
      </DialogTrigger>
      <AzuosResponsiveDialogContent>
        <DialogHeader>
          <DialogTitle>Nova tarefa</DialogTitle>
          <DialogDescription>Os campos da tarefa entrariam aqui.</DialogDescription>
        </DialogHeader>
        <p className="text-sm">O conteúdo do diálogo.</p>
      </AzuosResponsiveDialogContent>
    </Dialog>
  ),
};

/** Conteúdo longo: rola como um bloco só, cabeçalho incluso — igual ao bottom sheet nativo. */
export const LongContent: Story = {
  args: {},
  render: () => (
    <Dialog>
      <DialogTrigger asChild>
        <AzuosActionButton data={{ label: 'Abrir' }} />
      </DialogTrigger>
      <AzuosResponsiveDialogContent>
        <DialogHeader>
          <DialogTitle>Histórico</DialogTitle>
        </DialogHeader>
        {Array.from({ length: 20 }, (_, index) => (
          <p key={index} className="text-sm">
            Linha {index + 1} do histórico.
          </p>
        ))}
      </AzuosResponsiveDialogContent>
    </Dialog>
  ),
};

/** Sem o X: para o diálogo que só sai por "Cancelar" ou "Salvar". */
export const WithoutCloseButton: Story = {
  args: {},
  render: () => (
    <Dialog>
      <DialogTrigger asChild>
        <AzuosActionButton data={{ label: 'Abrir' }} />
      </DialogTrigger>
      <AzuosResponsiveDialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Confirmar</DialogTitle>
        </DialogHeader>
        <p className="text-sm">Só sai pelos botões do rodapé.</p>
      </AzuosResponsiveDialogContent>
    </Dialog>
  ),
};

/**
 * Caso limite: conteúdo LARGO (o "Corrigir manutenção" do chamados) — um controle segmentado com
 * muitas opções, frases prontas em chips, um código comprido sem espaço e dois campos lado a lado.
 * Nada vaza nem corta na lateral: o segmentado fica numa linha e rola por dentro (com as setas), os
 * chips quebram linha, a palavra comprida quebra, e o diálogo só rola na vertical.
 */
export const WideContent: Story = {
  args: {},
  render: () => (
    <Dialog>
      <DialogTrigger asChild>
        <AzuosActionButton data={{ label: 'Abrir' }} />
      </DialogTrigger>
      <AzuosResponsiveDialogContent>
        <DialogHeader>
          <DialogTitle>Corrigir manutenção</DialogTitle>
          <DialogDescription>
            MAQ-000123-NOTEBOOK-DELL-LATITUDE-5420-SETOR-FINANCEIRO
          </DialogDescription>
        </DialogHeader>
        <AzuosSegmentedControl
          data={{
            value: 'corrective',
            options: [
              'Preventiva',
              'Corretiva',
              'Preditiva',
              'Instalação',
              'Remoção',
              'Inspeção',
            ].map((label) => ({ value: label === 'Corretiva' ? 'corrective' : label, label })),
          }}
          ui={{ ariaLabel: 'Tipo de manutenção' }}
          actions={{ onChange: () => {} }}
        />
        <div className="flex flex-wrap gap-2">
          {[
            'Trocou a fonte',
            'Formatou e reinstalou o sistema',
            'Limpeza interna completa',
            'Troca de teclado',
          ].map((phrase) => (
            <span key={phrase} className="rounded-chip bg-muted px-3 py-1 text-xs font-medium">
              {phrase}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <p className="bg-muted rounded-control px-3 py-2 text-sm">
            https://chamados.exemplo.com.br/manutencoes/000123/anexos/relatorio-final.pdf
          </p>
          <p className="bg-muted rounded-control px-3 py-2 text-sm">Campo ao lado</p>
        </div>
      </AzuosResponsiveDialogContent>
    </Dialog>
  ),
};
