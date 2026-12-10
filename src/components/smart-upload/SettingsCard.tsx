import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { api } from "@/lib/api";
import { DownloadProgress } from "./DownloadProgress";
import { change, size, useSmartUpload } from "./state";

export function SmartUploadCard() {
  const status = useSmartUpload();
  const [confirm, setConfirm] = useState(false);
  if (!status) return <p role="status">Loading settings…</p>;
  return (
    <section aria-label="Smart Upload" className="max-w-xl space-y-4 rounded-card border border-line p-4">
      {status.state === "not_installed" && (
        <>
          <p>
            Smart Upload reads unfamiliar column names and status words for you. It runs on this computer.
            About 1.7 GB.
          </p>
          <Button onClick={() => change(api.installSmartUpload)}>Download</Button>
        </>
      )}
      {status.state === "downloading" && (
        <>
          <DownloadProgress status={status} />
          <Button variant="outline" onClick={() => change(api.cancelSmartUpload)}>
            Cancel download
          </Button>
        </>
      )}
      {status.state === "installed" && (
        <>
          <label htmlFor="smart-upload-on" className="flex min-h-11 items-center gap-3 font-medium">
            <Switch
              id="smart-upload-on"
              checked={status.on}
              onCheckedChange={(on) => change(() => api.setSmartUpload({ on }))}
            />
            Use Smart Upload
          </label>
          {!status.on && <p>Smart Upload is off. Uploads use word matching only.</p>}
          <p className="text-ink-muted">Uses {size(status.sizeBytes ?? 0)} on this computer.</p>
          <Dialog open={confirm} onOpenChange={setConfirm}>
            <DialogTrigger asChild>
              <Button variant="outline">Uninstall</Button>
            </DialogTrigger>
            <DialogContent showCloseButton={false} className="space-y-4">
              <DialogTitle>Uninstall Smart Upload?</DialogTitle>
              <DialogDescription>Uploads will still work with word matching.</DialogDescription>
              <DialogFooter>
                <Button variant="outline" onClick={() => setConfirm(false)}>
                  Keep it
                </Button>
                <Button
                  onClick={async () => {
                    await change(api.uninstallSmartUpload);
                    setConfirm(false);
                  }}
                >
                  Uninstall
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      )}
    </section>
  );
}
