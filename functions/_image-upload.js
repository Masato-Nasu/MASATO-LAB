// Validate uploads before storing them. Only passive raster formats are accepted.
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_MULTIPART_BYTES = MAX_IMAGE_BYTES + 1024 * 1024;
const extensions = Object.freeze({'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif','image/avif':'avif'});
export class UploadError extends Error {
  constructor(code,status) { super(code); this.status=status; }
}
export async function readImageForm(request) {
  if (!/^multipart\/form-data\s*;/i.test(request.headers.get('content-type') || '')) throw new UploadError('invalid_form',415);
  if (Number(request.headers.get('content-length') || 0)>MAX_MULTIPART_BYTES) throw new UploadError('file_too_large',413);
  const reader=request.body?.getReader();
  if (!reader) throw new UploadError('invalid_form',400);
  const chunks=[]; let size=0;
  try {
    while (true) {
      const {done,value}=await reader.read();
      if (done) break;
      size+=value.byteLength;
      if (size>MAX_MULTIPART_BYTES) {
        await reader.cancel();
        throw new UploadError('file_too_large',413);
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes=new Uint8Array(size); let offset=0;
  for (const chunk of chunks) { bytes.set(chunk,offset); offset+=chunk.byteLength; }
  try { return await new Response(bytes,{headers:{'content-type':request.headers.get('content-type')}}).formData(); }
  catch { throw new UploadError('invalid_form',400); }
}
export async function validateImage(file) {
  if (!(file instanceof File)) throw new UploadError('missing_file',400);
  if (!file.size) throw new UploadError('invalid_image',400);
  if (file.size>MAX_IMAGE_BYTES) throw new UploadError('file_too_large',413);
  if (!Object.hasOwn(extensions,file.type)) throw new UploadError('unsupported_image_type',415);
  const b=new Uint8Array(await file.slice(0,256).arrayBuffer());
  const starts=(...values)=>values.every((v,i)=>b[i]===v);
  const ascii=(start,end)=>String.fromCharCode(...b.slice(start,end));
  let valid=false;
  switch(file.type) {
    case 'image/png': valid=starts(137,80,78,71,13,10,26,10); break;
    case 'image/jpeg': valid=starts(255,216,255); break;
    case 'image/gif': valid=['GIF87a','GIF89a'].includes(ascii(0,6)); break;
    case 'image/webp': valid=ascii(0,4)==='RIFF'&&ascii(8,12)==='WEBP'; break;
    case 'image/avif': {
      if (b.length>=16 && ascii(4,8)==='ftyp') {
        const size=new DataView(b.buffer).getUint32(0);
        if(size>=16&&size<=file.size) {
          valid=['avif','avis'].includes(ascii(8,12));
          for(let i=16;!valid&&i+4<=Math.min(size,b.length);i+=4) valid=['avif','avis'].includes(ascii(i,i+4));
        }
      }
      break;
    }
  }
  if(!valid) throw new UploadError('invalid_image_signature',415);
  return extensions[file.type];
}
