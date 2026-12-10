import { endpoint, jsonObject } from "@/server/http";
export const prerender = false;
export const GET = endpoint((_, services) => services.getSettings());
export const PATCH = endpoint(async ({ request }, services) =>
  services.saveSettings(jsonObject(await request.text())),
);
