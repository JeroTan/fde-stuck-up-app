import { useState } from "react";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import type { Settings } from "@/packages/core/types";
import { api } from "@/lib/api";
import { useSettingsData } from "@/lib/useSettingsData";
import { TabList } from "@/components/TabList";
import { Button } from "@/components/ui/button";
import { ColumnMappingForm } from "@/components/ColumnMappingForm";
import { Managers } from "./Managers";
import { SmartUploadCard } from "@/components/smart-upload/SettingsCard";
import { Rules } from "./Rules";

const tabs = ["Managers and jobs", "Stuck rules", "Column mapping", "Smart Upload"];
export default function SettingsPage({ defaultHeaders, tab }: { defaultHeaders: string[]; tab: string | null }) {
  const { data, problem, reload, setData } = useSettingsData(true);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  if (problem)
    return (
      <p role="alert">
        {problem} <Button onClick={reload}>Try again</Button>
      </p>
    );
  if (!data) return <p role="status">Loading settings…</p>;
  const { settings, results, jobs } = data;
  const groups = results?.groups ?? [];
  async function persist(operation: () => Promise<Settings>) {
    setBusy(true);
    setStatus("");
    try {
      const saved = await operation();
      setData({ jobs, settings: saved, results });
      if (results) {
        try {
          const refreshed = await api.getResults(results.upload.id, { includeOnTrack: true });
          setData({ jobs, settings: saved, results: refreshed });
        } catch {
          setStatus("Saved. Reload Settings to refresh the rule previews.");
          return saved;
        }
      }
      setStatus("Saved. Results now use this for every upload.");
      return saved;
    } catch (e) {
      setStatus((e as Error).message);
      return null;
    } finally {
      setBusy(false);
    }
  }
  const save = async (patch: Partial<Settings>) => Boolean(await persist(() => api.saveSettings(patch)));
  return (
    <Tabs defaultValue={tab === "columns" ? tabs[2] : tab === "rules" ? tabs[1] : tabs[0]} onValueChange={() => setStatus("")}>
      <TabList name="Settings" labels={tabs} />
      <p role="status" className="mt-3 text-ink-muted">
        {status}
      </p>
      <fieldset disabled={busy} className="min-w-0 pt-3">
        <TabsContent value={tabs[0]}>
          <Managers saved={settings.managers} uploadJobs={jobs} onSave={(managers) => save({ managers })} />
        </TabsContent>
        <TabsContent value={tabs[1]}>
          <Rules
            settings={settings}
            rows={groups.flatMap((g) => [...g.stuck, ...g.onTrack])}
            save={save}
            reset={() => persist(() => api.resetSettings("stuckRules"))}
          />
        </TabsContent>
        <TabsContent value={tabs[2]}>
          <ColumnMappingForm
            title="Column mapping"
            intro="We match these headers automatically. Change them if your export uses different names."
            initial={settings.columnMapping}
            headers={Array.from(new Set([...defaultHeaders, ...Object.values(settings.columnMapping)]))}
            onSave={(columnMapping) => save({ columnMapping })}
          />
        </TabsContent>
        <TabsContent value={tabs[3]}><SmartUploadCard /></TabsContent>
      </fieldset>
    </Tabs>
  );
}
