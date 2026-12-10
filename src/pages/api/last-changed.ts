import { endpoint } from "@/server/http";
export const prerender = false;
export const GET = endpoint((_, services) => ({
  lastChangedAt: services.lastChangedAt(),
}));
