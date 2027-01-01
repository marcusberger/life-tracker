"use client";

import { useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { ActionState } from "@/lib/action-state";
import { cn } from "@/lib/utils";
import type { TriggerProps } from "./form-dialog";

const DESTRUCTIVE_HOVER_BASE =
  "hover:bg-destructive/10 hover:text-destructive aria-expanded:bg-destructive/10 aria-expanded:text-destructive dark:hover:bg-destructive/20 dark:hover:text-destructive dark:aria-expanded:bg-destructive/20 dark:aria-expanded:text-destructive";

const DESTRUCTIVE_HOVER_BORDER =
  "hover:border-destructive/30 aria-expanded:border-destructive/30 dark:hover:border-destructive/40 dark:aria-expanded:border-destructive/40";

/** Botão que pede confirmação antes de executar uma ação destrutiva. */
export function ConfirmDelete({
  action,
  title,
  description,
  trigger,
  confirmLabel = "Excluir",
}: {
  action: () => Promise<ActionState>;
  title: string;
  description: ReactNode;
  trigger: TriggerProps;
  confirmLabel?: string;
}) {
  const { children: triggerContent, className, ...triggerProps } = trigger;
  const triggerClassName = cn(
    triggerProps.variant === "ghost" && "text-muted-foreground",
    DESTRUCTIVE_HOVER_BASE,
    triggerProps.variant === "outline" && DESTRUCTIVE_HOVER_BORDER,
    className,
  );
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function confirm() {
    startTransition(async () => {
      // Se a ação redirecionar (ex.: excluir item), o código abaixo não roda.
      const result = await action();
      if (result.ok) {
        if (result.message) toast.success(result.message);
        setOpen(false);
      } else {
        toast.error(result.message ?? "Não foi possível excluir.");
      }
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button {...triggerProps} className={triggerClassName} />}>
        {triggerContent}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={confirm} disabled={pending}>
            {pending ? "Excluindo..." : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
