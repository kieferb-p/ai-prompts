#!/usr/bin/env node

const { ragQuery } = require('./rag.js');

// PromptFoo custom provider for the CloudSync RAG pipeline.
// The system prompt under evaluation lives in prompt.md (loaded by rag.js);
// the user query arrives via test case vars.
class RagProvider {
  constructor(options) {
    this.providerId = (options && options.id) || 'rag-cloudsync';
  }

  id() {
    return this.providerId;
  }

  async callApi(prompt, context) {
    const query = context && context.vars && context.vars.query;

    if (!query) {
      return {
        error: 'Missing query in test case variables',
      };
    }

    try {
      const result = await ragQuery(query);

      return {
        output: result.answer,
        tokenUsage: {
          prompt: result.usage.inputTokens,
          completion: result.usage.outputTokens,
          total: result.usage.inputTokens + result.usage.outputTokens,
        },
        metadata: {
          retrievedDocs: result.retrievedDocs,
        },
      };
    } catch (error) {
      return {
        error: error.message,
      };
    }
  }
}

module.exports = RagProvider;
