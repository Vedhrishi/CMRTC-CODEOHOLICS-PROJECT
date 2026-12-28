// Only PNG posters. Read IHDR before accepting the dimensions. Never serve as HTML.
export function validPoster(bytes: Uint8Array) {
  if (bytes.length < 45 || bytes.length > 2097152) return false
  const header = [137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82]
  const end = [0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130]
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length)
  const w = view.getUint32(16),
    h = view.getUint32(20)
  return (
    header.every((b, i) => bytes[i] === b) &&
    end.every((b, i) => bytes[bytes.length - 12 + i] === b) &&
    w > 0 &&
    h > 0 &&
    w <= 4096 &&
    h <= 4096
  )
}
