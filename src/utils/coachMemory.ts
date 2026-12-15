import type {
  CoachMemory,
  Locale,
  NextSessionFocus,
  PoseSessionSummary,
  RemedialMicroDrill,
  WeaknessId,
  WeaknessRecord,
} from '../types/skating';

export const EMPTY_COACH_MEMORY: CoachMemory = {
  weaknesses: {},
  history: [],
};

export interface WeaknessMeta {
  id: WeaknessId;
  label: string;
  shortTag: string;
  gearCheckId?: string;
  remedialDrill: RemedialMicroDrill;
}

const ALL_WEAKNESS_IDS: WeaknessId[] = [
  'straight_knees',
  'upright_torso',
  'hunched_back',
  'low_hands',
  'left_ankle_in',
  'right_ankle_in',
];

export function getWeaknessCatalog(locale: Locale): Record<WeaknessId, WeaknessMeta> {
  if (locale === 'en') {
    return {
      straight_knees: {
        id: 'straight_knees',
        label: 'Straight Knees (High Center of Gravity)',
        shortTag: 'Bend knees lower',
        remedialDrill: {
          weaknessId: 'straight_knees',
          title: '2-Min Knees-Over-Toes Freeze Squat',
          durationSec: 60,
          childCue: 'Bend knees until they cover your skate toes — feel a slight thigh burn and hold for 10 seconds × 4!',
          parentCue: 'Crouch beside the child and check at eye level that their knees stay forward over skate toes.',
        },
      },
      upright_torso: {
        id: 'upright_torso',
        label: 'Hesitant to Lean Forward (Too Upright)',
        shortTag: 'Slight forward lean',
        remedialDrill: {
          weaknessId: 'upright_torso',
          title: '90s Hands-on-Thighs Forward Lean',
          durationSec: 60,
          childCue: 'Rest hands lightly above your knees and lean chest slightly forward like peering over a balcony.',
          parentCue: 'Stand 2m ahead holding your palm as a target so they lean slightly forward toward you instead of leaning back.',
        },
      },
      hunched_back: {
        id: 'hunched_back',
        label: 'Looking Down / Hunched Back',
        shortTag: 'Eyes up, chest tall',
        remedialDrill: {
          weaknessId: 'hunched_back',
          title: '60s Eyes-on-Target Tall Chest Glide',
          durationSec: 60,
          childCue: 'Keep chest proud and spot your parent’s fingers ahead — never stare down at your skates!',
          parentCue: 'Hold up 1–3 fingers 4m ahead and have the child call out the number while gliding.',
        },
      },
      low_hands: {
        id: 'low_hands',
        label: 'Arms Dropping Too Low',
        shortTag: 'Box-carry hands',
        remedialDrill: {
          weaknessId: 'low_hands',
          title: '60s Big-Box Balance Carry',
          durationSec: 60,
          childCue: 'Pretend you are holding a big treasure box in front of your belly — keep elbows softly lifted!',
          parentCue: 'Gently remind them "Hold your treasure box!" whenever arms drop behind the hips.',
        },
      },
      left_ankle_in: {
        id: 'left_ankle_in',
        label: 'Left Ankle Pronating Inward',
        shortTag: 'Left ankle upright',
        gearCheckId: 'buckle',
        remedialDrill: {
          weaknessId: 'left_ankle_in',
          title: '90s Left Buckle Tighten + Upright Press',
          durationSec: 90,
          childCue: 'Stand tall on your left skate with wheels straight up and down — press slightly toward the outside edge.',
          parentCue: 'Tighten the left skate’s top cuff buckle one extra notch and verify the cuff does not wobble.',
          gearCheckId: 'buckle',
        },
      },
      right_ankle_in: {
        id: 'right_ankle_in',
        label: 'Right Ankle Pronating Inward',
        shortTag: 'Right ankle upright',
        gearCheckId: 'buckle',
        remedialDrill: {
          weaknessId: 'right_ankle_in',
          title: '90s Right Buckle Tighten + Upright Press',
          durationSec: 90,
          childCue: 'Stand tall on your right skate with wheels vertical — keep your right ankle from caving inward.',
          parentCue: 'Tighten the right skate’s top cuff buckle one extra notch and verify the cuff holds snug.',
          gearCheckId: 'buckle',
        },
      },
    };
  }

  return {
    straight_knees: {
      id: 'straight_knees',
      label: '膝盖偏直（重心过高）',
      shortTag: '屈膝挡鞋尖',
      remedialDrill: {
        weaknessId: 'straight_knees',
        title: '1 分钟「膝盖挡脚尖」定格补强',
        durationSec: 60,
        childCue: '低头看时膝盖要刚好挡住鞋尖，感觉大腿微酸，每组稳住 10 秒做 4 组！',
        parentCue: '蹲在孩子侧面平视观察，确认膝盖明显前顶、大腿没有打直。',
      },
    },
    upright_torso: {
      id: 'upright_torso',
      label: '不敢前倾（上身偏直易后仰）',
      shortTag: '躯干微前倾',
      remedialDrill: {
        weaknessId: 'upright_torso',
        title: '1 分钟「扶膝微前倾」找重心',
        durationSec: 60,
        childCue: '双手轻扶大腿前侧，胸口微微往前探，像低头看小鱼一样把重心压向前脚掌。',
        parentCue: '站在前方 2 米处伸手当目标点，引导孩子向前微倾靠近，切忌在后面拽衣服。',
      },
    },
    hunched_back: {
      id: 'hunched_back',
      label: '低头看脚 / 弯腰驼背',
      shortTag: '抬头平视前方',
      remedialDrill: {
        weaknessId: 'hunched_back',
        title: '1 分钟「看手指报数」抬头滑行',
        durationSec: 60,
        childCue: '挺直后背、眼睛盯住爸爸妈妈手里的数字，绝不低头看自己的鞋！',
        parentCue: '站在前方 4 米处随机伸出 1～3 根手指，让孩子边滑边大声报出数字。',
      },
    },
    low_hands: {
      id: 'low_hands',
      label: '双手下垂（平衡支撑不足）',
      shortTag: '端箱子手势',
      remedialDrill: {
        weaknessId: 'low_hands',
        title: '1 分钟「端大宝箱」平衡手势',
        durationSec: 60,
        childCue: '双手像端着一个大宝箱一样抬到胸腹前方，手肘微弯稳住身体！',
        parentCue: '看到孩子手臂甩到身后时，轻声提醒“端好你的宝箱哦！”。',
      },
    },
    left_ankle_in: {
      id: 'left_ankle_in',
      label: '左脚踝内扣（左脚内倒刃）',
      shortTag: '左脚踝撑直',
      gearCheckId: 'buckle',
      remedialDrill: {
        weaknessId: 'left_ankle_in',
        title: '90 秒左脚芭扣紧固 + 踩正压外刃',
        durationSec: 90,
        childCue: '踩左脚时让四个轮子垂直压地，把左脚踝往外撑正，不向里塌！',
        parentCue: '先把孩子左脚顶部芭扣再拉紧一格，左右掰动鞋帮确认脚踝完全不晃。',
        gearCheckId: 'buckle',
      },
    },
    right_ankle_in: {
      id: 'right_ankle_in',
      label: '右脚踝内扣（右脚内倒刃）',
      shortTag: '右脚踝撑直',
      gearCheckId: 'buckle',
      remedialDrill: {
        weaknessId: 'right_ankle_in',
        title: '90 秒右脚芭扣紧固 + 踩正压外刃',
        durationSec: 90,
        childCue: '踩右脚时保持轮子垂直地面，右脚踝挺直撑住，不往内侧倒！',
        parentCue: '先把孩子右脚顶部芭扣再拉紧一格，确认脚踝包裹紧实不晃动。',
        gearCheckId: 'buckle',
      },
    },
  };
}

