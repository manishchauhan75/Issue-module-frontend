import { SEVERITY, StatusBadge, fmt } from "./ui";

/**
 * Result of the re-check the server runs after an XSLT fix (bulkfix/microfix):
 * one file (file_summary present) when the fix changed one file, otherwise every
 * file with pending issues.
 * check: {error} or {result} from revalidationOf().
 */
export default function FileRecheckResult({ check }) {
  if (!check) return null;
  if (check.error) {
    return <p className="mt-2 font-medium">Re-check failed: {check.error} The fix itself was kept.</p>;
  }

  const { file_summary: file, rerun_summary: rerun, message } = check.result;
  if (!rerun) return message ? <p className="mt-2">{message}</p> : null;
  if (!file) return <SnapshotRecheck rerun={rerun} />;

  const items = [
    ["Issues fixed", rerun.issues_fixed, "text-emerald-700"],
    ["New issues", rerun.issues_inserted],
    ["Reopened", rerun.issues_reopened],
    ["Still pending", file.total_findings],
    ["Errors", file.total_errors, SEVERITY.error.text],
    ["Warnings", file.total_warnings, SEVERITY.warning.text],
    ["Info", file.total_info, SEVERITY.info.text],
  ];

  return (
    <div className="mt-3 rounded-md border border-slate-200 bg-white px-4 py-3 text-slate-700">
      <h3 className="flex flex-wrap items-center gap-2 text-sm font-medium">
        File re-check <StatusBadge status={file.status} />
        <span className="font-mono text-xs font-normal break-all text-slate-500">{file.file_path}</span>
      </h3>
      {file.status === "skipped" ? (
        <p className="mt-2 text-sm text-slate-600">This file has no pending issues left, so nothing was re-checked.</p>
      ) : (
        <dl className="mt-2 grid grid-cols-4 gap-x-4 gap-y-2 text-sm sm:grid-cols-7">
          {items.map(([label, value, tone]) => (
            <div key={label}>
              <dt className="text-xs text-slate-500">{label}</dt>
              <dd className={`font-semibold tabular-nums ${tone || "text-slate-900"}`}>{fmt(value)}</dd>
            </div>
          ))}
        </dl>
      )}
      {file.status === "failed" && (
        <ul className="mt-2 space-y-1 text-xs text-amber-800">
          {rerun.failed_files.map((f, i) => (
            <li key={i}>
              Could not be validated{f.gate != null ? ` (gate ${f.gate})` : ""}: {f.reason}. Its issues were left unchanged.
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Re-check of several files (a fix that changed more than one file). */
function SnapshotRecheck({ rerun }) {
  const items = [
    ["Files re-checked", rerun.files_validated],
    ["Issues fixed", rerun.issues_fixed, "text-emerald-700"],
    ["New issues", rerun.issues_inserted],
    ["Reopened", rerun.issues_reopened],
    ["Still pending", rerun.issues_retained],
  ];
  return (
    <div className="mt-3 rounded-md border border-slate-200 bg-white px-4 py-3 text-slate-700">
      <h3 className="flex flex-wrap items-center gap-2 text-sm font-medium">
        Re-check <StatusBadge status={rerun.status} />
      </h3>
      <dl className="mt-2 grid grid-cols-3 gap-x-4 gap-y-2 text-sm sm:grid-cols-5">
        {items.map(([label, value, tone]) => (
          <div key={label}>
            <dt className="text-xs text-slate-500">{label}</dt>
            <dd className={`font-semibold tabular-nums ${tone || "text-slate-900"}`}>{fmt(value)}</dd>
          </div>
        ))}
      </dl>
      {rerun.failed_files.length > 0 && (
        <ul className="mt-2 space-y-1 text-xs text-amber-800">
          {rerun.failed_files.map((f, i) => (
            <li key={i}>
              <span className="font-mono break-all">{f.file_path}</span> could not be validated
              {f.gate != null ? ` (gate ${f.gate})` : ""}: {f.reason}. Its issues were left unchanged.
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
