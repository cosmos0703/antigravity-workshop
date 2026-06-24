import { matchStreetName } from './matcher.js';

const testCases = [
  // { input, target, expected }
  { input: '테헤란로', target: '테헤란로', expected: true },
  { input: '테헤란', target: '테헤란로', expected: true },
  { input: '영동대로', target: '영동 대로', expected: true }, // 공백 무시 테스트
  { input: '영동 대로', target: '영동대로', expected: true },
  { input: '강남', target: '강남대로', expected: true },
  { input: '강남대로94길', target: '강남대로94길', expected: true },
  { input: '강남대로94', target: '강남대로94길', expected: true }, // 길 생략
  { input: '잘못된이름', target: '테헤란로', expected: false },
  { input: '', target: '테헤란로', expected: false },
];

console.log('🧪 Starting matcher.js unit tests...');
let passedCount = 0;

testCases.forEach((tc, index) => {
  const result = matchStreetName(tc.input, tc.target);
  const passed = result === tc.expected;
  if (passed) {
    console.log(`✅ [Test #${index + 1}] Input: "${tc.input}", Target: "${tc.target}" -> Match: ${result} (PASSED)`);
    passedCount++;
  } else {
    console.error(`❌ [Test #${index + 1}] Input: "${tc.input}", Target: "${tc.target}" -> Expected: ${tc.expected}, Got: ${result} (FAILED)`);
  }
});

console.log(`\n📊 Result: ${passedCount} / ${testCases.length} tests passed.`);
if (passedCount === testCases.length) {
  console.log('🎉 ALL TESTS PASSED SUCCESSFULLY!');
  process.exit(0);
} else {
  console.error('⚠️ SOME TESTS FAILED.');
  process.exit(1);
}
