"use client";

import { useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { logSession } from "@/lib/actions";
import { CATEGORY_BY_ID } from "@/lib/categories";
import { ITEM_KIND_IDS, ITEM_KINDS, type LoggableItem } from "@/lib/item-kinds";
import { DurationFields, localToday } from "./duration-fields";
import { Field, FormError, fieldProps } from "./field";
import { FormDialog, FormDialogFooter, type TriggerProps } from "./form-dialog";
import { useFormAction } from "./use-form-action";

/**
 * Diálogo para registrar tempo dedicado. Com `fixedItem`, registra para aquele
 * item; senão, mostra a lista de todos os itens (registro rápido).
 */
export function LogTimeDialog({
  items,
  fixedItem,
  defaultMinutes,
  onLogged,
  trigger,
  open,
  onOpenChange,
}: {
  items?: LoggableItem[];
  fixedItem?: LoggableItem;
  defaultMinutes?: number;
  onLogged?: () => void;
  trigger?: TriggerProps;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  return (
    <FormDialog
      trigger={trigger}
      open={open}
      onOpenChange={onOpenChange}
      title="Registrar tempo"
      description={fixedItem ? fixedItem.title : "Quanto tempo você dedicou hoje?"}
    >
      {(close) => (
        <LogTimeForm
          items={items ?? []}
          fixedItem={fixedItem}
          defaultMinutes={defaultMinutes}
          onSuccess={() => {
            onLogged?.();
            close();
          }}
        />
      )}
    </FormDialog>
  );
}

const itemKey = (item: Pick<LoggableItem, "kind" | "id">) => `${item.kind}:${item.id}`;

function LogTimeForm({
  items,
  fixedItem,
  defaultMinutes,
  onSuccess,
}: {
  items: LoggableItem[];
  fixedItem?: LoggableItem;
  defaultMinutes?: number;
  onSuccess: () => void;
}) {
  const uid = useId();
  const { pending, onSubmit, fieldError, formError } = useFormAction(logSession, { onSuccess });
  const id = (name: string) => `${uid}-${name}`;
  const props = (name: string, hint?: boolean) => fieldProps(id(name), name, fieldError(name), hint);

  const [selectedKey, setSelectedKey] = useState(() => {
    if (fixedItem) return itemKey(fixedItem);
    const first = items.find((i) => !i.done) ?? items[0];
    return first ? itemKey(first) : "";
  });
  const selected = fixedItem ?? items.find((i) => itemKey(i) === selectedKey);
  const today = localToday();

  if (!fixedItem && items.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Cadastre um livro, jogo ou tópico de estudo primeiro para registrar tempo nele.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      {selected && (
        <>
          <input type="hidden" name="kind" value={selected.kind} />
          <input type="hidden" name="itemId" value={selected.id} />
        </>
      )}

      {!fixedItem && (
        <Field id={id("item")} label="Item" error={fieldError("itemId") ?? fieldError("kind")}>
          <NativeSelect
            id={id("item")}
            value={selectedKey}
            onChange={(e) => setSelectedKey(e.target.value)}
            className="w-full"
            aria-invalid={fieldError("itemId") ? true : undefined}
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
      )}

      <DurationFields defaultMinutes={defaultMinutes} error={fieldError("minutes") ?? fieldError("hours")} />

      <Field id={id("date")} label="Data" error={fieldError("date")}>
        <Input {...props("date")} type="date" defaultValue={today} max={today} required />
      </Field>

      {selected && (
        // `key` reinicia o valor padrão ao trocar de item
        <ProgressField key={itemKey(selected)} item={selected} props={props} id={id} error={fieldError("progress")} />
      )}

      <Field id={id("notes")} label="Anotações" error={fieldError("notes")}>
        <Textarea {...props("notes")} rows={2} maxLength={1000} placeholder="Opcional" />
      </Field>

      <FormError message={formError} />
      <FormDialogFooter pending={pending} submitLabel="Registrar" />
    </form>
  );
}

function ProgressField({
  item,
  props,
  id,
  error,
}: {
  item: LoggableItem;
  props: (name: string, hint?: boolean) => ReturnType<typeof fieldProps>;
  id: (name: string) => string;
  error?: string;
}) {
  const isBook = item.kind === "book";
  return (
    <>
      <input type="hidden" name="progressBefore" value={item.progress} />
      <Field
        id={id("progress")}
        label={isBook ? "Páginas lidas até agora" : "Progresso (%)"}
        error={error}
        hint={isBook && item.totalPages ? `de ${item.totalPages} páginas` : "Deixe como está se não mudou."}
      >
        <Input
          {...props("progress", true)}
          type="number"
          inputMode="numeric"
          min={0}
          max={isBook ? item.totalPages : 100}
          defaultValue={item.progress}
        />
      </Field>
    </>
  );
}
