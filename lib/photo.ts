type Picture = { source: CanvasImageSource; width: number; height: number; done: () => void };

async function open(file: File): Promise<Picture> {
  try {
    const bitmap = await createImageBitmap(file);
    return { source: bitmap, width: bitmap.width, height: bitmap.height, done: () => bitmap.close() };
  } catch {
    // Some phones can show a photo format that createImageBitmap can't read.
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
    } catch (error) {
      URL.revokeObjectURL(url);
      throw error;
    }
    return { source: image, width: image.naturalWidth, height: image.naturalHeight, done: () => URL.revokeObjectURL(url) };
  }
}

/** Shrinks a photo so it sends quickly on bad signal. */
export async function shrinkPhoto(file: File, maxSide = 1200): Promise<string> {
  const picture = await open(file);
  const scale = Math.min(1, maxSide / Math.max(picture.width, picture.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  canvas.getContext("2d")!.drawImage(picture.source, 0, 0, canvas.width, canvas.height);
  picture.done();
  return canvas.toDataURL("image/jpeg", 0.8);
}
