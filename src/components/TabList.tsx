import { TabsList, TabsTrigger } from "@/components/ui/tabs";

export function TabList({ labels, name }: { labels: string[]; name: string }) {
  return (
    <TabsList aria-label={name} variant="line">
      {labels.map((label) => (
        <TabsTrigger key={label} value={label}>{label}</TabsTrigger>
      ))}
    </TabsList>
  );
}
