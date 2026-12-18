import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access, mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { createServer } from 'node:http';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseHTML } from 'linkedom';
import { respond } from '../scripts/serve.mjs';
import { buildMedia } from '../scripts/media.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const html = await readFile(path.join(root, 'src/index.html'), 'utf8');
const script = await readFile(path.join(root, 'src/main.js'), 'utf8');
const themeScript = await readFile(path.join(root, 'src/theme.js'), 'utf8');
const flush = () => new Promise(setImmediate);

function setup(options = {}) {
  const { document, Event } = parseHTML(html);
  const values = new Map(options.savedTheme ? [['omar-portfolio-theme', options.savedTheme]] : []);
  const storage = {
    getItem: key => { if (options.blockStorage) throw new Error('Storage blocked'); return values.get(key); },
    setItem: (key, value) => { if (options.blockStorage) throw new Error('Storage blocked'); values.set(key, value); }
  };
  vm.runInNewContext(themeScript, { document, localStorage: storage });
  const dialog = document.querySelector('dialog');
  dialog.showModal = () => dialog.setAttribute('open', '');
  dialog.close = () => { dialog.removeAttribute('open'); dialog.dispatchEvent(new Event('close')); };
  let focused;
  document.querySelectorAll('button').forEach(button => { button.focus = () => { focused = button; }; });
  vm.runInNewContext(script, {
    document, window: options.window || {}, localStorage: storage,
    navigator: { clipboard: { writeText: options.clipboard || (async () => {}) } },
    fetch: async () => {
      if (options.mediaFails) throw new Error('Offline');
      return { ok: true, json: async () => options.media || { albums: {} } };
    },
    setTimeout: () => 1, clearTimeout: () => {}
  });
  const click = selector => {
    const node = typeof selector === 'string' ? document.querySelector(selector) : selector;
    node.dispatchEvent(new Event('click', { bubbles: true }));
  };
  const key = (target, value) => {
    const event = new Event('keydown', { cancelable: true });
    event.key = value;
    target.dispatchEvent(event);
  };
  return { document, Event, dialog, click, key, values, focused: () => focused };
}

test('all internal links, local assets, and SVG references resolve without placeholders', async () => {
  const { document } = parseHTML(html);
  const ids = [...document.querySelectorAll('[id]')].map(node => node.id);
  assert.equal(ids.length, new Set(ids).size);
  for (const node of document.querySelectorAll('[href],[src]')) {
    const url = node.getAttribute('href') ?? node.getAttribute('src');
    assert.ok(url && url !== '#', 'No placeholder links');
    if (url.startsWith('#')) assert.ok(document.getElementById(url.slice(1)), url);
    else if (url.startsWith('/')) {
      const pathname = decodeURIComponent(new URL(url, 'http://localhost').pathname);
      let exists = false;
      for (const base of ['src', 'public']) {
        try { await access(path.join(root, base, pathname)); exists = true; } catch {}
      }
      assert.ok(exists, url);
    }
    if (node.tagName === 'A' && node.getAttribute('target') === '_blank') {
      assert.ok(node.getAttribute('rel')?.includes('noopener'), url);
    }
  }
  const css = await readFile(path.join(root, 'src/css/portfolio.css'), 'utf8');
  for (const [, url] of css.matchAll(/url\(["']?(\/[^"')]+)["']?\)/g)) await access(path.join(root, 'public', url));
  assert.equal(document.querySelectorAll('h1').length, 1);
  assert.equal(document.querySelectorAll('.project-card').length, 8);
  assert.equal(document.querySelector('[data-filter="all"] span').textContent, '8');
  assert.equal(document.querySelector('.project-count').textContent, '8 projects');
  assert.equal(document.querySelectorAll('.moment-card').length, 6);
  assert.doesNotMatch(html, /googletagmanager|Lorem ipsum|Your Name|UA-122228201/);
});

