const assert = require('node:assert/strict');
const firstDefined = require('./first-defined.cjs');

const cases = [
	[[null, undefined, 0, 1], 0],
	[[false, true], false],
	[[], null],
	[[null, undefined], null],
	[['', 2], ''],
	[[null, 'ok'], 'ok']
];
for (const [input, expected] of cases) {
	assert.equal(firstDefined(input), expected);
}
console.log('Passed', cases.length);
