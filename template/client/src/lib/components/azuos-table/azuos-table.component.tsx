import { type ComponentProps, type ReactNode, useRef, useState } from 'react';

import { cn } from '../../utils/cn.util';
import { AzuosTooltip } from '../azuos-tooltip/azuos-tooltip.component';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '../ui/table';

/**
 * A TABELA DA CASA: o `ui/table` do shadcn dentro de uma superfície (raio, fundo e sombra de
 * cartão), com um rodapé opcional para a fonte do dado e a contagem.
 *
 * AS REGRAS DA LINHA, iguais em todo sistema (o paralegal é a régua):
 * - o cabeçalho é FRASE, em cinza, sem faixa de fundo ("Responsável", nunca "RESPONSÁVEL");
 * - o que mora numa célula — texto, selo, número — NÃO leva borda nem caixa em volta: a linha
 *   já é a moldura. Selo é o `AzuosStatusBadge` (fundo claro do tom, sem borda); valor vazio é o
 *   traço do `AzuosTableText`, nunca uma caixinha escrita "Não definido";
 * - texto livre (nome, cidade, grupo) passa pelo `AzuosTableText` com a LARGURA MÁXIMA da coluna
 *   (`max-w-72` no nome, `max-w-36` no resto): ele corta com "…" numa linha só, em vez de quebrar
 *   o nome em três linhas enquanto sobra espaço noutra coluna;
 * - a AÇÃO DA LINHA é só ícone, na coluna estreita e presa à direita (`AzuosTableActionsHead` +
 *   `AzuosTableActionsCell`): o menu de três pontinhos (`AzuosActionMenu` com `isIconOnly`) e, se
 *   houver, a ação principal como `AzuosActionButton` só ícone, com o nome no balão.
 *
 * Tudo isto normalmente acaba editado à mão dentro de `ui/table` — e some no próximo `shadcn add`.
 * Aqui o `ui/` fica original e a aparência mora neste arquivo, nas peças nomeadas abaixo. Quem usa
 * importa todas daqui, nunca de `components/ui`.
 *
 * `TableBody` e `TableCaption` são reexportados sem nada por cima: não têm aparência própria da casa,
 * e envolvê-los só para reexportar seria um arquivo que não decide nada.
 */
export type AzuosTableProps = ComponentProps<typeof Table> & {
  /** Classes da superfície em volta — para a tabela que já mora dentro de um cartão. */
  containerClassName?: string;
  /** Fonte do dado à esquerda, contagem à direita. */
  footer?: ReactNode;
};

export function AzuosTable({
  className,
  containerClassName,
  footer,
  children,
  ...rest
}: AzuosTableProps) {
  return (
    <div
      data-slot="table-surface"
      className={cn(
        'rounded-surface bg-card shadow-card w-full overflow-hidden',
        containerClassName,
      )}
    >
      {/* Quem rola para o lado é a caixa de dentro (o contêiner do próprio shadcn), não a página:
          uma tabela larga que rola a página inteira arrasta o menu lateral junto. */}
      <Table className={cn('text-left', className)} {...rest}>
        {children}
      </Table>

      {footer ? (
        <div className="border-border text-muted-foreground flex items-center justify-between border-t px-3 py-3 text-xs">
          {footer}
        </div>
      ) : null}
    </div>
  );
}

/**
 * O cabeçalho: sem faixa de fundo, só a divisória embaixo e a letra pequena em cinza.
 */
export function AzuosTableHeader({ className, ...rest }: ComponentProps<typeof TableHeader>) {
  return (
    <TableHeader
      className={cn(
        'border-border text-muted-foreground border-b text-xs font-semibold',
        className,
      )}
      {...rest}
    />
  );
}

/**
 * A célula de cabeçalho, escrita como FRASE (design-governance §5): caixa alta espaçada é do
 * visual antigo e grita mais que o dado. `h-auto` desfaz a altura fixa do shadcn: aqui quem dá a
 * altura é o respiro, e o lateral (`px-3`) é o mesmo da célula de dado, para as duas alinharem.
 */
export function AzuosTableHead({ className, ...rest }: ComponentProps<typeof TableHead>) {
  return (
    <TableHead
      className={cn(
        'text-ink-500 h-auto px-3 py-2.5 text-xs font-medium',
        '[&>[role=checkbox]]:translate-y-[2px]',
        className,
      )}
      {...rest}
    />
  );
}

