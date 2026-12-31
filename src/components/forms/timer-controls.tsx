"use client";

import Link from "next/link";
import { useId, useState, type ComponentProps, type FormEvent } from "react";
import { Check, Clock, Pause, Play, Timer, X } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogFooter } from "@/components/ui/dialog";
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/components/ui/native-select";
import { CATEGORY_BY_ID } from "@/lib/categories";
import { ITEM_KIND_IDS, ITEM_KINDS, type LoggableItem } from "@/lib/item-kinds";
import {
  clearTimer,
  elapsedToLogMinutes,
  formatTimerClock,
  pauseTimer,
  resumeTimer,
  snapshotElapsedMs,
  startTimer,
  useActiveTimer,
  useTimerElapsedMs,
  type ActiveTimer,
} from "@/lib/timer-store";
import { cn } from "@/lib/utils";
import { Field } from "./field";
import { FormDialog, type TriggerProps } from "./form-dialog";
import { LogTimeDialog } from "./log-time-dialog";

const itemKey = (item: Pick<LoggableItem, "kind" | "id">) => `${item.kind}:${item.id}`;

/**
 * Botão para iniciar, pausar ou retomar o timer de um item específico (usado nos
 * cards das listas e no cabeçalho da página de detalhes).
 */
export function TimerItemButton({
  item,
  size = "sm",
  variant = "outline",
}: {
  item: LoggableItem;
  size?: ComponentProps<typeof Button>["size"];
  variant?: ComponentProps<typeof Button>["variant"];
}) {
  const active = useActiveTimer();
  const [confirmReplace, setConfirmReplace] = useState(false);

  const isSameItem = active !== null && active.item.kind === item.kind && active.item.id === item.id;
  const isRunning = isSameItem && active.startedAt !== null;

  function handleClick() {
    if (isSameItem) {
      if (isRunning) {
        pauseTimer();
      } else {
        resumeTimer();
      }
      return;
    }
    if (active !== null) {
      setConfirmReplace(true);
      return;
    }
    startTimer(item);
  }

  return (
    <>
      <Button type="button" variant={isSameItem ? "secondary" : variant} size={size} onClick={handleClick}>
        {isSameItem ? (
          isRunning ? (
            <>
              <Pause data-icon="inline-start" />
              Pausar
            </>
          ) : (
            <>
              <Play data-icon="inline-start" />
              Retomar
            </>
          )
        ) : (
          <>
            <Timer data-icon="inline-start" />
            Timer
          </>
        )}
      </Button>

      <AlertDialog open={confirmReplace && active !== null && !isSameItem} onOpenChange={setConfirmReplace}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Substituir timer atual?</AlertDialogTitle>
            <AlertDialogDescription>
              Já existe um timer ativo para &ldquo;{active?.item.title}&rdquo;. Iniciar um novo vai descartar o tempo
              cronometrado atual.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                startTimer(item);
                setConfirmReplace(false);
              }}
            >
              Substituir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function StartTimerDialog({ items, trigger }: { items: LoggableItem[]; trigger: TriggerProps }) {
  return (
    <FormDialog trigger={trigger} title="Iniciar timer" description="Escolha o item que você vai acompanhar agora.">
      {(close) => <StartTimerForm items={items} onStarted={close} />}
    </FormDialog>
  );
}

function StartTimerForm({ items, onStarted }: { items: LoggableItem[]; onStarted: () => void }) {
  const uid = useId();
  const [selectedKey, setSelectedKey] = useState(() => {
    const first = items.find((i) => !i.done) ?? items[0];
    return first ? itemKey(first) : "";
  });

  if (items.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Cadastre um livro, jogo ou tópico de estudo primeiro para iniciar o timer.
      </p>
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const chosen = items.find((i) => itemKey(i) === selectedKey);
    if (!chosen) return;
    startTimer(chosen);
    onStarted();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Field id={`${uid}-item`} label="Item">
        <NativeSelect
          id={`${uid}-item`}
          value={selectedKey}
          onChange={(e) => setSelectedKey(e.target.value)}
          className="w-full"
        >
          {ITEM_KIND_IDS.map((kind) => {
            const group = items.filter((i) => i.kind === kind);
            if (group.length === 0) return null;
            return (
              <NativeSelectOptGroup key={kind} label={CATEGORY_BY_ID[ITEM_KINDS[kind].category].label}>
                {group.map((i) => (
                  <NativeSelectOption key={i.id} value={itemKey(i)}>
                    {i.title}
                    {i.done ? " (concluído)" : ""}
                  </NativeSelectOption>
                ))}
              </NativeSelectOptGroup>
            );
          })}
        </NativeSelect>
      </Field>

      <DialogFooter>
        <DialogClose render={<Button variant="outline" type="button" />}>Cancelar</DialogClose>
        <Button type="submit">
          <Play data-icon="inline-start" />
          Iniciar
        </Button>
      </DialogFooter>
    </form>
  );
}

