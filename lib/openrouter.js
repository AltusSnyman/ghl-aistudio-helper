import OpenAI from "openai";
import dotenv from "dotenv";

dotenv.config();

const client = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY || "DUMMY_KEY_CONFIGURE_IN_ENV",
  defaultHeaders: {
    "X-OpenRouter-Title": "GHL Prompt Builder",
  },
});

const MODEL = "anthropic/claude-opus-4.6";

/**
 * Send a chat completion request to OpenRouter.
 * @param {string} systemPrompt
 * @param {string} userPrompt
 * @param {object} [opts] - Optional overrides (model, max_tokens, temperature)
 * @returns {Promise<string>} The assistant message content
 */
export async function chat(systemPrompt, userPrompt, opts = {}) {
  console.log(`\n[OpenRouter] Sending request to model: ${opts.model || MODEL}...`);
  try {
    const response = await client.chat.completions.create({
      model: opts.model || MODEL,
      max_tokens: opts.max_tokens || 16000,
      temperature: opts.temperature ?? 0.7,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    });
    console.log(`[OpenRouter] Request completed successfully.`);
    return response.choices[0].message.content;
  } catch (err) {
    console.error(`[OpenRouter] Error generating chat completion:`, err);
    throw err;
  }
}

export { client, MODEL };
