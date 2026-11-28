import { Ellipsis, type LucideIcon } from 'lucide-react';
import { type SyntheticEvent } from 'react';

import { cn } from '../../utils/cn.util';
import { azuosActionButton } from '../azuos-action-button/azuos-action-button.component';
import { AzuosTooltip } from '../azuos-tooltip/azuos-tooltip.component';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';

/**
 * O MENU DE AÇÕES secundárias: um botão cinza com os três pontinhos e o rótulo, que abre a lista
 * de ações centralizada embaixo do botão, com navegação por teclado.
 *
 * Cada item pode ter ícone, ser destrutivo (em vermelho), ter um separador antes, estar travado
 * (`isDisabled`) ou ser um LINK (`href`): "Ver tarefa", "Abrir no portal". O link é um `<a>` de
 * verdade dentro do item — abre com o botão do meio, copia o endereço, e o leitor de tela diz
 * "link". Escolher um item comum só avisa a tela pelo `id`: a confirmação, quando a ação pede uma,
 * fica a cargo de quem usa.
 *
 * - `data.label` e `data.items`: o texto do botão e as ações.
 * - `ui.isIconOnly`: só os três pontinhos, sem o rótulo à vista — o rótulo vira o nome acessível e
 *   a dica do balão. É o menu da LINHA DE TABELA e do card: ali a ação nunca é botão com texto,
 *   que corta e alarga a coluna.
 * - `state.isDisabled`: trava o botão.
 * - `actions.onSelect(id)`: a ação escolhida (o link não chama: ele navega).
 *
 * O clique e a tecla no menu NÃO chegam a quem está por baixo: a linha e o card clicáveis abriam
 * a edição junto com o menu (o React leva o evento do portal até o pai).
 */
export type AzuosActionMenuItem = {
  id: string;
  label: string;
  icon?: LucideIcon;
  isDestructive?: boolean;
  separatorBefore?: boolean;
  /** O item travado: aparece, mas não se escolhe (a ação já está em andamento). */
  isDisabled?: boolean;
  /** O item é um link: navega para cá em vez de avisar `onSelect`. */
  href?: string;
  /** `_blank`: o link abre em outra aba (com `noopener`). */
  target?: '_blank';
};

export type AzuosActionMenuProps = {
  data: { label: string; items: AzuosActionMenuItem[] };
  ui?: { isIconOnly?: boolean; className?: string };
  state?: { isDisabled?: boolean };
  actions: { onSelect: (id: string) => void };
};

/** Segura o evento no menu: a linha ou o card de baixo não reage ao clique que era do menu. */
function stop(event: SyntheticEvent) {
  event.stopPropagation();
}

export function AzuosActionMenu({ data, ui, state, actions }: AzuosActionMenuProps) {
  return (
    <DropdownMenu>
      <MenuTrigger data={data} ui={ui} state={state} />
      <DropdownMenuContent
        align="center"
        onClick={stop}
        onKeyDown={stop}
        className="rounded-surface bg-popover ring-foreground/8 w-max max-w-[min(26rem,calc(100vw-2rem))] min-w-[max(14rem,var(--radix-dropdown-menu-trigger-width))] border-transparent p-1.5 shadow-xl ring-1"
      >
        {data.items.map((item) => (
          <AzuosActionMenuEntry key={item.id} item={item} onSelect={actions.onSelect} />
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * O gatilho. Só ícone: um quadrado da régua com os três pontinhos CENTRADOS (`inline-flex`
 * + `items-center justify-center`), que não encolhe na coluna estreita (`shrink-0`) — encolhido,
 * o círculo do hover ficava oval e os pontinhos saíam do meio. O nome vai no `aria-label` e no
 * balão.
 */
function MenuTrigger({ data, ui, state }: Omit<AzuosActionMenuProps, 'actions'>) {
  const handlers = { onClick: stop, onPointerDown: stop, onKeyDown: stop };

  if (ui?.isIconOnly) {
    return (
      <AzuosTooltip data={{ content: data.label }} state={{ isDisabled: state?.isDisabled }}>
        <DropdownMenuTrigger asChild disabled={state?.isDisabled}>
          <button
            type="button"
            aria-label={data.label}
            {...handlers}
            className={azuosActionButton({
              variant: 'ghost',
              size: 'sm',
              isIconOnly: true,
              class: cn('inline-flex shrink-0 items-center justify-center', ui.className),
            })}
          >
            <Ellipsis aria-hidden="true" className="size-4 shrink-0" />
          </button>
        </DropdownMenuTrigger>
      </AzuosTooltip>
    );
  }

  return (
    <DropdownMenuTrigger asChild disabled={state?.isDisabled}>
      <button
        type="button"
        {...handlers}
        className={azuosActionButton({
          variant: 'secondary',
          class: cn('inline-flex items-center gap-2 px-4 text-sm', ui?.className),
        })}
      >
        <Ellipsis aria-hidden="true" className="size-4 shrink-0" />
        {data.label}
      </button>
    </DropdownMenuTrigger>
  );
}

const ITEM_CLASS = 'rounded-control min-h-10 cursor-pointer gap-2 px-3 py-2';

function AzuosActionMenuEntry({
  item,
  onSelect,
}: {
  item: AzuosActionMenuItem;
  onSelect: (id: string) => void;
}) {
  return (
    <>
      {item.separatorBefore ? <DropdownMenuSeparator /> : null}
      {item.href ? (
        <DropdownMenuItem asChild disabled={item.isDisabled} className={ITEM_CLASS}>
          <a
            href={item.href}
            target={item.target}
            rel={item.target === '_blank' ? 'noopener noreferrer' : undefined}
          >
            <EntryContent item={item} />
          </a>
        </DropdownMenuItem>
      ) : (
        <DropdownMenuItem
          variant={item.isDestructive ? 'destructive' : 'default'}
          disabled={item.isDisabled}
          className={ITEM_CLASS}
          onSelect={() => onSelect(item.id)}
        >
          <EntryContent item={item} />
        </DropdownMenuItem>
      )}
    </>
  );
}

/** O ícone e o texto do item, iguais no item comum e no link. */
function EntryContent({ item }: { item: AzuosActionMenuItem }) {
  const Icon = item.icon;

  return (
    <>
      {Icon ? <Icon aria-hidden="true" /> : null}
      <span className="break-words">{item.label}</span>
    </>
  );
}
