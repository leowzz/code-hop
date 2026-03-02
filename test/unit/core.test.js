const test = require('node:test');
const assert = require('node:assert/strict');

const {
  parseSmartJumpInput,
  buildSearchPattern,
  buildTargetCandidates,
  findSymbolDefinitionLine,
  toSafeLineIndex
} = require('../../out/core.js');

test('parseSmartJumpInput parses module and default line', () => {
  assert.deepEqual(parseSmartJumpInput('a.b.c'), {
    target: 'a.b.c',
    line: 1,
    hasExplicitLine: false,
    symbol: 'c'
  });
});

test('parseSmartJumpInput parses explicit line and symbol', () => {
  assert.deepEqual(parseSmartJumpInput('a.b.c:ClassName:120'), {
    target: 'a.b.c',
    line: 120,
    hasExplicitLine: true,
    symbol: 'ClassName'
  });
});

test('parseSmartJumpInput supports in-progress value with trailing colon', () => {
  assert.deepEqual(parseSmartJumpInput('a.b.c:'), {
    target: 'a.b.c',
    line: 1,
    hasExplicitLine: false,
    symbol: 'c'
  });
});

test('parseSmartJumpInput rejects empty input target', () => {
  assert.equal(parseSmartJumpInput(''), null);
});

test('buildSearchPattern supports dotted module and file extension input', () => {
  assert.equal(buildSearchPattern('pkg.module'), '**/pkg/module{,.*}');
  assert.equal(buildSearchPattern('pkg/module.py'), '**/pkg/module.py');
});

test('buildTargetCandidates returns symbol path and parent module path', () => {
  const candidates = buildTargetCandidates('app.services.user_service.get_user_by_id');
  assert.deepEqual(
    candidates.map((item) => item.displayPath),
    [
      'app/services/user_service/get_user_by_id',
      'app/services/user_service'
    ]
  );
});

test('findSymbolDefinitionLine finds python function definition line', () => {
  const content = [
    'from typing import Optional',
    '',
    'def helper():',
    '    pass',
    '',
    'def update_user_token(user_id: int, token: str) -> None:',
    '    return None'
  ].join('\n');

  assert.equal(findSymbolDefinitionLine(content, 'update_user_token'), 6);
});

test('toSafeLineIndex clamps to valid range', () => {
  assert.equal(toSafeLineIndex(1, 10), 0);
  assert.equal(toSafeLineIndex(99, 5), 4);
  assert.equal(toSafeLineIndex(0, 1), 0);
});
