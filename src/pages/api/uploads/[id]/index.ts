import { endpoint, jsonObject } from "@/server/http";
export const prerender = false;
export const DELETE = endpoint(({ params }, services) =>
  services.deleteUploads({ uploadId: params.id! }),
);
export const PATCH = endpoint(async ({ params, request }, services) => {
  const body = jsonObject(await request.text());
  return services.setAsOfDate(
    params.id!,
    typeof body.asOfDate === "string" ? body.asOfDate : "",
  );
});
