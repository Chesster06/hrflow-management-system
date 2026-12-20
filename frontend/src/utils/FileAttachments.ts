const attachmentSizeUnits = ['B', 'KB', 'MB', 'GB'] as const

export function formatAttachmentSize(fileSizeInBytes: number): string {
  if (fileSizeInBytes < 1024) {
    return `${fileSizeInBytes} B`
  }

  let readableFileSize = fileSizeInBytes
  let sizeUnitIndex = 0

  while (readableFileSize >= 1024 && sizeUnitIndex < attachmentSizeUnits.length - 1) {
    readableFileSize /= 1024
    sizeUnitIndex += 1
  }

  const decimalPlaces = readableFileSize >= 10 ? 0 : 1
  const formattedFileSize = readableFileSize.toFixed(decimalPlaces).replace(/\.0$/, '')

  return `${formattedFileSize} ${attachmentSizeUnits[sizeUnitIndex]}`
}

export type RequestAttachment = {
  id: string
  name: string
  size: number
  type: 'application/pdf' | 'image/jpeg' | 'image/png'
}

export const allowedAttachmentTypes = 'application/pdf,image/jpeg,image/png'
export const attachmentHint = 'Up to 5 PDF, PNG or JPEG files. Maximum 5 MB each and 10 MB total.'

export function canPreviewAttachment(type: string) {
  return type === 'text/plain' || allowedAttachmentTypes.split(',').includes(type)
}

export function attachmentPath(file: RequestAttachment) {
  return '/api/v1/requests/attachments/' + encodeURIComponent(file.id)
}

export function selectedFiles(form: FormData, field: string) {
  return form.getAll(field).filter((item): item is File => typeof item !== 'string' && item.name !== '')
}

function readFile(file: File) {
  return new Promise<{ name: string; type: string; base64: string }>((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read the selected file. Please select it again.'))
    reader.onload = () => {
      const base64 = String(reader.result).split(',')[1]
      resolve({ name: file.name, type: file.type, base64 })
    }
    reader.readAsDataURL(file)
  })
}

export function encodeFiles(files: File[]) {
  const totalBytes = files.reduce((sum, file) => sum + file.size, 0)
  if (files.length > 5 || totalBytes > 10 * 1024 * 1024 || files.some((file) => file.size > 5 * 1024 * 1024)) {
    throw new Error(attachmentHint)
  }
  if (files.some((file) => file.size === 0 || !allowedAttachmentTypes.split(',').includes(file.type))) {
    throw new Error('Select a non-empty PDF, PNG or JPEG file.')
  }
  return Promise.all(files.map(readFile))
}
