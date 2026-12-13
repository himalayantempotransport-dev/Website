import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const script = readFileSync(new URL('../site.js', import.meta.url), 'utf8');
const browser = { URL, document: { querySelector: () => null } };
runInNewContext(script, browser);

const message = 'From: Pune & Pimpri\nTo: नई दिल्ली\nMobile: +91 9876543210';
assert.equal(browser.whatsappQuoteUrl('', message), null);
assert.equal(browser.whatsappQuoteUrl('pending', message), null);

const url = browser.whatsappQuoteUrl('19995550123', message);
assert.equal(url.origin, 'https://wa.me');
assert.equal(url.pathname, '/19995550123');
assert.equal(url.searchParams.get('text'), message);
console.log('WhatsApp quote checks passed.');
