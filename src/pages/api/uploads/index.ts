import { endpoint } from "@/server/http";
import { uploadForm } from "@/server/uploadForm";

export const prerender = false;
export const GET = endpoint((_, services) => services.listUploads());
export const DELETE = endpoint((_, services) =>
  services.deleteUploads({ all: true }),
);
export const POST = endpoint(async ({ request }, services) => {
  const { input, answers } = await uploadForm(request);
  return services.collectUpload(input, answers);
});
