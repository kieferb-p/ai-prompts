# Setup Instructions

## Prerequisites

- Node.js 16+ (`node -v`)
- Claude Code CLI installed and authenticated

## Step 1: Install Claude Code

```bash
npm install -g @anthropic-ai/claude-code
```

Then run `claude` once and follow the login prompts to authenticate with your Claude account. No API key is needed — the RAG pipeline calls the CLI (`claude -p`), which uses this authentication.

## Step 2: Install Project Dependencies

```bash
npm install
```

This installs `promptfoo`, the evaluation framework.

## Step 3: Verify the Pipeline

```bash
node rag.js "What is CloudSync?"
```

You should see an answer grounded in the documents plus the retrieved document names and token usage.

## Step 4: Run the Evaluation

```bash
npm test
```

This runs all 13 test cases (about 3 minutes) and prints per-test pass/fail plus totals. For a fresh, uncached run written to a results file:

```bash
npx promptfoo eval --no-cache -o eval-results/my-run.json
```

## Troubleshooting

- **`claude: command not found`** — install the CLI (Step 1) or check your PATH
- **Empty or error answers** — run `claude` interactively once to confirm you're authenticated
- **Retrieval misses** — confirm your `.md` files are in `documents/`; retrieval is keyword-based, so queries need terms that appear in the documents
