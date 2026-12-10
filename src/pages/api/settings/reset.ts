import { endpoint, jsonObject } from "@/server/http";
import type { SettingsSection } from "@/packages/core/types";
export const prerender = false;
export const POST = endpoint(async ({ request }, services) => {
  const body = jsonObject(await request.text());
  return services.resetSettings(body.section as SettingsSection);
});