/**
 * Controle flutuante global: exibe os botões rápidos ("Timer" + "Registrar tempo")
 * quando não há sessão ativa, ou a barra do cronômetro ao vivo quando há um timer ativo.
 */
export function QuickActionsClient({ items }: { items: LoggableItem[] }) {
  const timer = useActiveTimer();

  if (!timer) {
    return (
      <div className="fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 flex items-center gap-2 md:right-8 md:bottom-8">
        <StartTimerDialog
          items={items}
          trigger={{
            variant: "outline",
            size: "lg",
            className: "rounded-full bg-background/95 shadow-lg backdrop-blur",
            children: (
              <>
                <Timer data-icon="inline-start" />
                Timer
              </>
            ),
          }}
        />
        <LogTimeDialog
          items={items}
          trigger={{
            size: "lg",
            className: "rounded-full shadow-lg",
            children: (
              <>
                <Clock data-icon="inline-start" />
                Registrar tempo
              </>
            ),
          }}
        />
      </div>
    );
  }

  return (
    <ActiveTimerBar
      key={`${timer.item.kind}:${timer.item.id}:${timer.sessionId}`}
      timer={timer}
      items={items}
    />
  );
}

function ActiveTimerBar({ timer, items }: { timer: ActiveTimer; items: LoggableItem[] }) {
  const elapsedMs = useTimerElapsedMs(timer);
  const [finishMinutes, setFinishMinutes] = useState<number | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const isRunning = timer.startedAt !== null;
  const freshItem = items.find((i) => i.kind === timer.item.kind && i.id === timer.item.id) ?? timer.item;
  const itemHref = `${ITEM_KINDS[freshItem.kind].href}/${freshItem.id}`;

  function handleFinish() {
    const finalMs = isRunning ? pauseTimer() : snapshotElapsedMs(timer);
    setFinishMinutes(elapsedToLogMinutes(finalMs));
  }

  function handleDiscardRequest() {
    if (snapshotElapsedMs(timer) >= 60_000) {
      setConfirmDiscard(true);
    } else {
      clearTimer();
    }
  }

  return (
    <>
      <div
        role="region"
        aria-label="Timer ativo"
        className="fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 flex items-center gap-3 rounded-2xl border bg-popover/95 px-3 py-2.5 text-popover-foreground shadow-lg backdrop-blur sm:left-auto sm:right-4 sm:w-auto sm:min-w-96 md:right-8 md:bottom-8"
      >
        <span
          aria-hidden="true"
          className={cn(
            "size-2.5 shrink-0 rounded-full",
            isRunning ? "animate-pulse bg-emerald-500" : "bg-amber-500",
          )}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <Link href={itemHref} className="truncate text-xs text-muted-foreground hover:underline">
            {freshItem.title}
          </Link>
          <span className="font-mono text-base leading-tight font-semibold tabular-nums">
            {formatTimerClock(elapsedMs)}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => (isRunning ? pauseTimer() : resumeTimer())}
            aria-label={isRunning ? "Pausar timer" : "Retomar timer"}
          >
            {isRunning ? <Pause /> : <Play />}
          </Button>
          <Button type="button" size="sm" onClick={handleFinish}>
            <Check data-icon="inline-start" />
            Concluir
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={handleDiscardRequest}
            aria-label="Descartar timer"
          >
            <X />
          </Button>
        </div>
      </div>

      <LogTimeDialog
        fixedItem={freshItem}
        defaultMinutes={finishMinutes ?? undefined}
        open={finishMinutes !== null}
        onOpenChange={(open) => {
          if (!open) setFinishMinutes(null);
        }}
        onLogged={() => {
          clearTimer();
          setFinishMinutes(null);
        }}
      />

      <AlertDialog open={confirmDiscard} onOpenChange={setConfirmDiscard}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Descartar timer?</AlertDialogTitle>
            <AlertDialogDescription>
              O tempo cronometrado em &ldquo;{freshItem.title}&rdquo; ({formatTimerClock(elapsedMs)}) será perdido sem
              registrar a sessão.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Voltar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                clearTimer();
                setConfirmDiscard(false);
              }}
            >
              Descartar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
