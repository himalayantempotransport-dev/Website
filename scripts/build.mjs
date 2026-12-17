import { cp, mkdir } from 'node:fs/promises';

// Publish the same static files that work when index.html is opened directly.
const files = ['index.html', 'blog.html', 'styles.css', 'site.js', 'banner.css', 'banner.js', 'favicon.ico', 'site.webmanifest', 'google0a378b1a9dca7050.html', 'assets'];
const root = new URL('../', import.meta.url);
const output = new URL('dist/', root);
await mkdir(output, { recursive: true });
for (const file of files) {
  await cp(new URL(file, root), new URL(file, output), { recursive: true });
}
console.log('Static site ready in dist/');
