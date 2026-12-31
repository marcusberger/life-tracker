"use client";

import { useState, type ComponentProps, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export type TriggerProps = Pick<ComponentProps<typeof Button>, "variant" | "size" | "className" | "aria-label"> & {
  children: ReactNode;
};

/**
 * Diálogo com um formulário. O conteúdo só é montado quando o diálogo abre,
 * então cada abertura começa com o formulário limpo.
 */
export function FormDialog({
  trigger: { children: triggerContent, ...triggerProps },
  title,
  description,
  children,
}: {
  trigger: TriggerProps;
  title: string;
  description?: string;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button {...triggerProps} />}>{triggerContent}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {children(() => setOpen(false))}
      </DialogContent>
    </Dialog>
  );
}

/** Rodapé padrão: Cancelar + botão de envio. */
export function FormDialogFooter({ pending, submitLabel = "Salvar" }: { pending: boolean; submitLabel?: string }) {
  return (
    <DialogFooter>
      <DialogClose render={<Button variant="outline" type="button" />}>Cancelar</DialogClose>
      <Button type="submit" disabled={pending}>
        {pending ? "Salvando..." : submitLabel}
      </Button>
    </DialogFooter>
  );
}
