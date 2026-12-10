import { endpoint, jsonObject } from "@/server/http";

export const prerender = false;
export const GET = endpoint(({ params }, services) => services.uploadJob(params.id!));
export const POST = endpoint(async ({ params, request }, services) =>
  services.resumeUpload(params.id!, jsonObject(await request.text())),
);
