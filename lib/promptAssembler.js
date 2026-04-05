const MAX_CHARS = 50000;

/**
 * Assemble the final GHL prompt from all collected data — pure JS, plain text output.
 * @param {object} params
 * @param {string} params.designSystem - Markdown design system output
 * @param {Array} params.pagesCopy - Array of {key, title, copy}
 * @param {object} params.formData - Original form data with embeds
 * @returns {Promise<string>} The final assembled prompt
 */
export async function assemblePrompt({ designSystem, pagesCopy, formData }) {
  console.log("[PromptAssembler] Assembling prompt (plain text, no LLM call)...");

  const {
    businessName,
    businessNiche,
    tagline,
    phone,
    email,
    address,
    website,
    googleMaps,
    facebook,
    instagram,
    linkedin,
    services,
    faq,
    style,
    contactFormEmbed,
    calendarEmbed,
    chatWidgetEmbed,
  } = formData;

  // Build services list
  const servicesText = (services || [])
    .map((s) => `  - ${s.name}: ${s.description}${s.pricing ? ` (${s.pricing})` : ""}`)
    .join("\n");

  // Social links
  const socialLinks = [
    facebook && `  Facebook: ${facebook}`,
    instagram && `  Instagram: ${instagram}`,
    linkedin && `  LinkedIn: ${linkedin}`,
  ]
    .filter(Boolean)
    .join("\n");

  // Strip markdown from design system output
  const cleanDesignSystem = stripMarkdown(designSystem);

  // Find page copy by key and strip markdown
  const getCopy = (key) => {
    const page = pagesCopy.find((p) => p.key === key);
    return page ? stripMarkdown(page.copy) : "";
  };

  // Contact block reused in footer and contact page
  const contactBlock = [
    phone && `  Phone: ${phone}`,
    email && `  Email: ${email}`,
    address && `  Address: ${address}`,
    website && `  Website: ${website}`,
  ]
    .filter(Boolean)
    .join("\n");

  // ─── Build the prompt sections ────────────────────────────────────
  const sections = [];

  // 1. HEADER
  sections.push(`BUILD A COMPLETE 5-PAGE WEBSITE

Business: ${businessName}
Niche: ${businessNiche}
Tagline: ${tagline || "N/A"}
Style: ${style}

Build a modern, responsive, conversion-optimized 5-page website using the design system, copy, and embed codes below. Every page must include the global navigation and footer. Use semantic HTML, smooth animations, and mobile-first responsive design.`);

  // 2. DESIGN SYSTEM
  sections.push(`========================================
DESIGN SYSTEM
========================================

${cleanDesignSystem}`);

  // 3. GLOBAL ELEMENTS
  sections.push(`========================================
GLOBAL ELEMENTS (apply to ALL pages)
========================================

NAVIGATION BAR
  Logo/brand: ${businessName} (top-left)
  Menu links (top-right): Home | Services | About | Contact | Booking
  Sticky header on scroll
  Mobile: hamburger menu with slide-in drawer
  Active page highlight

FOOTER (all pages)
  4-column grid on desktop, stacked on mobile

  Column 1: ${businessName} + tagline
  Column 2: Quick Links — Home, Services, About, Contact, Booking
  Column 3: Contact Info
${contactBlock || "  N/A"}
  Column 4: Social Media
${socialLinks || "  N/A"}
  Bottom bar: Copyright ${new Date().getFullYear()} ${businessName}. All rights reserved.
${googleMaps ? `  Map link: ${googleMaps}` : ""}

CHAT WIDGET (embed on EVERY page, bottom-right corner)
${chatWidgetEmbed || "No chat widget provided"}`);

  // 4. HOME PAGE
  sections.push(`========================================
PAGE 1: HOME (route: /)
========================================

WIREFRAME

  Hero Section — full-width, gradient or image background, centered
    Headline (h1), subheadline, primary CTA button linking to /booking

  Services Overview — contained section, 3-column card grid
    Each card: icon or image, service name, short description, Learn More link to /services

  Trust / Social Proof — full-width alternate background
    Trust indicators, stats, why-choose-us points

  About Teaser — 2-column layout (image + text)
    Brief brand story, Read More link to /about

  Final CTA — full-width banner with headline and CTA button to /booking

COPY

${getCopy("home")}`);

  // 5. SERVICES PAGE
  sections.push(`========================================
PAGE 2: SERVICES (route: /services)
========================================

WIREFRAME

  Page Header — full-width branded background
    Page title (h1) and intro paragraph

  Service Sections — alternating layout (image-left/text-right, then swap)
    Each service: heading, 2-3 paragraphs, CTA button

  Final CTA — full-width banner with CTA button to /booking

SERVICES OFFERED
${servicesText}

COPY

${getCopy("services")}`);

  // 6. ABOUT PAGE
  sections.push(`========================================
PAGE 3: ABOUT (route: /about)
========================================

WIREFRAME

  Page Header — full-width branded background
    Page title (h1): brand story headline

  Our Story — 2-column (image + text), contained
    Origin story, mission, why this business exists

  Values — 3 or 4 column card grid
    Each value: icon, title, description

  Team Section — grid of team member cards
    Photo placeholder, name, role

  CTA — full-width banner linking to /contact or /booking

COPY

${getCopy("about")}`);

  // 7. CONTACT PAGE
  sections.push(`========================================
PAGE 4: CONTACT (route: /contact)
========================================

WIREFRAME

  Page Header — full-width branded background
    Page title (h1), welcoming intro text

  Contact Details — 2-column layout
    Left column: contact information
${contactBlock || "    N/A"}
    Right column: embedded contact form (see embed below)

  Contact Form Embed:
${contactFormEmbed || "No contact form embed provided"}
${address ? `\n  Map Section — full-width embedded Google Map for: ${address}` : ""}

  Final CTA — banner section

COPY

${getCopy("contact")}`);

  // 8. BOOKING PAGE
  sections.push(`========================================
PAGE 5: BOOKING (route: /booking)
========================================

WIREFRAME

  Page Header — full-width branded background
    Headline (h1): urgency and benefit driven
    Intro paragraph: what happens when they book

  Calendar Section — centered, contained
    Intro text above embedded calendar

  Calendar Embed:
${calendarEmbed || "No calendar embed provided"}

  What to Expect — 3-4 step horizontal process (icon + text)
    Step-by-step of what happens after booking

  Trust Elements — icon row with reassurances
    Free consultation, no obligation, etc.

  Final CTA — banner section

COPY

${getCopy("booking")}`);

  // 9. RESPONSIVE & TECHNICAL
  sections.push(`========================================
RESPONSIVE BREAKPOINTS
========================================

  Desktop: 1200px+ — full multi-column layouts
  Tablet: 768px to 1199px — 2-column where applicable, adjust spacing
  Mobile: under 768px — single column, stacked, hamburger nav, larger touch targets

========================================
ANIMATION AND EFFECTS
========================================

  Smooth scroll-triggered fade-in on sections
  Hover: buttons scale + shadow, cards lift + shadow
  Sticky header with subtle background on scroll
  All transitions: 200-300ms ease

========================================
TECHNICAL REQUIREMENTS
========================================

  Semantic HTML5
  Accessible: ARIA labels, alt text, keyboard nav
  Fast: optimized images, lazy loading
  SEO: proper heading hierarchy, meta descriptions per page`);

  // 10. FAQ (if available)
  if (faq && faq.length > 0) {
    const faqText = faq.map((f, i) => `  Q: ${f.question}\n  A: ${f.answer}`).join("\n\n");
    sections.push(`========================================
FAQ SECTION (add to Home or Booking page)
========================================

${faqText}`);
  }

  // ─── Join and trim ────────────────────────────────────────────────
  let prompt = sections.join("\n\n");

  if (prompt.length > MAX_CHARS) {
    console.warn(
      `[PromptAssembler] Prompt is ${prompt.length} chars (${prompt.length - MAX_CHARS} over). Trimming...`
    );
    prompt = prompt.slice(0, MAX_CHARS);
  }

  console.log(`[PromptAssembler] Final prompt: ${prompt.length} / ${MAX_CHARS} chars`);
  return prompt;
}

/**
 * Strip markdown formatting from text to produce clean plain text.
 * Removes: headings (#), bold/italic (**,__,*,_), links, images, hr, code fences, etc.
 */
function stripMarkdown(text) {
  if (!text) return "";
  return text
    // Remove code fences but keep content
    .replace(/```[\s\S]*?```/g, (match) => match.replace(/```\w*/g, "").trim())
    // Remove heading markers
    .replace(/^#{1,6}\s+/gm, "")
    // Remove bold/italic markers
    .replace(/\*\*\*(.*?)\*\*\*/g, "$1")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/__(.*?)__/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/_(.*?)_/g, "$1")
    // Remove markdown links, keep text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    // Remove images
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
    // Remove horizontal rules
    .replace(/^[-*_]{3,}\s*$/gm, "")
    // Remove blockquote markers
    .replace(/^>\s?/gm, "")
    // Remove inline code backticks
    .replace(/`([^`]+)`/g, "$1")
    // Collapse multiple blank lines
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export { MAX_CHARS };
