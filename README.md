# Himalayan Tempo Transport

Open `index.html` directly, or run `npm install` and `npm run dev` for a local preview. The pages use plain HTML, CSS and JavaScript.

## WhatsApp quotes

Set `WHATSAPP_NUMBER` at the top of `site.js` to the business number including the country code, using digits only. Submitting **Ask for a Quote** opens the addressed WhatsApp chat with the validated move details. The visitor sends the message in WhatsApp. While the number is blank, visitors can copy their request or call the team.

## Publishing

Run `npm run build` and publish the contents of `dist/`. Keep the two HTML files, both stylesheets, both scripts, and the `assets/` folder together. The same files work on a static host without a build step.
