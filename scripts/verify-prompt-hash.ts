import { createHash } from 'crypto';
import { ANALYSIS_PROMPT_EVIDENCE_A } from '../prompts';

const EXPECTED_A =
  '02a12d201464800907fd5d69366e3040eb1a0c160359a5b70e60b40403a8c1d1';

const actual = createHash('sha256')
  .update(ANALYSIS_PROMPT_EVIDENCE_A, 'utf8')
  .digest('hex');

if (actual === EXPECTED_A) {
  console.log(`PASS: ${actual}`);
  process.exit(0);
}

console.error(`FAIL: expected ${EXPECTED_A}`);
console.error(`      got      ${actual}`);
process.exit(1);