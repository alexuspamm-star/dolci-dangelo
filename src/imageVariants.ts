export interface PhotoVariant {
  id: string;
  label: string;
  src: string;
}

const OUT_W = 800;
const OUT_H = 600;
const MAX_SOURCE = 900;

const makeCanvas = (width: number, height: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
};

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('image-load-failed'));
    image.src = src;
  });

/** Reads a file, shrinks it to a sane size and returns a WebP data URL. */
export const readPhotoFile = async (file: File) => {
  const url = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('file-read-failed'));
    reader.readAsDataURL(file);
  });

  const image = await loadImage(url);
  const scale = Math.min(1, MAX_SOURCE / Math.max(image.width, image.height));
  if (scale === 1) return url;

  const canvas = makeCanvas(
    Math.round(image.width * scale),
    Math.round(image.height * scale),
  );
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/webp', 0.9);
};

/**
 * Removes a flat studio background starting from the borders, then trims the
 * transparent border. Photos shot on a white tablecloth usually work; busy
 * backgrounds are kept as they are.
 */
const cutout = (image: HTMLImageElement) => {
  const canvas = makeCanvas(image.width, image.height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0);

  const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = frame;
  const { width, height } = canvas;

  const border: number[] = [];
  for (let x = 0; x < width; x += 2) {
    border.push((x + 0) * 4, (x + (height - 1) * width) * 4);
  }
  for (let y = 0; y < height; y += 2) {
    border.push((0 + y * width) * 4, (width - 1 + y * width) * 4);
  }

  let r = 0;
  let g = 0;
  let b = 0;
  for (const i of border) {
    r += data[i];
    g += data[i + 1];
    b += data[i + 2];
  }
  r /= border.length;
  g /= border.length;
  b /= border.length;

  let spread = 0;
  for (const i of border) {
    spread = Math.max(
      spread,
      Math.abs(data[i] - r),
      Math.abs(data[i + 1] - g),
      Math.abs(data[i + 2] - b),
    );
  }
  if (spread > 42) return { canvas, removed: false };

  const tolerance = 46;
  const total = width * height;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const close = (index: number) => {
    const i = index * 4;
    if (data[i + 3] < 24) return true;
    return (
      Math.abs(data[i] - r) <= tolerance &&
      Math.abs(data[i + 1] - g) <= tolerance &&
      Math.abs(data[i + 2] - b) <= tolerance
    );
  };

  const push = (index: number) => {
    if (visited[index] || !close(index)) return;
    visited[index] = 1;
    queue[tail++] = index;
  };

  for (let x = 0; x < width; x++) {
    push(x);
    push((height - 1) * width + x);
  }
  for (let y = 0; y < height; y++) {
    push(y * width);
    push(y * width + width - 1);
  }

  while (head < tail) {
    const index = queue[head++];
    const x = index % width;
    const y = (index - x) / width;
    data[index * 4 + 3] = 0;
    if (x > 0) push(index - 1);
    if (x < width - 1) push(index + 1);
    if (y > 0) push(index - width);
    if (y < height - 1) push(index + width);
  }

  if (tail / total < 0.12) return { canvas, removed: false };
  ctx.putImageData(frame, 0, 0);

  let minX = width;
  let maxX = -1;
  let minY = height;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return { canvas, removed: false };

  const trimmed = makeCanvas(maxX - minX + 1, maxY - minY + 1);
  trimmed.getContext('2d')!.drawImage(canvas, minX, minY, trimmed.width, trimmed.height, 0, 0, trimmed.width, trimmed.height);
  return { canvas: trimmed, removed: true };
};

const drawCutout = (source: HTMLCanvasElement, margin: number) => {
  const canvas = makeCanvas(OUT_W, OUT_H);
  const ctx = canvas.getContext('2d')!;
  const maxW = OUT_W * (1 - margin * 2);
  const maxH = OUT_H * (1 - margin * 2);
  const scale = Math.min(maxW / source.width, maxH / source.height);
  const width = source.width * scale;
  const height = source.height * scale;
  const top = OUT_H - margin * OUT_H * 0.7 - height;
  ctx.drawImage(source, (OUT_W - width) / 2, top, width, height);
  return canvas.toDataURL('image/webp', 0.84);
};

const drawFramed = (
  image: HTMLImageElement,
  zoom: number,
  focusY: number,
  warm: boolean,
) => {
  const canvas = makeCanvas(OUT_W, OUT_H);
  const ctx = canvas.getContext('2d')!;
  const scale = Math.max(OUT_W / image.width, OUT_H / image.height) * zoom;
  const sourceW = Math.min(image.width, OUT_W / scale);
  const sourceH = Math.min(image.height, OUT_H / scale);
  const sourceX = (image.width - sourceW) / 2;
  const sourceY = Math.min(
    Math.max(0, image.height * focusY - sourceH / 2),
    image.height - sourceH,
  );

  if (warm) {
    ctx.filter = 'brightness(1.04) saturate(1.08) sepia(0.12)';
  }
  ctx.drawImage(image, sourceX, sourceY, sourceW, sourceH, 0, 0, OUT_W, OUT_H);
  ctx.filter = 'none';

  if (warm) {
    ctx.fillStyle = 'rgba(255, 196, 132, 0.16)';
    ctx.fillRect(0, 0, OUT_W, OUT_H);
  }

  return canvas.toDataURL('image/webp', 0.84);
};

/** Builds five different proposals from the uploaded shots. */
export async function buildVariants(sources: string[]): Promise<PhotoVariant[]> {
  const images = await Promise.all(sources.map(loadImage));
  const cutouts = images.map((image) => cutout(image));
  const photo = (index: number) => images[index % images.length];
  const clean = (index: number) => cutouts[index % cutouts.length];

  const vetrina = clean(0).removed
    ? drawCutout(clean(0).canvas, 0.05)
    : drawFramed(photo(0), 1.04, 0.52, false);

  const second = clean(1);
  const piattino = second.removed
    ? drawCutout(second.canvas, 0.11)
    : drawFramed(photo(1), 1.1, 0.58, false);

  return [
    { id: 'vetrina', label: 'Vetrina', src: vetrina },
    {
      id: 'piattino',
      label: 'Sul piattino',
      src: piattino,
    },
    {
      id: 'primo-piano',
      label: 'Primo piano',
      src: drawFramed(photo(0), 1, 0.5, false),
    },
    {
      id: 'dettaglio',
      label: 'Dettaglio',
      src: drawFramed(photo(images.length - 1), 1.35, 0.6, false),
    },
    {
      id: 'luce-calda',
      label: 'Luce calda',
      src: drawFramed(photo(0), 1.06, 0.56, true),
    },
  ];
}
