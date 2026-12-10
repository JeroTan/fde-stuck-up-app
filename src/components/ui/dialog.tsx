import type { ReactNode } from "react";
import { Dialog as D } from "radix-ui";
import { X } from "@phosphor-icons/react";
import { cn } from "@/lib/cn";

interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}

export function Dialog({ open, onOpenChange, title, description, children, className }: DialogProps) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-40 bg-ink/30" />
        <D.Content
          className={cn(
            "fixed inset-x-0 bottom-0 z-50 max-h-[90dvh] overflow-y-auto rounded-t-card bg-canvas p-5 shadow-float min-[900px]:inset-auto min-[900px]:left-1/2 min-[900px]:top-1/2 min-[900px]:w-[min(640px,calc(100vw-4rem))] min-[900px]:-translate-x-1/2 min-[900px]:-translate-y-1/2 min-[900px]:rounded-card min-[900px]:p-6",
            className,
          )}
          {...(description ? {} : { "aria-describedby": undefined })}
        >
          <div className="mb-4 flex items-start justify-between gap-4">
            <D.Title className="text-section font-semibold">{title}</D.Title>
            <D.Close
              className="-mr-2 -mt-2 inline-flex min-h-11 min-w-11 items-center justify-center rounded-control text-ink-muted hover:bg-surface hover:text-ink"
              aria-label="Close"
            >
              <X aria-hidden="true" className="size-5" />
            </D.Close>
          </div>
          {description ? <D.Description className="mb-4 text-ink-muted">{description}</D.Description> : null}
          {children}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
