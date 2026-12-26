import { FAQ_ITEMS } from '@/data/faqData';
import { ECOSYSTEM_MODULES } from '@/data/siteContent';

export const dynamic = 'force-static';

export function GET() {
  const modulesBlock = ECOSYSTEM_MODULES.map(
    (m, i) => `${i + 1}. **${m.title}** (\`${m.repoPath}\`): ${m.summary}`,
  ).join('\n');

  const faqBlock = FAQ_ITEMS.map((item) => `### ${item.q}\n${item.a}\n`).join('\n');

  const body = `# Pulses.life — Full Technical & Product Reference

> Voice-first multilingual AI health companion and Golden-Hour emergency dispatch platform for India. Supports 22+ scheduled languages via web (Next.js + Bun), WhatsApp, and Flutter (SWASTHIC).

## Architecture Modules
${modulesBlock}

## Frequently Asked Questions
${faqBlock}

## Safety & Compliance
- General health information only; no autonomous diagnosis or prescriptions.
- Mandatory disclaimer on every triage output.
- DPDPA 2023 privacy-first, session-scoped design.
`;

  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
