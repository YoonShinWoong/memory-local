<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.svg">
    <img src="assets/logo.svg" alt="Memory Local" width="340">
  </picture>
</p>

<h3 align="center">Switch agents. Keep your place.</h3>

<p align="center">
  Start a task in Claude Code and continue in Codex, or the other way around.<br>
  One local script finds the relevant parts of your past conversations.
</p>

<p align="center">
  English · <a href="README.ko.md">한국어</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-22%2B-171717?logo=nodedotjs&amp;logoColor=white" alt="Node.js 22 or later">
  <img src="https://img.shields.io/badge/runtime%20dependencies-0-404040" alt="No runtime dependencies">
  <img src="https://img.shields.io/badge/search-local-595959" alt="Local search">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-171717" alt="MIT license"></a>
</p>

<p align="center">
  <a href="#highlights">Highlights</a> · <a href="#getting-started">Get started</a> · <a href="#how-it-works">How it works</a> · <a href="#development">Contribute</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/demo-en-dark.svg">
    <img src="assets/screenshots/demo-en-light.svg" alt="Claude Code finished adding an idempotency key. When you ask Codex to continue, it receives the remaining retry test as context." width="1100">
  </picture>
</p>
<p align="center"><sub>Rendered from the CLI demo using fictional conversations. The final line is the excerpt passed to Codex.</sub></p>

---

You fixed duplicate payments in Claude Code. The retry test is still on your list. You open Codex in the same project and type “Continue where we left off.” How does it know what you were working on?

**Memory Local** saves completed turns from the folders you select. Before the next prompt reaches the model, it looks up related exchanges and passes along a short excerpt. You can switch tools without writing a handoff note or copying an entire chat.

## Highlights

- **Continue a recent task.**<br>
  A short follow-up like “Continue” finds up to two exchanges from the current project. When you switch tools again, the latest update can travel with the original task.

- **Find decisions across projects.**<br>
  Ask “Which retry policy did we pick?” to search the folders you connected. Automatic topic searches need two matching keywords to bring in another project's records. Name a project to search it with one keyword.

- **Keep the prompt focused.**<br>
  The hook supplies up to three excerpts. It skips the active session, reduces repeats, and returns nothing when there is no relevant match.

- **Choose what to keep.**<br>
  Bring in earlier conversations during setup or start with new turns. Prefix a prompt with `[private]` to skip both retrieval and storage for that turn.

## Getting started

Use **Node.js 22 or later**. Try the demo before connecting either CLI. It runs the real hooks against sample data in a temporary folder and leaves your settings alone.

```sh
git clone https://github.com/YoonShinWoong/memory-local.git
cd memory-local
node memory-local.cjs demo
```

**Selected projects share context.** Retrieved excerpts go to the active AI provider with your prompt. Only connect projects you can share with both providers.

1. Run `node memory-local.cjs` in an interactive terminal.
2. Choose **1** to find project folders in local history, or **2** to enter paths. Review the list, including subfolders, and confirm. Importing existing history is a separate choice.
3. Restart both local CLIs and open `/hooks`. Review the `UserPromptSubmit` and `Stop` commands. They should run Node with `~/.shared-memory/app/memory-local.cjs hook claude` or `hook codex`. Trust the reviewed hooks in Codex.
4. Ask Claude Code for a test plan, wait for the reply, then start a new Codex session in the same folder and type “Continue where we left off.”

Normal use needs no special syntax. To narrow a particular request, try one of these prompts.

| Prompt | Behavior |
|---|---|
| `Continue what we worked on yesterday` | Look for the previous local calendar day |
| `[memory:current] retry policy` | Search the current project only |
| `[memory:shop] retry policy` | Search the connected project named shop |
| `New topic, redesign the navbar` | Skip retrieval and save the completed turn |
| `[private] review this example` | Skip both retrieval and saving |

### Updating an existing installation

Run these commands in your checkout. Restart both CLIs and check `/hooks`.

```sh
git pull --ff-only
node memory-local.cjs install
```

To recover previously missed Codex conversations, run `node memory-local.cjs import` and review the selected projects. Matching native transcripts can also restore missing working paths on older records.

## How it works

