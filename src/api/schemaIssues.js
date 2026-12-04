import { download, request } from "./client";

const BASE = "/api/v1/issues/schema";

// TODO: replace with the logged-in user's id once auth is wired up.
// Also sent by the broken-link fix (api/brokenLinks.js).
export const DEFAULT_USER_ID = "manish@123";

/**
 * mode: "normal" (reuse stored results), "force" (force_rerun) or "rerun"
 * (re-validate only files with pending issues).
 * filePath (absolute, from /schema/groups) limits the request to that one file;
 * the response then carries file_summary.
 */
export function validateSchema({ snapshotId, workspacePath, mode = "normal", filePath }) {
  return request(`${BASE}/validation`, {
    method: "POST",
    body: {
      snapshot_id: snapshotId,
      workspace_path: workspacePath,
      force_rerun: mode === "force",
      rerun: mode === "rerun",
      ...(filePath ? { file_path: filePath } : {}),
    },
  });
}

export function getSchemaIssueGroups({ snapshotId, fileId, element, limit = 20, offset = 0, signal }) {
  return request(`${BASE}/groups`, {
    query: { snapshot_id: snapshotId, file_id: fileId, element, limit, offset },
    signal,
  });
}

/** One file's content with its pending issues as highlight markers. */
export function getSchemaFileErrors({ snapshotId, fileId, signal }) {
  return request(`${BASE}/view-errors`, {
    query: { snapshot_id: snapshotId, file_id: fileId },
    signal,
  });
}

/** Download the snapshot's Schematron log report ({source folder}_schematron.json). */
export function downloadSchemaLogReport({ snapshotId }) {
  return download(`${BASE}/download-log-report`, {
    query: { snapshot_id: snapshotId },
    fallbackName: `${snapshotId}_schematron.json`,
  });
}

/**
 * Run one element's micro-XSLT ({element}.xsl) over one file, in place.
 * filePath is the file's absolute path from /schema/groups.
 * The server re-validates the changed file itself: the response carries `validation`
 * (with file_summary and rerun_summary) or `revalidation_error`; see revalidationOf in xsltRuns.js.
 */
export function applyMicroXslt({ snapshotId, filePath, element, userId = DEFAULT_USER_ID }) {
  return request(`${BASE}/microfix`, {
    method: "POST",
    body: {
      snapshot_id: snapshotId,
      user_id: userId,
      targets: [{ file_path: filePath, elements: [element] }],
    },
  });
}

/**
 * Run the master XSLT over every file with pending schema issues, in place.
 * The server re-validates the changed files itself (same response fields as applyMicroXslt).
 */
export function applyMasterXslt({ snapshotId, userId = DEFAULT_USER_ID }) {
  // The server uses the workspace the snapshot was validated against.
  return request(`${BASE}/bulkfix`, {
    method: "POST",
    body: { snapshot_id: snapshotId, user_id: userId },
  });
}

/**
 * Dismiss every pending warning and info issue of the snapshot (errors stay). They are no
 * longer listed or counted, stay in the report as "dismissed", and are never reopened.
 * The response has dismissed, dismissed_by_severity and the snapshot's remaining totals.
 */
export function dismissSchemaIssues({ snapshotId, userId = DEFAULT_USER_ID }) {
  return request(`${BASE}/dismiss`, {
    method: "POST",
    body: { snapshot_id: snapshotId, user_id: userId },
  });
}
