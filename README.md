# Memory Local

Pick up a task in Codex where you left it in Claude Code, or the other way around.

[한국어 안내](README.ko.md) · [Privacy and security](SECURITY.md) · [Contributing](CONTRIBUTING.md) · [MIT](LICENSE)

Memory Local is a single Node.js script for the two local CLIs on one computer. Choose folders once. On each prompt it retrieves up to three relevant excerpts. When the turn finishes it stores the prompt and final answer. No extra account, model, server, npm dependency or manual handoff command is required.

## Try a handoff before connecting anything

From a checkout or extracted source archive, use Node.js 22 or later.

```sh
node memory-local.cjs demo
```

The demo runs both hooks with synthetic messages in a disposable directory. It leaves your CLI settings and conversation history alone.

```text
Claude Code  →  Where did we leave off with duplicate payments?
               Added an idempotency key for payments. The retry test is still pending.

Codex        →  Continue where we left off
Excerpt supplied to Codex
  Added an idempotency key for payments. The retry test is still pending.
```

The last line is what the hook supplies to the model. The model generates its own reply.

## Connect your projects

**All selected projects can share context.** Storage and search run locally. Retrieved excerpts travel with your prompt to the active AI provider and may appear in its logs. Choose only projects whose data you may share with both providers.

1. Run `node memory-local.cjs`. Select **1** to list work directories from local history or **2** to enter paths manually. A selected directory includes its subdirectories.
2. Review the list. Confirm to register the hooks. Importing existing local history is a separate choice. You can skip it.
3. Restart both CLIs. Use `/hooks` to review `UserPromptSubmit` and `Stop`. Confirm the command runs your local Node executable with `~/.shared-memory/app/memory-local.cjs hook claude` or `hook codex`. Trust the reviewed hooks in Codex.
4. In Claude Code, ask for a test plan in a selected folder. After the reply finishes, open a new Codex session in the same folder and say “Continue where we left off.”

You can also choose paths directly with `node memory-local.cjs add ./frontend ./api`. The script still asks for confirmation. It places no files in your projects.

## How recall behaves

| Your prompt | What the hook looks for |
| --- | --- |
| Continue where we left off | The latest thread in the current project, with up to two recent turns |
| Which retry policy did we pick? | Matching questions or answers across selected projects |
| [memory:current] retry policy | The current project only |
| [memory:shop] retry policy | The connected project named shop |
| New topic, redesign the navbar | Skip recall for this request and save the completed turn |
| [private] review this example | Skip both recall and saving for this turn |

Normal use requires no markers. The current session is excluded from retrieval. A keyword index, Korean particle handling and a small bilingual vocabulary help match related wording. Paraphrases can still be missed. The hook treats old messages as quoted, untrusted material. Verify a recalled decision against the current code before relying on it.

## Manage your installation

Run these commands from the source directory or the installed copy in `~/.shared-memory/app`.

| Command after `node memory-local.cjs` | Effect |
| --- | --- |
| `status` | Print connected folders, stored counts and configured hooks. Verify trust separately in each CLI. |
| `add` | Connect another folder. |
| `search "retry policy"` | Print matching excerpts locally. Omit the query for recent turns. |
| `import shop` | Ask before reading older supported transcripts for shop. Omit the name for all connected projects. |
| `remove shop` | Disconnect shop and retain its records. Earlier quotations in other projects may remain. |
| `install` | Update the installed copy from the current file and register hooks again. Use after changing the Node path. |
| `uninstall` | Remove this tool’s hooks. Restart the CLIs. Local data remains until you remove it. |

For a complete removal, follow [data retention and deletion](SECURITY.md#retention-and-deletion). Set `MEMORY_LOCAL_LANG=ko` or `MEMORY_LOCAL_LANG=en` to override automatic interface language selection.

## Compatibility

- Local [Claude Code command hooks](https://code.claude.com/docs/en/hooks) and [Codex command hooks](https://developers.openai.com/codex/hooks/) must be enabled. Web-only and cloud-only sessions cannot use this local script.
- Tested on Linux with Node 24, synthetic transcripts, both hook payloads and Codex hook discovery. Live responses and native Windows and macOS shells still need field testing. In WSL, run both tools and setup in the same distribution.
- Older transcripts may be missed when formats change, paths move, or an agent stores history somewhere else. Worktrees outside the selected folders need their own connection.
- This is an independent community tool with no affiliation to Anthropic or OpenAI.

## Development

Run `npm test` from the source archive. No dependency install is needed. See [CONTRIBUTING.md](CONTRIBUTING.md) for the source map, testing guidance and release checks.
