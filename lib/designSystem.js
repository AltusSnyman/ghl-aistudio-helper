import { execFile } from "child_process";
import path from "path";
import { fileURLToPath } from "url";
import { chat } from "./openrouter.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCRIPT_PATH = path.resolve(
  __dirname,
  "../skills/ui-ux-pro-max/src/ui-ux-pro-max/scripts/search.py"
);

const CUSTOM_DESIGN_SYSTEM_PROMPT = `You are a UI/UX design system expert. The user wants a specific custom visual theme for their website.

Generate a complete design system in plain text matching their requested theme. You MUST return ONLY the design system in this exact format — no other text, no explanations:

DESIGN SYSTEM: [PROJECT NAME]

STYLE
  Name: [theme name]
  Keywords: [5-8 visual keywords that define this theme]
  Effects: [animations, transitions, special visual effects matching the theme]

COLORS
  Primary: [hex] — [role description]
  Secondary: [hex] — [role description]
  Accent/CTA: [hex] — [role description]
  Background: [hex] — [role description]
  Foreground/Text: [hex] — [role description]
  Muted: [hex] — [role description]
  Border: [hex] — [role description]

TYPOGRAPHY
  Heading Font: [Google Font name that fits the theme]
  Body Font: [Google Font name that fits the theme]
  Mood: [typography mood description]
  Google Fonts URL: [full URL to import both fonts]

KEY EFFECTS
  [List of 3-5 specific CSS effects, animations, or visual treatments that capture the theme]

COMPONENT STYLE NOTES
  Buttons: [describe the button style for this theme]
  Cards: [describe the card style for this theme]
  Navigation: [describe the nav style for this theme]
  Sections: [describe section backgrounds/layouts for this theme]

RULES:
1. Colors MUST authentically match the requested theme — study the source material
2. Typography must feel right for the theme — use real Google Fonts
3. Effects should be practical CSS that can actually be built
4. Every hex code must be valid
5. Think deeply about what makes the theme recognizable and translate that into UI design`;

/**
 * Generate a design system.
 * - For preset styles (Modern, Professional, etc.): uses the UI/UX Pro Max Python skill
 * - For custom styles (Harry Potter, Cyberpunk, etc.): uses the LLM to generate a themed design system
 * 
 * @param {object} params
 * @param {string} params.businessName
 * @param {string} params.businessNiche
 * @param {string} params.style - Style preference
 * @param {string} [params.customStyle] - Custom style text if style is "Custom"
 * @returns {Promise<string>} The design system output
 */
export async function generateDesignSystem({ businessName, businessNiche, style, customStyle }) {
  // For custom styles, use LLM to generate a creative theme-matched design system
  if (style === "Custom" && customStyle) {
    return generateCustomDesignSystem(businessName, businessNiche, customStyle);
  }

  // For preset styles, use the UI/UX Pro Max Python skill (database-driven)
  return generatePresetDesignSystem(businessName, businessNiche, style);
}

/**
 * Generate a design system from presets using UI/UX Pro Max Python script.
 */
function generatePresetDesignSystem(businessName, businessNiche, style) {
  return new Promise((resolve, reject) => {
    const searchQuery = `${businessNiche} ${style.toLowerCase()}`;
    console.log(`[DesignSystem] Using UI/UX Pro Max skill for query: "${searchQuery}"`);

    execFile(
      "python3",
      [SCRIPT_PATH, searchQuery, "--design-system", "-p", businessName, "-f", "markdown"],
      { maxBuffer: 1024 * 1024 },
      (error, stdout, stderr) => {
        if (error) {
          console.error("[DesignSystem] Python script error:", stderr);
          reject(new Error(`Design system generation failed: ${error.message}`));
          return;
        }
        console.log(`[DesignSystem] Python script completed. Output: ${stdout ? stdout.length : 0} chars`);
        resolve(stdout.trim());
      }
    );
  });
}

/**
 * Generate a custom-themed design system using the LLM.
 * Used when the user picks "Custom" style and provides creative direction
 * (e.g. "Harry Potter", "Cyberpunk neon", "Japanese zen").
 */
async function generateCustomDesignSystem(businessName, businessNiche, customStyle) {
  console.log(`[DesignSystem] Generating CUSTOM design system via LLM: "${customStyle}" for ${businessNiche}`);

  const userPrompt = `Generate a design system for "${businessName}" (a ${businessNiche} business).

The client explicitly requested this custom visual theme: "${customStyle}"

The design system MUST look and feel like "${customStyle}" — the colors, typography, effects, and component styles should all authentically reflect this theme. Research what makes "${customStyle}" visually distinctive and translate that into modern web UI design tokens.

Output the design system in plain text. No markdown formatting.`;

  const result = await chat(CUSTOM_DESIGN_SYSTEM_PROMPT, userPrompt, {
    max_tokens: 3000,
    temperature: 0.4,
  });

  console.log(`[DesignSystem] Custom design system generated. Output: ${result.length} chars`);
  return result;
}
