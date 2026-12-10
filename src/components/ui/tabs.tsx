import { Tabs } from "radix-ui";

export function TabList({ labels, name }: { labels: string[]; name: string }) {
  return (
    <Tabs.List aria-label={name} className="flex flex-wrap gap-1 border-b border-line">
      {labels.map((label) => (
        <Tabs.Trigger
          key={label}
          value={label}
          className="min-h-11 border-b-2 border-transparent px-3 text-ink-muted hover:bg-surface data-[state=active]:border-accent data-[state=active]:font-semibold data-[state=active]:text-ink"
        >
          {label}
        </Tabs.Trigger>
      ))}
    </Tabs.List>
  );
}
