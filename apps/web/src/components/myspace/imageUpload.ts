export const MY_SPACE_MAX_IMAGE_BYTES = 2 * 1024 * 1024
export const MY_SPACE_MAX_IMAGE_LABEL = '2MB'

export const getMySpaceImageErrorMessage = (image: File): string | null => {
  if (!image.type.startsWith('image/')) {
    return 'Only image files are supported.'
  }

  if (image.size > MY_SPACE_MAX_IMAGE_BYTES) {
    return `Image is too large. Please use an image under ${MY_SPACE_MAX_IMAGE_LABEL}.`
  }

  return null
}

export const uploadMySpaceImage = async (image: File): Promise<string> => {
  const validationError = getMySpaceImageErrorMessage(image)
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

export const createMySpaceImageUploadHandler = (
  onError?: (message: string) => void,
): ((image: File) => Promise<string>) => {
  return async (image: File) => {
    try {
      return await uploadMySpaceImage(image)
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Could not upload image. Please try again.'
      onError?.(message)
      throw error
    }
  }
}
