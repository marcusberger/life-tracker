"use client";

import { useId } from "react";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { saveActivity } from "@/lib/actions";
import { ACTIVITY_TYPES } from "@/lib/item-kinds";
import type { Activity } from "@/lib/types";
import { DurationFields, localToday } from "./duration-fields";
import { Field, FormError, fieldProps } from "./field";
import { FormDialog, FormDialogFooter, type TriggerProps } from "./form-dialog";
import { useFormAction } from "./use-form-action";

/** Cadastro (sem `activity`) ou edição de uma atividade física manual. */
export function ActivityFormDialog({ activity, trigger }: { activity?: Activity; trigger: TriggerProps }) {
  return (
    <FormDialog trigger={trigger} title={activity ? "Editar atividade" : "Nova atividade"}>
      {(close) => <ActivityForm activity={activity} onSuccess={close} />}
    </FormDialog>
  );
}

function ActivityForm({ activity, onSuccess }: { activity?: Activity; onSuccess: () => void }) {
  const uid = useId();
  const { pending, onSubmit, fieldError, formError } = useFormAction(
    saveActivity.bind(null, activity?.id ?? null),
    { onSuccess },
  );
  const id = (name: string) => `${uid}-${name}`;
  const props = (name: string) => fieldProps(id(name), name, fieldError(name));
  const today = localToday();

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <Field id={id("name")} label="Nome" error={fieldError("name")}>
        <Input {...props("name")} defaultValue={activity?.name} placeholder="Corrida no parque" required maxLength={200} />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field id={id("type")} label="Tipo" error={fieldError("type")}>
          <NativeSelect {...props("type")} defaultValue={activity?.type ?? ACTIVITY_TYPES[0]} className="w-full">
            {ACTIVITY_TYPES.map((t) => (
              <NativeSelectOption key={t} value={t}>
                {t}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field id={id("date")} label="Data" error={fieldError("date")}>
          <Input {...props("date")} type="date" defaultValue={activity?.date ?? today} max={today} required />
        </Field>
      </div>

      <DurationFields defaultMinutes={activity?.minutes} error={fieldError("minutes") ?? fieldError("hours")} />

      <Field id={id("distanceKm")} label="Distância (km)" error={fieldError("distanceKm")}>
        <Input
          {...props("distanceKm")}
          type="number"
          inputMode="decimal"
          min={0}
          step="0.01"
          defaultValue={activity?.distanceKm || undefined}
          placeholder="Opcional"
        />
      </Field>

      <FormError message={formError} />
      <FormDialogFooter pending={pending} submitLabel={activity ? "Salvar" : "Cadastrar"} />
    </form>
  );
}
