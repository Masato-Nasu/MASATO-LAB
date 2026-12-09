import assert from 'node:assert/strict';
import {test} from 'node:test';
import {MAX_IMAGE_BYTES,MAX_MULTIPART_BYTES,readImageForm,validateImage} from '../functions/_image-upload.js';
const image=(bytes,type='image/png',name='test.png')=>new File([Uint8Array.from(bytes)],name,{type});
test('accepts common raster signatures and canonical extensions',async()=>{
  const cases=[
    [[137,80,78,71,13,10,26,10],'image/png','png'],
    [[255,216,255,224],'image/jpeg','jpg'],
    [[...Buffer.from('GIF89a')],'image/gif','gif'],
    [[...Buffer.from('RIFF'),0,0,0,0,...Buffer.from('WEBP')],'image/webp','webp'],
    [[0,0,0,16,...Buffer.from('ftypavif'),0,0,0,0],'image/avif','avif']
  ];
  for(const [bytes,type,ext] of cases) assert.equal(await validateImage(image(bytes,type,'wrong.html')),ext);
});
test('rejects active files, false types and over-limit images',async()=>{
  await assert.rejects(validateImage(new File(['<svg/>'],'x.svg',{type:'image/svg+xml'})),{status:415});
  await assert.rejects(validateImage(new File(['<html>'],'x.png',{type:'image/png'})),{status:415});
  await assert.rejects(validateImage(new File([new Uint8Array(MAX_IMAGE_BYTES+1)],'x.png',{type:'image/png'})),{status:413});
  await assert.rejects(validateImage(new File([],'x.png',{type:'image/png'})),{status:400});
  await assert.rejects(validateImage(null),{status:400});
});
test('multipart parser accepts valid forms and rejects excessive streamed bodies',async()=>{
  const form=new FormData();
  form.append('file',image([137,80,78,71,13,10,26,10]));
  const parsed=await readImageForm(new Request('https://test/upload',{method:'POST',body:form}));
  assert.equal(await validateImage(parsed.get('file')),'png');
  const oversized=new Request('https://test/upload',{method:'POST',headers:{'content-type':'multipart/form-data; boundary=x'},body:new Uint8Array(MAX_MULTIPART_BYTES+1)});
  await assert.rejects(readImageForm(oversized),{status:413});
  await assert.rejects(readImageForm(new Request('https://test/upload',{method:'POST',body:'text'})),{status:415});
});
