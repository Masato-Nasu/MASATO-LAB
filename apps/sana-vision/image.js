// 撮影画像を、認識モデルの入力(224×224)へ変換する。全体と中央70%の2枚を作る。
const SIZE = 224, MEAN = [0.48145466, 0.4578275, 0.40821073], STD = [0.26862954, 0.26130258, 0.27577711];
function shrink(source, sx, sy, side) {
  // 一度に縮めると細部が潰れるため、半分ずつ縮小する。
  let current = source, x = sx, y = sy, size = side;
  while (size / 2 >= SIZE) {
    const next = document.createElement('canvas');
    const half = Math.round(size / 2);
    next.width = next.height = half;
    const ctx = next.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(current, x, y, size, size, 0, 0, half, half);
    if (current !== source) current.width = current.height = 0; // iOSはすぐ解放しないとメモリ上限に達する
    current = next; x = y = 0; size = half;
  }
  const last = document.createElement('canvas');
  last.width = last.height = SIZE;
  const ctx = last.getContext('2d', {willReadFrequently: true});
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(current, x, y, size, size, 0, 0, SIZE, SIZE);
  const pixels = ctx.getImageData(0, 0, SIZE, SIZE).data;
  if (current !== source) current.width = current.height = 0;
  last.width = last.height = 0;
  return pixels;
}
function tensor(pixels) {
  const plane = SIZE * SIZE, out = new Float32Array(plane * 3);
  for (let i = 0; i < plane; i++)
    for (let c = 0; c < 3; c++) out[c * plane + i] = (pixels[i * 4 + c] / 255 - MEAN[c]) / STD[c];
  return out;
}
export function toInputs(square) {
  const side = square.width, inner = Math.round(side * 0.7), offset = (side - inner) / 2;
  return [tensor(shrink(square, 0, 0, side)), tensor(shrink(square, offset, offset, inner))];
}
// 画面の正方形と同じ範囲を切り出す。最大1024pxに抑えてメモリを守る。
export function toSquare(source, region, limit = 1024) {
  const size = Math.min(Math.round(region.side), limit);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, region.x, region.y, region.side, region.side, 0, 0, size, size);
  return canvas;
}
export function centre(width, height) {
  const side = Math.min(width, height);
  return {x: (width - side) / 2, y: (height - side) / 2, side};
}
