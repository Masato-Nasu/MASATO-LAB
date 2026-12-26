import {sameSitePath} from './site-domain.mjs';
export function safeLink(value){
  if(typeof value!=='string')return '';
  const s=value.trim();
  if(!s||s.length>4096||/[\u0000-\u0020\u007f\\]/.test(s)||s.startsWith('//'))return '';
  try{
    const u=new URL(s,'https://masato-lab.pages.dev/');
    if(!['http:','https:'].includes(u.protocol)||u.username||u.password)return '';
    return sameSitePath(s);
  }catch{return '';}
}
