import { createSmartUpload } from "../smart-upload";
import type { Classifier } from "../core/types";
import type { BundleSource } from "../smart-upload/types";
import { openDatabase } from "../storage";
import { createServices as createUploadServices } from "./lib/services";

export { InputProblem } from "../core";
export { checkEmail } from "./lib/validation";

export function createServices(
  options: {
    dataDir?: string;
    now?: () => Date;
    classifier?: Classifier;
    smartUploadSource?: BundleSource;
  } = {},
) {
  const db = openDatabase(options.dataDir);
  try {
    const local = createSmartUpload(
      db.dataDir,
      db.getSmartUploadPreferences,
      (next) => db.write(options.now?.() ?? new Date(), () => db.saveSmartUploadPreferences(next)),
      db.getSettings,
      options.smartUploadSource,
    );
    const classifier = options.classifier ?? local.classifier;
    const uploads = createUploadServices({
      ...options,
      classifier,
      classifierEnabled: () => !!options.classifier || local.smartUploadStatus().on,
    }, db);
    return {
      ...uploads,
      ...local,
      classifier,
      async close() {
        await uploads.close();
        return local.close();
      },
    };
  } catch (error) {
    db.close();
    throw error;
  }
}

let instance: ReturnType<typeof createServices> | undefined;
export function getServices() {
  return (instance ??= createServices({
    smartUploadSource: (globalThis as { __stuckTestBundle?: BundleSource }).__stuckTestBundle,
  }));
}