export function getActiveWeaknesses(memory?: CoachMemory): WeaknessRecord[] {
  if (!memory?.weaknesses) return [];
  const order: Record<WeaknessRecord['status'], number> = {
    active: 0,
    improving: 1,
    suspected: 2,
    mastered: 3,
  };
  return Object.values(memory.weaknesses)
    .filter((r): r is WeaknessRecord => Boolean(r && (r.status === 'active' || r.status === 'improving')))
    .sort((a, b) => order[a.status] - order[b.status] || b.occurrences - a.occurrences)
    .slice(0, 3);
}

export function getMasteredWeaknesses(memory?: CoachMemory): WeaknessRecord[] {
  if (!memory?.weaknesses) return [];
  return Object.values(memory.weaknesses)
    .filter((r): r is WeaknessRecord => Boolean(r && r.status === 'mastered'))
    .sort((a, b) => (b.masteredDate || '').localeCompare(a.masteredDate || ''));
}

export function getSuspectedWeaknesses(memory?: CoachMemory): WeaknessRecord[] {
  if (!memory?.weaknesses) return [];
  return Object.values(memory.weaknesses)
    .filter((r): r is WeaknessRecord => Boolean(r && r.status === 'suspected'))
    .sort((a, b) => b.lastRatePct - a.lastRatePct);
}

