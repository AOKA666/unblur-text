export type PrepareOptions = {
  /** 2 = default, 4 = Pro (small text). */
  scale: number;
  /** Unsharp mask strength, 0 disables. */
  sharpen: number;
  /** Contrast multiplier around mid-grey. */
  contrast: number;
  /** Adaptive threshold: best for washed-out scans, worst for photos. */
  binarize: boolean;
};

export type PreparedImage = {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  inverted: boolean;
  meanLuma: number;
};

const MAX_SIDE = 3200;

export async function fileToImage(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.decoding = "async";
      image.onload = () => resolve(image);
      image.onerror = () =>
        reject(new Error("That file could not be decoded as an image."));
      image.src = url;
    });
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }
}

function targetSize(width: number, height: number, scale: number) {
  const longSide = Math.max(width, height);
  let factor = scale;
  if (longSide * factor > MAX_SIDE) factor = MAX_SIDE / longSide;
  // Never shrink below ~1200px on the long side: OCR needs the pixels.
  if (longSide < 1200) factor = Math.max(factor, Math.min(scale, 1200 / longSide));
  return {
    width: Math.max(1, Math.round(width * factor)),
    height: Math.max(1, Math.round(height * factor)),
  };
}

/** Two-step resample: browsers do a much better job doubling than scaling 4× once. */
function resample(source: CanvasImageSource, sw: number, sh: number, dw: number, dh: number) {
  let current = document.createElement("canvas");
  current.width = sw;
  current.height = sh;
  const cctx = current.getContext("2d")!;
  cctx.drawImage(source, 0, 0, sw, sh);

  while (current.width * 2 <= dw && current.height * 2 <= dh) {
    const next = document.createElement("canvas");
    next.width = current.width * 2;
    next.height = current.height * 2;
    const ctx = next.getContext("2d")!;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(current, 0, 0, next.width, next.height);
    current = next;
  }

  const final = document.createElement("canvas");
  final.width = dw;
  final.height = dh;
  const fctx = final.getContext("2d")!;
  fctx.imageSmoothingEnabled = true;
  fctx.imageSmoothingQuality = "high";
  fctx.drawImage(current, 0, 0, dw, dh);
  return final;
}

function grayscaleAndContrast(data: Uint8ClampedArray, contrast: number) {
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) {
    const luma = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
    const adjusted = (luma - 128) * contrast + 128;
    const value = adjusted < 0 ? 0 : adjusted > 255 ? 255 : adjusted;
    data[i] = value;
    data[i + 1] = value;
    data[i + 2] = value;
    sum += value;
  }
  return sum / (data.length / 4);
}

function invert(data: Uint8ClampedArray) {
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 255 - data[i];
    data[i + 1] = 255 - data[i + 1];
    data[i + 2] = 255 - data[i + 2];
  }
}

function unsharp(width: number, height: number, data: Uint8ClampedArray, amount: number) {
  const source = new Uint8ClampedArray(data);
  const center = 1 + 4 * amount;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = (y * width + x) * 4;
      const up = i - width * 4;
      const down = i + width * 4;
      const left = i - 4;
      const right = i + 4;
      const value =
        source[i] * center -
        amount * (source[up] + source[down] + source[left] + source[right]);
      const v = value < 0 ? 0 : value > 255 ? 255 : value;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
    }
  }
}

/** Adaptive (local mean) threshold. Handles scans with uneven lighting. */
function adaptiveThreshold(
  width: number,
  height: number,
  data: Uint8ClampedArray,
  offset = 10,
) {
  const integral = new Float64Array((width + 1) * (height + 1));
  for (let y = 0; y < height; y++) {
    let rowSum = 0;
    for (let x = 0; x < width; x++) {
      rowSum += data[(y * width + x) * 4];
      integral[(y + 1) * (width + 1) + (x + 1)] =
        integral[y * (width + 1) + (x + 1)] + rowSum;
    }
  }

  const radius = Math.max(6, Math.round(Math.min(width, height) / 40));
  for (let y = 0; y < height; y++) {
    const y0 = Math.max(0, y - radius);
    const y1 = Math.min(height - 1, y + radius);
    for (let x = 0; x < width; x++) {
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(width - 1, x + radius);
      const area = (x1 - x0 + 1) * (y1 - y0 + 1);
      const total =
        integral[(y1 + 1) * (width + 1) + (x1 + 1)] -
        integral[y0 * (width + 1) + (x1 + 1)] -
        integral[(y1 + 1) * (width + 1) + x0] +
        integral[y0 * (width + 1) + x0];
      const mean = total / area;
      const i = (y * width + x) * 4;
      const value = data[i] > mean - offset ? 255 : 0;
      data[i] = value;
      data[i + 1] = value;
      data[i + 2] = value;
    }
  }
}

