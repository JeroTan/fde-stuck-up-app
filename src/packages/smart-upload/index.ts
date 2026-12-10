import { InputProblem } from "../core";
import type { Settings } from "../core/types";
import { bundle } from "./lib/bundle";
import { localClassifier } from "./lib/classifier";
import { modelInstall } from "./lib/install";
import type { BundleSource, SmartUploadPreferences, SmartUploadStatus } from "./types";

export function createSmartUpload(
  dataDir: string,
  preferences: () => SmartUploadPreferences,
  save: (next: SmartUploadPreferences) => void,
  settings: () => Settings,
  source: BundleSource = bundle,
) {
  const files = modelInstall(dataDir, source);
  let removing = false;
  const local = localClassifier(
    files.modelDir,
    () => !removing && files.status().state === "installed" && preferences().on,
    files.verify,
    settings,
  );
  function smartUploadStatus(): SmartUploadStatus {
    const status = files.status(),
      prefs = preferences();
    return { ...status, ...prefs, on: status.state === "installed" && prefs.on };
  }
  return {
    classifier: local.classifier,
    async close() {
      await files.cancel();
      await local.release();
    },
    smartUploadStatus,
    installSmartUpload() {
      if (!removing) files.install();
      return smartUploadStatus();
    },
    async cancelSmartUpload() {
      await files.cancel();
      return smartUploadStatus();
    },
    async uninstallSmartUpload() {
      removing = true;
      try {
        await files.cancel();
        await local.release();
        files.remove();
        save({ ...preferences(), on: true });
        return smartUploadStatus();
      } finally {
        removing = false;
      }
    },
    setSmartUpload(patch: Partial<SmartUploadPreferences>) {
      if (
        !Object.entries(patch).every(
          ([k, v]) => (k === "offerHidden" || k === "on") && typeof v === "boolean",
        )
      )
        throw new InputProblem("invalid_settings", "Choose a Smart Upload setting to change.");
      save({ ...preferences(), ...patch });
      if (patch.on === false) void local.release().catch(() => {});
      return smartUploadStatus();
    },
  };
}
