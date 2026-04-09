const OLLAMA_API_URL = process.env.OLLAMA_API_URL;
if (!OLLAMA_API_URL) throw new Error('OLLAMA_API_URL env variable is required (e.g. http://ollama:11434)');
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'mistral';

/**
 * Call Ollama's /api/generate endpoint with a prompt.
 * Uses native fetch (available in Node 18+ / Next.js server environment).
 *
 * @param {string} prompt - The full prompt to send to Ollama.
 * @returns {Promise<string>} - The generated text response.
 */
export async function callOllama(prompt) {
    try {
        const response = await fetch(`${OLLAMA_API_URL}/api/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: OLLAMA_MODEL,
                prompt,
                stream: false,
            }),
            signal: AbortSignal.timeout(120000), // 2 minute timeout
        });

        if (!response.ok) {
            throw new Error(`Ollama returned status ${response.status}`);
        }

        const data = await response.json();

        if (!data || !data.response) {
            throw new Error('Empty response from Ollama');
        }

        return data.response.trim();
    } catch (error) {
        if (error.cause?.code === 'ECONNREFUSED' || error.message?.includes('ECONNREFUSED')) {
            throw new Error(
                `Cannot connect to Ollama at ${OLLAMA_API_URL}. Ensure Ollama is running.`
            );
        }
        throw new Error(`Ollama API error: ${error.message}`);
    }
}
