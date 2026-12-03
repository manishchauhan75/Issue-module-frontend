import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Button, Spinner, fmt } from "./ui";

// How each suggestion was found (find-target's match_type).
const MATCH = {
  current_file: { label: "Same file", tone: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  same_name: { label: "Same name", tone: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  case_only: { label: "Letter case", tone: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  normalized: { label: "Same name, other separators", tone: "bg-sky-50 text-sky-700 ring-sky-200" },
  similar_name: { label: "Similar name", tone: "bg-amber-50 text-amber-800 ring-amber-200" },
};

const kb = (n) => (n < 1024 ? `${n} B` : `${fmt(Math.round(n / 1024))} KB`);

/** Line of the element the fragment addresses in the previewed target, if known. */
function fragmentLine(target, fragment) {
  if (!target || !fragment) return null;
  if (target.is_map) return target.map_ids.find((x) => x.id === fragment)?.line ?? null;
  const [topicId, elementId] = fragment.split("/");
  const topic = target.topics.find((t) => t.id === topicId);
  if (!topic) return null;
  if (!elementId) return topic.line;
  return topic.elements.find((e) => e.id === elementId)?.line ?? null;
}

/** "folder/sub/" muted + "file.dita" bold. */
function PathLabel({ path }) {
  const i = path.lastIndexOf("/");
  return (
    <span className="min-w-0 font-mono text-xs break-all">
      {i >= 0 && <span className="text-slate-400">{path.slice(0, i + 1)}</span>}
      <span className="font-semibold text-slate-800">{path.slice(i + 1)}</span>
    </span>
  );
}

function CandidateList({ candidates, selected, onSelect }) {
  return (
    <ul className="space-y-1.5" role="radiogroup" aria-label="Suggested targets">
      {candidates.map((c, i) => {
        const on = i === selected;
        const match = MATCH[c.match_type] || MATCH.similar_name;
        return (
          <li key={c.relative_path}>
            <button
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onSelect(i)}
              className={`w-full rounded-lg border px-3 py-2 text-left transition ${
                on ? "border-brand-700 bg-brand-50/60 ring-1 ring-brand-700" : "border-slate-200 hover:bg-slate-50"
              }`}
            >
              <span className="flex items-start gap-2">
                <span className={`mt-0.5 h-3.5 w-3.5 shrink-0 rounded-full border ${on ? "border-4 border-brand-700" : "border-slate-300"}`} />
                <PathLabel path={c.relative_path} />
                <span
                  className={`ml-auto shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ring-1 ring-inset ${
                    c.score >= 90
                      ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                      : c.score >= 75
                        ? "bg-sky-50 text-sky-700 ring-sky-200"
                        : "bg-slate-50 text-slate-600 ring-slate-200"
                  }`}
                  title="How closely this file's name matches the broken link"
                >
                  {c.score}% match
                </span>
              </span>
              <span className="mt-1 flex flex-wrap items-center gap-1.5 pl-5.5">
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${match.tone}`}>{match.label}</span>
                {c.dita_type && <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">{c.dita_type}</span>}
              </span>
              {on && (
                <span className="mt-1 block pl-5.5 text-[11px] leading-4 text-slate-500">{c.reasons.join(" · ")}</span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function IdButton({ label, sub, line, on, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-2 rounded px-2 py-1 text-left font-mono text-xs transition ${
        on ? "bg-brand-700 text-white" : "text-slate-700 hover:bg-slate-100"
      }`}
    >
      <span className="min-w-0 flex-1 truncate">{label}</span>
      <span className={on ? "text-white/80" : "text-slate-400"}>&lt;{sub}&gt;</span>
      <span className={`tabular-nums ${on ? "text-white/80" : "text-slate-400"}`}>{line ? `L${line}` : ""}</span>
    </button>
  );
}

/** Ids the user can link to: topics with the element ids inside them, or a map's ids. */
function IdPicker({ target, fragment, onPick }) {
  if (!target.is_dita) return <p className="text-xs text-slate-500">Not a DITA file: the link goes to the file itself.</p>;
  if (target.parse_error) return <p className="text-xs text-red-700">The file could not be parsed: {target.parse_error}</p>;
  const ids = target.is_map ? target.map_ids : target.topics;
  if (!ids.length) return <p className="text-xs text-slate-500">This file has no ids to link to.</p>;
  return (
    <div className="max-h-52 space-y-0.5 overflow-auto rounded-md border border-slate-200 p-1">
      <IdButton label="(whole file)" sub={target.is_map ? "map" : "first topic"} on={!fragment} onClick={() => onPick("")} />
      {target.is_map
        ? target.map_ids.map((x) => (
            <IdButton key={x.id} label={x.id} sub={x.element} line={x.line} on={fragment === x.id} onClick={() => onPick(x.id)} />
          ))
        : target.topics.map((t) => (
            <div key={t.id}>
              <IdButton label={t.id} sub={t.element} line={t.line} on={fragment === t.id} onClick={() => onPick(t.id)} />
              <div className="ml-4 border-l border-slate-200 pl-1">
                {t.elements.map((e) => {
                  const value = `${t.id}/${e.id}`;
                  return (
                    <IdButton key={value} label={e.id} sub={e.element} line={e.line} on={fragment === value} onClick={() => onPick(value)} />
                  );
                })}
              </div>
            </div>
          ))}
    </div>
  );
}

function TargetContent({ target, highlightLine }) {
  const ref = useRef(null);
  useEffect(() => {
    const row = highlightLine && ref.current?.querySelector(`[data-line="${highlightLine}"]`);
    if (row) row.scrollIntoView({ block: "center" });
    else ref.current?.scrollTo({ top: 0 });
  }, [highlightLine, target]);
  if (!target.lines) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-center text-sm text-slate-500">
        {target.is_dita ? "This file is too large to show." : "No content preview for non-DITA files."}
      </div>
    );
  }
  return (
    <div ref={ref} className="h-full overflow-auto font-mono text-[12px] leading-5 [tab-size:4]">
      <div className="min-w-max py-2">
        {target.lines.map((text, i) => {
          const n = i + 1;
          const on = n === highlightLine;
          return (
            <div key={n} data-line={n} className={`flex ${on ? "bg-emerald-100" : ""}`}>
              <span className={`sticky left-0 w-12 shrink-0 pr-3 text-right text-slate-400 select-none ${on ? "bg-emerald-100" : "bg-white"}`}>
                {n}
              </span>
              <span className="pr-6 whitespace-pre text-slate-800">{text || " "}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Fix one broken cross-reference: suggested targets (find-target) → preview of the chosen
 * one (preview-target) → rewrite the link (fix).
 * issue: the broken link from the file view (id, description, broken_link).
 */
export default function LinkFixDialog({ snapshotId, issue, fileRelativePath, linkFix, onClose, onFixed }) {
  const [found, setFound] = useState(null);          // find-target response
  const [finding, setFinding] = useState(true);
  const [findError, setFindError] = useState(null);
  const [selected, setSelected] = useState(-1);
  const [fragment, setFragment] = useState("");
  const [preview, setPreview] = useState(null);
  const [previewedFor, setPreviewedFor] = useState(null);   // `${path}#${fragment}` the preview describes
  const [previewing, setPreviewing] = useState(false);
  const [previewError, setPreviewError] = useState(null);
  const [fixing, setFixing] = useState(false);
  const [fixError, setFixError] = useState(null);
  const previewCtrl = useRef(null);

  const runPreview = useCallback(
    (path, frag) => {
      previewCtrl.current?.abort();
      const ctrl = new AbortController();
      previewCtrl.current = ctrl;
      setPreviewing(true);
      setPreviewError(null);
      setFixError(null);
      linkFix
        .preview({ snapshotId, findingId: issue.id, targetPath: path, fragment: frag, signal: ctrl.signal })
        .then((res) => {
          setPreview(res);
          setPreviewedFor(`${path}#${frag}`);
        })
        .catch((err) => {
          if (err.name === "AbortError") return;
          setPreview(null);
          setPreviewError(err.message);
        })
        .finally(() => !ctrl.signal.aborted && setPreviewing(false));
    },
    [linkFix, snapshotId, issue.id]
  );

  const choose = useCallback(
    (index, candidates, frag) => {
      setSelected(index);
      setFragment(frag);
      runPreview(candidates[index].relative_path, frag);
    },
    [runPreview]
  );

  // 1. Search the workspace for the target; preview the best suggestion straight away.
  useEffect(() => {
    const ctrl = new AbortController();
    linkFix
      .find({ snapshotId, findingId: issue.id, signal: ctrl.signal })
      .then((res) => {
        setFound(res);
        if (res.candidates.length) choose(0, res.candidates, res.fragment || "");
      })
      .catch((err) => err.name !== "AbortError" && setFindError(err.message))
      .finally(() => !ctrl.signal.aborted && setFinding(false));
    return () => {
      ctrl.abort();
      previewCtrl.current?.abort();
    };
  }, [linkFix, snapshotId, issue.id, choose]);

  // Esc closes, unless a fix is being written.
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !fixing && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fixing, onClose]);

  const candidate = found?.candidates[selected];
  const upToDate = preview && candidate && previewedFor === `${candidate.relative_path}#${fragment}` && !previewing;
  const canFix = upToDate && preview.check.will_resolve && !fixing;

  function pickId(value) {
    setFragment(value);
    runPreview(candidate.relative_path, value);
  }

  async function applyFix() {
    setFixing(true);
    setFixError(null);
    try {
      onFixed(await linkFix.apply({ snapshotId, findingId: issue.id, targetPath: candidate.relative_path, fragment }));
    } catch (err) {
      setFixError(err.message);
      setFixing(false);
    }
  }

  const target = upToDate ? preview.target : null;
  const highlightLine = fragmentLine(target, preview?.proposed.fragment);
  const info = found?.finding || preview?.finding;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      onMouseDown={(e) => e.target === e.currentTarget && !fixing && onClose()}
    >
      <div role="dialog" aria-modal="true" aria-labelledby="link-fix-title"
        className="flex h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-xl bg-white shadow-xl">
        {/* header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h2 id="link-fix-title" className="text-lg font-semibold">Fix cross-reference</h2>
            <p className="mt-0.5 text-sm text-slate-600">{issue.description}</p>
            <p className="mt-0.5 font-mono text-xs text-slate-500">
              {fileRelativePath}
              {info && ` · Ln ${info.line}, Col ${info.column} · <${info.element}>`}
            </p>
          </div>
          <button type="button" onClick={onClose} disabled={fixing} aria-label="Close"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            ✕
          </button>
        </div>

        <div className="grid min-h-0 flex-1 overflow-hidden lg:grid-cols-[26rem_minmax(0,1fr)]">
          {/* left: suggestions, then the change for the chosen one */}
          <div className="space-y-4 overflow-auto border-b border-slate-200 p-5 lg:border-r lg:border-b-0">
            <div className="space-y-2">
              <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Suggested targets</h3>
              {finding && (
                <p className="flex items-center gap-2 text-sm text-slate-500">
                  <Spinner /> Searching the workspace…
                </p>
              )}
              {findError && <Alert>{findError}</Alert>}
              {found && (
                <p className="text-xs text-slate-500">
                  Looked for files named like <code className="font-mono text-slate-700">{found.searched_name || "(no file name)"}</code>
                  {found.total_candidates > found.candidates.length &&
                    ` · showing the best ${found.candidates.length} of ${found.total_candidates}`}
                </p>
              )}
              {found && !found.candidates.length && (
                <Alert tone="warning">No file with a matching name was found in the workspace, so this link cannot be fixed here.</Alert>
              )}
              {found?.candidates.length > 0 && (
                <CandidateList candidates={found.candidates} selected={selected} onSelect={(i) => choose(i, found.candidates, found.fragment || "")} />
              )}
            </div>

            {previewError && <Alert>{previewError}</Alert>}
            {preview && candidate && (
              <div className={`space-y-4 ${upToDate ? "" : "opacity-50"}`}>
                <div className="space-y-1.5">
                  <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Change</h3>
                  <p className="rounded bg-red-50 px-2 py-1 font-mono text-xs break-all text-red-800 line-through decoration-red-400">
                    {preview.finding.attribute}="{preview.proposed.old_value}"
                  </p>
                  <p className="rounded bg-emerald-50 px-2 py-1 font-mono text-xs break-all text-emerald-800">
                    {preview.finding.attribute}="{preview.proposed.new_value}"
                  </p>
                </div>
                {preview.check.will_resolve ? (
                  <Alert tone="success">The new link resolves.</Alert>
                ) : (
                  <Alert tone="error">
                    <p className="font-medium">The new link would still be broken ({preview.check.reason}).</p>
                    <p className="mt-0.5">{preview.check.detail}</p>
                    <p className="mt-1">Choose the right id below, or another suggestion.</p>
                  </Alert>
                )}
                {preview.warnings.length > 0 && (
                  <Alert tone="warning">
                    <ul className="list-disc space-y-1 pl-4">
                      {preview.warnings.map((w) => (
                        <li key={w}>{w}</li>
                      ))}
                    </ul>
                  </Alert>
                )}
                <div className="space-y-1.5">
                  <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Link to</h3>
                  <IdPicker target={preview.target} fragment={fragment} onPick={pickId} />
                </div>
              </div>
            )}
          </div>

          {/* right: the chosen target file */}
          <div className="flex min-h-[18rem] flex-col overflow-hidden">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-slate-100 px-4 py-2 text-xs text-slate-500">
              {target ? (
                <>
                  <span className="font-mono font-medium text-slate-800">{target.relative_path}</span>
                  {target.dita_type && <span className="rounded bg-brand-50 px-1.5 py-0.5 font-medium text-brand-700">{target.dita_type}</span>}
                  <span>{kb(target.size_bytes)}</span>
                  <span>modified {new Date(target.modified_at).toLocaleString()}</span>
                </>
              ) : (
                <span>Target file preview</span>
              )}
            </div>
            <div className="min-h-0 flex-1">
              {target ? (
                <TargetContent target={target} highlightLine={highlightLine} />
              ) : (
                <div className="flex h-full items-center justify-center p-6 text-sm text-slate-400">
                  {finding || previewing ? <Spinner /> : "Choose a suggested target to preview it."}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* footer */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-5 py-3">
          <div className="min-w-0 text-xs">
            {fixError ? (
              <span className="text-red-700">{fixError}</span>
            ) : (
              <span className="text-slate-500">
                Only the {preview?.finding.attribute || "href"} value changes in {fileRelativePath}.
              </span>
            )}
          </div>
          <div className="flex shrink-0 gap-2">
            <Button variant="secondary" onClick={onClose} disabled={fixing}>
              Cancel
            </Button>
            <Button onClick={applyFix} disabled={!canFix}
              title={!candidate ? "Choose a suggested target" : preview && !preview.check.will_resolve ? "The new link would still be broken" : undefined}>
              {fixing && <Spinner />}
              Fix link
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
