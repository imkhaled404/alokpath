import { query, queryOne } from "./db";
import type {
  Book,
  Chapter,
  CommunityVideo,
  Grade,
  Lesson,
  PaymentRecord,
  SubscriptionPlan,
} from "./types";

export interface PlatformStats {
  grades: number;
  books: number;
  chapters: number;
  lessons: number;
  approvedVideos: number;
  users: number;
}

export async function getPlatformStats(): Promise<PlatformStats> {
  const [counts] = await query<{
    grades: number;
    books: number;
    chapters: number;
    lessons: number;
    approved_videos: number;
    users: number;
  }>(`
    SELECT
      (SELECT COUNT(*)::int FROM grades) AS grades,
      (SELECT COUNT(*)::int FROM books) AS books,
      (SELECT COUNT(*)::int FROM chapters) AS chapters,
      (SELECT COUNT(*)::int FROM lessons) AS lessons,
      (SELECT COUNT(*)::int FROM community_videos WHERE status = 'approved') AS approved_videos,
      (SELECT COUNT(*)::int FROM users) AS users
  `);
  return {
    grades: counts?.grades ?? 10,
    books: counts?.books ?? 25,
    chapters: counts?.chapters ?? 35,
    lessons: counts?.lessons ?? 35,
    approvedVideos: counts?.approved_videos ?? 8,
    users: counts?.users ?? 2,
  };
}

export async function getGradesWithCounts(stream?: string): Promise<Grade[]> {
  if (stream && stream !== "all") {
    return query<Grade>(
      `SELECT g.*,
        COUNT(DISTINCT b.id)::int AS book_count,
        COUNT(DISTINCT l.id)::int AS ready_lessons_count
       FROM grades g
       LEFT JOIN books b ON b.grade_id = g.id AND b.stream = $1
       LEFT JOIN chapters c ON c.book_id = b.id
       LEFT JOIN lessons l ON l.chapter_id = c.id
       GROUP BY g.id
       ORDER BY g.order_index ASC`,
      [stream]
    );
  }
  return query<Grade>(
    `SELECT g.*,
      COUNT(DISTINCT b.id)::int AS book_count,
      COUNT(DISTINCT l.id)::int AS ready_lessons_count
     FROM grades g
     LEFT JOIN books b ON b.grade_id = g.id
     LEFT JOIN chapters c ON c.book_id = b.id
     LEFT JOIN lessons l ON l.chapter_id = c.id
     GROUP BY g.id
     ORDER BY g.order_index ASC`
  );
}

