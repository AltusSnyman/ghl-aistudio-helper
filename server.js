import express from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

dotenv.config();

import { extractBusinessData } from "./lib/extractor.js";
import { generateDesignSystem } from "./lib/designSystem.js";
import { generateAllPagesCopy } from "./lib/copywriter.js";
import { assemblePrompt, MAX_CHARS } from "./lib/promptAssembler.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

// Routes
app.get("/", (req, res) => {
  res.render("index");
});

/**
 * POST /api/generate
 * Accepts free-text business description + style + embeds.
 * Returns SSE stream with progress updates.
 */
app.post("/api/generate", async (req, res) => {
  // Set up SSE headers
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const sendEvent = (type, data) => {
    res.write(`data: ${JSON.stringify({ type, ...data })}\n\n`);
  };

  try {
    const { businessDescription, style, customStyle, contactFormEmbed, calendarEmbed, chatWidgetEmbed } = req.body;

    // Validate
    if (!businessDescription || !businessDescription.trim()) {
      sendEvent("error", { message: "Please describe your business before generating." });
      res.end();
      return;
    }

    if (!style) {
      sendEvent("error", { message: "Please select a style." });
      res.end();
      return;
    }

    const effectiveStyle = style === "Custom" ? (customStyle || "Modern") : style;

    // ─── STEP 1: Extract Business Data ────────────────────────────────
    console.log(`[Generate API] Received description (${businessDescription.length} chars). Extracting...`);
    sendEvent("progress", { step: 1, total: 8, message: "Analyzing your business description..." });

    let extractedData;
    try {
      extractedData = await extractBusinessData(businessDescription);
    } catch (err) {
      console.error("Extraction error:", err);
      sendEvent("error", { message: err.message || "Failed to understand your business description. Please try adding more details." });
      res.end();
      return;
    }

    sendEvent("progress", { step: 1, total: 8, message: `Extracted: ${extractedData.businessName} ✓`, done: true });

    // Build formData object that downstream modules expect
    const formData = {
      ...extractedData,
      style: effectiveStyle,
      contactFormEmbed: contactFormEmbed || "",
      calendarEmbed: calendarEmbed || "",
      chatWidgetEmbed: chatWidgetEmbed || "",
    };

    // ─── STEP 2: Design System ────────────────────────────────────────
    console.log(`[Generate API] Generating design system for ${formData.businessName}...`);
    sendEvent("progress", { step: 2, total: 8, message: "Generating design system..." });

    let designSystem;
    try {
      designSystem = await generateDesignSystem({
        businessName: formData.businessName,
        businessNiche: formData.businessNiche,
        style: style,
        customStyle: customStyle || null,
      });
    } catch (err) {
      console.error("Design system error:", err);
      designSystem = buildFallbackDesignSystem(formData);
    }

    sendEvent("progress", { step: 2, total: 8, message: "Design system generated ✓", done: true });

    // ─── STEP 3-7: Copywriting (5 pages) ──────────────────────────────
    console.log("[Generate API] Design System complete. Next: Copywriting for 5 pages...");
    const pagesCopy = await generateAllPagesCopy(formData, (key, title) => {
      const stepNum = ["home", "services", "about", "contact", "booking"].indexOf(key) + 3;
      sendEvent("progress", { step: stepNum, total: 8, message: `Writing copy: ${title}...` });
      console.log(`[Generate API] Generating copy for page: ${title}...`);
    });

    console.log("[Generate API] Copywriting complete. Next: Assemble Final Prompt...");
    pagesCopy.forEach((p, i) => {
      sendEvent("progress", { step: i + 3, total: 8, message: `${p.title} copy generated ✓`, done: true });
    });

    // ─── STEP 8: Assemble Final Prompt ────────────────────────────────
    console.log("[Generate API] Assembling Final Prompt...");
    sendEvent("progress", { step: 8, total: 8, message: "Assembling final GHL prompt..." });

    const finalPrompt = await assemblePrompt({ designSystem, pagesCopy, formData });

    sendEvent("progress", { step: 8, total: 8, message: "Final prompt assembled ✓", done: true });

    // Save to output directory
    const outputDir = path.join(__dirname, "output");
    if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir);
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const filename = `prompt-${formData.businessName.replace(/\s+/g, "-").toLowerCase()}-${timestamp}.txt`;
    fs.writeFileSync(path.join(outputDir, filename), finalPrompt);

    // Send the final result
    sendEvent("complete", {
      prompt: finalPrompt,
      charCount: finalPrompt.length,
      maxChars: MAX_CHARS,
      savedAs: filename,
    });
  } catch (err) {
    console.error("Generation error:", err);
    sendEvent("error", { message: err.message || "An unexpected error occurred" });
  } finally {
    res.end();
  }
});

/**
 * Fallback design system if the Python script fails.
 */
function buildFallbackDesignSystem(formData) {
  const stylePresets = {
    Modern: { primary: "#2563EB", secondary: "#3B82F6", accent: "#F97316", bg: "#FFFFFF", text: "#1E293B", fonts: "Inter / Inter" },
    Professional: { primary: "#1E40AF", secondary: "#60A5FA", accent: "#F59E0B", bg: "#F8FAFC", text: "#0F172A", fonts: "Raleway / Open Sans" },
    Luxury: { primary: "#B8860B", secondary: "#D4AF37", accent: "#C9A84C", bg: "#FFFDF7", text: "#2D2D2D", fonts: "Playfair Display / Lato" },
    Dark: { primary: "#6366F1", secondary: "#818CF8", accent: "#F97316", bg: "#0F172A", text: "#F1F5F9", fonts: "Space Grotesk / Inter" },
    Light: { primary: "#059669", secondary: "#34D399", accent: "#F59E0B", bg: "#FFFFFF", text: "#1F2937", fonts: "Outfit / Inter" },
  };

  const preset = stylePresets[formData.style] || stylePresets.Modern;

  return `Design System: ${formData.businessName}
Style: ${formData.style}
Colors
  Primary: ${preset.primary}
  Secondary: ${preset.secondary}
  Accent/CTA: ${preset.accent}
  Background: ${preset.bg}
  Text: ${preset.text}
Typography: ${preset.fonts}
Key Effects: Smooth transitions (200-300ms), subtle hover states, scroll animations`;
}

app.listen(PORT, () => {
  console.log(`\n  🚀 GHL Prompt Builder running at http://localhost:${PORT}\n`);
});
