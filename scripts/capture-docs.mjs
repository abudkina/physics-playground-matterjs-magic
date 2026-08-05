import { chromium } from '@playwright/test';
import { mkdirSync, copyFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const корень = join(dirname(fileURLToPath(import.meta.url)), '..');
const docs = join(корень, 'docs');
mkdirSync(docs, { recursive: true });

const браузер = await chromium.launch();
const страница = await браузер.newPage({ viewport: { width: 1280, height: 800 } });
await страница.goto('http://127.0.0.1:5288', { waitUntil: 'networkidle' });
await страница.waitForSelector('#сцена');

await страница.getByRole('button', { name: 'Кинуть шар' }).click();
await страница.locator('#сцена').evaluate((элемент) => {
  const р = элемент.getBoundingClientRect();
  const огонь = (тип, nx, ny, кнопки) =>
    элемент.dispatchEvent(
      new PointerEvent(тип, {
        bubbles: true,
        clientX: р.left + р.width * nx,
        clientY: р.top + р.height * ny,
        pointerId: 1,
        button: 0,
        buttons: кнопки,
      }),
    );
  огонь('pointerdown', 0.35, 0.25, 1);
  огонь('pointerup', 0.5, 0.4, 0);
  огонь('pointerdown', 0.6, 0.2, 1);
  огонь('pointerup', 0.7, 0.35, 0);
});
await страница.waitForTimeout(800);
await страница.screenshot({ path: join(docs, 'screenshot-desktop.png'), fullPage: true });

await страница.setViewportSize({ width: 320, height: 640 });
await страница.waitForTimeout(400);
await страница.screenshot({ path: join(docs, 'screenshot-mobile.png'), fullPage: true });

await страница.setViewportSize({ width: 960, height: 540 });
await страница.getByRole('button', { name: 'Перевернуть гравитацию в потолок' }).click();
await страница.waitForTimeout(600);
await страница.screenshot({ path: join(docs, 'demo-frame.png') });

await браузер.close();

const ассеты = join(
  process.env.USERPROFILE || '',
  '.cursor/projects/c-Users-user-Desktop-GitHub-Physics-Playground-Matter-js-Magic/assets',
);
const обложка = join(ассеты, 'demo-cover.png');
if (existsSync(обложка)) {
  copyFileSync(обложка, join(docs, 'demo.gif.png'));
  copyFileSync(обложка, join(docs, 'demo.png'));
}

console.info('Скриншоты сохранены в docs/');
