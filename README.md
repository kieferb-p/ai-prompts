# CloudSync RAG System — Prompt + Evaluation Suite

A Retrieval-Augmented Generation (RAG) system over CloudSync's product documentation, evaluated with PromptFoo and generated via the Claude Code CLI (no API key required — uses your existing Claude authentication).

This project is structured around the three Stage 3 certification artifacts:

| Artifact | File | What it is |
|---|---|---|
| The Prompt | [prompt.md](prompt.md) | The system prompt under evaluation, in RTCC structure (Role / Task / Constraints) |
| The Evaluations | [promptfooconfig.yaml](promptfooconfig.yaml) | 13 test cases across 4 distinct evaluation criteria with a 95% pass threshold |
| The Log | [ITERATION_LOG.md](ITERATION_LOG.md) | Baseline + 2 documented EDD iterations with measured results |

## Quick Start

```bash
# Prerequisites: Claude Code CLI installed and authenticated (`claude` on PATH)
npm install

# Single query
node rag.js "What are CloudSync pricing plans?"

# Full evaluation (13 test cases, ~3 minutes)
npm test

# Interactive results dashboard
npm run view
```

## Project Structure

```
rag-promptfoo-project/
├── documents/                  # Knowledge base (Markdown files)
│   ├── product_guide.md
│   ├── api_documentation.md
│   └── billing_faq.md
├── prompt.md                   # THE PROMPT — system prompt under evaluation
├── promptfooconfig.yaml        # THE EVALUATIONS — test cases + assertions
├── ITERATION_LOG.md            # THE LOG — EDD iteration history
├── eval-results/               # Raw PromptFoo output from each logged run
├── rag.js                      # RAG pipeline (load → retrieve → generate)
├── rag-provider.js             # PromptFoo custom provider wrapper
└── package.json
```

## How It Works

1. **Document loading**: all Markdown files in `documents/` are loaded
2. **Retrieval**: sanitized keyword scoring (punctuation stripped, stopwords removed) selects the top 2 documents
3. **Generation**: the system prompt from `prompt.md` plus the retrieved context is sent to Claude via `claude -p --model sonnet` — pinned to a mid-tier model so the eval suite demonstrably passes without a frontier model
4. **Evaluation**: PromptFoo runs each test query through the pipeline and grades the answer

## Evaluation Criteria

Four distinct criteria, tracked as named metrics in PromptFoo:

| Criterion | What it checks | Assertion types |
|---|---|---|
| **Grounding** | Answers contain the exact facts from the docs (prices, limits, endpoints, retention windows) | `contains`, `icontains`, `regex` |
| **Faithfulness** | Answers don't substitute plausible-but-wrong facts (e.g. the 30-day file-recovery window vs the 60-day cancellation retention window) | `not-contains`, `javascript` |
| **ScopeDiscipline** | Out-of-scope questions get an explicit documentation-grounded refusal, not an invented answer | `javascript` |
| **FormatCompliance** | Every answer stays within 200 words (applied globally via `defaultTest`) | `javascript` |

**Pass threshold:** a prompt version is accepted when ≥95% of assertions pass.

## Load-Bearing Instruction Map

Every instruction in [prompt.md](prompt.md) exists to serve at least one evaluation criterion:

| Prompt instruction | Criterion it serves |
|---|---|
| Role framing ("answers using only the documentation excerpts provided") | ScopeDiscipline, Faithfulness |
| Constraint 1: quote exact figures (prices, percentages, sizes, windows, limits) | Grounding |
| Constraint 2: cite endpoints as method + full path | Grounding |
| Constraint 3: say when the documentation doesn't answer; never guess | ScopeDiscipline |
| Constraint 4: attribute similar numbers to the right policy | Faithfulness |
| Constraint 5: plain prose, ≤150 words | FormatCompliance |

## Running Your Own Iteration

1. Run `npm test` to establish the current score (record it)
2. Form a hypothesis about a specific failure
3. Change one thing (`prompt.md`, or the pipeline if the failure isn't prompt-attributable)
4. Re-run with caching disabled: `npx promptfoo eval --no-cache -o eval-results/run-N.json`
5. Record baseline → hypothesis → change → measured result → reasoning in `ITERATION_LOG.md`

## Customization

- **Add documents**: drop `.md` files into `documents/` — they're loaded automatically
- **Add test cases**: extend `tests:` in `promptfooconfig.yaml`; give each assertion a `metric` so it rolls up into one of the named criteria
- **Change the model**: edit the `--model` flag in `rag.js` (kept at `sonnet` for the mid-tier requirement)
- **Better retrieval**: `retrieveRelevantDocs()` in `rag.js` is deliberately simple keyword scoring — swap in BM25 or embeddings for real workloads

## Resources

- [PromptFoo Documentation](https://www.promptfoo.dev/)
- [Claude Code Documentation](https://code.claude.com/docs)

## License

MIT
# ai-prompts
