import type { Plan, Translation, TranslateItem } from "./schema";

async function send<T>(path: string, body: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("We could not connect. Check your internet and try again.");
  }
  const data = (await response.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!response.ok || !data) throw new Error(data?.error ?? "Something went wrong. Please try again.");
  return data;
}

export const simplifyText = (text: string) => send<{ plan?: Plan; notDischarge?: true }>("/api/simplify", { text });

export const translateItems = (language: string, items: TranslateItem[]) =>
  send<Translation>("/api/translate", { language, items });

export const transcribePhoto = async (file: File) =>
  send<{ text: string; readable: boolean }>("/api/transcribe", { mediaType: "image/jpeg", data: await toJpeg(file) });

const MAX_EDGE = 2200;

/** Shrinks the photo and redraws it, which also drops hidden data such as location. */
async function toJpeg(file: File): Promise<string> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error(`We could not open "${file.name}". Please use a JPG or PNG photo.`);
  }
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.85).split(",")[1]!;
}
