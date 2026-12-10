import { endpoint } from "@/server/http";
export const prerender = false;
export const POST = endpoint((_, services) => services.cancelSmartUpload());
