import { NextResponse } from "next/server";
import { searchLessonsAndBooks } from "@/lib/queries";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") ?? "";
  if (q.trim().length < 1) {
    return NextResponse.json({ books: [], lessons: [] });
  }
  const results = await searchLessonsAndBooks(q);
  return NextResponse.json(results);
}
