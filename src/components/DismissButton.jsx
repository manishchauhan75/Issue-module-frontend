import { useState } from "react";
import { useSnapshot } from "../context/SnapshotContext";
import { Button, Spinner } from "./ui";
import DismissDialog from "./DismissDialog";

/**
 * "Dismiss warnings & info" for one module: asks for confirmation, then calls the module's
 * dismiss API (POST .../dismiss with snapshot_id and user_id). The dashboard's stored result
 * takes the snapshot's remaining totals from the response; onDismissed(response) lets the
 * page reload its list or show the message. Always shown for a module with dismiss, whatever
 * its counts: with nothing pending the server answers "nothing to dismiss", and a missing or
 * unvalidated snapshot comes back as the API's error in the dialog.
 */
export default function DismissButton({ module, snapshotId, disabled, size, onStart, onDismissed }) {
  const { results, setResult } = useSnapshot();
  const [open, setOpen] = useState(false);
  const [dismissing, setDismissing] = useState(false);
  const [error, setError] = useState(null);

  if (!module.enabled || !module.dismiss) return null;
  const lastResult = results?.[module.key];

  async function confirm() {
    setDismissing(true);
    setError(null);
    try {
      const res = await module.dismiss.apply({ snapshotId });
      if (lastResult) {
        const { total_findings, total_errors, total_warnings, total_info } = res;
        setResult(module.key, snapshotId, { ...lastResult, total_findings, total_errors, total_warnings, total_info });
      }
      setOpen(false);
      onDismissed?.(res);
    } catch (err) {
      setError(err.message);   // shown in the dialog, which stays open
    } finally {
      setDismissing(false);
    }
  }

  return (
    <>
      <Button
        variant="secondary"
        size={size}
        disabled={disabled || dismissing}
        title="Dismiss every pending warning and info issue of this snapshot"
        onClick={() => {
          setError(null);
          onStart?.();
          setOpen(true);
        }}
      >
        {dismissing && <Spinner />}
        Dismiss warnings & info
      </Button>
      {open && (
        <DismissDialog
          module={module}
          counts={lastResult && { warning: lastResult.total_warnings, info: lastResult.total_info }}
          dismissing={dismissing}
          error={error}
          onConfirm={confirm}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
