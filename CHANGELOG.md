# Changelog

## 0.1.1

- Read Codex `item_completed` transcripts alongside older logs. Report completed turns with unrecognized prompts.
- Prefer a recognized short correction over an earlier value in the same conversation.
- Require two matching keywords for automatic topic searches in other projects. A named project or explicit scope still allows a one-word lookup.
- Preserve the task across repeated handoffs and recognize more Korean follow-ups.
- Check encrypted working paths against current folder exclusions. Hide ambiguous legacy records in parent folders until their paths can be recovered.

Run `node memory-local.cjs install` from the updated checkout, then restart both CLIs. Optionally use `node memory-local.cjs import` to recover previously missed turns and restore paths from matching transcripts.

## 0.1.0

First source release candidate.

- Share relevant excerpts across chosen local Claude Code and Codex projects.
- Resume a recent thread with a short follow-up in English or Korean.
- Import supported transcripts on request and skip private turns.
- Try both hook events with synthetic data through `demo`.
- Test retrieval, setup, removal and transcript selection without an AI account.
