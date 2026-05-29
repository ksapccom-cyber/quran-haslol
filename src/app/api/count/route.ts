import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

function getFilePath() {
  if (process.env.VERCEL === "1") {
    return path.join("/tmp", "counter.json");
  }
  return path.join(process.cwd(), "counter.json");
}

async function readCount(): Promise<number> {
  try {
    const data = await fs.readFile(getFilePath(), "utf-8");
    return JSON.parse(data).count || 0;
  } catch {
    return 0;
  }
}

async function writeCount(count: number) {
  await fs.writeFile(getFilePath(), JSON.stringify({ count }), "utf-8");
}

export async function GET() {
  const count = await readCount();
  return NextResponse.json({ count });
}

export async function POST() {
  const count = await readCount();
  const newCount = count + 1;
  await writeCount(newCount);
  return NextResponse.json({ count: newCount });
}
