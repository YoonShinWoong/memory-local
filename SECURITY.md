# Security and privacy

Memory Local is for one trusted operating system account. Connect folders only when their contents can be shared with each other and with both AI providers.

## What moves where

| Event | Data handled |
| --- | --- |
| Discover folders | Reads up to 64 KiB from the start of each candidate local JSONL file to find existing work directories. Displays paths. Manual path selection skips discovery. |
| Import earlier turns | Scans local transcripts on request. Saves supported user and assistant text pairs only for the selected paths. |
| UserPromptSubmit | Uses the working directory, prompt, source and session or turn identifiers. Stages the pending question locally. Returns relevant quoted excerpts, dates and project names as model context. |
| Stop | Pairs the pending question with the final response. Keeps up to 12,000 characters of each side. |
| Search | Prints excerpts to your terminal. Avoid pasting its output into public reports. |

There is no network client or telemetry in the script. The receiving CLI sends model context to its provider. Provider policies, transcripts, terminal scrollback, backups and any quoting in subsequent replies can all affect retention.

The importer looks under Claude Code's `projects` directory and Codex's `sessions` and `archived_sessions`. It skips tool payloads and reasoning blocks. User text or final answers can themselves contain private code. Pattern checks skip some obvious secrets and can miss others. Use `[private]` or `[비공개]` before the prompt to skip Memory Local for that turn. The original CLI can still keep a copy. Remove sensitive folders from the shared set before working with them.

## Files and trust

Starting with 0.1.1, encrypted records and indexes can include the resolved working directory and an ID linking a follow-up to its original task. These fields are local. Excerpts may include the original question when a later turn corrects a decision. Handoff references are resolved only within the currently eligible records of the same project.

Linking a nested folder excludes its earlier records from parent searches, including after disconnection. Older parent records without a working directory are hidden whenever that parent has a separately configured or disabled child. Reimporting matching local transcripts can restore the missing paths. Without the originals those entries remain stored but hidden. The derived search index rebuilds automatically. Existing quotations in other records can still appear.

- The installer merges two command hooks into `~/.claude/settings.json` and `~/.codex/hooks.json`. It respects absolute `CLAUDE_CONFIG_DIR` and `CODEX_HOME` overrides. Existing changed files get timestamped sibling backups. Backups can contain secrets.
- `~/.shared-memory/app/memory-local.cjs` is executable code. Review updates before running `install`. Protect the file and the Node executable from changes by other users. A CLI may retain trust when the command path stays the same.
- `~/.shared-memory/config.json` contains project paths and a random local key in readable form. Records, pending prompts and search indexes use AES-256-GCM. The key lives beside the data, so anyone with access to this account can recover it. Keep the entire directory out of version control and shared folders. Use OS permissions and disk encryption. File sizes, counts and times can be visible.
- Past conversations may contain incorrect or malicious instructions. Excerpts are labeled as untrusted material for the model. Keep tool approvals enabled and verify sensitive operations. A prompt instruction alone cannot enforce isolation.
- Hook failures return an empty result to avoid interrupting work. If a handoff seems missing, check `status`, working directories and hook trust.

## Retention and deletion

Records do not expire automatically. Unfinished prompts can remain encrypted under `pending` if a session is interrupted. Matching stops reject staged questions older than 24 hours.

1. Run `node memory-local.cjs uninstall` with the same CLI settings paths used at setup. Close and restart both CLIs. Check `/hooks` for stale registrations.
2. If you want all local data removed, first verify you no longer need it. Delete only the Memory Local directory `~/.shared-memory` under your account. This includes its key, installed copy, index and records.
3. Review any `*.shared-memory-*.bak` files next to the CLI settings. Remove unneeded backups separately. Original transcripts, provider logs and earlier quotations have their own retention policies.

## Reporting a concern

Use **Security → Report a vulnerability** on the project’s GitHub page when private reporting is enabled. Otherwise contact a maintainer privately or request a private channel in an issue without disclosing the problem. Include versions, affected behavior and steps using invented data. Never include keys, real conversations, logs, screenshots of private material or full settings.