test('project filters change visible projects, count, and pressed states', () => {
  const { document, click } = setup();
  const visible = () => [...document.querySelectorAll('.project-card')].filter(card => !card.hidden);
  click('[data-filter="ml"]');
  assert.deepEqual(visible().map(card => card.dataset.albumCard), ['platelens', 'vision', 'crop']);
  assert.ok(visible().every(card => card.dataset.category === 'ml'));
  assert.equal(document.querySelector('.project-count').textContent, '3 projects');
  assert.equal(document.querySelector('[data-filter="ml"]').getAttribute('aria-pressed'), 'true');
  click('[data-filter="infrastructure"]');
  assert.deepEqual(visible().map(card => card.dataset.albumCard), ['llm', 'kubernetes', 'web-failover']);
  assert.ok(visible().every(card => card.dataset.category === 'infrastructure'));
  click('[data-filter="data"]');
  assert.equal(visible().length, 2);
  assert.deepEqual(visible().map(card => card.dataset.albumCard), ['big-data', 'pda']);
  assert.equal(document.querySelector('.project-count').textContent, '2 projects');
  click('[data-filter="all"]');
  assert.equal(visible().length, 8);
  assert.equal(document.querySelector('.project-count').textContent, '8 projects');
});

test('CV technologies scroll accessibly, can all be viewed when paused, and follow motion preferences', () => {
  let preferenceChanged;
  const preference = { matches: false, addEventListener: (event, callback) => { preferenceChanged = callback; } };
  const app = setup({ window: { matchMedia: () => preference } });
  const rows = app.document.querySelector('.technology-marquee');
  const toggle = app.document.querySelector('.motion-toggle');
  const technologies = [...rows.querySelectorAll('.technology-list:not([aria-hidden]) li')].map(item => item.textContent);
  const expected = ['Python', 'C', 'C++', 'Java', 'JavaScript', 'TypeScript', 'SQL', 'PL/SQL', 'PyTorch', 'TensorFlow', 'Scikit-learn', 'Keras', 'MobileNetV2', 'ResNet50', 'CNN', 'vLLM', 'Qwen', 'GPT', 'LangChain', 'LangGraph', 'LiteLLM', 'AI Agents', 'OpenAI-compatible APIs', 'Open WebUI', 'Flask', 'SQLAlchemy', 'ReactJS', '.NET', 'Spark', 'Hadoop', 'Airflow', 'MQTT', 'Apache IoTDB', 'Redis', 'PostgreSQL', 'SQL Server', 'Kubernetes', 'Docker', 'Ansible', 'Git', 'CI/CD', 'Gitea', 'Nexus', 'Prometheus', 'Grafana'];
  assert.deepEqual(new Set(technologies), new Set(expected));
  assert.equal(technologies.length, new Set(technologies).size, 'Each technology is announced only once');
  assert.equal(rows.querySelectorAll('.technology-viewport').length, 1, 'Every technology belongs to a single scrolling row');
  assert.equal(rows.querySelectorAll('.technology-track').length, 1);
  assert.equal(rows.querySelectorAll('.technology-copy[aria-hidden="true"]').length, 1);
  assert.equal(rows.querySelectorAll('.technology-copy button:not([inert])').length, 0, 'Repeated logos stay out of keyboard navigation');
  const firstLogo = rows.querySelector('.technology-logo');
  app.click(firstLogo);
  assert.equal(app.focused(), firstLogo, 'Tapping explicitly focuses a logo to reveal its name');
  assert.ok(rows.classList.contains('is-running'));
  app.click(toggle);
  assert.equal(rows.classList.contains('is-running'), false, 'Pausing allows manual browsing of the same row');
  assert.equal(toggle.getAttribute('aria-pressed'), 'true');
  assert.equal(toggle.textContent, 'Resume scrolling');
  rows.querySelector('.technology-viewport').scrollLeft = 500;
  app.click(toggle);
  assert.ok(rows.classList.contains('is-running'));
  assert.equal(rows.querySelector('.technology-viewport').scrollLeft, 0, 'Resuming restores the seamless loop after manual scrolling');
  preference.matches = true;
  preferenceChanged();
  assert.equal(rows.classList.contains('is-running'), false);
  assert.equal(toggle.hidden, true);
  preference.matches = false;
  preferenceChanged();
  assert.ok(rows.classList.contains('is-running'));
  const reduced = setup({ window: { matchMedia: () => ({ matches: true, addEventListener() {} }) } });
  assert.equal(reduced.document.querySelector('.technology-marquee').classList.contains('is-running'), false);
  assert.equal(reduced.document.querySelector('.motion-toggle').hidden, true);
});

