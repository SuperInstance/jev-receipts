/* Test: canary pinned across languages.
 * fnv1a-64("café Δ 日本語") MUST equal 0x024a555471370b18d.
 * This is the fleet's cross-language crack-detector (Issue #16).
 */
const { fnv1a, hex, ReceiptChain, JevCell, bookArgument } = require('../index.js');
const assert = require('assert');

let passed = 0;
let failed = 0;
function test(name, fn) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
    passed++;
  } catch (e) {
    console.log(`  ✗ ${name}: ${e.message}`);
    failed++;
  }
}

console.log('=== jev-receipts test suite ===\n');

console.log('--- FLEET CANARY (Issue #16) ---');
test('fnv1a-64("café Δ 日本語") === 0x024a555471370b18d', () => {
  const got = fnv1a('café Δ 日本語');
  assert.strictEqual(got, 0x024a555471370b18dn);
});

test('fnv1a-64("") === 0xcbf29ce484222325 (FNV-1a basis)', () => {
  const got = fnv1a('');
  assert.strictEqual(got, 0xcbf29ce484222325n);
});

test('hex(0xcbf29ce484222325n) === "0xcbf29ce484222325"', () => {
  assert.strictEqual(hex(0xcbf29ce484222325n), '0xcbf29ce484222325');
});

console.log('\n--- ReceiptChain ---');
test('ReceiptChain: book + verify works', () => {
  const chain = new ReceiptChain();
  chain.book('test', '"hello"');
  assert.strictEqual(chain.entries.length, 1);
  assert.strictEqual(chain.verify(), true);
});

test('ReceiptChain: tampering breaks verify', () => {
  const chain = new ReceiptChain();
  chain.book('test', '"hello"');
  chain.book('test', '"world"');
  // Tamper with body of first entry
  chain.entries[0].body = '{"kind":"test","payload":"HELLO"}';
  assert.strictEqual(chain.verify(), false);
});

console.log('\n--- JevCell ---');
test('JevCell: observation below floor does not alarm', () => {
  const cell = new JevCell('test', { window: 4, floor: 1.0 });
  cell.observe(0, 1.0);
  cell.observe(1, 1.0);
  cell.observe(2, 1.0);
  cell.observe(3, 1.05);
  cell.observe(4, 1.0);
  assert.strictEqual(cell.alarms.length, 0);
});

test('JevCell: observation above floor alarms', () => {
  const cell = new JevCell('test', { window: 4, floor: 0.05 });
  cell.observe(0, 1.0);
  cell.observe(1, 1.0);
  cell.observe(2, 1.0);
  cell.observe(3, 1.0);
  cell.observe(4, 5.0);
  assert.ok(cell.alarms.length > 0);
});

console.log('\n--- bookArgument ---');
test('bookArgument: books duke.argument + duke.round + duke.verdict', () => {
  const chain = new ReceiptChain();
  const fakeRun = {
    seed: 'fake-seed',
    artist: 'test-artist',
    persona: 'test-persona',
    listens: 8,
    rounds: [
      { round: 0, sigma: 0.5, arc: 'I' },
      { round: 1, sigma: 0.4, arc: 'I' },
    ],
    verdict: 'continue',
  };
  bookArgument(chain, fakeRun);
  assert.strictEqual(chain.entries.length, 4);
  assert.strictEqual(chain.verify(), true);
});

console.log(`\n=== Results: ${passed} passed, ${failed} failed ===`);
process.exit(failed > 0 ? 1 : 0);
