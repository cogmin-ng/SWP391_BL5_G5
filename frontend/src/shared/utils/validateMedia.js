export async function validateMedia(file, kind) {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const image =
    (bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47) ||
    (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff);
  const mp3 =
    (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) ||
    (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
  if (file.size > (kind === "image" ? 2 : 5) * 1024 * 1024)
    throw new Error("Tệp vượt dung lượng được phép.");
  if (kind === "image" ? !image : !mp3)
    throw new Error("Nội dung tệp không đúng định dạng cho phép.");
}
