import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { chat } from "./openrouter.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SKILL_PATH = path.resolve(
  __dirname,
  "../skills/marketingskills/skills/copywriting/SKILL.md"
);

// Load the copywriting skill instructions once at startup
const COPYWRITING_SKILL = fs.readFileSync(SKILL_PATH, "utf-8");

/**
 * Page definitions — each page has a key, title, and generator for the user prompt.
 */
const PAGE_DEFS = [
  {
    key: "home",
    title: "Home (Main Page)",
    buildPrompt: (data) => `
Write compelling marketing copy for the HOME PAGE of "${data.businessName}" — a ${data.businessNiche} business.

BUSINESS DETAILS:
- Name: ${data.businessName}
- Niche: ${data.businessNiche}
- Tagline: ${data.tagline || "None provided"}
- Services: ${data.services.map((s) => `${s.name}: ${s.description}${s.pricing ? ` (${s.pricing})` : ""}`).join("; ")}

PAGE REQUIREMENTS:
This is the main landing page. It must include:
1. Hero section — powerful headline, subheadline, primary CTA button linking to /booking
2. Services overview — brief highlight of each service (3-column grid style), linking to /services
3. Social proof / trust section — trust indicators, why choose this business
4. About teaser — short brand story snippet linking to /about
5. Final CTA section — repeat the main conversion action (book/contact)

STYLE: ${data.style}

Write copy for EVERY section listed above. Be specific to the ${data.businessNiche} industry.
Use the customer's language. Be benefit-focused and conversion-oriented.
Output each section clearly labeled. No placeholder text — write real, usable copy.
Keep it concise and token-friendly. No extra commentary. Output plain text only — no markdown formatting.`,
  },
  {
    key: "services",
    title: "Services Page",
    buildPrompt: (data) => `
Write compelling marketing copy for the SERVICES PAGE of "${data.businessName}" — a ${data.businessNiche} business.

SERVICES TO COVER:
${data.services.map((s, i) => `${i + 1}. ${s.name}: ${s.description}${s.pricing ? ` — Pricing: ${s.pricing}` : ""}`).join("\n")}

PAGE REQUIREMENTS:
1. Page headline + intro paragraph
2. Individual service sections — each with:
   - Service name as heading
   - 2-3 paragraphs describing the service, benefits, outcomes
   - Pricing info if available
   - A CTA for each service (e.g., "Book a consultation", "Get a free quote")
3. Final CTA section — encourage visitors to take action

STYLE: ${data.style}

Write real, specific, benefit-driven copy for a ${data.businessNiche} business.
No placeholder text. Label each section clearly. Keep it concise. Output plain text only — no markdown formatting.`,
  },
  {
    key: "about",
    title: "About Page",
    buildPrompt: (data) => `
Write compelling marketing copy for the ABOUT PAGE of "${data.businessName}" — a ${data.businessNiche} business.

BUSINESS DETAILS:
- Name: ${data.businessName}
- Niche: ${data.businessNiche}
- Tagline: ${data.tagline || "None provided"}

PAGE REQUIREMENTS:
1. Hero section — page headline about the brand story
2. Our Story — origin story, mission, why this business exists
3. Values / What Sets Us Apart — 3-4 core values
4. Team section placeholder copy (generic but professional)
5. CTA — encourage visitors to get in touch or book

STYLE: ${data.style}

Write real, authentic copy. No generic fluff. Make it specific to a ${data.businessNiche} business.
Label each section clearly. Keep it concise. Output plain text only — no markdown formatting.`,
  },
  {
    key: "contact",
    title: "Contact Page",
    buildPrompt: (data) => `
Write compelling marketing copy for the CONTACT PAGE of "${data.businessName}" — a ${data.businessNiche} business.

CONTACT DETAILS:
- Phone: ${data.phone || "N/A"}
- Email: ${data.email || "N/A"}
- Address: ${data.address || "N/A"}
- Website: ${data.website || "N/A"}

PAGE REQUIREMENTS:
1. Page headline — welcoming, action-oriented
2. Intro paragraph — encourage visitors to reach out
3. Contact details section — display the business contact information
4. Contact form section — intro text above an embedded contact form
5. Map section — if address exists, text around the map embed
6. Final CTA

NOTE: The actual contact form will be embedded via code. Write the surrounding copy only.

STYLE: ${data.style}

Write specific, warm, conversion-focused copy. Label each section clearly. Keep it concise. Output plain text only — no markdown formatting.`,
  },
  {
    key: "booking",
    title: "Booking Page",
    buildPrompt: (data) => `
Write compelling marketing copy for the BOOKING PAGE of "${data.businessName}" — a ${data.businessNiche} business.

PAGE REQUIREMENTS:
1. Page headline — urgency + benefit driven ("Book Your Appointment", "Schedule Your Free Consultation")
2. Intro paragraph — explain what happens when they book, set expectations
3. Calendar section — intro text above an embedded booking calendar
4. What to expect — 3-4 steps of what happens after booking
5. Trust elements — brief reassurances (free consultation, no obligation, etc.)
6. Final CTA
${data.faq && data.faq.length > 0 ? `
7. FAQ Section — Include these questions and answers:
${data.faq.map((f, i) => `   Q${i + 1}: ${f.question}\n   A${i + 1}: ${f.answer}`).join("\n")}
` : ""}

NOTE: The actual calendar will be embedded via code. Write the surrounding copy only.

STYLE: ${data.style}

Write specific, conversion-focused copy for a ${data.businessNiche} business.
Label each section clearly. Keep it concise. Output plain text only — no markdown formatting.`,
  },
];

/**
 * Generate copy for a single page.
 */
export async function generatePageCopy(pageKey, data) {
  const pageDef = PAGE_DEFS.find((p) => p.key === pageKey);
  if (!pageDef) throw new Error(`Unknown page: ${pageKey}`);

  const userPrompt = pageDef.buildPrompt(data);
  const copy = await chat(COPYWRITING_SKILL, userPrompt, { max_tokens: 4000 });

  return { key: pageDef.key, title: pageDef.title, copy };
}

/**
 * Generate copy for all 5 pages in parallel.
 */
export async function generateAllPagesCopy(data, onProgress) {
  const promises = PAGE_DEFS.map(async (pageDef) => {
    if (onProgress) onProgress(pageDef.key, pageDef.title);
    return await generatePageCopy(pageDef.key, data);
  });

  return Promise.all(promises);
}

export { PAGE_DEFS };
