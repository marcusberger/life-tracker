import { QuickActionsClient } from "@/components/forms/timer-controls";
import { getLoggableItems } from "@/lib/data";

/** Botões flutuantes de registro rápido e timer ao vivo, disponíveis em todas as páginas. */
export async function QuickLogButton() {
  const items = await getLoggableItems();
  return <QuickActionsClient items={items} />;
}
