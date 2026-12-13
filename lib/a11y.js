// Pure HTML accessibility heuristics used by scripts/a11y-check.mjs.
// These catch common regressions without a browser; they are not a substitute
// for a full axe/manual audit.

function stripTags(html) {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

export function auditHtml(html) {
  const issues = [];

  if (!/<html[^>]+lang=["'][^"']+["']/i.test(html)) {
    issues.push('missing <html lang>');
  }

  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (!title || !title[1].trim()) issues.push('missing or empty <title>');

  const h1Count = (html.match(/<h1\b/gi) || []).length;
  if (h1Count !== 1) issues.push(`expected exactly one <h1>, found ${h1Count}`);

  if (!/<meta[^>]+name=["']description["'][^>]+content=["'][^"']+/i.test(html)) {
    issues.push('missing meta description');
  }

  if (/href=["']#["']/i.test(html)) issues.push('contains href="#"');

  if (/user-scalable\s*=\s*no|maximum-scale\s*=\s*1(?![0-9])/i.test(html)) {
    issues.push('viewport blocks zoom');
  }

  const images = html.match(/<img\b[^>]*>/gi) || [];
  const missingAlt = images.filter((tag) => !/\balt\s*=/i.test(tag));
  if (missingAlt.length > 0) issues.push(`${missingAlt.length} <img> without alt`);

  const links = [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)];
  const unnamedLinks = links.filter(([, attributes, inner]) => {
    if (/aria-label|aria-labelledby|\btitle=/i.test(attributes)) return false;
    if (/<img\b[^>]*\balt=["'][^"']+["']/i.test(inner)) return false;
    if (/<svg[\s\S]*?<title>[^<]+<\/title>/i.test(inner)) return false;
    return stripTags(inner).length === 0;
  });
  if (unnamedLinks.length > 0) issues.push(`${unnamedLinks.length} link(s) without accessible text`);

  const buttons = [...html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi)];
  const unnamedButtons = buttons.filter(([, attributes, inner]) => {
    if (/aria-label|aria-labelledby|\btitle=/i.test(attributes)) return false;
    return stripTags(inner).length === 0;
  });
  if (unnamedButtons.length > 0) {
    issues.push(`${unnamedButtons.length} button(s) without accessible text`);
  }

  return issues;
}
