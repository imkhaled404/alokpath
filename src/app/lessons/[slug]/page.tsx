import { notFound } from "next/navigation";
import { getCommunityVideos, getLessonBySlug } from "@/lib/queries";
import { getCurrentUser, getPlatformSettings, hasActivePaidPlan } from "@/lib/auth";
import { queryOne } from "@/lib/db";
import LessonStudio from "@/components/lesson/LessonStudio";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ slug: string }>;
}

export default async function LessonPage({ params }: Props) {
  const { slug } = await params;
  const [lesson, user, settings] = await Promise.all([
    getLessonBySlug(slug),
    getCurrentUser(),
    getPlatformSettings(),
  ]);

  if (!lesson) notFound();

  const [communityVideos, progressRow] = await Promise.all([
    getCommunityVideos({ status: "approved", lessonId: lesson.id, maskUrl: true }),
    user
      ? queryOne<{ completed: boolean }>(
          `SELECT completed FROM user_progress WHERE user_id = $1 AND lesson_id = $2`,
          [user.id, lesson.id]
        )
      : Promise.resolve(null),
  ]);

  const requireLogin = settings.require_login_to_read === "true" && !user;
  const paywallEnabled = settings.paywall_enabled === "true";
  const isLocked = paywallEnabled && !lesson.is_free && !hasActivePaidPlan(user);

  return (
    <LessonStudio
      lesson={lesson}
      communityVideos={communityVideos}
      user={user}
      requireLogin={requireLogin}
      isLocked={isLocked}
      initialCompleted={Boolean(progressRow?.completed)}
    />
  );
}
