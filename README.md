# TampaLead Studio website

`index.html` is the whole site, deployed on Vercel from this repo (`vercel.json` tells Vercel there's nothing to build).

## Mockup request form
The form sends through [Formspree](https://formspree.io). The form ID is set near the top of the form script in `index.html`:

    const FORMSPREE_ID = 'YOUR_FORM_ID';

Submissions are emailed to the address on the Formspree form. Replying to a notification replies to the visitor.