/** Removes lighting and shadow: subtract a wide box-blurred background, then lift. */
function flattenBackground(
  width: number,
  height: number,
  data: Uint8ClampedArray,
  radius: number,
  gain: number,
) {
  const integral = new Float64Array((width + 1) * (height + 1));
  for (let y = 0; y < height; y++) {
    let rowSum = 0;
    for (let x = 0; x < width; x++) {
      rowSum += data[(y * width + x) * 4];
      integral[(y + 1) * (width + 1) + (x + 1)] =
        integral[y * (width + 1) + (x + 1)] + rowSum;
    }
  }

  for (let y = 0; y < height; y++) {
    const y0 = Math.max(0, y - radius);
    const y1 = Math.min(height - 1, y + radius);
    for (let x = 0; x < width; x++) {
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(width - 1, x + radius);
      const area = (x1 - x0 + 1) * (y1 - y0 + 1);
      const total =
        integral[(y1 + 1) * (width + 1) + (x1 + 1)] -
        integral[y0 * (width + 1) + (x1 + 1)] -
        integral[(y1 + 1) * (width + 1) + x0] +
        integral[y0 * (width + 1) + x0];
      const i = (y * width + x) * 4;
      const value = (data[i] - total / area) * gain + 232;
      const v = value < 0 ? 0 : value > 255 ? 255 : value;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
    }
  }
}

export type DetailTile = {
  canvas: HTMLCanvasElement;
  /** Prepared-canvas pixel the tile starts at. */
  originX: number;
  originY: number;
  /** Upscale applied inside the tile: divide tile coordinates by it. */
  zoom: number;
};

/**
 * Cuts one region out of the prepared canvas and blows it up so each glyph gets
 * enough pixels for the LSTM reader. This is what makes a small photo readable:
 * scaling the whole page does nothing, scaling a 600 px crop does.
 */
export function cutDetailTile(
  source: HTMLCanvasElement,
  originX: number,
  originY: number,
  tileWidth: number,
  tileHeight: number,
  targetWidth: number,
): DetailTile {
  const zoom = targetWidth / tileWidth;
  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = Math.max(1, Math.round(tileHeight * zoom));
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    source,
    originX,
    originY,
    tileWidth,
    tileHeight,
    0,
    0,
    canvas.width,
    canvas.height,
  );

  const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = frame.data;
  grayscaleAndContrast(data, 1);
  flattenBackground(
    canvas.width,
    canvas.height,
    data,
    Math.max(8, Math.round(canvas.width / 40)),
    3,
  );
  unsharp(canvas.width, canvas.height, data, 0.25);
  ctx.putImageData(frame, 0, 0);

  return { canvas, originX, originY, zoom };
}

export function prepare(
  image: HTMLImageElement,
  options: PrepareOptions,
): PreparedImage {
  const { width, height } = targetSize(image.naturalWidth, image.naturalHeight, options.scale);
  const canvas = resample(image, image.naturalWidth, image.naturalHeight, width, height);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const frame = ctx.getImageData(0, 0, width, height);
  const data = frame.data;

  const meanLuma = grayscaleAndContrast(data, options.contrast);
  if (options.sharpen > 0) unsharp(width, height, data, options.sharpen);

  const inverted = options.binarize && meanLuma < 128;
  if (inverted) invert(data);
  if (options.binarize) adaptiveThreshold(width, height, data);

  ctx.putImageData(frame, 0, 0);
  return { canvas, width, height, inverted, meanLuma };
}

export function canvasToDataUrl(canvas: HTMLCanvasElement, quality = 0.86): string {
  return canvas.toDataURL("image/jpeg", quality);
}
