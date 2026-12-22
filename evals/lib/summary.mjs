/**
 * Copyright 2026 Adobe. All rights reserved.
 * This file is licensed to you under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed under
 * the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
 * OF ANY KIND, either express or implied. See the License for the specific language
 * governing permissions and limitations under the License.
 */

/**
 * Failure evaluation and Markdown summary formatting for eval reports.
 */

export function short(details) {
  const text =
    typeof details === 'string' ? details : JSON.stringify(details ?? '');
  return text.length > 240 ? `${text.slice(0, 240)}…` : text;
}

export function formatFailureDetails(caseResult) {
  if (caseResult.error) {
    return [`error: ${caseResult.error}`];
  }
  return Object.values(caseResult.variants ?? {}).flatMap((v) =>
    (v.graders ?? [])
      .filter((g) => (v.variant === 'bad' ? false : g.pass === false))
      .map((g) => `${v.variant}/${g.id}: ${short(g.details)}`)
      .concat(
        v.agentFailure ? [`${v.variant}: the agent ${v.agentFailure}`] : [],
        v.judge?.pass === false
          ? [`${v.variant}/judge: ${short(v.judge.rationale)}`]
          : [],
        v.variant === 'bad' && v.pass
          ? ['bad: every grader passed the seeded bad solution']
          : []
      )
  );
}

/**
 * Determines whether the eval run should exit non-zero.
 *
 * Dry runs fail whenever any case is invalid or a no-agent check fails.
 * Live agent runs always fail on case errors or failed no-agent checks, and
 * also fail on failed cases when `failOnFail` is enabled.
 */
export function hasRunFailures(report, { failOnFail = false } = {}) {
  for (const suite of report.suites ?? []) {
    const s = suite.summary ?? {};
    if (report.dry) {
      if (s.valid !== s.cases || suite.noAgent?.pass === false) {
        return true;
      }
    } else if (
      s.errors > 0 ||
      suite.noAgent?.pass === false ||
      (failOnFail && s.passed < s.cases)
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Renders a Markdown summary for GitHub Actions `$GITHUB_STEP_SUMMARY` and
 * tracking issues.
 */
export function formatMarkdownSummary(report, { runUrl } = {}) {
  const anyFailed = hasRunFailures(report, { failOnFail: true });
  const status = anyFailed ? 'Failures detected' : 'All checks passed';
  const lines = [
    `## Agent evals — ${status}`,
    '',
    `- **Agent:** \`${report.agent}\`${report.model ? ` (\`${report.model}\`)` : ''}`,
    `- **Commit:** \`${String(report.commit ?? '').slice(0, 12)}\``,
  ];
  if (runUrl) {
    lines.push(`- **Workflow run:** ${runUrl}`);
  }
  lines.push(
    '',
    '| Suite | Passed | Errors | Pass rate | No-agent checks |',
    '| --- | ---: | ---: | ---: | --- |'
  );

  const failedBullets = [];
  for (const suite of report.suites ?? []) {
    const s = suite.summary ?? {};
    const passed = report.dry ? (s.valid ?? 0) : (s.passed ?? 0);
    const total = s.cases ?? 0;
    const rate = total > 0 ? `${Math.round((passed / total) * 100)}%` : 'n/a';
    const noAgent =
      suite.noAgent == null
        ? '—'
        : suite.noAgent.pass === null
          ? 'skipped'
          : suite.noAgent.pass
            ? 'pass'
            : 'FAIL';
    lines.push(
      `| \`${suite.id}\` | ${passed}/${total} | ${s.errors ?? 0} | ${rate} | ${noAgent} |`
    );

    if (suite.noAgent?.pass === false) {
      failedBullets.push(
        `- **\`${suite.id}\` (no-agent checks):** ${short(suite.noAgent.details)}`
      );
    }
    for (const c of suite.cases ?? []) {
      const ok = report.dry ? c.valid : c.pass;
      if (!ok) {
        const bits = formatFailureDetails(c);
        failedBullets.push(
          `- **\`${suite.id}/${c.id}\`:** ${bits.join('; ') || 'failed'}`
        );
      }
    }
  }

  if (failedBullets.length > 0) {
    lines.push('', '### Failing cases', '', ...failedBullets);
  }
  return `${lines.join('\n')}\n`;
}
