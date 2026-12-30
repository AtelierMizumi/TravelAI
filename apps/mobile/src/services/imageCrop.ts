/** Crop geometry shared by web and native. Rectangles are in pixels of the displayed photo. */
export interface ImageSize {
  width: number;
  height: number;
}
export interface CropRect extends ImageSize {
  x: number;
  y: number;
}
export interface CropView {
  /** Width / height of the frame; null keeps the shape of the photo. */
  aspect: number | null;
  zoom: number;
  centerX: number;
  centerY: number;
}

const MAX_ZOOM = 6;
/** Smaller areas carry too little detail to recognise anything. */
const MIN_SIDE = 100;

function widestArea(image: ImageSize, aspect: number | null): ImageSize {
  const ratio = aspect ?? image.width / image.height;
  return image.width / image.height > ratio
    ? { width: image.height * ratio, height: image.height }
    : { width: image.width, height: image.width / ratio };
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

export function maxZoom(image: ImageSize, aspect: number | null): number {
  const area = widestArea(image, aspect);
  return clamp(Math.min(area.width, area.height) / MIN_SIDE, 1, MAX_ZOOM);
}

export function initialView(image: ImageSize, aspect: number | null = null): CropView {
  return { aspect, zoom: 1, centerX: image.width / 2, centerY: image.height / 2 };
}

/** The selected area, unrounded, for smooth drawing. */
export function cropRect(image: ImageSize, view: CropView): CropRect {
  const area = widestArea(image, view.aspect);
  const width = area.width / view.zoom;
  const height = area.height / view.zoom;
  return { x: view.centerX - width / 2, y: view.centerY - height / 2, width, height };
}

function keepInside(image: ImageSize, view: CropView): CropView {
  const { width, height } = cropRect(image, view);
  return {
    ...view,
    centerX: clamp(view.centerX, width / 2, image.width - width / 2),
    centerY: clamp(view.centerY, height / 2, image.height - height / 2),
  };
}

export function zoomBy(image: ImageSize, view: CropView, factor: number): CropView {
  return keepInside(image, { ...view, zoom: clamp(view.zoom * factor, 1, maxZoom(image, view.aspect)) });
}

/** Moves the photo under the frame by a distance measured on screen. */
export function panBy(image: ImageSize, view: CropView, dx: number, dy: number, frameWidth: number): CropView {
  if (frameWidth <= 0) return view;
  const pixelsPerPoint = cropRect(image, view).width / frameWidth;
  return keepInside(image, {
    ...view,
    centerX: view.centerX - dx * pixelsPerPoint,
    centerY: view.centerY - dy * pixelsPerPoint,
  });
}

/** Whole-pixel area that is safe to hand to a canvas or a native bitmap crop. */
export function exportRect(image: ImageSize, view: CropView): CropRect {
  const rect = cropRect(image, view);
  const width = clamp(Math.round(rect.width), 1, image.width);
  const height = clamp(Math.round(rect.height), 1, image.height);
  return {
    x: clamp(Math.round(rect.x), 0, image.width - width),
    y: clamp(Math.round(rect.y), 0, image.height - height),
    width,
    height,
  };
}

export function fitFrame(image: ImageSize, aspect: number | null, stage: ImageSize): ImageSize {
  const ratio = aspect ?? image.width / image.height;
  const width = Math.min(stage.width, stage.height * ratio);
  return { width, height: width / ratio };
}
