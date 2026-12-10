import { forceCollide, forceManyBody, forceSimulation, forceX, forceY } from "d3-force";
import type { StuckResult } from "@/packages/core/types";

export interface Bubble {
  row: StuckResult;
  severity: number;
  radius: number;
  x: number;
  y: number;
}

export function layoutBubbles(
  rows: StuckResult[],
  width: number,
  height: number,
  reducedMotion: boolean,
  render: (nodes: Bubble[]) => void,
) {
  const nodes = rows.map((row, index) => {
    const days = Math.max(0, row.daysOverdue ?? 0);
    const angle = index * Math.PI * (3 - Math.sqrt(5));
    const distance = 0.42 * Math.sqrt((index + 1) / rows.length);
    return {
      row,
      severity: row.flags.length ? 2 : days ? (row.severity ?? 0) : 0,
      radius: row.flags.length ? 22 : 14 + 2.5 * Math.min(days, 14),
      x: width * (0.5 + distance * Math.cos(angle)),
      y: height * (0.5 + distance * Math.sin(angle)),
    };
  });
  const area = nodes.reduce((sum, n) => sum + Math.PI * n.radius ** 2, 0);
  const scale = Math.min(1, Math.sqrt((0.55 * width * height) / area));
  for (const n of nodes) n.radius *= scale;

  function constrain() {
    for (const n of nodes) {
      const inset = n.radius + 3;
      n.x = Math.max(inset, Math.min(width - inset, n.x));
      n.y = Math.max(inset, Math.min(height - inset, n.y));
    }
  }
  const strength = (n: Bubble) => 0.035 + 0.07 * n.severity;
  const simulation = forceSimulation(nodes)
    .force("x", forceX<Bubble>(width / 2).strength(strength))
    .force("y", forceY<Bubble>(height / 2).strength(strength))
    .force("charge", forceManyBody().strength(-3))
    .force("collision", forceCollide<Bubble>((n) => n.radius + 2).iterations(4))
    .alphaDecay(0.11)
    .stop();
  // Keep boundary corrections inside each tick, including synchronous reduced-motion ticks.
  simulation.force("bounds", constrain);
  const paint = () => {
    constrain();
    render(nodes.map((n) => ({ ...n })));
  };
  if (reducedMotion) simulation.tick(300);
  else simulation.on("tick", paint).restart();
  paint();
  return () => {
    simulation.stop();
  };
}
