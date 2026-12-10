import { endpoint, jsonObject } from "@/server/http";
import { checkEmail } from "@/packages/services";
export const prerender = false;
export const POST = endpoint(async ({ params, request }, services) => {
  const body = jsonObject(await request.text());
  checkEmail(body);
  return services.composeEmails(params.id!, body);
});
