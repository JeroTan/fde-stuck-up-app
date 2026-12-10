import { Progress } from "@/components/ui/progress";
import type { SmartUploadStatus } from "@/packages/smart-upload/types";
import { size } from "./state";

export function DownloadProgress({ status }: { status: SmartUploadStatus }) {
  return (
    <div className="space-y-2">
      <p>Downloading Smart Upload… {size(status.receivedBytes ?? 0)} of 1.7 GB</p>
      <Progress aria-label="Downloading Smart Upload" value={status.progress ?? 0} />
    </div>
  );
}
