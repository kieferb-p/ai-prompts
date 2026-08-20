# Iteration Log — CloudSync RAG Prompt

Evidence-Driven Development (EDD) log for the system prompt in [prompt.md](prompt.md), evaluated by the suite in [promptfooconfig.yaml](promptfooconfig.yaml).

- **Model:** Claude Sonnet (pinned via `claude -p --model sonnet` — mid-tier, no frontier model required)
- **Pass threshold:** ≥95% of assertions must pass for a prompt version to be accepted
- **Method:** every run executed with `--no-cache` so scores reflect fresh generations; raw PromptFoo output for each run is preserved in `eval-results/`
- **Date:** 2026-08-19

| Run | Version | Tests passed | Assertions passed | Verdict |
|---|---|---|---|---|
| 1 (baseline) | prompt v1 | 11/13 | 27/32 (84.4%) | 🔴 Red |
| 2 (iteration 1) | prompt v2 | 12/13 | 30/35 (85.7%) | 🟡 Partial — prompt-attributable failures fixed |
| 3 (iteration 2) | prompt v2 + retrieval fix | 13/13 | 35/35 (100%) | 🟢 Green — accepted |

*Assertion totals differ between runs because PromptFoo does not grade every assertion component on a response that came back empty (run 1's file-recovery test).*

---

## Baseline — prompt v1 (Red)

**Artifact:** `eval-results/run1-baseline.json`

**Prompt v1** (the original 3-line prompt):

> You are a helpful assistant answering questions about CloudSync products and services.
> Use the provided documentation to answer questions accurately. If the answer is not in the documentation, say so.
> Keep answers concise and relevant.

**Measured result:** 11/13 tests, 27/32 assertions (84.4%). Two failures:

1. **Pricing test** — all 5 Grounding assertions failed (`Starter`, `Professional`, `Enterprise`, `$29`, `$99`). The answer *correctly* stated the provided documentation contains no plan tiers — inspection of the retrieved documents showed `product_guide.md` (which holds the pricing table) was never retrieved. Root-cause analysis of `retrieveRelevantDocs()`:
   - Query tokens are fed raw into `new RegExp()`, so `include?` becomes `includ` + optional `e` — a quantifier, not a literal.
   - Stopwords like "and" (3 characters, so it passes the length filter) dominate the match count, letting the wrong documents win.
2. **File-recovery test** — the pipeline returned an **empty answer**: the Claude CLI reported success with an empty `result` field (transient). The `contains "30 days"` assertion failed vacuously.

**Harness fix (not counted as a prompt iteration):** added a single retry in `rag.js` when the CLI returns success with an empty result. Pipeline instability would otherwise contaminate the measurement of every later iteration.

---

## Iteration 1 — prompt v1 → v2 (RTCC restructure)

**Artifact:** `eval-results/run2-v2-prompt.json`

**Hypothesis:** v1's vague instructions ("concise and relevant", "say so") under-specify the behaviors the suite measures: nothing compels quoting exact figures (Grounding), the refusal phrasing is unpinned (ScopeDiscipline), nothing warns against cross-attributing similar numbers such as the 30-day recovery vs 60-day retention windows (Faithfulness), and "concise" is unmeasurable (FormatCompliance). Restructuring into RTCC with one explicit constraint per criterion should fix every prompt-attributable failure. **Prediction:** the pricing test will *still* fail, because no prompt change can make the model cite a document retrieval never gave it.

**Change:** rewrote `prompt.md` as Role / Task / Constraints with five constraints, each load-bearing (traceability table in [README.md](README.md#load-bearing-instruction-map)):

> **Role** — support assistant answering "using only the documentation excerpts provided with each question"
> **Constraints** — (1) quote exact figures; (2) cite endpoints as method + full path; (3) explicit "not in the provided documentation" refusal, no outside knowledge; (4) attribute similar numbers to the correct policy; (5) plain prose, ≤150 words.

**Measured result:** 12/13 tests, 30/35 assertions (85.7%).

- File-recovery test now passes ("30 days" quoted, no "60 days" contamination) — retry fix and Constraint 4 both held.
- Both out-of-scope tests, the late-refund faithfulness trap, all format checks: pass.
- **Pricing test still fails, exactly as predicted** — the v2 answer again (correctly) reports that plan tiers are absent from the provided excerpts. This confirms the failure is retrieval-side, not prompt-side.

**Reasoning:** the prompt is no longer the bottleneck. Iterating further on prompt wording would be cargo-culting; the evidence points at the retrieval scorer.

---

## Iteration 2 — retrieval sanitization (Green)

**Artifact:** `eval-results/run3-retrieval-fix.json`

**Hypothesis:** sanitizing retrieval keywords — strip punctuation before regex construction, drop stopwords — will let `product_guide.md` reach the top-2 for the pricing query without regressing any other query's retrieval.

**Offline validation before running the eval:** replayed all 13 queries through the proposed scorer. The pricing query's scores went from `product_guide` ranked 3rd to a 4–4 tie with `billing_faq` (both retrieved); every other query kept its required document in the top 2.

**Change:** `retrieveRelevantDocs()` in `rag.js` now lowercases, strips non-alphanumerics from each token (so `include?` can't become a regex quantifier), and filters a 20-word stopword list. Prompt unchanged (v2).

**Measured result:** **13/13 tests, 35/35 assertions (100%)** — by criterion: Grounding 18/18, Faithfulness 2/2, ScopeDiscipline 2/2, FormatCompliance 13/13.

**Reasoning:** above the 95% acceptance threshold with headroom; prompt v2 is accepted. The two iterations also demonstrate the diagnostic value of separating criteria: Grounding failures with a *correct* refusal pointed at retrieval, whereas Grounding failures with a wrong number would have pointed at the prompt.
