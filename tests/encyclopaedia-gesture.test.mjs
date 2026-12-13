import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';

const source = readFileSync(new URL('../apps/sana-encyclopaedia/book.js', import.meta.url), 'utf8');
const handler = source.slice(source.indexOf('function endGesture('), source.indexOf('// Touch is handled separately'));
assert.ok(handler.startsWith('function endGesture('));

function simulate({ x=95, y=50, dx=0, dy=0, active=false, cancelled=false, allowed=true }={}) {
  const steps = [];
  const context = {
    gesture: {id: 1, x: x-dx, y: y-dy, active, cancelled},
    reader: {clientWidth: 100, querySelector: () => ({
      getBoundingClientRect: () => ({left: 0, width: 100})
    }), classList: {remove() {}}},
    dragDirection: dx => dx<0?1:-1,
    available: () => allowed,
    clearTurn() {},
    motion: () => false,
    step: direction => steps.push(direction),
  };
  runInNewContext(handler + '\nendGesture({pointerId: 1, clientX: '+x+', clientY: '+y+', pointerType:"touch"});', context);
  return steps;
}

test('encyclopaedia: a small edge tap turns one page', () => {
  assert.deepEqual(simulate({x:95,dx:2}), [1]);
  assert.deepEqual(simulate({x:5,dx:-2}), [-1]);
  assert.deepEqual(simulate({x:50}), []);
});
test('encyclopaedia: intermediate movement and cancelled or returned drag do not count as taps', () => {
  assert.deepEqual(simulate({dx:8}), []);
  assert.deepEqual(simulate({dy:20}), []);
  assert.deepEqual(simulate({active:true,dx:1}), []);
  assert.deepEqual(simulate({cancelled:true}), []);
  assert.deepEqual(simulate({allowed:false}), []);
});
test('encyclopaedia: horizontal drags still navigate in both directions', () => {
  assert.deepEqual(simulate({x:60,dx:-30,active:true}), [1]);
  assert.deepEqual(simulate({x:60,dx:30,active:true}), [-1]);
});
