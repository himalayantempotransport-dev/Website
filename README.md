# Himalayan Tempo Transport

Open `index.html` directly, or run `npm install` and `npm run dev` for a local preview. The pages use plain HTML, CSS and JavaScript.

## Quote notification emails (Netlify Function)

Submitting **Ask for a Quote** posts the validated form details (`From City`, `To City`, `Relocation Type`, `Move Size`, and `Mobile Number`) to `/.netlify/functions/send-quote` (`netlify/functions/send-quote.mjs`), which sends an automated no-reply email to `himalayantempotransport@gmail.com`.

Configure one of the two email providers in **Netlify → Site configuration → Environment variables** (see `.env.example`):

1. **Gmail SMTP (easiest with `@gmail.com`)**:
   - Turn on 2-Step Verification on the Google account and create an **App Password**.
   - Set `SMTP_USER=himalayantempotransport@gmail.com` and `SMTP_PASS=<16-char app password>` (optional: `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`).
2. **Resend API**:
   - Set `RESEND_API_KEY` (and optionally `RESEND_FROM` once a custom domain is verified).

Optional overrides: `QUOTE_TO_EMAIL` (defaults to `himalayantempotransport@gmail.com`) and `NO_REPLY_EMAIL` (defaults to `no-reply@himalayantempotransport.in`).

## WhatsApp quotes

Set `WHATSAPP_NUMBER` at the top of `site.js` to the business number including the country code, using digits only. After the quote request is submitted, visitors are redirected to the addressed WhatsApp chat with the validated move details. While the number is blank, visitors can copy their request or call the team if submission is unavailable.

## Publishing

Run `npm run build` and deploy via Netlify (`netlify.toml` publishes `dist/` and deploys `netlify/functions/`). Keep the two HTML files, both stylesheets, both scripts, and the `assets/` folder together.
