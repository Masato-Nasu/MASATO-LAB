import {layouts} from './photo-data.js';

export const collectionSize = layouts.length;
const photoId = (seed, size) => (seed >>> 0) % size;

// Resolve historical seed-based selections before using the enlarged collection.
export function restore(p) {
  const oldSize = p.collectionSize || 24;
  return {...p, collectionSize,
    roomId: p.roomId ?? photoId(p.seed, oldSize),
    nextRoomId: p.next === null ? null : (p.nextRoomId ?? photoId(p.next, oldSize))};
}

export function random(s) {
  s.rng = (Math.imul(s.rng, 1664525) + 1013904223) >>> 0;
  return (s.rng ^ (s.rng >>> 16)) >>> 0;
}
export function fresh(seed) {
  return {version:1,collectionSize,roomId:0,nextRoomId:null,seed:0,rng:seed>>>0,next:null,phase:'idle',floor:1,from:1,target:null,t:0,yaw:0,pitch:0};
}
export function selectFloor(s, floor) {
  if (!['idle', 'closing'].includes(s.phase) || !Number.isInteger(floor) || floor === s.floor) return false;
  const roomId = s.roomId ?? photoId(s.seed, s.collectionSize || 24);
  const next = random(s);
  Object.assign(s,{from:s.floor,target:floor,collectionSize,roomId,nextRoomId:photoId(next, collectionSize),next,phase:'ride',t:0});
  return true;
}
export function startWalk(s) {
  if(s.phase !== 'wait') return false;
  s.phase='walk'; s.t=0;
  s.walkYaw=s.yaw; s.walkPitch=s.pitch;
  return true;
}
export const ease = t => t*t*(3-2*t);
export function duration(s) {
  if(s.phase==='ride') return 1.8 + Math.abs(s.target-s.from)*0.68;
  return {opening:1.9,walk:2.8,closing:1.65}[s.phase] || Infinity;
}
export function tick(s, dt) {
  if(s.phase==='idle' || s.phase==='wait') return;
  s.t=Math.min(s.t+dt,duration(s));
  const p=s.t/duration(s);
  if(s.phase==='ride') s.floor=Math.round(s.from+(s.target-s.from)*ease(p));
  if(p<1) return;
  s.t=0;
  if(s.phase==='ride') s.phase='opening';
  else if(s.phase==='opening') s.phase='wait';
  else if(s.phase==='walk') {
    Object.assign(s,{seed:s.next,roomId:s.nextRoomId,nextRoomId:null,next:null,phase:'closing',yaw:0,pitch:0});
  } else Object.assign(s,{phase:'idle',target:null,from:s.floor});
}
