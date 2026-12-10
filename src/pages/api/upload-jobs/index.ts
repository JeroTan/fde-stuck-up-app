import { endpoint } from "@/server/http";
import { uploadForm } from "@/server/uploadForm";

export const prerender = false;
export const POST = endpoint(async ({ request }, services) => {
  const { input, answers } = await uploadForm(request);
  return services.startUpload(input, answers);
});
