export interface RecitationResult {
  transcription: string
  reference?: string
  words?: WordScore[]
  correct?: number
  total?: number
  percentage?: number
}

export interface WordScore {
  reference: string
  detected: string
  similarity: number
  status: "correct" | "warning" | "wrong"
}

export async function checkBackendHealth(): Promise<boolean> {
  try {
    const res = await fetch("/api/recitation", { signal: AbortSignal.timeout(3000) })
    const data = await res.json()
    return data.model_loaded === true
  } catch {
    return false
  }
}

export async function evaluateRecitation(
  audioBlob: Blob,
  referenceText?: string,
): Promise<RecitationResult> {
  const formData = new FormData()
  formData.append("audio", audioBlob, "recording.wav")
  if (referenceText) formData.append("reference", referenceText)

  const res = await fetch("/api/recitation", {
    method: "POST",
    body: formData,
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }))
    throw new Error(err.error || `HTTP ${res.status}`)
  }

  return res.json()
}

export function recordAudio(): Promise<Blob> {
  return new Promise((resolve, reject) => {
    navigator.mediaDevices.getUserMedia({ audio: true })
      .then((stream) => {
        const mediaRecorder = new MediaRecorder(stream, { mimeType: "audio/webm" })
        const chunks: BlobPart[] = []

        mediaRecorder.ondataavailable = (e) => chunks.push(e.data)
        mediaRecorder.onstop = () => {
          stream.getTracks().forEach((t) => t.stop())
          const blob = new Blob(chunks, { type: "audio/webm" })
          resolve(blob)
        }
        mediaRecorder.onerror = () => {
          stream.getTracks().forEach((t) => t.stop())
          reject(new Error("Recording failed"))
        }

        mediaRecorder.start()
        setTimeout(() => mediaRecorder.stop(), 8000)
      })
      .catch(() => reject(new Error("Microphone access denied")))
  })
}
