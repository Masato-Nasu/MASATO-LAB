
import {requireAdmin} from '../_admin-access.js';
import {readImageForm,validateImage,UploadError} from '../_image-upload.js';
function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store"
    }
  });
}

function sanitizeFilename(name = "image") {
  const dot = name.lastIndexOf(".");
  const ext = dot >= 0 ? name.slice(dot + 1).toLowerCase() : "bin";
  const base = (dot >= 0 ? name.slice(0, dot) : name)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "") || "image";
  return { base, ext: ext || "bin" };
}

export async function onRequestPost(context) {
  const denied = await requireAdmin(context.request,context.env);
  if (denied) return denied;
  try {
    const bucket = context.env.MEDIA;
    if (!bucket) {
      return json({ ok: false, error: "missing_r2_binding" }, 500);
    }

    const publicBase = context.env.R2_PUBLIC_BASE_URL;
    if (!publicBase) {
      return json({ ok: false, error: "missing_public_base_url" }, 500);
    }

    const form = await readImageForm(context.request);
    const file = form.get("file");
    const kind = String(form.get("kind") || "asset").toLowerCase();

    if (!(file instanceof File)) {
      return json({ ok: false, error: "missing_file" }, 400);
    }

    const allowedKind = kind === "memory" ? "memory" : kind === "tools" ? "tools" : "portfolio";
    const ext = await validateImage(file);
    const { base } = sanitizeFilename(file.name);
    const safeBase = base.slice(0,100);
    const now = new Date();
    const stamp = now.toISOString().replace(/[:.]/g, "-");
    const key = `${allowedKind}/${stamp}-${safeBase}-${crypto.randomUUID()}.${ext}`;

    await bucket.put(key, file.stream(), {
      httpMetadata: {
        contentType: file.type || "application/octet-stream"
      }
    });

    const cleanBase = String(publicBase).replace(/\/+$/, "");
    return json({
      ok: true,
      key,
      url: `${cleanBase}/${key}`
    });
  } catch (error) {
    if (error instanceof UploadError) return json({ok:false,error:error.message},error.status);
    console.error("upload failed", error);
    return json({ ok: false, error: "upload_failed" }, 500);
  }
}
