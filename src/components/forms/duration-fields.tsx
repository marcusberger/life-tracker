"use client";

import { useId } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Campos de duração (horas + minutos). O servidor soma e valida o total. */
export function DurationFields({
  defaultMinutes,
  error,
}: {
  defaultMinutes?: number;
  error?: string;
}) {
  const id = useId();
  const hours = defaultMinutes ? Math.floor(defaultMinutes / 60) : undefined;
  const minutes = defaultMinutes ? defaultMinutes % 60 : undefined;
  const describedBy = error ? `${id}-error` : undefined;

  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-sm font-medium">Duração</legend>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex items-center gap-2">
          <Input
            id={`${id}-h`}
            name="hours"
            type="number"
            inputMode="numeric"
            min={0}
            max={24}
            placeholder="0"
            defaultValue={hours}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
          />
          <Label htmlFor={`${id}-h`} className="font-normal text-muted-foreground">
            h
          </Label>
        </div>
        <div className="flex items-center gap-2">
          <Input
            id={`${id}-m`}
            name="minutes"
            type="number"
            inputMode="numeric"
            min={0}
            max={59}
            placeholder="0"
            defaultValue={minutes}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
          />
          <Label htmlFor={`${id}-m`} className="font-normal text-muted-foreground">
            min
          </Label>
        </div>
      </div>
      {error && (
        <p id={`${id}-error`} className="text-xs text-destructive" role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
}

/** Data de hoje (YYYY-MM-DD) no fuso do navegador. Só usar em código que roda no cliente. */
export function localToday() {
  return new Intl.DateTimeFormat("en-CA").format(new Date());
}
