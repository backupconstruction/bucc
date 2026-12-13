/**
 * Formats article body content for display.
 *
 * Content may be stored either as HTML (rich editor / seed data) or as plain
 * text (pasted into the body textarea, with blank lines between paragraphs).
 * HTML content is returned unchanged. Plain-text content is converted to
 * semantic HTML — paragraphs, question/section H2 headings, FAQ H3 headings,
 * lists, and highlighted Conclusion / "Why choose" sections — so it renders
 * with proper structure for both readers and search engines.
 *
 * This is a read-time transformation only; it never changes stored data.
 */

import { sanitizeHtml } from "@/lib/sanitize";

const HTML_BLOCK_RE = /<(p|h[1-6]|ul|ol|li|blockquote|br|div|table|section)\b/i;
const QUESTION_RE = /[?؟]\s*$/;
const COLON_RE = /[:：]\s*$/;

function escapeText(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** Section titles rendered as H2. `highlight` marks Conclusion / Why-choose. */
function sectionTitle(line: string): { highlight: boolean } | null {
  const t = line.trim();
  const highlight = [
    /^Conclusion$/i,
    /^Why choose Back Up Construction[?.]?$/i,
    /^الخلاصة$/,
    /^لماذا تختار باك اب للمقاولات[؟?]?$/,
  ];
  const plain = [
    /^Frequently asked questions$/i,
    /^Contact Back Up Construction$/i,
    /^الأسئلة الشائعة$/,
    /^تواصل مع باك اب للمقاولات$/,
  ];
  if (highlight.some((re) => re.test(t))) return { highlight: true };
  if (plain.some((re) => re.test(t))) return { highlight: false };
  return null;
}

function isKeywordsLine(line: string): boolean {
  const t = line.trim();
  return /^Key words\s*:/i.test(t) || /^الكلمات المفتاحية\s*[:：]/.test(t);
}

function startsWithBrand(line: string): boolean {
  const t = line.trim();
  return /^(Back Up Construction|BUCC)\b/i.test(t) || /^باك اب/.test(t);
}

function isStandaloneQuestion(block: string): boolean {
  const lines = block.split("\n").filter((l) => l.trim());
  if (lines.length !== 1) return false;
  const t = lines[0].trim();
  // A heading is a short question. A long paragraph that merely ends with a
  // rhetorical question mark is not a heading.
  return QUESTION_RE.test(t) && t.length <= 100;
}

/** A single-line block that could belong to a bullet list. */
function isItemCandidate(block: string): boolean {
  const lines = block.split("\n").filter((l) => l.trim());
  if (lines.length !== 1) return false;
  const t = lines[0].trim();
  if (sectionTitle(t)) return false;
  if (isKeywordsLine(t)) return false;
  if (QUESTION_RE.test(t)) return false;
  if (startsWithBrand(t)) return false;
  return true;
}

/** "Lead term — description" bullet with a short lead before the dash. */
function hasLeadDash(block: string): boolean {
  const t = block.trim();
  const m = t.match(/^([^\n]{1,60}?)\s[—–]\s/);
  if (!m) return false;
  if (/[.؟?]\s/.test(m[1])) return false; // a full clause, not a lead term
  return m[1].trim().split(/\s+/).length <= 8;
}

function listItems(blocks: string[]): string {
  const items = blocks
    .map((b) => `<li>${escapeText(b.trim())}</li>`)
    .join("");
  return `<ul>${items}</ul>`;
}

export function formatArticleContent(content: string): string {
  if (!content) return "";
  // Already HTML (rich editor or seed data): sanitize at render time as
  // defence-in-depth, on top of the sanitisation applied when it was saved.
  if (HTML_BLOCK_RE.test(content)) return sanitizeHtml(content);

  const blocks = content
    .replace(/\r\n/g, "\n")
    .split(/\n[ \t]*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  const out: string[] = [];
  let highlightOpen = false;
  const closeHighlight = () => {
    if (highlightOpen) {
      out.push("</div>");
      highlightOpen = false;
    }
  };

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
    const first = lines[0];

    // 1. Named section titles (Conclusion / Why choose / Contact / FAQ).
    const st = lines.length === 1 ? sectionTitle(first) : null;
    if (st) {
      closeHighlight();
      if (st.highlight) {
        out.push(`<div class="article-highlight">`);
        highlightOpen = true;
      }
      out.push(`<h2>${escapeText(first)}</h2>`);
      continue;
    }

    // 2. "Key words" line.
    if (lines.length === 1 && isKeywordsLine(first)) {
      out.push(`<p class="article-keywords">${escapeText(first)}</p>`);
      continue;
    }

    // 3. FAQ: a multi-line block whose first line is a question.
    if (lines.length > 1 && QUESTION_RE.test(first)) {
      out.push(`<h3>${escapeText(first)}</h3>`);
      out.push(`<p>${lines.slice(1).map(escapeText).join("<br />")}</p>`);
      continue;
    }

    // 3b. A line that ends with a colon introduces a list; keep it as its own
    //     lead-in paragraph so it is not swallowed into the list that follows.
    if (lines.length === 1 && COLON_RE.test(first) && !sectionTitle(first)) {
      out.push(`<p>${escapeText(first)}</p>`);
      continue;
    }

    // 4. Standalone question(s). One isolated question is a subheading (H2).
    //    A run of two or more means a heading followed by a list of questions.
    if (isStandaloneQuestion(block)) {
      let j = i;
      while (j < blocks.length && isStandaloneQuestion(blocks[j])) j++;
      const run = blocks.slice(i, j);
      closeHighlight();
      out.push(`<h2>${escapeText(run[0].trim())}</h2>`);
      if (run.length > 1) out.push(listItems(run.slice(1)));
      i = j - 1;
      continue;
    }

    // 5. Bullet list: a maximal run of single-line item candidates, when it
    //    looks like a list (dash-led bullets, a preceding "...:" line, or a
    //    run of three or more short items).
    if (isItemCandidate(block)) {
      let j = i;
      while (j < blocks.length && isItemCandidate(blocks[j])) j++;
      const run = blocks.slice(i, j);
      const prev = i > 0 ? blocks[i - 1].trim() : "";
      const colonBefore = COLON_RE.test(prev);
      const dashCount = run.filter(hasLeadDash).length;
      const isList =
        (run.length >= 2 && dashCount >= Math.ceil(run.length / 2)) ||
        (colonBefore && run.length >= 2) ||
        (run.length >= 3 && run.every((b) => b.length <= 160));
      if (isList) {
        out.push(listItems(run));
        i = j - 1;
        continue;
      }
    }

    // 6. Default: a paragraph (internal single newlines become <br>).
    out.push(`<p>${lines.map(escapeText).join("<br />")}</p>`);
  }

  closeHighlight();
  return out.join("\n");
}
