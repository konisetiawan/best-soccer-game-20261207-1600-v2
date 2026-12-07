'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, 'game');
const SHOTS = path.join(__dirname, 'screenshots');
const SHOT_NAMES = ['1-cover.jpg', '2-shot.jpg', '3-goal.jpg', '4-fulltime.jpg'];
const MAX_BYTES = 262144;

function createServer() {
  return http.createServer((req, res) => {
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    } catch {
      res.writeHead(400);
      return res.end('Bad request');
    }

    const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const filePath = path.resolve(ROOT, relative);

    if (filePath !== ROOT && !filePath.startsWith(ROOT + path.sep)) {
      res.writeHead(404);
      return res.end('Not found');
    }

    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(404);
        return res.end('Not found');
      }
      const ext = path.extname(filePath).toLowerCase();
      const type = ext === '.html'
        ? 'text/html'
        : ext === '.js'
          ? 'text/javascript'
          : 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': type });
      res.end(data);
    });
  });
}

function listen(server) {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server.address().port));
  });
}

const closeServer = (server) => new Promise((resolve) => server.close(() => resolve()));
async function main() {
  let server = null;
  let browser = null;
  try {
    fs.mkdirSync(SHOTS, { recursive: true });
    server = createServer();
    const port = await listen(server);

    browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.goto(`http://127.0.0.1:${port}/index.html`);
    await page.waitForTimeout(600);

    const shoot = (name) => page.screenshot({
      path: path.join(SHOTS, name),
      type: 'jpeg',
      quality: 82,
    });

    await page.keyboard.press('Enter');
    await page.waitForTimeout(1400);
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(500);
    await page.keyboard.up('KeyD');
    await shoot('1-cover.jpg');

    for (let attempt = 1; attempt <= 3; attempt += 1) {
      await page.keyboard.down('KeyD');
      await page.waitForTimeout(700);
      await page.keyboard.up('KeyD');
      await page.keyboard.down('Space');
      await page.waitForTimeout(500);
      await page.keyboard.up('Space');
      await page.waitForTimeout(160);
      const state = await page.evaluate(() => window.__emberfield.state());
      const rising = state.ball.z > 4;
      if (rising || attempt === 3) {
        await shoot('2-shot.jpg');
        break;
      }
    }

    await page.evaluate(() => window.__emberfield.debugSet({
      scoreEmber: 1, scoreHeron: 0, clockSeconds: 47, phase: 'goal',
    }));
    await page.waitForTimeout(450);
    await shoot('3-goal.jpg');

    await page.evaluate(() => window.__emberfield.debugSet({
      scoreEmber: 2, scoreHeron: 1, clockSeconds: 180, phase: 'fulltime',
    }));
    await page.waitForTimeout(450);
    await shoot('4-fulltime.jpg');

    for (const name of SHOT_NAMES) {
      const file = path.join(SHOTS, name);
      if (!fs.existsSync(file)) {
        throw new Error(`${name} is missing`);
      }
      const size = fs.statSync(file).size;
      console.log(`${name}: ${size} bytes`);
      if (size > MAX_BYTES) {
        throw new Error(`${name} is too large (${size} > ${MAX_BYTES} bytes)`);
      }
    }

    await browser.close();
    browser = null;
    await closeServer(server);
    server = null;
    process.exit(0);
  } catch (err) {
    console.error(err.message);
    if (browser) {
      await browser.close().catch(() => {});
    }
    if (server) {
      await closeServer(server).catch(() => {});
    }
    process.exit(1);
  }
}

main();
