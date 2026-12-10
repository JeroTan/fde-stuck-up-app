import * as React from "react"
import { cn } from "@/lib/cn"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "min-h-11 w-full min-w-0 rounded-md border border-input bg-background px-3 py-2 text-body placeholder:text-muted-foreground aria-invalid:border-destructive disabled:cursor-not-allowed",
        className
      )}
      {...props}
    />
  )
}

export { Input }
