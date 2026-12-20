import { Download, ExternalLink, FileText } from 'lucide-react'
import { useEffect, useState } from 'react'
import { attachmentPath, canPreviewAttachment, formatAttachmentSize, type RequestAttachment } from '../../utils/FileAttachments'

type ClaimAttachmentsProps = {
  attachments: readonly RequestAttachment[]
  employee: string
}

export function AttachmentDownloads({ attachments }: Pick<ClaimAttachmentsProps, 'attachments'>) {
  return attachments.map((file) => (
    <div key={file.id}>
      <a href={attachmentPath(file)} download={file.name}>
        <Download size={12} aria-hidden="true" /> {file.name}
      </a>
    </div>
  ))
}

function AttachmentRow({ file, employee }: { file: RequestAttachment; employee: string }) {
  const [fileUrl, setFileUrl] = useState<string>()
  const [error, setError] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    let url: string | undefined
    async function loadPreview() {
      try {
        const response = await fetch(attachmentPath(file), {
          signal: controller.signal, credentials: 'same-origin', cache: 'no-store', headers: { 'X-HRFlow': '1' },
        })
        if (response.status === 401) window.dispatchEvent(new Event('session-expired'))
        if (!response.ok || !canPreviewAttachment(file.type) || response.headers.get('Content-Type')?.split(';')[0] !== file.type) throw new Error()
        const blob = await response.blob()
        if (controller.signal.aborted) return
        url = URL.createObjectURL(blob)
        setFileUrl(url)
      } catch {
        if (!controller.signal.aborted) setError(true)
      }
    }
    void loadPreview()
    return () => {
      controller.abort()
      if (url) URL.revokeObjectURL(url)
    }
  }, [file])

  return (
    <li className="attachment-list-item">
      <span className="attachment-file-icon" aria-hidden="true"><FileText size={17} /></span>
      <div className="attachment-file-details">
        <strong className="attachment-file-name">{file.name}</strong>
        <span className="attachment-file-size">{formatAttachmentSize(file.size)} · Submitted by {employee}</span>
      </div>
      <div className="attachment-actions">
        {error ? <span role="alert">Could not load file.</span> : fileUrl ? (
          <a className="attachment-action" href={fileUrl} target="_blank" rel="noopener noreferrer"
            aria-label={`View file ${file.name} (opens in a new tab)`}>
            <ExternalLink size={14} aria-hidden="true" /> View file
          </a>
        ) : <span role="status">Loading file…</span>}
        {fileUrl && <a className="attachment-action" href={attachmentPath(file)} download={file.name} title="Download attachment">
          <Download size={14} aria-hidden="true" /> Download
        </a>}
      </div>
    </li>
  )
}

export function ClaimAttachments({ attachments, employee }: ClaimAttachmentsProps) {
  return (
    <section className="reimbursement-attachments" aria-labelledby="claim-attachments-title">
      <h3 id="claim-attachments-title">Supporting documents</h3>
      {attachments.length > 0 ? (
        <ul className="attachment-list">
          {attachments.map((file) => <AttachmentRow key={file.id} file={file} employee={employee} />)}
        </ul>
      ) : (
        <p className="attachment-empty-state">No supporting documents attached.</p>
      )}
    </section>
  )
}
