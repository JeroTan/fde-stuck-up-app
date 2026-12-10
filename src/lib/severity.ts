// Maps the 0–3 severity position from the engine onto the DESIGN.md stops.
// Interpolates in OKLCH (via color-mix) so the middle stays saturated.
const STOPS = ["var(--color-sev-0)", "var(--color-sev-1)", "var(--color-sev-2)", "var(--color-sev-3)"];
const TINTS = ["var(--color-sev-0-tint)", "var(--color-sev-1-tint)", "var(--color-sev-2-tint)", "var(--color-sev-3-tint)"];

function mix(stops: string[], severity: number): string {
  const s = Math.min(3, Math.max(0, severity));
  const i = Math.min(2, Math.floor(s));
  const t = Math.round((s - i) * 100);
  return `color-mix(in oklch, ${stops[i]} ${100 - t}%, ${stops[i + 1]} ${t}%)`;
}

export const severityColor = (severity: number) => mix(STOPS, severity);
export const severityTint = (severity: number) => mix(TINTS, severity);
