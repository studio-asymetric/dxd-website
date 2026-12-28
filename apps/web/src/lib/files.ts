/** Photos from a phone are 3 to 12 MB each; a readable page needs far less. */
const MAX_EDGE = 2200;
const SMALL_ENOUGH = 1_000_000;
/** The API takes files up to this size. */
export const MAX_FILE = 10_000_000;
/** All attachments of one application together. nginx.conf allows 30 MB, which leaves room for the base64 overhead. */
export const MAX_TOTAL = 20_000_000;

/** Shrinks a photo before it is sent over mobile data. Anything the browser cannot read as a picture stays as it is. */
export async function shrinkPhoto(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  const accepted = ["image/jpeg", "image/png"].includes(file.type); // the API takes these as they are, not WebP or GIF
  if (accepted && file.size <= SMALL_ENOUGH) return file;
  try {
    const img = await createImageBitmap(file);
    const k = Math.min(1, MAX_EDGE / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * k);
    canvas.height = Math.round(img.height * k);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff"; // transparent PNGs would turn black in a JPEG
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    img.close();
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", 0.82));
    return blob && (!accepted || blob.size < file.size) ? new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}

export const toBase64 = (file: File) => new Promise<string>((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(String(r.result).split(",")[1] ?? "");
  r.onerror = () => rej(r.error);
  r.readAsDataURL(file);
});