test('each CV technology has a local SVG and a named control for hover, focus, or tap', async () => {
  const { document } = parseHTML(html);
  const catalog = JSON.parse(await readFile(path.join(root, 'content/technology-logos.json'), 'utf8')).icons;
  const logos = [...document.querySelectorAll('.technology-logo')];
  assert.equal(logos.length, 45);
  assert.equal(new Set(logos.map(logo => logo.getAttribute('aria-label'))).size, 45);
  for (const logo of logos) {
    const name = logo.getAttribute('aria-label');
    const image = logo.querySelector('img');
    assert.ok(catalog[name], name + ' has recorded provenance');
    assert.equal(image.getAttribute('src'), '/images/technologies/' + catalog[name].file);
    assert.equal(image.getAttribute('alt'), '', 'The named control supplies the accessible label');
    assert.equal(logo.querySelector('.technology-name').textContent, name);
    assert.equal(logo.getAttribute('type'), 'button', 'Names are reachable with keyboard and touch');
    const svg = await readFile(path.join(root, 'public/images/technologies', catalog[name].file), 'utf8');
    assert.match(svg, /<svg\b[^>]*\bviewBox=/);
    assert.doesNotMatch(svg, /<(?:script|foreignObject)\b|\son\w+=|(?:href|src)=["']https?:/i);
  }
});

test('experience comes before projects and all four roles show employer, dates, and achievements without expansion', () => {
  const { document } = parseHTML(html);
  const sections = [...document.querySelectorAll('main > section')].map(section => section.id);
  assert.ok(sections.indexOf('experience') < sections.indexOf('projects'));
  const navigation = [...document.querySelectorAll('.nav-links a')].map(link => link.getAttribute('href'));
  assert.ok(navigation.indexOf('#experience') < navigation.indexOf('#projects'));
  const experience = document.querySelector('#experience');
  assert.equal(experience.querySelectorAll('details, [hidden]').length, 0);
  const roles = [...experience.querySelectorAll('.experience-entry')];
  assert.deepEqual(roles.map(role => role.querySelector('h3').textContent), ['AI & Full-Stack Engineer', 'AI / LLM Infrastructure Intern', 'Data Engineering Intern', 'Full-Stack Development Intern']);
  for (const role of roles) {
    assert.ok(role.querySelector('.experience-company').textContent);
    assert.equal(role.querySelectorAll('time[datetime]').length, 2);
    assert.ok(role.querySelectorAll('li').length >= 2);
  }
});

test('entrances run once on visible content and respect reduced motion', () => {
  for (const reduced of [false, true]) {
    const observers = [];
    class Observer {
      constructor(callback) { this.callback = callback; this.observed = []; observers.push(this); }
      observe(node) { this.observed.push(node); }
      unobserve(node) { this.observed = this.observed.filter(item => item !== node); }
    }
    const app = setup({ window: { IntersectionObserver: Observer, matchMedia: () => ({ matches: reduced, addEventListener() {} }) } });
    const entry = app.document.querySelector('.experience-entry');
    const observer = observers[0];
    assert.ok(observer.observed.includes(entry));
    observer.callback([{ target: entry, isIntersecting: false }]);
    assert.equal(entry.classList.contains('is-revealed'), false);
    observer.callback([{ target: entry, isIntersecting: true }]);
    assert.equal(entry.classList.contains('is-revealed'), !reduced);
    assert.equal(observer.observed.includes(entry), false);
  }
});

test('all project and event buttons open details, tolerate empty albums, and restore focus', async () => {
  const { document, dialog, click, focused } = setup();
  await flush();
  for (const trigger of document.querySelectorAll('[data-open]')) {
    click(trigger);
    assert.ok(dialog.hasAttribute('open'));
    assert.ok(document.querySelector('#dialog-title').textContent.length > 4);
    assert.ok(document.querySelectorAll('#dialog-details li').length >= 1);
    assert.ok(document.body.classList.contains('dialog-open'));
    assert.ok(document.querySelector('.dialog-gallery').hidden);
    assert.ok(dialog.classList.contains('no-photos'));
    const repository = document.querySelector('#dialog-links a[target="_blank"]');
    if (trigger.dataset.open === 'kubernetes') assert.equal(repository.href, 'https://github.com/OmarBouat/K8S_IaC');
    else if (trigger.dataset.open === 'pda') assert.equal(repository.href, 'https://github.com/OmarBouat/Project-Data-Analysis');
    else if (trigger.dataset.open === 'big-data') assert.equal(repository.href, 'https://github.com/OmarBouat/big-data-ha-cluster');
    else if (trigger.dataset.open === 'platelens') assert.equal(repository.href, 'https://github.com/OmarBouat/PlateLens');
    else assert.equal(repository, null);
    const demo = document.querySelector('#dialog-links .button-secondary');
    if (trigger.dataset.open === 'platelens') {
      assert.equal(demo.href, 'https://huggingface.co/spaces/OmarBouat/platelens');
      assert.equal(demo.rel, 'noopener noreferrer');
    } else assert.equal(demo, null);
    click('.dialog-close');
    assert.equal(dialog.hasAttribute('open'), false);
    assert.equal(document.body.classList.contains('dialog-open'), false);
    assert.equal(focused(), trigger);
  }
});

test('photo albums support covers, thumbnails, captions, arrows, keyboard, and load failure', async () => {
  const photos = [1, 2, 3].map(n => ({ src: '/images/hackathons/technova/0' + n + '.jpg', alt: 'Technova photo ' + n, caption: 'Moment ' + n }));
  const { document, dialog, click, key, Event } = setup({ media: { albums: { technova: photos } } });
  await flush();
  const card = document.querySelector('[data-album-card="technova"]');
  assert.equal(card.querySelector('[data-cover-image]').getAttribute('src'), photos[0].src);
  assert.equal(card.querySelector('[data-photo-count]').textContent, '3 photos');
  assert.ok(card.querySelector('[data-cover-fallback]').hidden);
  click(card.querySelector('[data-open]'));
  assert.equal(document.querySelector('.dialog-gallery').hidden, false);
  assert.equal(document.querySelectorAll('.gallery-thumbnail').length, 3);
  assert.equal(document.querySelector('#gallery-counter').textContent, '1 / 3');
  click('.gallery-next');
  assert.equal(document.querySelector('#gallery-caption').textContent, 'Moment 2');
  key(dialog, 'ArrowRight');
  assert.equal(document.querySelector('#gallery-counter').textContent, '3 / 3');
  key(dialog, 'ArrowRight');
  assert.equal(document.querySelector('#gallery-counter').textContent, '1 / 3');
  click('.gallery-prev');
  assert.equal(document.querySelector('#gallery-counter').textContent, '3 / 3');
  click(document.querySelectorAll('.gallery-thumbnail')[1]);
  assert.equal(document.querySelector('#gallery-image').getAttribute('src'), photos[1].src);
  assert.equal(document.querySelector('#gallery-original').getAttribute('href'), photos[1].src);
  assert.equal(document.querySelectorAll('.gallery-thumbnail')[1].getAttribute('aria-pressed'), 'true');
  document.querySelector('#gallery-image').dispatchEvent(new Event('error'));
  assert.equal(document.querySelector('#gallery-error').hidden, false);
  click('.gallery-next');
  assert.equal(document.querySelector('#gallery-error').hidden, true);
  assert.equal(document.querySelector('#gallery-image').hidden, false);
});

test('one-photo albums disable arrows and hide thumbnails; manifest failure keeps details usable', async () => {
  const single = setup({ media: { albums: { llm: [{ src: '/images/projects/llm/one.jpg', alt: 'LLM screenshot', caption: '' }] } } });
  await flush();
  single.click('[data-open="llm"]');
  assert.equal(single.document.querySelector('#gallery-counter').textContent, '1 / 1');
  assert.equal(single.document.querySelector('.gallery-prev').disabled, true);
  assert.equal(single.document.querySelector('.gallery-thumbnails').hidden, true);
  const offline = setup({ mediaFails: true });
  await flush();
  offline.click('[data-open="llm"]');
  assert.ok(offline.dialog.hasAttribute('open'));
  assert.ok(offline.dialog.classList.contains('no-photos'));
});

test('theme preference loads before paint, persists on toggle, and tolerates blocked storage', () => {
  const theme = setup({ savedTheme: 'dark' });
  assert.equal(theme.document.documentElement.dataset.theme, 'dark');
  assert.equal(theme.document.querySelector('.theme-toggle').getAttribute('aria-pressed'), 'true');
  theme.click('.theme-toggle');
  assert.equal(theme.document.documentElement.dataset.theme, 'light');
  assert.equal(theme.values.get('omar-portfolio-theme'), 'light');
  assert.equal(theme.document.querySelector('meta[name="theme-color"]').getAttribute('content'), '#fafafc');
  const blocked = setup({ blockStorage: true });
  blocked.click('.theme-toggle');
  assert.equal(blocked.document.documentElement.dataset.theme, 'dark');
});

test('mobile menu closes after selection and Escape, and clipboard errors are announced', async () => {
  let copied;
  const app = setup({ clipboard: async text => { copied = text; } });
  app.click('.menu-toggle');
  assert.equal(app.document.querySelector('.menu-toggle').getAttribute('aria-expanded'), 'true');
  app.click('.nav-links a');
  assert.equal(app.document.querySelector('.menu-toggle').getAttribute('aria-expanded'), 'false');
  app.click('.menu-toggle');
  app.key(app.document, 'Escape');
  assert.equal(app.document.querySelector('.nav-links').classList.contains('is-open'), false);
  app.click('.copy-email');
  await flush();
  assert.equal(copied, 'omar.bouattour.03@gmail.com');
  assert.equal(app.document.querySelector('.copy-email span').textContent, 'Email copied');
  const denied = setup({ clipboard: async () => { throw new Error('Denied'); } });
  denied.click('.copy-email');
  await flush();
  assert.match(denied.document.querySelector('#copy-status').textContent, /Copy unavailable/);
});

test('media discovery orders photos naturally, preserves captions, encodes URLs, and supports portrait replacement', async () => {
  const fixture = await mkdtemp(path.join(tmpdir(), 'omar-photo-test-'));
  try {
    await mkdir(path.join(fixture, 'content'), { recursive: true });
    await mkdir(path.join(fixture, 'public/images/projects/demo'), { recursive: true });
    await mkdir(path.join(fixture, 'public/images/profile'), { recursive: true });
    await writeFile(path.join(fixture, 'content/albums.json'), JSON.stringify({ demo: { folder: 'projects/demo', title: 'Demo project' }, empty: { folder: 'hackathons/empty', title: 'Empty album' } }));
    for (const file of ['10.jpg', '2.jpg', '1 photo.webp', 'notes.txt']) await writeFile(path.join(fixture, 'public/images/projects/demo', file), 'test fixture');
    await writeFile(path.join(fixture, 'public/images/projects/demo/captions.json'), JSON.stringify({ '2.jpg': 'A useful caption' }));
    await writeFile(path.join(fixture, 'public/images/profile/another-photo.jpg'), 'test fixture');
    await writeFile(path.join(fixture, 'public/images/profile/portrait.png'), 'test fixture');
    const result = await buildMedia(fixture);
    assert.deepEqual(result.albums.demo.map(photo => photo.src), ['/images/projects/demo/1%20photo.webp', '/images/projects/demo/2.jpg', '/images/projects/demo/10.jpg']);
    assert.equal(result.albums.demo[1].caption, 'A useful caption');
    assert.equal(result.albums.demo[1].alt, 'A useful caption');
    assert.equal(result.albums.demo[0].alt, 'Demo project — photo 1');
    assert.deepEqual(result.albums.empty, []);
    assert.equal(result.portrait.src, '/images/profile/portrait.png');
    await writeFile(path.join(fixture, 'content/albums.json'), JSON.stringify({ bad: { folder: '../../outside', title: 'Invalid' } }));
    await assert.rejects(buildMedia(fixture), /Invalid photo album folder/);
  } finally { await rm(fixture, { recursive: true, force: true }); }
});

test('HTTP serves the portrait, photo manifest, CV, and assets, and rejects private or unknown paths', async () => {
  const server = createServer(respond);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  try {
    for (const [route, type] of [['/', 'text/html'], ['/main.js', 'text/javascript'], ['/main.js?v=projects-20261214', 'text/javascript'], ['/theme.js', 'text/javascript'], ['/css/portfolio.css', 'text/css'], ['/css/portfolio.css?v=big-data-20261126-2', 'text/css'], ['/fonts/dm-sans.woff2', 'font/woff2'], ['/images/profile/portrait.png', 'image/png'], ['/media.json', 'application/json'], ['/Omar_Bouattour.pdf', 'application/pdf']]) {
      const response = await fetch(origin + route);
      assert.equal(response.status, 200, route);
      assert.ok(response.headers.get('content-type').startsWith(type), route);
      if (route.endsWith('.pdf')) {
        const body = Buffer.from(await response.arrayBuffer());
        assert.equal(body.subarray(0, 4).toString(), '%PDF');
        assert.deepEqual(body, await readFile(path.join(root, 'public/Omar_Bouattour.pdf')));
      }
      if (route === '/media.json') {
        const manifest = await response.json();
        assert.ok(manifest.portrait.src.startsWith('/images/profile/'));
        assert.ok(Array.isArray(manifest.albums.technova));
      }
    }
    for (const route of ['/does-not-exist', '/package.json', '/%2e%2e%2fpackage.json', '/.openai/hosting.json', '/content/albums.json']) assert.equal((await fetch(origin + route)).status, 404, route);
  } finally {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
});

test('illustrated project covers appear first and retain the selected images in their galleries', async () => {
  const media = await buildMedia(root);
  const selections = [['llm', 2], ['kubernetes', 2], ['web-failover', 2], ['platelens', 7], ['pda', 6], ['vision', 6], ['crop', 4]];
  for (const [id, count] of selections) {
    assert.equal(media.albums[id].length, count, id + ' should publish the selected images');
    assert.ok(media.albums[id][0].src.endsWith('/00-cover.png'));
    assert.match(media.albums[id][0].caption, /^Illustrated cover\b/);
    for (const photo of media.albums[id]) {
      await access(path.join(root, 'public', photo.src));
      assert.ok(photo.caption.length > 10);
    }
  }
  const app = setup({ media });
  await flush();
  for (const [id, count] of selections) {
    const card = app.document.querySelector('[data-album-card="' + id + '"]');
    assert.equal(card.querySelector('[data-cover-image]').getAttribute('src'), media.albums[id][0].src);
    app.click('[data-open="' + id + '"]');
    assert.equal(app.document.querySelector('#gallery-image').getAttribute('src'), media.albums[id][0].src);
    assert.equal(app.document.querySelector('#gallery-counter').textContent, '1 / ' + count);
    assert.equal(app.document.querySelectorAll('.gallery-thumbnail').length, count);
    if (id === 'pda') {
      assert.equal(app.document.querySelector('#dialog-title').textContent, 'Student Mental Health Analysis');
      assert.equal(app.document.querySelector('#dialog-links a[target="_blank"]').href, 'https://github.com/OmarBouat/Project-Data-Analysis');
    }
    app.click('.gallery-next');
    if (id === 'web-failover' || id === 'platelens') {
      const diagram = '/images/projects/' + id + '/01-architecture.png';
      assert.equal(app.document.querySelector('#gallery-image').getAttribute('src'), diagram);
      assert.equal(app.document.querySelector('#gallery-original').getAttribute('href'), diagram);
    }
    for (let i = 2; i < count; i++) app.click('.gallery-next');
    assert.equal(app.document.querySelector('#gallery-counter').textContent, count + ' / ' + count);
    app.click('.gallery-next');
    assert.equal(app.document.querySelector('#gallery-counter').textContent, '1 / ' + count);
    app.click('.dialog-close');
  }
});

test('the Big Data project filters correctly and opens its approved thumbnail, architecture, and source repository', async () => {
  const media = await buildMedia(root);
  const photos = media.albums['big-data'];
  assert.deepEqual(photos.map(photo => path.basename(photo.src)), ['00-thumbnail.png', '01-architecture.png']);
  assert.match(photos[0].caption, /^Illustrated cover:/);
  assert.match(photos[1].caption, /^Architecture illustration:/);
  for (const photo of photos) {
    await access(path.join(root, 'public', photo.src));
    assert.ok(photo.caption.length > 30);
  }
  const app = setup({ media });
  await flush();
  app.click('[data-filter="data"]');
  const card = app.document.querySelector('[data-album-card="big-data"]');
  assert.equal(card.hidden, false);
  assert.equal(card.querySelector('[data-photo-count]').textContent, '2 photos');
  assert.equal(card.querySelector('[data-cover-image]').getAttribute('src'), photos[0].src);
  app.click(card.querySelector('[data-open]'));
  assert.equal(app.document.querySelector('#dialog-title').textContent, 'Hadoop HA & Big Data Platform');
  assert.match(app.document.querySelector('#dialog-description').textContent, /single-host/);
  assert.match(app.document.querySelector('#dialog-details').textContent, /1,004,894/);
  assert.match(app.document.querySelector('#dialog-details').textContent, /HBase/);
  assert.equal(app.document.querySelector('#dialog-links a[target="_blank"]').getAttribute('href'), 'https://github.com/OmarBouat/big-data-ha-cluster');
  assert.equal(app.document.querySelector('#gallery-image').getAttribute('src'), photos[0].src);
  assert.equal(app.document.querySelectorAll('.gallery-thumbnail').length, 2);
  for (let index = 1; index < photos.length; index++) app.click('.gallery-next');
  assert.equal(app.document.querySelector('#gallery-counter').textContent, '2 / 2');
  assert.equal(app.document.querySelector('#gallery-original').getAttribute('href'), photos[1].src);
  app.click('.gallery-next');
  assert.equal(app.document.querySelector('#gallery-counter').textContent, '1 / 2');
  app.click('.dialog-close');
});

test('new event albums and the expanded CPC story load their matching images', async () => {
  const media = await buildMedia(root);
  const expected = [
    ['hello-world', 3, 'Hello World 6.0'],
    ['techresolve', 2, 'TechResolve Challenge 2.0'],
    ['cpc', 4, 'Growing with CPC FSS']
  ];
  const app = setup({ media });
  await flush();
  for (const [id, count, title] of expected) {
    assert.equal(media.albums[id].length, count);
    const card = app.document.querySelector('[data-album-card="' + id + '"]');
    assert.equal(card.querySelector('[data-photo-count]').textContent, count + ' photos');
    assert.equal(card.querySelector('[data-cover-image]').getAttribute('src'), media.albums[id][0].src);
    app.click(card.querySelector('[data-open]'));
    assert.equal(app.document.querySelector('#dialog-title').textContent, title);
    assert.equal(app.document.querySelectorAll('.gallery-thumbnail').length, count);
    for (let i = 1; i < count; i++) app.click('.gallery-next');
    assert.equal(app.document.querySelector('#gallery-counter').textContent, count + ' / ' + count);
    assert.equal(app.document.querySelector('#gallery-original').getAttribute('href'), media.albums[id][count - 1].src);
    app.click('.dialog-close');
    for (const photo of media.albums[id]) {
      await access(path.join(root, 'public', photo.src));
      assert.ok(photo.caption.length > 10);
    }
  }
  app.click('[data-open="hello-world"]');
  assert.match(app.document.querySelector('#dialog-details').textContent, /9 of the 14/);
  app.click('.dialog-close');
  app.click('[data-open="cpc"]');
  assert.match(app.document.querySelector('#dialog-details').textContent, /Brute Force & Greedy Algorithms/);
});
