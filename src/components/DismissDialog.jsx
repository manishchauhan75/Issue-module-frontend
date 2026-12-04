import { useEffect } from "react";
import { Alert, Button, SEVERITY, Spinner, fmt } from "./ui";

/**
 * Confirmation before dismissing a module's pending warnings and info.
 * counts: {warning, info} from the last validation result, when known (may be out of date,
 * so it informs but never blocks: the server dismisses whatever is pending).
 */
export default function DismissDialog({ module, counts, dismissing, error, onConfirm, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !dismissing && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dismissing, onClose]);

  const known = counts && (counts.warning !== undefined || counts.info !== undefined);
  const total = known ? (counts.warning || 0) + (counts.info || 0) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      onMouseDown={(e) => e.target === e.currentTarget && !dismissing && onClose()}
    >
      <div role="dialog" aria-modal="true" aria-labelledby="dismiss-title"
        className="w-full max-w-lg overflow-hidden rounded-xl bg-white shadow-xl">
        <div className="space-y-3 px-5 py-4">
          <h2 id="dismiss-title" className="text-lg font-semibold">Dismiss warnings & info?</h2>
          <p className="text-sm text-slate-600">{module.dismiss.note}</p>
          {known && (
            <p className="text-sm text-slate-800">
              <b className="tabular-nums">{fmt(total)}</b> pending issue{total === 1 ? "" : "s"} will be dismissed:{" "}
              <span className={SEVERITY.warning.text}>{fmt(counts.warning || 0)} warning</span>,{" "}
              <span className={SEVERITY.info.text}>{fmt(counts.info || 0)} info</span>.
            </p>
          )}
          <p className="text-sm text-slate-500">
            Dismissed issues are no longer listed or counted, stay in the log report as "dismissed", and are not
            reopened by a later re-check or validation. This cannot be undone here.
          </p>
          {error && <Alert>{error}</Alert>}
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
          <Button variant="secondary" onClick={onClose} disabled={dismissing}>
            Cancel
          </Button>
          <Button onClick={onConfirm} disabled={dismissing} autoFocus>
            {dismissing && <Spinner />}
            Dismiss
          </Button>
        </div>
      </div>
    </div>
  );
}
