import { endpoint } from "@/server/http";
export const prerender = false;
export const GET = endpoint(({ params }, services) => services.getMatchReport(params.id!));
