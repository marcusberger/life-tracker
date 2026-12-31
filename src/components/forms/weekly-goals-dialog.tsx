"use client";

import { useId } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveWeeklyGoals } from "@/lib/actions";
import { CATEGORIES } from "@/lib/categories";
import type { WeeklyGoals } from "@/lib/types";
import { FormError } from "./field";
import { FormDialog, FormDialogFooter, type TriggerProps } from "./form-dialog";
import { useFormAction } from "./use-form-action";

export function WeeklyGoalsDialog({ goals, trigger }: { goals: WeeklyGoals; trigger: TriggerProps }) {
  return (
    <FormDialog
      trigger={trigger}
      title="Metas da semana"
      description="Defina quantas horas por semana (segunda a domingo) quer dedicar a cada categoria. Deixe em branco ou zero para não acompanhar."
    >
      {(close) => <WeeklyGoalsForm goals={goals} onSuccess={close} />}
    </FormDialog>
  );
}

function WeeklyGoalsForm({ goals, onSuccess }: { goals: WeeklyGoals; onSuccess: () => void }) {
  const uid = useId();
  const { pending, onSubmit, fieldError, formError } = useFormAction(saveWeeklyGoals, { onSuccess });

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      {CATEGORIES.map(({ id, label, icon: Icon, color }) => {
        const currentMinutes = goals[id];
        const hours = currentMinutes ? Math.floor(currentMinutes / 60) : undefined;
        const minutes = currentMinutes ? currentMinutes % 60 : undefined;
        const error = fieldError(id) ?? fieldError(`${id}Hours`) ?? fieldError(`${id}Minutes`);
        const errorId = error ? `${uid}-${id}-error` : undefined;

        return (
          <fieldset key={id} className="flex flex-col gap-1.5">
            <legend className="mb-1 flex items-center gap-2 text-sm font-medium">
              <span
                className="inline-flex size-6 items-center justify-center rounded-md"
                style={{ backgroundColor: `color-mix(in oklch, ${color} 15%, transparent)`, color }}
              >
                <Icon className="size-3.5" />
              </span>
              {label}
            </legend>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center gap-2">
                <Input
                  id={`${uid}-${id}-h`}
                  name={`${id}Hours`}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={168}
                  placeholder="0"
                  defaultValue={hours}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={errorId}
                />
                <Label htmlFor={`${uid}-${id}-h`} className="font-normal text-muted-foreground">
                  h
                </Label>
              </div>
              <div className="flex items-center gap-2">
                <Input
                  id={`${uid}-${id}-m`}
                  name={`${id}Minutes`}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={59}
                  placeholder="0"
                  defaultValue={minutes}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={errorId}
                />
                <Label htmlFor={`${uid}-${id}-m`} className="font-normal text-muted-foreground">
                  min
                </Label>
              </div>
            </div>

            {error && (
              <p id={errorId} className="text-xs text-destructive" role="alert">
                {error}
              </p>
            )}
          </fieldset>
        );
      })}

      <FormError message={formError} />
      <FormDialogFooter pending={pending} submitLabel="Salvar metas" />
    </form>
  );
}
