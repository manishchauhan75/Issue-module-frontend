import { useState } from "react";
import { Button, Spinner } from "./ui";

/**
 * Downloads a module's JSON log report for the snapshot (module.downloadLog).
 * Renders nothing for modules without one. Errors (e.g. 404 before validation)
 * show under the button.
 */
export default function DownloadLogButton({ module, snapshotId, size, variant = "secondary", disabled }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  if (!module.downloadLog || !module.enabled) return null;

  async function onClick() {
    setBusy(true);
    setError(null);
    try {
      await module.downloadLog({ snapshotId });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <Button
        size={size}
        variant={variant}
        onClick={onClick}
        disabled={disabled || busy || !snapshotId}
        title={`Download the ${module.title.toLowerCase()} log report (JSON)`}
      >
        {busy ? <Spinner /> : <span aria-hidden="true">↓</span>}
        Download log
      </Button>
      {error && <span className="max-w-xs text-right text-xs text-red-600">{error}</span>}
    </span>
  );
}
