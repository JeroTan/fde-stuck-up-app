import { Toaster as Sonner, type ToasterProps } from "sonner";

export function Toaster(props: ToasterProps) {
  return (
    <Sonner
      theme="light"
      position="bottom-right"
      duration={10_000}
      toastOptions={{
        actionButtonStyle: { minHeight: 44 },
        style: {
          fontFamily: "var(--font-sans)",
          background: "var(--color-canvas)",
          color: "var(--color-ink)",
          borderColor: "var(--color-line)",
          borderRadius: "var(--radius-card)",
        },
      }}
      {...props}
    />
  );
}
