export type NavItem = { label: string; href: string };

// R-24: only pages that exist are listed. Add an item when its page ships.
export const NAV_ITEMS: NavItem[] = [
  { label: "Upload", href: "/" },
  { label: "Results", href: "/results" },
  { label: "Email templates", href: "/templates" },
  { label: "Settings", href: "/settings" },
  { label: "MCP", href: "/connect" },
];
