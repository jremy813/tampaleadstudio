// Vercel serverless function: receives the free-mockup form and emails it through Resend.
// Set these in Vercel > Project > Settings > Environment Variables:
//   RESEND_API_KEY  your Resend API key (starts with re_)
//   LEAD_TO         where leads go, e.g. jeremy@tampaleadstudio.com
//   LEAD_FROM       a sender on a domain you verified in Resend, e.g. TampaLead Studio <leads@tampaleadstudio.com>
// Optional:
//   LEAD_FROM_FALLBACK  used if Resend rejects LEAD_FROM (default: TampaLead Studio <leads@rethread.io>)

const clean = (v, max = 200) => String(v ?? '').trim().slice(0, max);
const esc = (v) => v.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Use POST' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  body = body || {};

  // Bots fill the hidden field; people never see it. Pretend it worked.
  if (clean(body.company_url)) return res.status(200).json({ ok: true });

  const lead = {
    name: clean(body.name, 100),
    email: clean(body.email, 120),
    phone: clean(body.phone, 40),
    business: clean(body.business, 120),
    trade: clean(body.trade, 60),
    website: clean(body.website, 200),
  };

  const emailOk = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(lead.email);
  if (!lead.name || !emailOk) {
    return res.status(400).json({ error: 'Name and a valid email are required' });
  }

  const { RESEND_API_KEY, LEAD_TO, LEAD_FROM } = process.env;
  if (!RESEND_API_KEY || !LEAD_TO || !LEAD_FROM) {
    console.error('Missing RESEND_API_KEY, LEAD_TO or LEAD_FROM');
    return res.status(500).json({ error: 'Email is not configured' });
  }

  const rows = [
    ['Name', lead.name],
    ['Email', lead.email],
    ...(lead.phone ? [['Phone', lead.phone]] : []),
    ['Business', lead.business || '-'],
    ['Trade', lead.trade || '-'],
    ['Current website', lead.website || '-'],
  ];

  const html = `
    <h2 style="font-family:Arial,sans-serif">New free mockup request</h2>
    <table style="font-family:Arial,sans-serif;font-size:15px;border-collapse:collapse">
      ${rows.map(([k, v]) => `<tr><td style="padding:6px 16px 6px 0;color:#666">${k}</td><td style="padding:6px 0"><b>${esc(v)}</b></td></tr>`).join('')}
    </table>
    <p style="font-family:Arial,sans-serif">Reply to this email to answer ${esc(lead.name)} directly.</p>`;

  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n');

  // Try the main sender first. If Resend rejects it (for example while tampaleadstudio.com
  // is still being verified), fall back to the already-verified rethread.io sender.
  const senders = [LEAD_FROM, process.env.LEAD_FROM_FALLBACK || 'TampaLead Studio <leads@rethread.io>']
    .filter((v, i, a) => v && a.indexOf(v) === i);
  const message = {
    to: LEAD_TO.split(',').map((s) => s.trim()),
    reply_to: lead.email,
    subject: `New mockup request: ${lead.business || lead.name}${lead.trade ? ` (${lead.trade})` : ''}`,
    html,
    text,
  };

  for (const from of senders) {
    try {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, ...message }),
      });
      if (r.ok) return res.status(200).json({ ok: true });
      console.error('Resend error', r.status, 'from', from, await r.text());
      if (r.status !== 403 && r.status !== 422) break; // only a sender problem is worth retrying
    } catch (err) {
      console.error('Resend request failed', err);
      break;
    }
  }
  return res.status(502).json({ error: 'Could not send email' });
};
