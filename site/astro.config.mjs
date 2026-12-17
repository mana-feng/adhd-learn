import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import remarkHeadingAttrs from './src/lib/heading-attrs.mjs';
import rehypeRawHrefs from './src/lib/raw-hrefs.mjs';
import rehypeDisplayMathP from './src/lib/display-math-p.mjs';
import { codehiliteTheme, codehiliteTransformer } from './src/lib/codehilite.mjs';

import { fileURLToPath } from 'node:url';
import { checkRequiredRoutes } from './scripts/check-required-routes.mjs';

// 网站工程放在 课程大纲/site/，内容来自 课程大纲/*.md，输出到 课程大纲/webpage-rebuild/。
// 不读仓库里的旧 HTML 和 assets/：所有页面都从大纲生成，样式和脚本在 public/assets/，图在 figures/。
const OUT = fileURLToPath(new URL('../webpage-rebuild/', import.meta.url));

export default defineConfig({
  // 自定义域名在根目录，所以 base 保持 '/'。
  site: 'https://adhd-learn.manafeng.com',
  // preserve：[...slug] 输出 03-线性模型.html，与旧 URL 相同。
  build: { format: 'preserve' },
  outDir: OUT,
  // 方便人工对照生成结果；正式发布时可以打开压缩。
  compressHTML: false,
  markdown: {
    remarkPlugins: [remarkMath, remarkHeadingAttrs],
    // 公式在构建时渲染成 KaTeX，关掉 JavaScript 也能读。
    rehypePlugins: [[rehypeKatex, { strict: 'ignore' }], rehypeDisplayMathP, rehypeRawHrefs],
    shikiConfig: { theme: codehiliteTheme, transformers: [codehiliteTransformer] },
  },
  integrations: [mdx(), {
    name: 'check-required-routes',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const count = checkRequiredRoutes(fileURLToPath(dir));
        logger.info('必读入口检查通过：' + count + ' 步');
      },
    },
  }],
});
