import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile, readdir} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {layouts} from '../apps/elevator/photo-data.js';
import {fresh, restore, selectFloor, startWalk, tick, duration, collectionSize} from '../apps/elevator/state.js';

const app = new URL('../apps/elevator/', import.meta.url);

test('124 individually mapped photographs, all present as WebP and with non-overlapping controls', async () => {
  assert.equal(collectionSize,124);
  const photos = await readdir(new URL('photos/',app));
  assert.equal(photos.filter(p => /^\d+\.webp$/.test(p)).length,collectionSize);
  for (const [id,layout] of layouts.entries()) {
    assert.equal(layout.length,9);
    assert.ok(layout.every(Number.isFinite));
    const [l,t,m,r,b,x,y,w,h]=layout;
    assert.ok(0<l && l<m && m<r && r<320 && 0<t && t<b && b<320);
    if(id>=100) assert.ok(r<x-w/2 && x+w/2<320 && y>0 && y+h<320 && w>0 && h>0, 'panel '+id);
    const data=await readFile(new URL('photos/'+String(id).padStart(2,'0')+'.webp',app));
    assert.equal(data.toString('ascii',0,4),'RIFF');
    assert.equal(data.toString('ascii',8,12),'WEBP');
  }
});

test('old room and destination IDs stay stable in every saved phase', () => {
  for(const phase of ['idle','ride','opening','wait','walk','closing']) {
    for(const size of [undefined,100]) {
      const prior={...fresh(3),collectionSize:size,roomId:null,nextRoomId:null,seed:469,next:1029,phase};
      const state=restore(prior);
      assert.equal(state.roomId,469%(size||24));
      assert.equal(state.nextRoomId,1029%(size||24));
      assert.equal(state.phase,phase);
      assert.deepEqual(restore(state),state);
    }
    assert.equal(restore({...fresh(3),roomId:99,collectionSize:100}).roomId,99);
  }
});

test('new trips can reach every interior; arrival and save preserve selected IDs', () => {
  const state=fresh(29), seen=new Set();
  for(let i=0;i<4000;i++) {
    assert.ok(selectFloor(state,state.floor===1?2:1));
    const next=state.nextRoomId;
    seen.add(next);
    assert.equal(restore(state).nextRoomId,next);
    tick(state,duration(state));tick(state,duration(state));
    assert.ok(startWalk(state));tick(state,duration(state));
    assert.equal(state.roomId,next);
    assert.equal(restore(state).roomId,next);
    tick(state,duration(state));
  }
  assert.equal(seen.size,collectionSize);
});

test('service worker precaches all numbered images and keeps state module', async () => {
  const code=await readFile(new URL('sw.js',app),'utf8');
  const paths=runInNewContext(code+'\nassets;', {self:{registration:{scope:'https://example.com/apps/elevator/'},addEventListener(){}},URL});
  assert.equal(paths.filter(p=>p.startsWith('./photos/')).length,collectionSize);
  for(let i=0;i<collectionSize;i++) assert.ok(paths.includes('./photos/'+String(i).padStart(2,'0')+'.webp'));
  assert.ok(paths.includes('./state.js'));
});

test('first new trip after upgrading discovers a random new interior without changing saved destinations', () => {
  const destinations=new Set();
  for(let seed=1;seed<=500;seed++){
    const old=restore({...fresh(seed), collectionSize:100, roomId:42, newInteriorSeen:undefined});
    assert.equal(old.roomId,42);
    assert.ok(selectFloor(old,2));
    assert.ok(old.nextRoomId>=100 && old.nextRoomId<124);
    destinations.add(old.nextRoomId);
    assert.equal(restore(old).nextRoomId,old.nextRoomId);
    assert.equal(restore(old).newInteriorSeen,true);
    tick(old,duration(old));tick(old,duration(old));
    startWalk(old);tick(old,duration(old));
    assert.ok(old.roomId>=100 && old.roomId<124);
    assert.ok(selectFloor(old,1));
    assert.equal(old.nextRoomId,(old.next>>>0)%124);
  }
  assert.equal(destinations.size,24);
  const pending=restore({...fresh(15), collectionSize:100, roomId:44, nextRoomId:71, next:271, phase:'wait', newInteriorSeen:undefined});
  assert.equal(pending.nextRoomId,71);
});
