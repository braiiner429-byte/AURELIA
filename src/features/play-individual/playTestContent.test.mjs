import assert from 'node:assert/strict';
import test from 'node:test';
import {
  PLAY_PHOTO_CHALLENGES,
  PLAY_TEST_DILEMMAS,
  PLAY_TEST_SECRET_PHRASE,
  PLAY_TEST_TRIVIA,
} from './playTestContent.mjs';

function assertValidQuestions(items, count, optionCount) {
  assert.equal(items.length, count);
  for (const item of items) {
    assert.ok(item.prompt.length >= 4 && item.prompt.length <= 300);
    assert.equal(item.options.length, optionCount);
    assert.ok(item.options.every((option) => option.trim().length >= 2 && option.length <= 200));
    assert.equal(new Set(item.options.map((option) => option.toLocaleLowerCase('es-CO'))).size, optionCount);
    assert.ok(item.correct >= 1 && item.correct <= optionCount);
  }
}

test('el fixture TEST cumple los límites del motor y conserva UTF-8', () => {
  assertValidQuestions(PLAY_TEST_TRIVIA, 10, 4);
  assertValidQuestions(PLAY_TEST_DILEMMAS, 5, 2);
  assert.equal(PLAY_PHOTO_CHALLENGES.length, 4);
  assert.ok(PLAY_PHOTO_CHALLENGES.every((prompt) => prompt.trim().length >= 4));
  const words = PLAY_TEST_SECRET_PHRASE.trim().split(/\s+/);
  assert.ok(PLAY_TEST_SECRET_PHRASE.length >= 4 && PLAY_TEST_SECRET_PHRASE.length <= 160);
  assert.ok(words.length >= 2 && words.length <= 18);
  assert.equal(PLAY_TEST_SECRET_PHRASE.normalize('NFC'), PLAY_TEST_SECRET_PHRASE);
  assert.match(PLAY_TEST_SECRET_PHRASE, /ñ|í/);
});
