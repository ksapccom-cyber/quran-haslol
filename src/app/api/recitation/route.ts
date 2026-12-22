import { NextRequest, NextResponse } from "next/server"

// تحليل صفحة كاملة قد يستغرق أكثر من دقيقة (صوت طويل + نموذج CPU)
export const maxDuration = 60;

const BACKEND_URL = process.env.RECITATION_BACKEND_URL || "http://localhost:8765"

export async function GET() {
  try {
    const res = await fetch(`${BACKEND_URL}/api/health`, { signal: AbortSignal.timeout(3000) })
    const data = await res.json()
    return NextResponse.json(data)
  } catch {
    return NextResponse.json({ status: "error", model_loaded: false, message: "Backend not available" }, { status: 503 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData()
    const audio = formData.get("audio") as Blob | null
    const reference = formData.get("reference") as string | null

    if (!audio) {
      return NextResponse.json({ error: "Audio file required" }, { status: 400 })
    }

    const backendForm = new FormData()
    backendForm.append("audio", audio, "recording.wav")
    if (reference) backendForm.append("reference", reference)

    const res = await fetch(`${BACKEND_URL}/api/transcribe`, {
      method: "POST",
      body: backendForm,
      signal: AbortSignal.timeout(115000),
    })

    if (!res.ok) {
      const err = await res.text()
      return NextResponse.json({ error: `Backend error: ${err}` }, { status: res.status })
    }

    const data = await res.json()
    return NextResponse.json(data)
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
