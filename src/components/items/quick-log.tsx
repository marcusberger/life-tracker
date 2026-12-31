import { Clock } from "lucide-react";
import { LogTimeDialog } from "@/components/forms/log-time-dialog";
import { getLoggableItems } from "@/lib/data";

/** Botão flutuante de registro rápido de tempo, disponível em todas as páginas. */
export async function QuickLogButton() {
  const items = await getLoggableItems();
  return (
    <LogTimeDialog
      items={items}
      trigger={{
        size: "lg",
        className: "fixed right-4 bottom-20 z-40 rounded-full shadow-lg md:right-8 md:bottom-8",
        children: (
          <>
            <Clock data-icon="inline-start" />
            Registrar tempo
          </>
        ),
      }}
    />
  );
}
