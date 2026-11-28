import { Clock } from 'lucide-react';
import { useId, useState } from 'react';

import { cn } from '../../utils/cn.util';
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '../ui/input-group';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';

/**
 * CAMPO DE HORA — no formato do `AzuosDateField`: a hora se DIGITA (`hh:mm`, a máscara põe os
 * dois-pontos) ou se escolhe no botão do relógio, com as horas e os minutos lado a lado. 24 horas.
 *
 * Existe porque o `<input type="time">` nativo abre o seletor do sistema, que muda de navegador
 * para navegador, mostra AM/PM conforme o idioma do computador e não combina com os campos ao
 * lado (regra `native-select`).
 *
 * Os minutos da lista andam de 5 em 5 — ninguém registra "às 9h37" clicando —, mas digitar aceita
 * qualquer minuto, e um valor fora do passo continua na lista.
 *
 * O popover é `modal`: dentro de um diálogo, a lista abre fora dele (portal), e sem isso o
 * diálogo engolia a roda do mouse — a lista não rolava.
 */
export type AzuosTimeFieldProps = {
  data: {
    label: string;
    name: string;
    /** `hh:mm`, ou vazio quando ninguém escolheu. */
    value: string;
    isRequired?: boolean;
  };
  /**
   * `isClearable`: apagar o texto avisa vazio (`''`) — a hora opcional. Sem ele, apagar e sair
   * do campo traz a hora de volta, porque o campo é obrigatório.
   */
  ui?: { className?: string; isClearable?: boolean };
  state?: { error?: string | null; isDisabled?: boolean };
  actions: { onChange: (value: string) => void };
};

const HOURS = Array.from({ length: 24 }, (_, hour) => pad(hour));
const MINUTE_STEP = 5;
const INVALID_TIME = 'Hora inválida. Digite as horas e os minutos, como 14:30.';

const FILL_CLASS = {
  normal: 'bg-muted dark:bg-muted',
  error: 'bg-destructive-soft dark:bg-destructive-soft',
} as const;

export function AzuosTimeField({ data, ui, state, actions }: AzuosTimeFieldProps) {
  const inputId = useId();
  const errorId = `${inputId}-error`;
  /* `draft` é o texto no meio da digitação; `null` = ninguém digitando, mostra o valor de fora. */
  const [draft, setDraft] = useState<string | null>(null);
  const [typedError, setTypedError] = useState<string | null>(null);
  const error = state?.error ?? typedError;
  const isDisabled = state?.isDisabled ?? false;

  const type = (raw: string) => {
    const text = maskTimeInput(raw);
    setDraft(text);
    setTypedError(null);
    if (isTime(text) || (ui?.isClearable && text === '')) actions.onChange(text);
  };

  const leave = () => {
    const problem = draft && !isTime(draft) ? INVALID_TIME : null;
    setTypedError(problem);
    /* Com problema, o texto fica no campo para a pessoa corrigir. */
    if (!problem) setDraft(null);
  };

  const pick = (time: string) => {
    actions.onChange(time);
    setDraft(null);
    setTypedError(null);
  };

  return (
    <div className={cn('flex flex-col gap-1.5', ui?.className)}>
      <TimeLabel data={{ inputId, label: data.label, isRequired: data.isRequired }} />

      <input type="hidden" name={data.name} value={data.value} readOnly />

      <InputGroup
        className={cn(
          'control-lg rounded-control px-0!',
          error ? FILL_CLASS.error : FILL_CLASS.normal,
        )}
      >
        <InputGroupInput
          id={inputId}
          className="text-foreground tabular-nums"
          inputMode="numeric"
          autoComplete="off"
          placeholder="hh:mm"
          maxLength={5}
          value={draft ?? data.value}
          disabled={isDisabled}
          required={data.isRequired}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => type(event.target.value)}
          onBlur={leave}
        />
        <ClockButton
          data={{ label: data.label, value: data.value }}
          state={{ isDisabled }}
          actions={{ onPick: pick }}
        />
      </InputGroup>

      <TimeError data={{ id: errorId, message: error }} />
    </div>
  );
}