```mermaid
flowchart LR
    C[Claude Code] --> P[UserPromptSubmit]
    X[Codex] --> P
    P --> R[Local search]
    D[(Selected projects)] --> R
    R --> M[Prompt and relevant excerpts]
    M --> A[Active coding agent]
    A --> S[Stop]
    S -->|Prompt and final answer| D
```

The script reads the command hook events from [Claude Code](https://code.claude.com/docs/en/hooks) and [Codex](https://developers.openai.com/codex/hooks/). It makes no model calls of its own. If you also use [Aidoo](https://github.com/YoonShinWoong/aidoo), you can browse and reopen original sessions there. Each project works independently.

### Your data

The script has no telemetry or network client. The receiving CLI may store or transmit the retrieved text as part of its normal request. Prior conversations are labeled as untrusted references. Verify old decisions against the current code.

| Location in `~/.shared-memory/` | Contents |
|---|---|
| `config.json` | Selected paths and local decryption key |
| `local-records/` | Encrypted turns, working paths, handoff references and search indexes |
| `pending/` | Encrypted prompts waiting for the answer |
| `app/` | The installed copy of the script |

When you connect a subfolder separately, searches in its parent exclude earlier turns from that subfolder. This applies even after disconnecting the child. Older records without a working path are hidden in that parent too. Check the hidden count with `status`.

The key lives alongside the data. Anyone with access to this OS account can read it. Keep this directory out of shared folders and version control. See [security and deletion](SECURITY.md) for details.

### Current scope

- **Local CLIs on one computer.** Cloud-only sessions cannot run these local hooks. Link worktrees outside selected folders separately.
- **Search uses words and recency.** A recognized correction like “Actually, make it 5 minutes” immediately after a decision can replace its old value while retaining the original question. Distant paraphrases and later corrections may be missed. Historical imports depend on compatible JSONL records and matching paths. Each side of a stored turn is limited to 12,000 characters.
- **Privacy controls apply to Memory Local.** Secret filters can miss sensitive text. The original CLI may keep a private turn. Existing quotations can persist in other answers.
- **Testing.** [Automated checks](https://github.com/YoonShinWoong/memory-local/actions/workflows/ci.yml) run on macOS, Windows and Ubuntu with Node.js 22 and 24 using fictional data. On Linux we verified both directions with Claude Code 2.1.353 and Codex 0.179.0 against a local mock API. Live model replies and end-to-end CLI use on macOS and Windows still need field testing. In WSL, run setup and both CLIs in the same distribution.

<details>
<summary>Commands, configuration paths and removal</summary>

Run these commands next to the downloaded script or in `~/.shared-memory/app`. Set `MEMORY_LOCAL_LANG=ko` or `MEMORY_LOCAL_LANG=en` to override the interface language.

| Command after `node memory-local.cjs` | Effect |
|---|---|
| `status` | Check connections, record counts and hook registration |
| `add ./frontend ./api` | Connect more folders after review |
| `search "retry policy"` | Search locally, or omit the query for recent turns |
| `import shop` | Import earlier conversations for shop after confirmation |
| `remove shop` | Disconnect shop and retain its records |
| `install` | Update the installed copy from this checkout or restore hooks |
| `uninstall` | Remove these hooks. Restart both CLIs. Local data remains. |

The installer backs up existing settings before modifying `~/.claude/settings.json` and `~/.codex/hooks.json`. It respects absolute `CLAUDE_CONFIG_DIR` and `CODEX_HOME` overrides. The importer reads supported files in Claude Code's `projects` and Codex's `sessions` and `archived_sessions` directories. For complete removal, see [retention and deletion](SECURITY.md#retention-and-deletion).

</details>

## Development

```sh
npm run check     # Check CLI syntax
npm test          # Run tests with temporary profiles
npm run demo      # Try a fictional handoff
npm run docs      # Rebuild both sets of README previews
```

No dependency install or AI account is required. The repository pins Node.js 22.22.1 in `.tool-versions`.

```text
memory-local.cjs   CLI, hook registration, history import and local search
assets/            Light and dark logos and terminal previews
scripts/           Reproducible documentation assets
test/              Retrieval, privacy and setup tests
```

See [Contributing](CONTRIBUTING.md). Use fictional data in examples and reports. Memory Local is an independent project with no affiliation to Anthropic or OpenAI.

## License

[MIT](LICENSE).