/**
 * A linha: divisória mais leve que a borda de fora, e nenhuma depois da última. O hover é o véu do
 * card (`--hover-veil`), para linha e card responderem ao mouse no mesmo tom — e o MESMO véu com o
 * menu da linha aberto (o shadcn usava outro cinza, `bg-muted/50`, que a célula presa não acompanhava).
 *
 * A linha acende como UMA superfície: a célula presa à direita (`table-sticky-end`) segue estes
 * mesmos estados, com a mesma cor e a mesma transição (ver `tokens.css`).
 *
 * A LINHA QUE ABRE O REGISTRO (`actions.onOpen`) é clicável INTEIRA, não só o título: o clique em
 * qualquer ponto dela abre, e pelo teclado ela recebe o foco (Tab) e abre com Enter ou Espaço. Dê
 * o nome do que abre em `aria-label` ("Abrir a tarefa Ligar para o cliente"). O que tem clique
 * próprio dentro dela — a coluna de ações, um link, um botão, um campo — não abre a linha junto.
 */
export type AzuosTableRowProps = ComponentProps<typeof TableRow> & {
  actions?: { onOpen?: () => void };
};

/** O que tem clique próprio dentro da linha: clicar nele não abre o registro. */
const OWN_CLICK_SELECTOR =
  'a, button, input, textarea, select, label, [role="button"], [role="menuitem"], [data-slot="table-actions-cell"]';

/**
 * O clique abre o registro? Sim, em qualquer ponto da linha; não, no que tem clique próprio dentro
 * dela, nem no que só pertence a ela pelo React (um menu ou balão aberto no `portal`, fora da
 * linha na página, cujo clique sobe pela árvore do React até ela).
 */
export function rowOpensFrom(target: EventTarget | null, row: Element): boolean {
  if (!(target instanceof Element) || !row.contains(target)) return false;
  const owner = target.closest(OWN_CLICK_SELECTOR);

  return !owner || owner === row || !row.contains(owner);
}

export function AzuosTableRow({
  className,
  actions,
  onClick,
  onKeyDown,
  ...rest
}: AzuosTableRowProps) {
  const onOpen = actions?.onOpen;

  return (
    <TableRow
      tabIndex={onOpen ? 0 : undefined}
      data-opens={onOpen ? 'true' : undefined}
      className={cn(
        'border-border/60 hover:bg-hover-veil has-aria-expanded:bg-hover-veil last:border-b-0',
        onOpen && 'focus-visible:bg-hover-veil cursor-pointer focus-visible:-outline-offset-2',
        className,
      )}
      onClick={(event) => {
        onClick?.(event);
        if (onOpen && rowOpensFrom(event.target, event.currentTarget)) onOpen();
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        /* Só a tecla na PRÓPRIA linha: Enter num botão dentro dela é do botão. */
        if (!onOpen || event.target !== event.currentTarget) return;
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        onOpen();
      }}
      {...rest}
    />
  );
}

/**
 * A célula de dado, com o respiro do paralegal (`px-3 py-2`): a linha compacta deixa a coluna do
 * nome respirar, em vez de gastar a largura em margem. O shadcn não deixa o texto quebrar
 * (`whitespace-nowrap`); aqui ele quebra, porque descrição comprida não pode alargar a tabela — o
 * nome, que tem de caber numa linha, vai no `AzuosTableText`. Só a célula de AÇÕES (a que tem
 * botão) fica numa linha só — um par de botões quebrado em duas linhas desalinha a coluna inteira.
 */
export function AzuosTableCell({ className, ...rest }: ComponentProps<typeof TableCell>) {
  return (
    <TableCell
      className={cn(
        'px-3 py-2 text-sm whitespace-normal [&>[role=checkbox]]:translate-y-[2px]',
        '[&_button]:align-middle [&:has(button)]:whitespace-nowrap',
        className,
      )}
      {...rest}
    />
  );
}

/**
 * O `<tfoot>`, para totais em linha de tabela. O rodapé com a fonte do dado e a contagem é a prop
 * `footer` do `AzuosTable`, não este.
 */
