import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

export function validateResponsive(): void {
  const globalCss = fs.readFileSync(path.join(ROOT, 'src', 'styles', 'global.css'), 'utf-8');
  const responsiveCss = fs.readFileSync(path.join(ROOT, 'src', 'styles', 'responsive.css'), 'utf-8');

  const requiredRules = [
    { file: 'global.css', content: globalCss, token: '--container-max: 1280px' },
    { file: 'global.css', content: globalCss, token: '.brand-wordmark' },
    { file: 'global.css', content: globalCss, token: 'white-space: nowrap' },
    { file: 'responsive.css', content: responsiveCss, token: 'overflow-x: hidden' },
    { file: 'responsive.css', content: responsiveCss, token: '.table-scroll-wrapper' },
    { file: 'responsive.css', content: responsiveCss, token: 'overflow-x: auto' },
    { file: 'responsive.css', content: responsiveCss, token: '.action-button-group' },
    { file: 'responsive.css', content: responsiveCss, token: 'flex-wrap: wrap' },
    { file: 'responsive.css', content: responsiveCss, token: 'min-width: 768px' },
    { file: 'responsive.css', content: responsiveCss, token: 'min-width: 1024px' },
  ];

  for (const rule of requiredRules) {
    if (!rule.content.includes(rule.token)) {
      throw new Error(`Responsive rule missing in ${rule.file}: ${rule.token}`);
    }
  }

  console.log('[validate-responsive] PASS: Verified 1280px container, mobile-to-desktop grid breakpoints, wordmark nowrap, button wrap, and table scroll rules.');
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('validate-responsive.ts')
) {
  validateResponsive();
}
