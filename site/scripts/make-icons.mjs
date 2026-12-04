// 网站 logo → 各种尺寸的图标。换 logo 时：把新图存成 site/brand/logo.png（正方形，最好 512×512 以上，可以透明），
// 然后在 site/ 里运行 `node scripts/make-icons.mjs`，再构建网站。
// 输出（都在 public/，构建时原样复制到网站根目录）：
//   assets/logo.png             页眉里显示的 logo（96×96，按 2 倍屏准备，页面上显示 24–34px）
//   assets/favicon-32.png       浏览器标签页图标
//   assets/apple-touch-icon.png 手机「添加到主屏幕」的图标（180×180，白底，iOS 不支持透明）
//   favicon.ico                 老浏览器默认去网站根目录找的图标（内嵌 32×32 PNG）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const SITE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SRC = path.join(SITE, 'brand', 'logo.png');
const PUB = path.join(SITE, 'public');
const out = (p) => path.join(PUB, p);

const png = (size, opts = {}) => {
  let img = sharp(SRC).resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } });
  if (opts.flatten) img = img.flatten({ background: '#ffffff' });
  return img.png({ compressionLevel: 9 }).toBuffer();
};

fs.writeFileSync(out('assets/logo.png'), await png(96));
fs.writeFileSync(out('assets/favicon-32.png'), await png(32));
// 主屏幕图标：四周留一点边，白底
const touch = await sharp(SRC).resize(150, 150).extend({ top: 15, bottom: 15, left: 15, right: 15, background: '#ffffff' })
  .flatten({ background: '#ffffff' }).png({ compressionLevel: 9 }).toBuffer();
fs.writeFileSync(out('assets/apple-touch-icon.png'), touch);

// ICO 文件：6 字节文件头 + 16 字节目录项 + 一张 PNG（Windows Vista 起支持 ICO 里直接放 PNG）
const ico32 = await png(32);
const head = Buffer.alloc(22);
head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4);
head.writeUInt8(32, 6); head.writeUInt8(32, 7); head.writeUInt8(0, 8); head.writeUInt8(0, 9);
head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12); head.writeUInt32LE(ico32.length, 14); head.writeUInt32LE(22, 18);
fs.writeFileSync(out('favicon.ico'), Buffer.concat([head, ico32]));

for (const p of ['assets/logo.png', 'assets/favicon-32.png', 'assets/apple-touch-icon.png', 'favicon.ico']) {
  console.log(p, fs.statSync(out(p)).size, 'bytes');
}
