import { InputProblem } from "@/packages/services";
import { jsonObject } from "./http";

export async function uploadForm(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    throw new InputProblem(
      "missing_file",
      "We couldn't read the upload. Choose a CSV or XLSX file.",
    );
  }
  const file = form.get("file"),
    answers = form.get("answers");
  if (!(file instanceof File))
    throw new InputProblem(
      "missing_file",
      "This upload has no file. Choose a CSV or XLSX file.",
    );
  if (answers !== null && typeof answers !== "string")
    throw new InputProblem(
      "invalid_answers",
      "We couldn't read the upload answers. Send them as JSON.",
    );
  return {
    input: { fileName: file.name, bytes: new Uint8Array(await file.arrayBuffer()) },
    answers: answers === null ? {} : jsonObject(answers),
  };
}
