const axios = require('axios');

const OLLAMA_API_URL = process.env.OLLAMA_API_URL;
if (!OLLAMA_API_URL) throw new Error('OLLAMA_API_URL env variable is required (e.g. http://ollama:11434)');
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'mistral';

/**
 * Call Ollama's /api/generate endpoint with a prompt.
 * Handles the streamed NDJSON response by concatenating all response fragments.
 *
 * @param {string} prompt - The full prompt to send to Ollama.
 * @returns {Promise<string>} - The generated text response.
 */
async function callOllama(prompt) {
  try {
    const response = await axios.post(
      `${OLLAMA_API_URL}/api/generate`,
      {
        model: OLLAMA_MODEL,
        prompt,
        stream: false,
      },
      {
        timeout: 120000, // 2 minute timeout for large prompts
        headers: { 'Content-Type': 'application/json' },
      }
    );

    if (!response.data || !response.data.response) {
      throw new Error('Empty response from Ollama');
    }

    return response.data.response.trim();
  } catch (error) {
    if (error.code === 'ECONNREFUSED') {
      throw new Error(
        `Cannot connect to Ollama at ${OLLAMA_API_URL}. Ensure Ollama is running.`
      );
    }
    throw new Error(`Ollama API error: ${error.message}`);
  }
}

module.exports = { callOllama };
