"use client";

import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/components/ui/native-select";
import { CATEGORY_BY_ID } from "@/lib/categories";
import { ITEM_KIND_IDS, ITEM_KINDS, type LoggableItem } from "@/lib/item-kinds";

export const loggableItemKey = (item: Pick<LoggableItem, "kind" | "id">) => `${item.kind}:${item.id}`;

export function LoggableItemSelect({
  id,
  items,
  value,
  onChange,
  invalid,
}: {
  id: string;
  items: LoggableItem[];
  value: string;
  onChange: (key: string) => void;
  invalid?: boolean;
}) {
  return (
    <NativeSelect
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full"
      aria-invalid={invalid ? true : undefined}
    >
      {ITEM_KIND_IDS.map((kind) => {
        const group = items.filter((i) => i.kind === kind);
        if (group.length === 0) return null;
        return (
          <NativeSelectOptGroup key={kind} label={CATEGORY_BY_ID[ITEM_KINDS[kind].category].label}>
            {group.map((i) => (
              <NativeSelectOption key={i.id} value={loggableItemKey(i)}>
                {i.title}
                {i.done ? " (concluído)" : i.abandoned ? " (abandonado)" : ""}
              </NativeSelectOption>
            ))}
          </NativeSelectOptGroup>
        );
      })}
    </NativeSelect>
  );
}
