import { endpoint, jsonObject } from "@/server/http";
export const prerender = false;
export const GET = endpoint((_, services) => services.smartUploadStatus());
export const POST = endpoint((_, services) => services.installSmartUpload());
export const DELETE = endpoint((_, services) => services.uninstallSmartUpload());
export const PATCH = endpoint(async ({ request }, services) =>
  services.setSmartUpload(jsonObject(await request.text())),
);
