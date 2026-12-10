import type { ReactNode } from "react";
import { ContextMenu, ContextMenuTrigger, ContextMenuContent, ContextMenuItem } from "@/components/ui/context-menu";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { DotsThreeIcon } from "@phosphor-icons/react";

export interface MenuAction {
  label: string;
  onSelect: () => void;
  disabledReason?: string;
}

const itemClass =
  "flex min-h-11 cursor-pointer select-none items-center rounded-control px-3 text-body data-[highlighted]:bg-surface data-[disabled]:cursor-not-allowed data-[disabled]:text-ink-muted";
const contentClass = "z-50 min-w-56 rounded-control border border-line bg-canvas p-1 shadow-menu";

export function RowMenuButton({ label, actions }: { label: string; actions: MenuAction[] }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={label}
        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-control text-ink-muted hover:bg-surface hover:text-ink data-[state=open]:bg-surface"
      >
        <DotsThreeIcon aria-hidden="true" weight="bold" className="size-5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={4} className={contentClass}>
        {actions.map((a) => (
          <DropdownMenuItem key={a.label} className={itemClass} onSelect={a.onSelect} disabled={!!a.disabledReason}>
            {a.label}{a.disabledReason && <span className="ml-2 text-label">{a.disabledReason}</span>}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function RowContextMenu({ actions, children }: { actions: MenuAction[]; children: ReactNode }) {
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
      <ContextMenuContent className={contentClass}>
        {actions.map((a) => (
          <ContextMenuItem key={a.label} className={itemClass} onSelect={a.onSelect} disabled={!!a.disabledReason}>
            {a.label}{a.disabledReason && <span className="ml-2 text-label">{a.disabledReason}</span>}
          </ContextMenuItem>
        ))}
      </ContextMenuContent>
    </ContextMenu>
  );
}
