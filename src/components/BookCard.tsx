import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import type { Book } from "@/lib/types";
import { toBn } from "@/lib/bn";

interface BookCardProps {
  book: Book;
}

export default function BookCard({ book }: BookCardProps) {
  return (
    <Link href={`/books/${book.slug}`} className="card card-hover book-card">
      <div
        className="book-cover"
        style={{
          background: `linear-gradient(145deg, ${book.cover_bg} 0%, #162420 120%)`,
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            right: -28,
            top: -28,
            width: 120,
            height: 120,
            borderRadius: "50%",
            border: `18px solid ${book.cover_accent}`,
            opacity: 0.14,
          }}
        />
        <div>
          <div className="book-cover-grade">{book.grade_name_bn}</div>
          <h3 className="book-cover-title">{book.title_bn}</h3>
          <span className="book-cover-subject">{book.subject_bn}</span>
        </div>

        <div className="book-cover-footer">
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <BookOpen size={13} />
            {toBn(book.chapter_count)}টি অধ্যায়
          </span>
          <span>এনসিটিবি পাঠ্যক্রম</span>
        </div>
      </div>

      <div className="book-card-info">
        <p className="book-card-desc">{book.description_bn}</p>
        <div className="book-card-stats">
          <span>{toBn(book.lesson_count)}টি ইন্টারঅ্যাকটিভ পাঠ</span>
          <ArrowRight size={15} />
        </div>
      </div>
    </Link>
  );
}
