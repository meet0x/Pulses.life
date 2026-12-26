export const dynamic = 'force-static';

const BODY = `# Pulses.life

> Voice-first multilingual AI health companion and Golden-Hour emergency dispatch platform for India. Built with Next.js App Router and Bun.

## Key Pages
- [Homepage & Live Demos](https://pulses.life/): Interactive 3D voice pipeline, live Pune hospital dispatch cockpit, WhatsApp simulator, ward surveillance map, architecture atlas, and FAQ.
- [Source Repository](https://github.com/meet0x/Pulses.life): Full multi-module codebase (backend, frontend, nextmodule, SWASTHIC, whatsapp bot, web).
- [GitHub Organization](https://github.com/Pulses-life): Official Pulses.life organization.

## Emergency Numbers (India)
- 108 — National Ambulance (Free, 24x7)
- 104 — Health Helpline (Free, multilingual)
- 112 — National Emergency Number

## Full Reference
- [llms-full.txt](https://pulses.life/llms-full.txt)
`;

export function GET() {
  return new Response(BODY, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
