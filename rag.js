#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Load documents from the documents folder
function loadDocuments() {
  const docsDir = path.join(__dirname, 'documents');
  const documents = [];

  const files = fs.readdirSync(docsDir);
  for (const file of files) {
    if (file.endsWith('.md')) {
      const content = fs.readFileSync(path.join(docsDir, file), 'utf-8');
      documents.push({
        name: file,
        content: content,
      });
    }
  }

  return documents;
}

// Common words that inflate scores without indicating relevance
const STOPWORDS = new Set([
  'and', 'the', 'for', 'what', 'are', 'does', 'with', 'how', 'can',
  'you', 'your', 'that', 'this', 'all', 'they', 'include', 'includes',
  'not', 'has', 'have',
]);

// Simple retrieval based on keyword matching
function retrieveRelevantDocs(query, documents, topK = 2) {
  // Strip punctuation so tokens like "include?" don't become regex
  // quantifiers, and drop stopwords so "and" can't dominate scoring
  const keywords = query
    .toLowerCase()
    .split(/\s+/)
    .map((w) => w.replace(/[^a-z0-9]/g, ''))
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));

  const scored = documents.map((doc) => {
    let score = 0;
    const docText = doc.content.toLowerCase();

    for (const keyword of keywords) {
      const matches = (docText.match(new RegExp(keyword, 'g')) || []).length;
      score += matches;
    }

    return {
      ...doc,
      score: score,
    };
  });

  return scored.sort((a, b) => b.score - a.score).slice(0, topK);
}

// Format retrieved documents as context
function formatContext(docs) {
  if (docs.length === 0) {
    return 'No relevant documents found.';
  }

  return docs
    .map((doc, idx) => `[Document ${idx + 1}: ${doc.name}]\n${doc.content}`)
    .join('\n\n---\n\n');
}

// Load the practitioner prompt (system prompt) from prompt.md
function loadSystemPrompt() {
  return fs.readFileSync(path.join(__dirname, 'prompt.md'), 'utf-8').trim();
}

// Main RAG function using Claude Code
async function ragQuery(query, systemPrompt = null) {
  const documents = loadDocuments();
  const retrievedDocs = retrieveRelevantDocs(query, documents);
  const context = formatContext(retrievedDocs);

  const finalSystemPrompt = systemPrompt || loadSystemPrompt();

  const userMessage = `
Documentation:
${context}

Question: ${query}

Please answer the question based on the documentation provided above.`;

  try {
    // Full task text sent to Claude Code on stdin
    const taskContent = `You are assisting with a RAG (Retrieval-Augmented Generation) evaluation task.

SYSTEM PROMPT:
${finalSystemPrompt}

USER QUESTION:
${userMessage}

Respond directly with your answer based on the documentation and system prompt above.`;

    // Execute via Claude Code - this will use the currently authenticated Claude instance.
    // The prompt is passed on stdin; --print (-p) runs non-interactively and
    // --output-format json includes the answer plus token usage.
    // Pinned to Sonnet: the eval suite must pass on a mid-tier model
    const runClaude = () => {
      const output = execSync('claude -p --model sonnet --output-format json', {
        input: taskContent,
        encoding: 'utf-8',
        maxBuffer: 10 * 1024 * 1024,
      });
      const result = JSON.parse(output);
      if (result.is_error) {
        throw new Error(result.result || 'Claude Code returned an error');
      }
      return result;
    };

    let parsed = runClaude();
    if (!(parsed.result || '').trim()) {
      // The CLI occasionally reports success with an empty result; retry once
      parsed = runClaude();
    }

    return {
      answer: (parsed.result || '').trim(),
      retrievedDocs: retrievedDocs.map((d) => d.name),
      usage: {
        // input_tokens only counts uncached tokens; cached prompt tokens are
        // reported separately, so fold them in for the true input size
        inputTokens: parsed.usage
          ? (parsed.usage.input_tokens || 0) +
            (parsed.usage.cache_creation_input_tokens || 0) +
            (parsed.usage.cache_read_input_tokens || 0)
          : 0,
        outputTokens: parsed.usage ? parsed.usage.output_tokens : 0,
      },
    };
  } catch (error) {
    throw new Error(`RAG Query failed: ${error.message}`);
  }
}

// Export for use in PromptFoo
module.exports = { ragQuery, loadDocuments, retrieveRelevantDocs, loadSystemPrompt };

// If run directly, provide a simple CLI
if (require.main === module) {
  const query = process.argv[2] || 'What is CloudSync?';

  ragQuery(query)
    .then((result) => {
      console.log('\n=== RAG Query Result ===\n');
      console.log('Query:', query);
      console.log('\nAnswer:', result.answer);
      console.log('\nRetrieved Documents:', result.retrievedDocs);
      console.log('\nToken Usage:', result.usage);
    })
    .catch((error) => {
      console.error('Error:', error);
      process.exit(1);
    });
}
