import { LABEL_TO_CATEGORY, TARGET_LABELS } from './constants.mjs';

export function getLabelNames(issue) {
  return (issue.labels ?? []).map((label) => (typeof label === 'string' ? label : label.name));
}

export function selectTargetLabel(issue) {
  const labels = getLabelNames(issue).map((label) => label.toLowerCase());
  const matches = TARGET_LABELS.filter((label) => labels.includes(label));

  if (matches.length > 1) {
    return { ok: false, reason: 'conflicting-labels', matches };
  }

  if (matches.length === 0) {
    return { ok: false, reason: 'unsupported-label', matches: [] };
  }

  return { ok: true, label: matches[0], category: LABEL_TO_CATEGORY[matches[0]] };
}

export function parseIssueBody(body = '') {
  const fields = {};
  const lines = body.split(/\r?\n/);
  let currentKey = '';

  for (const line of lines) {
    const heading = line.match(/^#{2,3}\s+(.+?)\s*$/);
    if (heading) {
      currentKey = heading[1].trim().toLowerCase();
      fields[currentKey] = '';
      continue;
    }

    if (currentKey) {
      fields[currentKey] = `${fields[currentKey]}${fields[currentKey] ? '\n' : ''}${line}`.trim();
    }
  }

  return fields;
}

export function normalizeIssueEvent(event) {
  const issue = event.issue;
  if (!issue) {
    return { ok: false, reason: 'missing-issue' };
  }

  const selected = selectTargetLabel(issue);
  if (!selected.ok) {
    return {
      ok: false,
      reason: selected.reason,
      issueNumber: issue.number,
      issueTitle: issue.title,
      labels: getLabelNames(issue),
      matches: selected.matches,
    };
  }

  const fields = parseIssueBody(issue.body ?? '');

  return {
    ok: true,
    issueNumber: issue.number,
    issueTitle: issue.title,
    issueUrl: issue.html_url,
    label: selected.label,
    category: selected.category,
    fields,
    body: issue.body ?? '',
    requestedBy: issue.user?.login ?? 'unknown',
  };
}
