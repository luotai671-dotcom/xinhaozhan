import { validateAiContent } from './validate-ai-content.ts';

export function checkAiWordCount(): void {
  validateAiContent();
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('check-ai-word-count.ts')
) {
  checkAiWordCount();
}