export function buildLocalNextSessionFocus(
  memory: CoachMemory,
  summary: PoseSessionSummary,
  locale: Locale,
  recentWin?: string
): NextSessionFocus {
  const catalog = getWeaknessCatalog(locale);
  const active = getActiveWeaknesses(memory);
  const topIds = active.slice(0, 2).map((w) => w.id);
  const isEn = locale === 'en';

  let decision: NextSessionFocus['decision'] = 'advance';
  if (summary.goodRatePct < 60) {
    decision = 'consolidate';
  } else if (active.length > 0 || summary.goodRatePct < 80) {
    decision = 'advance_with_focus';
  }

  if (active.length === 0) {
    return {
      generatedDate: summary.date,
      fromLessonId: summary.lessonId,
      headline: isEn
        ? recentWin
          ? `Mastered "${recentWin}"! Ready to level up smoothly.`
          : 'Rock-solid low stance! Ready for the next lesson.'
        : recentWin
          ? `已攻克「${recentWin}」！低重心稳健，可以自信晋级下一课。`
          : '低重心与平衡表现超稳，可以自信进入下一课！',
      childTip: isEn
        ? 'Keep your bent-knee box-carry stance and eyes 5m ahead next time!'
        : '继续保持“膝盖挡脚尖 + 端箱子”的黄金姿势，眼睛平视前方！',
      parentTip: isEn
        ? 'Give a big high-five for steady balance and encourage slightly longer glides.'
        : '孩子底盘很稳，下节课可多鼓励延长滑行距离，及时击掌鼓励。',
      decision,
      focusWeaknessIds: [],
      recentWin,
      source: 'local',
    };
  }

  const primary = catalog[active[0].id];
  const secondary = active[1] ? catalog[active[1].id] : undefined;
  const focusLabel = secondary
    ? `${primary.shortTag} + ${secondary.shortTag}`
    : primary.shortTag;

  return {
    generatedDate: summary.date,
    fromLessonId: summary.lessonId,
    headline: isEn
      ? `Next Focus: ${focusLabel}`
      : `下课专属重点：${focusLabel}`,
    childTip: primary.remedialDrill.childCue,
    parentTip: primary.remedialDrill.parentCue,
    decision,
    focusWeaknessIds: topIds,
    recentWin,
    source: 'local',
  };
}

export function recordPoseObservation(
  prevMemory: CoachMemory | undefined,
  summary: PoseSessionSummary,
  locale: Locale
): CoachMemory {
  const base: CoachMemory = prevMemory
    ? {
        weaknesses: { ...prevMemory.weaknesses },
        history: [...(prevMemory.history || [])],
        nextSessionFocus: prevMemory.nextSessionFocus,
        lastConsolidatedDate: prevMemory.lastConsolidatedDate,
        lastConsolidatedLessonId: prevMemory.lastConsolidatedLessonId,
      }
    : { weaknesses: {}, history: [] };

  // Noise gate: ignore tiny accidental camera peeks
  if (summary.samples < 5) {
    return base;
  }

  const catalog = getWeaknessCatalog(locale);
  const triggeredIds: WeaknessId[] = [];
  let latestWinLabel: string | undefined;

  for (const id of ALL_WEAKNESS_IDS) {
    const count = summary.weaknessCounts?.[id] || 0;
    const ratePct = Math.round((count / summary.samples) * 100);
    const existing = base.weaknesses[id];

    if (ratePct >= 35) {
      triggeredIds.push(id);
      if (!existing) {
        base.weaknesses[id] = {
          id,
          status: 'suspected',
          occurrences: 1,
          goodStreak: 0,
          lastSeenDate: summary.date,
          lastLessonId: summary.lessonId,
          lastRatePct: ratePct,
        };
      } else {
        base.weaknesses[id] = {
          ...existing,
          status: 'active',
          occurrences: existing.occurrences + 1,
          goodStreak: 0,
          lastSeenDate: summary.date,
          lastLessonId: summary.lessonId,
          lastRatePct: ratePct,
          masteredDate: undefined,
        };
      }
    } else if (ratePct < 15 && summary.goodRatePct >= 75 && existing) {
      if (existing.status === 'suspected') {
        delete base.weaknesses[id];
      } else if (existing.status === 'active') {
        base.weaknesses[id] = {
          ...existing,
          status: 'improving',
          goodStreak: 1,
          lastSeenDate: summary.date,
          lastLessonId: summary.lessonId,
          lastRatePct: ratePct,
        };
      } else if (existing.status === 'improving') {
        const nextStreak = existing.goodStreak + 1;
        if (nextStreak >= 2) {
          base.weaknesses[id] = {
            ...existing,
            status: 'mastered',
            goodStreak: nextStreak,
            lastSeenDate: summary.date,
            lastLessonId: summary.lessonId,
            lastRatePct: ratePct,
            masteredDate: summary.date,
          };
          latestWinLabel = catalog[id].label;
        } else {
          base.weaknesses[id] = {
            ...existing,
            goodStreak: nextStreak,
            lastSeenDate: summary.date,
            lastLessonId: summary.lessonId,
            lastRatePct: ratePct,
          };
        }
      }
    }
  }

  base.history = [
    ...base.history.slice(-19),
    {
      date: summary.date,
      lessonId: summary.lessonId,
      goodRatePct: summary.goodRatePct,
      triggeredIds,
    },
  ];
  base.lastConsolidatedDate = summary.date;
  base.lastConsolidatedLessonId = summary.lessonId;
  base.nextSessionFocus = buildLocalNextSessionFocus(base, summary, locale, latestWinLabel);

  return base;
}

