import { download, request } from "./client";
import { DEFAULT_USER_ID } from "./schemaIssues";

const BASE = "/api/v1/issues/broken-link";

/**
 * mode: "rerun" re-checks only files with pending broken links; any other mode
 * returns the snapshot's stored results, validating only a new snapshot
 * (this API has no force re-validation).
 */
export function validateBrokenLinks({ snapshotId, workspacePath, mode = "normal" }) {
  return request(`${BASE}/validation`, {
    method: "POST",
    body: {
      snapshot_id: snapshotId,
      workspace_path: workspacePath,
      rerun: mode === "rerun",
    },
  });
}

/** One file's content with its pending broken links as highlight markers on the broken attributes. */
export function getBrokenLinkFileErrors({ snapshotId, fileId, signal }) {
  return request(`${BASE}/view-broken-links`, {
    query: { snapshot_id: snapshotId, file_id: fileId },
    signal,
  });
}

/** Download the snapshot's broken-link log report ({source folder}_broken_links.json). */
export function downloadBrokenLinkLogReport({ snapshotId }) {
  return download(`${BASE}/download-log-report`, {
    query: { snapshot_id: snapshotId },
    fallbackName: `${snapshotId}_broken_links.json`,
  });
}

/**
 * Files a broken cross-reference was probably meant to point at (by file name), best first,
 * each with why it is suggested and the href a fix would write. Changes nothing.
 */
export function findBrokenLinkTarget({ snapshotId, findingId, limit = 10, signal }) {
  return request(`${BASE}/find-target`, {
    query: { snapshot_id: snapshotId, finding_id: findingId, limit },
    signal,
  });
}

/**
 * Preview fixing one broken cross-reference with a target file (changes nothing):
 * the target's content and ids, the exact href /fix would write, and whether it resolves.
 */
export function previewBrokenLinkFix({ snapshotId, findingId, targetPath, fragment, signal }) {
  return request(`${BASE}/preview-target`, {
    query: { snapshot_id: snapshotId, finding_id: findingId, target_path: targetPath, fragment },
    signal,
  });
}

/**
 * Write the previewed href into the original file; the server then re-checks that file and
 * stores who fixed it (user_id) and when (updated_at) on the broken link.
 * The response's changed_range (1-based, end column exclusive, like the view's markers) is where
 * attribute="updated_link" now is in the file; the file view highlights it after reloading.
 */
export function fixBrokenLink({ snapshotId, findingId, targetPath, fragment, userId = DEFAULT_USER_ID }) {
  return request(`${BASE}/fix`, {
    method: "POST",
    body: {
      snapshot_id: snapshotId,
      user_id: userId,
      finding_id: findingId,
      target_path: targetPath,
      fragment: fragment || null,
    },
  });
}

/** Dismiss every pending warning broken link (errors stay); same response as dismissSchemaIssues. */
export function dismissBrokenLinks({ snapshotId, userId = DEFAULT_USER_ID }) {
  return request(`${BASE}/dismiss`, {
    method: "POST",
    body: { snapshot_id: snapshotId, user_id: userId },
  });
}

/** Groups are per file, then per link type (sent back in "element", like the schema groups). */
export function getBrokenLinkGroups({ snapshotId, fileId, element, limit = 20, offset = 0, signal }) {
  return request(`${BASE}/groups`, {
    query: { snapshot_id: snapshotId, file_id: fileId, link_type: element, limit, offset },
    signal,
  });
}
