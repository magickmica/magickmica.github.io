// Run the Colorverse engine tests in Node 18+:  node colorverse/tests/run-node.mjs
import { runAll } from './tests.js';

const { passed, failed, results } = await runAll();
for (const r of results) console.log(`${r.ok ? 'ok  ' : 'FAIL'}  ${r.name}${r.ok ? '' : '\n      ' + r.error}`);
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
