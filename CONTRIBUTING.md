# Contributing to Memory Local

English and Korean reports are welcome. Use synthetic examples. Keep real prompts, keys, local paths, CLI settings and screenshots containing private data out of issues and pull requests. Use [private reporting](SECURITY.md#reporting-a-concern) for sensitive findings.

## Run locally

Use Node.js 22 or later. No dependency installation or AI account is required.

```sh
npm run check
npm test
npm run demo
npm run docs:check
npm pack --dry-run --ignore-scripts
```

Tests use temporary homes and made-up chat data. Never point a test at an existing CLI profile. For a new retrieval rule, add one prompt that should match and one nearby prompt that should stay quiet. For a transcript change, include a minimal synthetic JSONL example in a test and verify tool output stays out of the index.

## Source map

The single runtime file keeps the installed hook easy to audit. It copies itself to the user profile when approved. Keep runtime dependencies limited to Node built-ins.

| In memory-local.cjs | Responsibility |
| --- | --- |
| `addFolder`, `projectFor` | Resolve project paths and nested exclusions. |
| `vault`, `seal`, `open` | Store authenticated records and rebuild the encrypted search index. |
| `words`, `retrieve`, `snippets` | Choose relevant prior turns and bound excerpts. |
| `hook`, `pairs`, `backfill` | Handle live events and import selected history. |
| `inspect`, `configure` | Merge and remove only the installed hooks. |
| `main`, `demo` | Run the CLI and the account-free example. |

Run `npm run docs` after changing the demo output. The script regenerates the two logos and four previews from fictional examples.

## Before sending a change

- Describe what a user sees and how the change was tested. State the OS, Node version and CLI versions when relevant.
- Update both README files and the security notes for any change to stored data, permissions or outbound context.
- Preserve existing hooks. Do not silently enable new folders, transmit records elsewhere, or change the format without a migration plan.
- Review the package file list. It should contain only the CLI, package manifest, license, English and Korean READMEs, README assets, contribution guide and security notes.

Contributions are distributed under the project's [license](LICENSE).
