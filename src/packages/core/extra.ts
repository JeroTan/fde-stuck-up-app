export function extraDetails(extra: Record<string, string>) {
  return Object.entries(extra)
    .map(([header, value]) => `${header}: ${value}`)
    .join(" · ");
}
