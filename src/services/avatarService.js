export const MAX_AVATAR_BYTES = 1048576
const formats = ['image/png', 'image/jpeg', 'image/webp']
export function validateAvatarReference(value) {
  if (value === null) return null
  if (typeof value !== 'string' || value.length > Math.ceil(MAX_AVATAR_BYTES / 3) * 4 + 40)
    throw new Error('Choose an image up to 1 MiB.')
  const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(value)
  if (!match) throw new Error('Choose a JPEG, PNG or WebP image.')
  let bytes
  try {
    bytes = atob(match[2])
  } catch {
    throw new Error('This image data is invalid.')
  }
  if (!bytes.length || bytes.length > MAX_AVATAR_BYTES)
    throw new Error('Choose an image up to 1 MiB.')
  const signature =
    match[1] === 'image/png'
      ? bytes.startsWith('\x89PNG\r\n\x1a\n')
      : match[1] === 'image/jpeg'
        ? bytes.startsWith('\xff\xd8\xff')
        : bytes.startsWith('RIFF') && bytes.slice(8, 12) === 'WEBP'
  if (!signature) throw new Error('The image content does not match its file type.')
  return value
}
function readData(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('This image could not be read.'))
    reader.onabort = () => reject(new Error('Image selection was cancelled.'))
    reader.readAsDataURL(file)
  })
}
function decodeImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image(),
      timer = setTimeout(() => {
        image.src = ''
        reject(new Error('Image decoding timed out. Try another file.'))
      }, 10000)
    image.onload = () => {
      clearTimeout(timer)
      resolve({ width: image.naturalWidth, height: image.naturalHeight })
    }
    image.onerror = () => {
      clearTimeout(timer)
      reject(new Error('This image could not be opened. Choose another image.'))
    }
    image.src = url
  })
}
export async function readAvatarFile(file, read = readData, decode = decodeImage) {
  if (!formats.includes(file.type) || file.size > MAX_AVATAR_BYTES || file.size === 0)
    throw new Error('Choose a JPEG, PNG or WebP image up to 1 MiB.')
  const value = validateAvatarReference(await read(file))
  const { width, height } = await decode(value)
  if (!width || !height || width > 4096 || height > 4096)
    throw new Error('Image dimensions must be between 1 and 4096 pixels per side.')
  return value
}