function TimeLabel({ data }: { data: { inputId: string; label: string; isRequired?: boolean } }) {
  return (
    <label htmlFor={data.inputId} className="text-ink-700 text-sm font-medium">
      {data.label}
      {data.isRequired ? (
        <span className="text-destructive" aria-hidden="true">
          *
        </span>
      ) : null}
    </label>
  );
}

function TimeError({ data }: { data: { id: string; message: string | null } }) {
  if (!data.message) return null;

  return (
    <p id={data.id} role="alert" className="text-destructive text-xs font-medium">
      {data.message}
    </p>
  );
}

function ClockButton({
  data,
  state,
  actions,
}: {
  data: { label: string; value: string };
  state: { isDisabled: boolean };
  actions: { onPick: (time: string) => void };
}) {
  /* `useState` de estado puramente visual, permitido pela seção 3 do CONTRIBUTING. */
  const [isOpen, setIsOpen] = useState(false);
  const [hour, minute] = partsOf(data.value);

  return (
    <InputGroupAddon align="inline-end">
      <Popover open={isOpen} onOpenChange={setIsOpen} modal>
        <PopoverTrigger asChild>
          <InputGroupButton
            size="icon-sm"
            disabled={state.isDisabled}
            aria-label={`Escolher ${data.label} na lista`}
            className="control-icon-sm rounded-chip text-ink-500 hover:text-ink-900"
          >
            <Clock aria-hidden="true" />
          </InputGroupButton>
        </PopoverTrigger>

        <PopoverContent
          align="end"
          className="rounded-surface border-border bg-card flex w-auto gap-1 p-2 shadow-xl"
        >
          <TimeColumn
            data={{ label: 'Hora', options: HOURS, selected: hour }}
            actions={{ onPick: (picked) => actions.onPick(`${picked}:${minute || '00'}`) }}
          />
          <TimeColumn
            data={{ label: 'Minuto', options: minutesWith(minute), selected: minute }}
            actions={{
              onPick: (picked) => {
                actions.onPick(`${hour || '09'}:${picked}`);
                setIsOpen(false);
              },
            }}
          />
        </PopoverContent>
      </Popover>
    </InputGroupAddon>
  );
}

/** Uma coluna que rola: as horas ou os minutos. O escolhido fica pintado e à vista. */
function TimeColumn({
  data,
  actions,
}: {
  data: { label: string; options: string[]; selected: string };
  actions: { onPick: (value: string) => void };
}) {
  return (
    <div
      role="group"
      aria-label={data.label}
      className="flex max-h-56 w-14 flex-col gap-0.5 overflow-y-auto overscroll-contain"
    >
      {data.options.map((option) => {
        const isSelected = option === data.selected;

        return (
          <button
            key={option}
            type="button"
            aria-pressed={isSelected}
            ref={isSelected ? (node) => node?.scrollIntoView?.({ block: 'center' }) : undefined}
            onClick={() => actions.onPick(option)}
            className={cn(
              'rounded-control shrink-0 py-1.5 text-center text-sm tabular-nums transition-colors',
              'hover:bg-accent focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none',
              isSelected && 'bg-primary text-primary-foreground hover:bg-primary font-bold',
            )}
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}

/** Só dígitos, com os dois-pontos depois da hora: `1430` → `14:30`. */
export function maskTimeInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);

  return digits.length > 2 ? `${digits.slice(0, 2)}:${digits.slice(2)}` : digits;
}

/** `hh:mm` de verdade: 00–23 e 00–59. */
export function isTime(text: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(text);
}

/** `09:30` → `['09', '30']`. Vazio ou malformado → `['', '']`. */
export function partsOf(value: string): [string, string] {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);

  return [match?.[1] ?? '', match?.[2] ?? ''];
}

/** Os minutos de 5 em 5, mais o gravado quando ele está fora do passo. */
export function minutesWith(current: string): string[] {
  const steps = Array.from({ length: 60 / MINUTE_STEP }, (_, index) => pad(index * MINUTE_STEP));
  if (!current || steps.includes(current)) return steps;

  return [...steps, current].sort();
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}
