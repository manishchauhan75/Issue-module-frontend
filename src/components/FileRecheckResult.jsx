import { SEVERITY, StatusBadge, fmt } from "./ui";

/**
 * Result of the single-file re-check that follows a micro-XSLT
 * (POST /schema/validation with rerun + file_path).
 * check: {error} or {result} from recheckFile().
 */
export default function FileRecheckResult({ check }) {
  if (!check) return null;
  if (check.error) {
    return <p className="mt-2 font-medium">Re-check failed: {check.error}</p>;
  }

  const { file_summary: file, rerun_summary: rerun, message } = check.result;
  if (!file || !rerun) {
    // The server ignored file_path: it predates single-file validation.
    return (
      <p className="mt-2">
        {message} <span className="opacity-80">(The server re-checked every file with pending issues; update the backend to re-check only this file.)</span>
      </p>
    );
  }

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
