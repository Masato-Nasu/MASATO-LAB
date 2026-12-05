import test from 'node:test';
import assert from 'node:assert/strict';
import {relatedReferences} from '../functions/_world-references.js';
test('thematic references never require an API and avoid linking to their own app',()=>{const refs=relatedReferences({title:'PHI CODE',appUrl:'https://masato-lab.pages.dev/apps/phi-code/'});assert.ok(refs.some(x=>x.url.includes('kusudama')));assert.ok(!refs.some(x=>x.url==='/apps/phi-code/'));});
test('unknown tools have a public reference path and related category entries use their real slugs',()=>{const item={title:'New experiment',category:'misc'};const refs=relatedReferences(item,[item,{title:'Another',category:'misc'}],['new','actual-slug']);assert.ok(refs.some(x=>x.url==='/tools/actual-slug'));assert.ok(refs.length>=2);});
