import {requireAdmin} from '../_admin-access.js';
import {readImageForm,validateImage,UploadError} from '../_image-upload.js';
function json(data, status = 200) {
  return Response.json(data, { status, headers: { 'cache-control': 'no-store' } });
}

export async function onRequestPost({ request, env }) {
  const denied = await requireAdmin(request,env);
  if (denied) return denied;
  if (!env.MEDIA) return json({ ok: false, error: '画像の保存先が設定されていません' }, 500);
  try {
    const form = await readImageForm(request);
    const file = form.get('file');
    const ext = await validateImage(file);
    const key = `about/${crypto.randomUUID()}.${ext}`;
    await env.MEDIA.put(key, file.stream(), { httpMetadata: { contentType: file.type } });
    return json({ ok: true, url: `/media/${key}` });
  } catch (error) {
    if (error instanceof UploadError) return json({ok:false,error:error.status===413?'10MB以下の写真を選んでください':'対応している画像形式を選んでください'},error.status);
    console.error('Profile photo upload failed', error);
    return json({ ok: false, error: '画像の保存に失敗しました' }, 500);
  }
}
