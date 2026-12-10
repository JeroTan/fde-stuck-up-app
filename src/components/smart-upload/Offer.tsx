import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { Toaster } from "@/components/ui/sonner";
import { api } from "@/lib/api";
import { DownloadProgress } from "./DownloadProgress";
import { change, useSmartUpload } from "./state";

const toastId = "smart-upload-download";
const downloadingKey = "stuck.smartUploadDownloading";
const cancel = () => void change(api.cancelSmartUpload);
const install = () => void change(api.installSmartUpload);

export default function SmartUploadOffer() {
  const status = useSmartUpload();
  const [open, setOpen] = useState(false);
  const initial = useRef(true);
  const [savingHidden, setSavingHidden] = useState<boolean | null>(null);
  useEffect(() => {
    if (!status) return;
    const tracking = sessionStorage.getItem(downloadingKey);
    if (initial.current) {
      initial.current = false;
      const navigation = performance.getEntriesByType("navigation")[0] as
        PerformanceNavigationTiming | undefined;
      const entering = navigation?.type === "reload" || !document.referrer.startsWith(location.origin + "/");
      if (entering && !tracking && status.state === "not_installed" && !status.offerHidden) setOpen(true);
    }
    if (status.state === "downloading") {
      sessionStorage.setItem(downloadingKey, "1");
      if (!open)
        toast("Downloading Smart Upload", {
          id: toastId,
          position: "bottom-left",
          duration: Infinity,
          description: `${status.progress ?? 0}%`,
          action: {
            label: "Cancel",
            onClick: (event) => {
              event.preventDefault();
              cancel();
            },
          },
        });
    } else if (tracking) {
      sessionStorage.removeItem(downloadingKey);
      setOpen(false);
      if (status.state === "installed")
        toast.success("Smart Upload is ready. Your next upload will use it.", {
          id: toastId,
          position: "bottom-left",
          duration: 6000,
          description: undefined,
          action: undefined,
        });
      else
        toast("The download stopped, so nothing was installed.", {
          id: toastId,
          position: "bottom-left",
          duration: Infinity,
          description: undefined,
          action: {
            label: "Retry",
            onClick: (event) => {
              event.preventDefault();
              install();
            },
          },
        });
    }
  }, [open, status]);
  const downloading = status?.state === "downloading";
  return (
    <>
      <Toaster />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent showCloseButton={false} className="space-y-4">
          <DialogTitle>Smart Upload</DialogTitle>
          <DialogDescription className={downloading ? "sr-only" : "text-body"}>
            Smart Upload reads unfamiliar column names and status words for you, so fewer uploads stop to ask.
            It runs on this computer. The download is about 1.7 GB.
          </DialogDescription>
          {downloading ? (
            <DownloadProgress status={status} />
          ) : (
            <div>
              <label className="flex min-h-11 items-center gap-2" htmlFor="hide-smart-upload">
                <input
                  id="hide-smart-upload"
                  type="checkbox"
                  checked={savingHidden ?? status?.offerHidden ?? false}
                  disabled={savingHidden !== null}
                  aria-describedby="smart-upload-help"
                  onChange={(event) => {
                    const offerHidden = event.target.checked;
                    setSavingHidden(offerHidden);
                    void change(() => api.setSmartUpload({ offerHidden })).finally(() =>
                      setSavingHidden(null),
                    );
                  }}
                />
                Don't show this again
              </label>
              <p id="smart-upload-help" className="text-label text-ink-muted">
                You can download it later in Settings.
              </p>
            </div>
          )}
          <DialogFooter>
            <Button
              disabled={savingHidden !== null}
              variant="outline"
              onClick={downloading ? cancel : () => setOpen(false)}
            >
              {downloading ? "Cancel download" : "Not now"}
            </Button>
            <Button disabled={savingHidden !== null} onClick={downloading ? () => setOpen(false) : install}>
              {downloading ? "Close" : "Download"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
