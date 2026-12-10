export type NavIcon = "upload" | "results" | "templates" | "settings" | "mcp";
export type NavItem = { label: string; href: string; icon: NavIcon };
export type NavGroup = { label: string; items: NavItem[] };

// R-24: only pages that exist are listed. Add an item when its page ships.
// Grouped by when she uses them: every Monday, or once while setting up.
export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Weekly",
    items: [
      { label: "Upload", href: "/", icon: "upload" },
      { label: "Results", href: "/results", icon: "results" },
    ],
  },
  {
    label: "Set up",
    items: [
      { label: "Email templates", href: "/templates", icon: "templates" },
      { label: "Settings", href: "/settings", icon: "settings" },
      { label: "MCP", href: "/connect", icon: "mcp" },
    ],
  },
];

export const NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);
