# TampaLead Studio website

- `index.html` is the whole site.
- `api/contact.js` is a Vercel function that emails form requests to you through Resend.

## 1. Resend
1. In Resend, go to **Domains** and verify `tampaleadstudio.com` if it isn't already. Resend gives you DNS records to add.
2. Go to **API Keys** and create a key with "Sending access". Copy it; it starts with `re_`.

## 2. Vercel environment variables
In your Vercel project, open **Settings → Environment Variables** and add these three for Production (and Preview if you like):

| Name | Value |
|---|---|
| `RESEND_API_KEY` | your key, `re_...` |
| `LEAD_TO` | `jeremy@tampaleadstudio.com` |
| `LEAD_FROM` | `TampaLead Studio <leads@tampaleadstudio.com>` |

`LEAD_FROM` must use the domain you verified in Resend. To send leads to more than one inbox, separate addresses with commas in `LEAD_TO`.

## 3. Deploy
**GitHub:** put these files at the root of your site's repo (replacing the old site), commit and push. Vercel deploys automatically.

**Command line:** in this folder run `npx vercel`, then `npx vercel --prod`.

Environment variables only apply to new deployments. If you added them after deploying, redeploy once.

## 4. Test
Open your live site, submit the free-mockup form with your own name and number, and check your inbox. If no email arrives, check **Vercel → your project → Logs** for a line starting with "Resend error"; it says exactly what Resend rejected, which is usually an unverified sending domain.
