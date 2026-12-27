import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

/*
 * Tells IndexNow which pages a deploy changed (MB-075). Bing, Yandex, Naver, Seznam, Yep and
 * Amazon take part. Google does not.
 *
 *   node scripts/indexnow.mjs <sitemap from before the deploy>
 *
 * Only addresses are sent. The key is public by design: it proves ownership because the file
 * named after it is served from this site.
 */
export const KEY = '99e7bcbb14b144acaaeea9193ebe156f';
const HOST = 'markbeam.app';

const datesIn = (sitemap) =>
  new Map(
    [...sitemap.matchAll(/<loc>([^<]+)<\/loc>\s*(?:<lastmod>([^<]+)<\/lastmod>)?/g)].map(
      ([, url, date]) => [url, date ?? '']
    )
  );

/** Pages that are new, removed, or have a different date. */
export const changedUrls = (before, after) => {
  const old = datesIn(before);
  const now = datesIn(after);
  return [
    ...[...now].filter(([url, date]) => old.get(url) !== date).map(([url]) => url),
    ...[...old.keys()].filter((url) => !now.has(url))
  ];
};

const submit = async (beforeFile) => {
  const before = await readFile(beforeFile, 'utf8');
  if (!before.includes('<urlset')) {
    console.log('No sitemap from before the deploy, so nothing can be compared. Nothing sent.');
    return;
  }

  const response = await fetch(`https://${HOST}/sitemap.xml`);
  if (!response.ok) {
    throw new Error(`the live sitemap answered ${response.status}`);
  }
  const urlList = changedUrls(before, await response.text());
  if (urlList.length === 0) {
    console.log('No page changed. Nothing sent.');
    return;
  }

  const answer = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: HOST, key: KEY, urlList })
  });
  console.log(`IndexNow answered ${answer.status} for:\n${urlList.join('\n')}`);
  if (![200, 202].includes(answer.status)) {
    throw new Error(`IndexNow refused the request: ${(await answer.text()).slice(0, 300)}`);
  }
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  await submit(process.argv[2]);
}
