/**
 * Receives the website forms and sends them to the team through Resend.
 * Runs as a free Cloudflare Worker, because the Resend key must never be in the website's own code.
 * Set-up steps: docs/HOWTO.md, "Connect the forms". The key is a secret named RESEND_API_KEY.
 */
const TO = 'contact@quicklearninsports.com';
const FROM = 'QuickLearnInSports website <website@quicklearninsports.com>'; // the domain must be verified in Resend
const SITES = ['https://krishanu8219.github.io', 'https://quicklearninsports.com', 'https://www.quicklearninsports.com'];
const FIELDS = { name: 80, email: 200, phone: 40, service: 80, help: 40, message: 5000, page: 200 };

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const headers = { 'Access-Control-Allow-Origin': SITES.includes(origin) ? origin : SITES[0], Vary: 'Origin' };
    const say = (status, text) => new Response(text, { status, headers });
    if (request.method !== 'POST') return say(405, 'POST only');
    if (!SITES.includes(origin)) return say(403, 'Not from the website');

    let form;
    try { form = await request.formData(); } catch { return say(400, 'Not a form'); }
    if (form.get('website')) return say(200, 'ok'); // spam trap: people never see this field

    const p = {};
    for (const [k, max] of Object.entries(FIELDS)) p[k] = String(form.get(k) || '').trim().slice(0, max);
    if (!p.name || !/^[^@\s<>",;]+@[^@\s<>",;]+\.[^@\s<>",;]+$/.test(p.email)) return say(400, 'Name and email are needed');

    const about = p.service || (form.get('form') === 'support' ? 'Support an athlete' : 'Message');
    const line = (s) => s.replace(/[\r\n]+/g, ' ');
    const text = Object.keys(FIELDS).filter((k) => p[k]).map((k) => `${k[0].toUpperCase()}${k.slice(1)}: ${p[k]}`).join('\n');
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: FROM, to: [TO], reply_to: p.email, subject: line(`${about}: ${p.name}`), text }),
    });
    if (!r.ok) { console.log('Resend said', r.status, await r.text()); return say(502, 'Not sent'); }
    return say(200, 'ok');
  },
};