export function markWeaknessMastered(
  prevMemory: CoachMemory | undefined,
  id: WeaknessId,
  date: string
): CoachMemory {
  const base: CoachMemory = prevMemory
    ? { ...prevMemory, weaknesses: { ...prevMemory.weaknesses } }
    : { weaknesses: {}, history: [] };
  const existing = base.weaknesses[id];
  if (!existing) return base;
  base.weaknesses[id] = {
    ...existing,
    status: 'mastered',
    goodStreak: Math.max(2, existing.goodStreak + 1),
    masteredDate: date,
  };
  return base;
}

export function dismissWeakness(
  prevMemory: CoachMemory | undefined,
  id: WeaknessId
): CoachMemory {
  const base: CoachMemory = prevMemory
    ? { ...prevMemory, weaknesses: { ...prevMemory.weaknesses } }
    : { weaknesses: {}, history: [] };
  delete base.weaknesses[id];
  return base;
}

export interface AdaptivePrescription {
  mode: 'insert_remedial' | 'repeat_with_cue' | 'advance';
  topWeakness?: WeaknessRecord;
  remedialDrill?: RemedialMicroDrill;
  headline: string;
}

export function getAdaptivePrescription(
  memory: CoachMemory | undefined,
  locale: Locale
): AdaptivePrescription {
  const active = getActiveWeaknesses(memory);
  const catalog = getWeaknessCatalog(locale);
  const isEn = locale === 'en';

  if (active.length === 0) {
    return {
      mode: 'advance',
      headline: isEn
        ? 'No active posture blockers — stay on the main drills!'
        : '当前无明显短板阻碍，按主线模块稳步推进！',
    };
  }

  const top = active[0];
  const meta = catalog[top.id];
  if (top.status === 'active') {
    return {
      mode: 'insert_remedial',
      topWeakness: top,
      remedialDrill: meta.remedialDrill,
      headline: isEn
        ? `Coach inserted a quick fix for "${meta.shortTag}"`
        : `私教已为你插入「${meta.shortTag}」专属补强`,
    };
  }

  return {
    mode: 'repeat_with_cue',
    topWeakness: top,
    remedialDrill: meta.remedialDrill,
    headline: isEn
      ? `Improving! Keep cue in mind: ${meta.shortTag}`
      : `正在明显改善！本轮继续记住：${meta.shortTag}`,
  };
}

export function buildCoachMemoryPromptContext(
  memory: CoachMemory | undefined,
  locale: Locale,
  childName?: string
): string {
  if (!memory) return '';
  const active = getActiveWeaknesses(memory).slice(0, 2);
  const mastered = getMasteredWeaknesses(memory).slice(0, 1);
  const focus = memory.nextSessionFocus;
  if (active.length === 0 && mastered.length === 0 && !focus) return '';

  const catalog = getWeaknessCatalog(locale);
  const who = childName?.trim() || (locale === 'en' ? 'the child' : '宝贝');

  if (locale === 'en') {
    const lines = [`Skater memory for ${who}:`];
    if (active.length > 0) {
      lines.push(
        `- Active focus areas: ${active
          .map((w) => `${catalog[w.id].label} (${w.status}, ${w.lastRatePct}%)`)
          .join('; ')}.`
      );
    }
    if (mastered.length > 0) {
      lines.push(`- Recently mastered win (praise this!): ${catalog[mastered[0].id].label}.`);
    }
    if (focus) {
      lines.push(`- Current session focus: ${focus.headline}`);
    }
    return lines.join('\n');
  }

  const lines = [`关于${who}的私教记忆档案：`];
  if (active.length > 0) {
    lines.push(
      `- 当前活跃短板（重点提醒）：${active
        .map((w) => `${catalog[w.id].label}（${w.status === 'active' ? '待重点纠正' : '改善中'}，最近占比 ${w.lastRatePct}%）`)
        .join('；')}。`
    );
  }
  if (mastered.length > 0) {
    lines.push(`- 最近已攻克进步（多夸奖）：${catalog[mastered[0].id].label}。`);
  }
  if (focus) {
    lines.push(`- 本课开场重点：${focus.headline}`);
  }
  return lines.join('\n');
}
