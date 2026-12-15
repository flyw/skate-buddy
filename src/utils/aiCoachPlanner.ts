import type {
  CoachMemory,
  Lesson,
  Locale,
  NextSessionFocus,
  PoseSessionSummary,
} from '../types/skating';
import {
  buildLocalNextSessionFocus,
  getActiveWeaknesses,
  getMasteredWeaknesses,
  getWeaknessCatalog,
} from './coachMemory';

export interface GenerateAiReviewParams {
  apiKey: string;
  locale: Locale;
  childName?: string;
  lesson: Lesson;
  summary: PoseSessionSummary;
  memory: CoachMemory;
}

export async function generateAiReviewAndFocus({
  apiKey,
  locale,
  childName,
  lesson,
  summary,
  memory,
}: GenerateAiReviewParams): Promise<NextSessionFocus> {
  const mastered = getMasteredWeaknesses(memory);
  const catalog = getWeaknessCatalog(locale);
  const recentWin = mastered[0] ? catalog[mastered[0].id].label : undefined;
  const fallback = buildLocalNextSessionFocus(memory, summary, locale, recentWin);

  if (!apiKey.trim()) return fallback;

  const active = getActiveWeaknesses(memory);
  const who = childName?.trim() || (locale === 'en' ? 'the child' : '宝贝');
  const activeDesc = active
    .map((w) => `${w.id}:${catalog[w.id].label} (${w.status}, ${w.lastRatePct}%)`)
    .join('; ');

  const prompt =
    locale === 'en'
      ? `You are a parent-child inline skating coach reviewing today's session for ${who}.
Lesson: ${lesson.title}
Pose good stance rate: ${summary.goodRatePct}% (${summary.samples} checks), top issue: ${summary.topIssue}
Active weaknesses: ${activeDesc || 'None'}
Recently mastered: ${recentWin || 'None'}

Return JSON ONLY with keys:
- "headline": short 1-sentence personalized focus for next session
- "childTip": 1 encouraging actionable cue for the child
- "parentTip": 1 concrete cue for the parent helper (e.g. buckle check, spotting position)
- "decision": one of "advance", "advance_with_focus", "consolidate"
- "recentWin": optional short praise string if they improved or mastered something`
      : `你是一位专业的亲子单排轮滑私教，正在为「${who}」做课后复盘并制定下节课重点。
今日课程：${lesson.title}
AI 姿态达标率：${summary.goodRatePct}%（采样 ${summary.samples} 次），主要问题：${summary.topIssue}
当前活跃短板：${activeDesc || '无明显短板'}
最近已攻克进步：${recentWin || '暂无'}

请严格返回 JSON，包含以下字段：
- "headline": 一句话总结下节课专属重点（简短有力）
- "childTip": 给宝贝的 1 句鼓励与动作口令
- "parentTip": 给家长的 1 句实操辅助建议（如检查芭扣、站位引导等）
- "decision": 只能是 "advance"（达标晋级）、"advance_with_focus"（带重点晋级）或 "consolidate"（建议再巩固一次）
- "recentWin": 可选，如果有攻克或进步，写一句简短夸奖`;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 10000);

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        apiKey.trim()
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    if (!res.ok) return fallback;
    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof rawText !== 'string' || !rawText.trim()) return fallback;

    const parsed = JSON.parse(rawText) as Partial<NextSessionFocus>;
    const validDecision =
      parsed.decision === 'advance' ||
      parsed.decision === 'advance_with_focus' ||
      parsed.decision === 'consolidate'
        ? parsed.decision
        : fallback.decision;

    return {
      generatedDate: summary.date,
      fromLessonId: lesson.id,
      headline: parsed.headline?.trim() || fallback.headline,
      childTip: parsed.childTip?.trim() || fallback.childTip,
      parentTip: parsed.parentTip?.trim() || fallback.parentTip,
      decision: validDecision,
      focusWeaknessIds: fallback.focusWeaknessIds,
      recentWin: parsed.recentWin?.trim() || fallback.recentWin,
      source: 'gemini',
    };
  } catch {
    return fallback;
  } finally {
    window.clearTimeout(timer);
  }
}
