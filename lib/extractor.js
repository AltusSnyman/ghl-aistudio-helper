import { chat } from "./openrouter.js";

const EXTRACTOR_SYSTEM = `You are a business data extraction expert. The user will provide a free-text description of their business. Extract structured data from it and return ONLY valid JSON — no explanations, no markdown, no code fences.

Return this exact JSON structure (use null for any field not mentioned):

{
  "businessName": "string",
  "businessNiche": "string",
  "tagline": "string or null",
  "phone": "string or null",
  "email": "string or null",
  "address": "string or null",
  "website": "string or null",
  "googleMaps": "string or null",
  "facebook": "string or null",
  "instagram": "string or null",
  "linkedin": "string or null",
  "services": [
    { "name": "string", "description": "string", "pricing": "string or null" }
  ],
  "faq": [
    { "question": "string", "answer": "string" }
  ]
}

RULES:
1. Extract EVERY piece of information the user mentions
2. For services, create individual entries for each service mentioned. Include pricing if given.
3. For FAQ, extract any Q&A pairs mentioned. If none mentioned, return empty array.
4. Infer the businessNiche from context if not explicitly stated
5. If a tagline is not provided but you can infer a good one from the description, suggest one
6. Clean up phone numbers, emails, and URLs to proper formats
7. Return ONLY the JSON object. No other text.`;

/**
 * Extract structured business data from free-text user input.
 * @param {string} description - The user's free-text business description
 * @returns {Promise<object>} Structured business data
 */
export async function extractBusinessData(description) {
  console.log("[Extractor] Extracting business data from free text...");

  const result = await chat(EXTRACTOR_SYSTEM, description, {
    max_tokens: 4000,
    temperature: 0.1,
  });

  // Parse JSON — strip code fences if the model wraps them
  let cleaned = result.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "");
  }

  try {
    const data = JSON.parse(cleaned);
    console.log(`[Extractor] Extracted: ${data.businessName} (${data.businessNiche}), ${data.services?.length || 0} services, ${data.faq?.length || 0} FAQs`);
    return normalizeExtracted(data);
  } catch (err) {
    console.error("[Extractor] Failed to parse JSON:", err.message);
    console.error("[Extractor] Raw output:", cleaned.slice(0, 500));
    throw new Error("Failed to extract business data. Please try rephrasing your description.");
  }
}

/**
 * Normalize extracted data — fill in defaults for missing fields.
 */
function normalizeExtracted(data) {
  return {
    businessName: data.businessName || "My Business",
    businessNiche: data.businessNiche || "General Services",
    tagline: data.tagline || null,
    phone: data.phone || null,
    email: data.email || null,
    address: data.address || null,
    website: data.website || null,
    googleMaps: data.googleMaps || null,
    facebook: data.facebook || null,
    instagram: data.instagram || null,
    linkedin: data.linkedin || null,
    services: Array.isArray(data.services) && data.services.length > 0
      ? data.services.map((s) => ({
          name: s.name || "Service",
          description: s.description || s.name || "Professional service",
          pricing: s.pricing || null,
        }))
      : [{ name: "General Services", description: "Professional services", pricing: null }],
    faq: Array.isArray(data.faq) ? data.faq : [],
  };
}
