export const AVATAR_MAX_IMAGE_BYTES = 1 * 1024 * 1024
export const AVATAR_MAX_IMAGE_LABEL = '1MB'

export const getAvatarImageErrorMessage = (image: File): string | null => {
  if (!image.type.startsWith('image/')) {
    return 'Only image files are supported.'
  }

  if (image.size > AVATAR_MAX_IMAGE_BYTES) {
    return `Image is too large. Please use an image under ${AVATAR_MAX_IMAGE_LABEL}.`
  }

  return null
}

export const uploadAvatarImage = async (image: File): Promise<string> => {
  const validationError = getAvatarImageErrorMessage(image)
  if (validationError) {
    throw new Error(validationError)
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result)
        return
      }
      reject(new Error('Could not read image.'))
    }
    reader.onerror = () => reject(new Error('Could not read image.'))
    reader.readAsDataURL(image)
  })
}
