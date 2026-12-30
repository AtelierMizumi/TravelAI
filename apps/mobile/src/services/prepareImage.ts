import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { Platform } from "react-native";

import type { CropRect, ImageSize } from "./imageCrop";
import { MAX_SIDE, measureWebImage, prepareWebImage } from "./webImage";

export interface Photo extends ImageSize {
  uri: string;
}

/**
 * Turns a picked photo, or one area of it, into the JPEG the server accepts.
 * Browsers shrink the photo straight into a small canvas (large photos broke the generic
 * manipulator); native normalizes HEIC and other phone formats.
 */
export async function prepareImage(photo: Photo, crop?: CropRect): Promise<string> {
  if (Platform.OS === "web") return prepareWebImage(photo.uri, crop);
  const context = ImageManipulator.manipulate(photo.uri);
  if (crop) {
    context.crop({ originX: crop.x, originY: crop.y, width: crop.width, height: crop.height });
  }
  const size = crop ?? photo;
  if (Math.max(size.width, size.height) > MAX_SIDE) {
    context.resize(size.width >= size.height ? { width: MAX_SIDE } : { height: MAX_SIDE });
  }
  const rendered = await context.renderAsync();
  const prepared = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: 0.85 });
  return prepared.uri;
}

/** Size of the photo as displayed, after EXIF rotation. */
export async function measureImage(uri: string): Promise<ImageSize> {
  if (Platform.OS === "web") return measureWebImage(uri);
  const { width, height } = await ImageManipulator.manipulate(uri).renderAsync();
  return { width, height };
}
