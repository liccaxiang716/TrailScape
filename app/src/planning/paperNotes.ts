import { walkKey } from "../trailCatalog";
import { useEffect, useState } from "react";
import { api, type CommunityNote } from "../platform/api";
import type { TrailConfig } from "../trailCatalog";

type Result = {
  notes: CommunityNote[];
  state: "loading" | "ready" | "partial";
};
export function usePaperNotes(trail: TrailConfig, enabled: boolean) {
  const [result, setResult] = useState<Result>({ notes: [], state: "loading" });
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    setResult({ notes: [], state: "loading" });
    async function load() {
      const responses = await Promise.allSettled(
        trail.checkpoints.map(async (stop) => {
          const page = await api<{ notes: CommunityNote[] }>(
            `/api/trails/${walkKey(trail)}/checkpoints/${stop.id}/notes?limit=1`,
            { signal: controller.signal },
          );
          return page.notes[0];
        }),
      );
      if (controller.signal.aborted) return;
      const notes = responses.flatMap((r) =>
        r.status === "fulfilled" && r.value ? [r.value] : [],
      );
      setResult({
        notes,
        state: responses.some((r) => r.status === "rejected")
          ? "partial"
          : "ready",
      });
    }
    void load();
    return () => controller.abort();
  }, [trail, enabled, revision]);
  return { ...result, retry: () => setRevision((value) => value + 1) };
}
