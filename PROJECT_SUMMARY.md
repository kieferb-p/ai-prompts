# RAG + PromptFoo Project Summary

A RAG system over CloudSync's product documentation, with a PromptFoo evaluation suite structured around the Stage 3 certification artifacts.

## The Three Artifacts

- **prompt.md** — the system prompt under evaluation (RTCC structure; every instruction maps to an evaluation criterion — see the load-bearing table in README.md)
- **promptfooconfig.yaml** — 13 test cases across 4 distinct criteria (Grounding, Faithfulness, ScopeDiscipline, FormatCompliance) with a ≥95% pass threshold
- **ITERATION_LOG.md** — baseline + 2 documented EDD iterations (Red → Green), with raw run output in `eval-results/`

## Implementation

- **rag.js** — pipeline: load documents → sanitized keyword retrieval (top 2) → generate via `claude -p --model sonnet` (uses your Claude Code authentication; no API key)
- **rag-provider.js** — PromptFoo custom provider wrapper
- **documents/** — knowledge base: product guide, API documentation, billing FAQ

## Current Status

Prompt v2 accepted on 2026-08-19 at **100% (35/35 assertions, 13/13 tests)** on Claude Sonnet. See ITERATION_LOG.md for the full history.

## Quick Start

```bash
npm install
node rag.js "What is CloudSync?"   # single query
npm test                            # full evaluation
npm run view                        # results dashboard
```