export async function getBooks(filters?: {
  gradeSlug?: string;
  stream?: string;
  featuredOnly?: boolean;
  search?: string;
}): Promise<Book[]> {
  const clauses: string[] = [];
  const params: unknown[] = [];

  if (filters?.gradeSlug && filters.gradeSlug !== "all") {
    params.push(filters.gradeSlug);
    clauses.push(`g.slug = $${params.length}`);
  }
  if (filters?.stream && filters.stream !== "all") {
    params.push(filters.stream);
    clauses.push(`b.stream = $${params.length}`);
  }
  if (filters?.featuredOnly) {
    clauses.push(`b.is_featured = TRUE`);
  }
  if (filters?.search && filters.search.trim()) {
    params.push(`%${filters.search.trim()}%`);
    clauses.push(
      `(b.title_bn ILIKE $${params.length} OR b.subject_bn ILIKE $${params.length} OR g.name_bn ILIKE $${params.length})`
    );
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
  return query<Book>(
    `SELECT b.*, g.slug AS grade_slug, g.name_bn AS grade_name_bn, g.age_group,
      COUNT(DISTINCT c.id)::int AS chapter_count,
      COUNT(DISTINCT l.id)::int AS lesson_count
     FROM books b
     JOIN grades g ON g.id = b.grade_id
     LEFT JOIN chapters c ON c.book_id = b.id
     LEFT JOIN lessons l ON l.chapter_id = c.id
     ${where}
     GROUP BY b.id, g.id
     ORDER BY g.order_index ASC, b.is_featured DESC, b.id ASC`,
    params
  );
}

export async function getBookWithChapters(slug: string): Promise<{
  book: Book;
  chapters: (Chapter & { lessons: Pick<Lesson, "id" | "slug" | "lesson_number" | "title_bn" | "duration_minutes" | "is_free">[] })[];
} | null> {
  const book = await queryOne<Book>(
    `SELECT b.*, g.slug AS grade_slug, g.name_bn AS grade_name_bn, g.age_group,
      COUNT(DISTINCT c.id)::int AS chapter_count,
      COUNT(DISTINCT l.id)::int AS lesson_count
     FROM books b
     JOIN grades g ON g.id = b.grade_id
     LEFT JOIN chapters c ON c.book_id = b.id
     LEFT JOIN lessons l ON l.chapter_id = c.id
     WHERE b.slug = $1
     GROUP BY b.id, g.id`,
    [slug]
  );
  if (!book) return null;

  const chapters = await query<Chapter>(
    `SELECT * FROM chapters WHERE book_id = $1 ORDER BY chapter_number ASC`,
    [book.id]
  );

  const lessons = await query<{
    id: number;
    chapter_id: number;
    slug: string;
    lesson_number: number;
    title_bn: string;
    duration_minutes: number;
    is_free: boolean;
  }>(
    `SELECT l.id, l.chapter_id, l.slug, l.lesson_number, l.title_bn, l.duration_minutes, l.is_free
     FROM lessons l
     JOIN chapters c ON c.id = l.chapter_id
     WHERE c.book_id = $1
     ORDER BY c.chapter_number ASC, l.lesson_number ASC`,
    [book.id]
  );

  const byChapter = new Map<number, typeof lessons>();
  for (const l of lessons) {
    const list = byChapter.get(l.chapter_id) ?? [];
    list.push(l);
    byChapter.set(l.chapter_id, list);
  }

  return {
    book,
    chapters: chapters.map((ch) => ({
      ...ch,
      lessons: byChapter.get(ch.id) ?? [],
    })),
  };
}

export async function getLessonBySlug(slug: string): Promise<Lesson | null> {
  return queryOne<Lesson>(
    `SELECT l.*,
      c.title_bn AS chapter_title_bn,
      c.chapter_number,
      b.slug AS book_slug,
      b.title_bn AS book_title_bn,
      g.slug AS grade_slug,
      g.name_bn AS grade_name_bn,
      g.age_group
     FROM lessons l
     JOIN chapters c ON c.id = l.chapter_id
     JOIN books b ON b.id = c.book_id
     JOIN grades g ON g.id = b.grade_id
     WHERE l.slug = $1`,
    [slug]
  );
}

export async function getCommunityVideos(options?: {
  status?: "approved" | "pending" | "rejected" | "all";
  lessonId?: number;
  maskUrl?: boolean;
}): Promise<CommunityVideo[]> {
  const clauses: string[] = [];
  const params: unknown[] = [];
  if (options?.status && options.status !== "all") {
    params.push(options.status);
    clauses.push(`cv.status = $${params.length}`);
  }
  if (options?.lessonId) {
    params.push(options.lessonId);
    clauses.push(`cv.lesson_id = $${params.length}`);
  }
  const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
  const rows = await query<CommunityVideo>(
    `SELECT cv.*,
      l.title_bn AS lesson_title_bn,
      l.slug AS lesson_slug,
      b.title_bn AS book_title_bn,
      g.name_bn AS grade_name_bn
     FROM community_videos cv
     LEFT JOIN lessons l ON l.id = cv.lesson_id
     LEFT JOIN chapters c ON c.id = l.chapter_id
     LEFT JOIN books b ON b.id = c.book_id
     LEFT JOIN grades g ON g.id = b.grade_id
     ${where}
     ORDER BY cv.episode_number ASC, cv.created_at DESC`,
    params
  );
  if (options?.maskUrl) {
    return rows.map((r) => ({ ...r, video_url: "" }));
  }
  return rows;
}

export async function getSubscriptionPlans(): Promise<SubscriptionPlan[]> {
  return query<SubscriptionPlan>(
    `SELECT * FROM subscription_plans WHERE is_active = TRUE ORDER BY price_bdt ASC`
  );
}

export async function getRecentPayments(): Promise<PaymentRecord[]> {
  return query<PaymentRecord>(
    `SELECT p.*, COALESCE(p.invoice_no, 'INV-2026-' || LPAD((1000 + p.id)::text, 4, '0')) AS invoice_no,
      u.name AS user_name, u.phone AS user_phone,
      COALESCE(u.user_uid, 'AP-2026-' || LPAD((1000 + u.id)::text, 4, '0')) AS user_uid,
      sp.name_bn AS plan_name_bn
     FROM payments p
     JOIN users u ON u.id = p.user_id
     LEFT JOIN subscription_plans sp ON sp.code = p.plan_code
     ORDER BY p.created_at DESC
     LIMIT 60`
  );
}

export async function getUserPayments(userId: number): Promise<PaymentRecord[]> {
  return query<PaymentRecord>(
    `SELECT p.*, COALESCE(p.invoice_no, 'INV-2026-' || LPAD((1000 + p.id)::text, 4, '0')) AS invoice_no,
      u.name AS user_name, u.phone AS user_phone,
      COALESCE(u.user_uid, 'AP-2026-' || LPAD((1000 + u.id)::text, 4, '0')) AS user_uid,
      sp.name_bn AS plan_name_bn
     FROM payments p
     JOIN users u ON u.id = p.user_id
     LEFT JOIN subscription_plans sp ON sp.code = p.plan_code
     WHERE p.user_id = $1
     ORDER BY p.created_at DESC`,
    [userId]
  );
}

export async function getUserProgress(userId: number) {
  return query<{
    lesson_id: number;
    lesson_slug: string;
    lesson_title_bn: string;
    book_title_bn: string;
    grade_name_bn: string;
    completed: boolean;
    quiz_score: number;
    updated_at: string;
  }>(
    `SELECT up.lesson_id, l.slug AS lesson_slug, l.title_bn AS lesson_title_bn,
      b.title_bn AS book_title_bn, g.name_bn AS grade_name_bn,
      up.completed, up.quiz_score, up.updated_at
     FROM user_progress up
     JOIN lessons l ON l.id = up.lesson_id
     JOIN chapters c ON c.id = l.chapter_id
     JOIN books b ON b.id = c.book_id
     JOIN grades g ON g.id = b.grade_id
     WHERE up.user_id = $1
     ORDER BY up.updated_at DESC`,
    [userId]
  );
}

export async function searchLessonsAndBooks(q: string) {
  const term = `%${q.trim()}%`;
  const [books, lessons] = await Promise.all([
    query<{ slug: string; title_bn: string; grade_name_bn: string; subject_bn: string }>(
      `SELECT b.slug, b.title_bn, g.name_bn AS grade_name_bn, b.subject_bn
       FROM books b JOIN grades g ON g.id = b.grade_id
       WHERE b.title_bn ILIKE $1 OR b.subject_bn ILIKE $1 OR g.name_bn ILIKE $1
       LIMIT 6`,
      [term]
    ),
    query<{ slug: string; title_bn: string; book_title_bn: string; grade_name_bn: string }>(
      `SELECT l.slug, l.title_bn, b.title_bn AS book_title_bn, g.name_bn AS grade_name_bn
       FROM lessons l
       JOIN chapters c ON c.id = l.chapter_id
       JOIN books b ON b.id = c.book_id
       JOIN grades g ON g.id = b.grade_id
       WHERE l.title_bn ILIKE $1 OR c.title_bn ILIKE $1 OR b.title_bn ILIKE $1
       LIMIT 8`,
      [term]
    ),
  ]);
  return { books, lessons };
}

export interface AdminLessonRow {
  id: number;
  slug: string;
  title_bn: string;
  is_free: boolean;
  duration_minutes: number;
  chapter_number: number;
  chapter_title_bn: string;
  book_id: number;
  book_title_bn: string;
  grade_name_bn: string;
}

export async function getAdminLessons(): Promise<AdminLessonRow[]> {
  return query<AdminLessonRow>(
    `SELECT l.id, l.slug, l.title_bn, l.is_free, l.duration_minutes,
      c.chapter_number, c.title_bn AS chapter_title_bn,
      b.id AS book_id, b.title_bn AS book_title_bn,
      g.name_bn AS grade_name_bn
     FROM lessons l
     JOIN chapters c ON c.id = l.chapter_id
     JOIN books b ON b.id = c.book_id
     JOIN grades g ON g.id = b.grade_id
     ORDER BY g.order_index ASC, b.id ASC, c.chapter_number ASC, l.lesson_number ASC`
  );
}

export interface AdminUserRow {
  id: number;
  user_uid: string;
  name: string;
  phone: string;
  role: "student" | "parent" | "teacher" | "admin";
  grade_slug: string | null;
  guardian_name: string | null;
  plan: string;
  subscription_expires_at: string | null;
  created_at: string;
  completed_lessons: number;
}

export async function getAdminUsers(): Promise<AdminUserRow[]> {
  return query<AdminUserRow>(
    `SELECT u.id, COALESCE(u.user_uid, 'AP-2026-' || LPAD((1000 + u.id)::text, 4, '0')) AS user_uid,
      u.name, u.phone, u.role, u.grade_slug, u.guardian_name, u.plan,
      u.subscription_expires_at, u.created_at,
      COUNT(up.id) FILTER (WHERE up.completed = TRUE)::int AS completed_lessons
     FROM users u
     LEFT JOIN user_progress up ON up.user_id = u.id
     GROUP BY u.id
     ORDER BY u.created_at DESC
     LIMIT 100`
  );
}

export async function getSecurityAuditLogs() {
  return query<{
    id: number;
    event_type: string;
    severity: "info" | "warning" | "critical";
    actor_user_id: number | null;
    actor_label: string | null;
    ip_address: string | null;
    user_agent: string | null;
    details_bn: string;
    created_at: string;
  }>(
    `SELECT * FROM security_audit_logs ORDER BY created_at DESC LIMIT 40`
  );
}

