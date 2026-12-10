import type { ReactNode } from "react";
import { ContextMenu, DropdownMenu } from "radix-ui";
import { DotsThree } from "@phosphor-icons/react";

export interface MenuAction {
  label: string;
  onSelect: () => void;
  disabledReason?: string;
}

const itemClass =
  "flex min-h-11 cursor-pointer select-none items-center rounded-control px-3 text-body outline-none data-[highlighted]:bg-surface data-[disabled]:cursor-not-allowed data-[disabled]:text-ink-muted";
const contentClass = "z-50 min-w-56 rounded-control border border-line bg-canvas p-1 shadow-menu";

/** The visible "⋯" button. Right-click on the row opens the same actions through RowContextMenu. */
export function RowMenuButton({ label, actions }: { label: string; actions: MenuAction[] }) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        aria-label={label}
        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-control text-ink-muted hover:bg-surface hover:text-ink data-[state=open]:bg-surface"
      >
        <DotsThree aria-hidden="true" weight="bold" className="size-5" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={4} className={contentClass}>
          {actions.map((a) => (
            <DropdownMenu.Item key={a.label} className={itemClass} onSelect={a.onSelect} disabled={!!a.disabledReason}>
              {a.label}{a.disabledReason && <span className="ml-2 text-label">{a.disabledReason}</span>}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export function RowContextMenu({ actions, children }: { actions: MenuAction[]; children: ReactNode }) {
  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger asChild>{children}</ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Content className={contentClass}>
          {actions.map((a) => (
            <ContextMenu.Item key={a.label} className={itemClass} onSelect={a.onSelect} disabled={!!a.disabledReason}>
              {a.label}{a.disabledReason && <span className="ml-2 text-label">{a.disabledReason}</span>}
            </ContextMenu.Item>
          ))}
        </ContextMenu.Content>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  );
}