export function AzuosTableFooter({ className, ...rest }: ComponentProps<typeof TableFooter>) {
  return (
    <TableFooter
      className={cn('border-border text-muted-foreground px-3 py-3 text-xs font-normal', className)}
      {...rest}
    />
  );
}

export type AzuosTableTextProps = {
  /** `empty`: o que aparece sem texto — o traço de sempre, para a coluna não ficar com um buraco. */
  data: { text: string | null | undefined; empty?: string };
  /**
   * `className`: a LARGURA MÁXIMA da coluna (`max-w-72`) e o resto da aparência. É ela que segura
   * a coluna: sem teto, o texto comprido alarga a tabela em vez de ser cortado.
   */
  ui?: { className?: string };
};

/**
 * O TEXTO DE UMA CÉLULA: numa linha só, cortado com "…" quando não cabe, e o texto inteiro no
 * balão do projeto — só quando cortou. Texto que cabe não ganha balão: dica repetindo o que já se
 * lê é ruído.
 *
 * Existe porque cada tabela resolvia isso à mão, e o `truncate` dentro de um `flex` sem
 * `min-w-0` não corta nada: o nome comprido passava por cima da coluna do lado.
 */
export function AzuosTableText({ data, ui }: AzuosTableTextProps) {
  const ref = useRef<HTMLSpanElement>(null);
  /* Estado só visual: o balão aberto enquanto o mouse está sobre um texto que foi cortado. */
  const [isOpen, setIsOpen] = useState(false);
  const text = data.text?.trim() ? data.text : null;
  if (!text)
    return <span className={cn('block truncate', ui?.className)}>{data.empty ?? '-'}</span>;

  /* Mede na hora do mouse, e não no desenho: a largura muda com a janela e com a coluna. */
  const open = () => {
    const element = ref.current;
    setIsOpen(Boolean(element && element.scrollWidth > element.clientWidth));
  };

  return (
    <AzuosTooltip data={{ content: text }} state={{ isOpen }}>
      <span
        ref={ref}
        data-slot="table-text"
        onMouseEnter={open}
        onMouseLeave={() => setIsOpen(false)}
        className={cn('block min-w-0 truncate', ui?.className)}
      >
        {text}
      </span>
    </AzuosTooltip>
  );
}

/**
 * O cabeçalho da COLUNA DE AÇÕES: estreito (`w-px`, a largura do que cabe), preso à direita e sem
 * texto à vista — "Ações" fica para o leitor de tela. Uma coluna de ação com título visível e
 * largura própria era o que alargava a tabela.
 */
export function AzuosTableActionsHead({
  className,
  children,
  ...rest
}: ComponentProps<typeof TableHead>) {
  return (
    <AzuosTableHead
      data-slot="table-actions-head"
      className={cn('table-sticky-end w-px text-right', className)}
      {...rest}
    >
      {children ?? <span className="sr-only">Ações</span>}
    </AzuosTableHead>
  );
}

/**
 * A célula da COLUNA DE AÇÕES: estreita, numa linha só, PRESA À DIREITA (`table-sticky-end`, em
 * `tokens.css`) — na tabela larga que rola para o lado, o menu da linha continua à vista. O fundo
 * dela é opaco e acende JUNTO com a linha (mesma cor, mesma transição), sem camada a mais. O clique
 * nela não chega à linha clicável.
 */
export function AzuosTableActionsCell({
  className,
  children,
  ...rest
}: ComponentProps<typeof TableCell>) {
  return (
    <AzuosTableCell
      data-slot="table-actions-cell"
      className={cn('table-sticky-end w-px py-1 text-right whitespace-nowrap', className)}
      /* A linha que abre o registro no clique não abre junto com a ação: o clique e a tecla na
         coluna de ações ficam nela. */
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
      {...rest}
    >
      <AzuosTableActions>{children}</AzuosTableActions>
    </AzuosTableCell>
  );
}

/** O par de botões no fim da linha, alinhado à direita e sempre numa linha só. */
export function AzuosTableActions({ className, ...rest }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="table-actions"
      className={cn('inline-flex items-center justify-end gap-1.5 align-middle', className)}
      {...rest}
    />
  );
}

export { TableBody as AzuosTableBody, TableCaption as AzuosTableCaption };
