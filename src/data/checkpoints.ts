import type { Lesson, Locale, StepCheckpoint } from '../types/skating';
import { BATCH1_CHECKPOINTS_EN, BATCH1_CHECKPOINTS_ZH } from './batch1Checkpoints';
import { BATCH2_CHECKPOINTS_EN, BATCH2_CHECKPOINTS_ZH } from './batch2Checkpoints';

export interface DrillMeta {
  durationMin: number;
  coachTip: string;
}

const L1_CHECKPOINTS_ZH: Record<string, StepCheckpoint[]> = {
  m1: [
    {
      id: 'l1-m1-s1',
      stepIdx: 0,
      title: '双膝跪稳草地',
      cameraAngle: 'side',
      voiceIntro: '第 1 步，双膝跪在草地上，双手先撑稳地面。',
      passRule: '双膝屈膝跪地并保持 1.5 秒',
      ruleId: 'kneel_both',
      holdSeconds: 1.5,
      voiceFix: '膝盖再弯下去跪稳，不要急着站起来。',
      voicePass: '太棒了，双膝跪得很稳！下面第 2 步，抬起一只脚！',
    },
    {
      id: 'l1-m1-s2',
      stepIdx: 1,
      title: '单膝立起踩实',
      cameraAngle: 'side',
      voiceIntro: '第 2 步，把右脚抬起来踩实草地，做成单膝跪姿！',
      passRule: '一侧膝盖明显高于另一侧并保持 1.5 秒',
      ruleId: 'single_knee_up',
      holdSeconds: 1.5,
      voiceFix: '把前脚踩实地面，让两只膝盖一高一低。',
      voicePass: '单膝立得超稳！下面第 3 步，双手扶大腿前压！',
    },
    {
      id: 'l1-m1-s3',
      stepIdx: 2,
      title: '扶大腿重心前压',
      cameraAngle: 'side',
      voiceIntro: '第 3 步，双手扶住前脚大腿，重心往前压！',
      passRule: '躯干前倾发力保持 1.5 秒',
      ruleId: 'hands_on_thigh_lean',
      holdSeconds: 1.5,
      voiceFix: '双手按住前脚大腿，上身稍微往前倾。',
      voicePass: '发力姿势很标准！最后第 4 步，收脚变成 V 字站姿！',
    },
    {
      id: 'l1-m1-s4',
      stepIdx: 3,
      title: '收脚成 V 字低重心站姿',
      cameraAngle: 'front',
      voiceIntro: '第 4 步，借力站起并收好后脚，立刻摆成屈膝 V 字站姿！',
      passRule: '屈膝低重心稳住 1.5 秒',
      ruleId: 'low_v_stance',
      holdSeconds: 1.5,
      voiceFix: '站起来后膝盖要继续弯曲挡住鞋尖哦。',
      voicePass: '恭喜通关骑士起立法！完全靠自己站起来啦！',
    },
  ],
  m2: [
    {
      id: 'l1-m2-s1',
      stepIdx: 0,
      title: '脚部 V 字与膝盖挡鞋尖',
      cameraAngle: 'side',
      voiceIntro: '第 1 关，双脚跟靠拢外八字，屈膝让膝盖挡住鞋尖！',
      passRule: '屈膝 105°–160° 保持 1.5 秒',
      ruleId: 'low_v_stance',
      holdSeconds: 1.5,
      voiceFix: '膝盖太直啦，蹲低一点让膝盖挡住脚尖。',
      voicePass: '膝盖角度达标！接下来保持双手前平举稳住！',
    },
    {
      id: 'l1-m2-s2',
      stepIdx: 1,
      title: '端箱子全身黄金站姿',
      cameraAngle: 'side',
      voiceIntro: '第 2 关，背部挺直微前倾，双手像端大箱子一样前平举！',
      passRule: '屈膝 + 微前倾稳住 1.5 秒',
      ruleId: 'general_low_stance',
      holdSeconds: 1.5,
      voiceFix: '抬头看前方，双手往前平举稳住身体。',
      voicePass: '黄金站姿通关！这姿势滑起来稳稳的！',
    },
  ],
  m3: [
    {
      id: 'l1-m3-s1',
      stepIdx: 0,
      title: '失衡先屈膝下蹲',
      cameraAngle: 'side',
      voiceIntro: '第 1 步，假装快失衡，第一反应立刻往下蹲降低高度！',
      passRule: '快速屈膝深蹲保持 1.2 秒',
      ruleId: 'squat_ready',
      holdSeconds: 1.2,
      voiceFix: '再蹲低一点，把重心放低才安全。',
      voicePass: '下蹲反应很快！第 2 步，顺势向前跪摔缓冲！',
    },
    {
      id: 'l1-m3-s2',
      stepIdx: 1,
      title: '向前护膝跪地缓冲',
      cameraAngle: 'side',
      voiceIntro: '第 2 步，顺势向前下方倾倒，护膝先着地、微弯臂护腕轻拍！',
      passRule: '前倾屈膝缓冲动作保持 1.2 秒',
      ruleId: 'forward_fall_tuck',
      holdSeconds: 1.2,
      voiceFix: '身体向前下方蹲跪，不要往后仰或直臂撑地哦。',
      voicePass: '前摔缓冲很标准！第 3 步，微弯臂用护腕轻拍滑出卸力！',
    },
    {
      id: 'l1-m3-s3',
      stepIdx: 2,
      title: '微弯臂护腕轻拍滑出卸力',
      cameraAngle: 'side',
      voiceIntro: '第 3 步，双手向前伸出保持微弯，用护腕硬板轻拍地面向前滑出卸力！',
      passRule: '前倾屈膝微弯臂缓冲保持 1.2 秒',
      ruleId: 'forward_fall_tuck',
      holdSeconds: 1.2,
      voiceFix: '手臂不要打直撑地，稍微弯曲往前滑出去。',
      voicePass: '卸力动作太标准了！最后第 4 步，立刻用骑士起立法站起来！',
    },
    {
      id: 'l1-m3-s4',
      stepIdx: 3,
      title: '衔接骑士起立闭环',
      cameraAngle: 'front',
      voiceIntro: '第 4 步，摔完不要坐着，立刻用骑士起立法自己站起来！',
      passRule: '站起并稳住低重心 V 字站姿 1.5 秒',
      ruleId: 'low_v_stance',
      holdSeconds: 1.5,
      voiceFix: '站起来后记得屈膝挡住脚尖哦。',
      voicePass: '完美的安全摔倒闭环！以后再也不怕摔跤啦！',
    },
  ],
  m4: [
    {
      id: 'l1-m4-s1',
      stepIdx: 0,
      title: '重心压稳单侧支撑脚',
      cameraAngle: 'front',
      voiceIntro: '第 1 步，先稳住低重心 V 字站姿，把重量移到支撑脚。',
      passRule: '低重心站姿稳住 1.5 秒',
      ruleId: 'low_v_stance',
      holdSeconds: 1.5,
      voiceFix: '膝盖保持弯曲，上身不要晃来晃去。',
      voicePass: '支撑脚稳住了！第 2 步，尝试轻轻抬起另一只脚！',
    },
    {
      id: 'l1-m4-s2',
      stepIdx: 1,
      title: '单脚垂直轻抬停留',
      cameraAngle: 'front',
      voiceIntro: '第 2 步，把另一只脚垂直抬离地面两三厘米，停住一秒！',
      passRule: '单脚离地保持 1.2 秒',
      ruleId: 'weight_shift_lift',
      holdSeconds: 1.2,
      voiceFix: '重心先完全压到支撑脚，再轻轻抬起另一只脚。',
      voicePass: '单脚微抬通关！左右脚平衡越来越好啦！',
    },
  ],
  m5: [
    {
      id: 'l1-m5-s1',
      stepIdx: 0,
      title: '外八字企鹅小步',
      cameraAngle: 'front',
      voiceIntro: '第 1 步，摆好外八字屈膝，小步像企鹅一样原地踏步！',
      passRule: '保持低重心稳住 1.5 秒',
      ruleId: 'low_v_stance',
      holdSeconds: 1.5,
      voiceFix: '保持微蹲，步子要小才不会打滑。',
      voicePass: '企鹅步很稳！第 2 步，喊停立刻扶膝急停蹲！',
    },
    {
      id: 'l1-m5-s2',
      stepIdx: 1,
      title: '急停双手扶膝下蹲',
      cameraAngle: 'side',
      voiceIntro: '第 2 步，停！立刻双手扶住膝盖快速下蹲定住！',
      passRule: '双手扶膝深蹲保持 1.5 秒',
      ruleId: 'hands_on_knees_squat',
      holdSeconds: 1.5,
      voiceFix: '快下蹲，用双手扶住膝盖稳住重心！',
      voicePass: '急停救场动作通关！太厉害了！',
    },
  ],
};

const L1_CHECKPOINTS_EN: Record<string, StepCheckpoint[]> = {
  m1: [
    {
      id: 'l1-m1-s1',
      stepIdx: 0,
      title: 'Kneel Both Knees on Grass',
      cameraAngle: 'side',
      voiceIntro: 'Step 1: Kneel on both knees on the grass with hands steady on the ground.',
      passRule: 'Hold both-knees kneel for 1.5s',
      ruleId: 'kneel_both',
      holdSeconds: 1.5,
      voiceFix: 'Lower both knees down onto the grass first.',
      voicePass: 'Awesome steady kneel! Next, Step 2: plant one foot up!',
    },
    {
      id: 'l1-m1-s2',
      stepIdx: 1,
      title: 'Plant One Foot Up',
      cameraAngle: 'side',
      voiceIntro: 'Step 2: Lift your right foot and plant it flat into a single-knee stance.',
      passRule: 'One knee clearly higher for 1.5s',
      ruleId: 'single_knee_up',
      holdSeconds: 1.5,
      voiceFix: 'Step one foot forward flat on the grass so one knee is up.',
      voicePass: 'Great single-knee balance! Step 3: press hands on your thigh!',
    },
    {
      id: 'l1-m1-s3',
      stepIdx: 2,
      title: 'Press Thigh & Lean Forward',
      cameraAngle: 'side',
      voiceIntro: 'Step 3: Place both hands on your front thigh and lean your weight forward.',
      passRule: 'Forward lean press for 1.5s',
      ruleId: 'hands_on_thigh_lean',
      holdSeconds: 1.5,
      voiceFix: 'Hands on the front thigh and shift weight forward to get ready.',
      voicePass: 'Nice press! Final step: bring the back foot in to a V-stance!',
    },
    {
      id: 'l1-m1-s4',
      stepIdx: 3,
      title: 'Stand into Low V-Stance',
      cameraAngle: 'front',
      voiceIntro: 'Step 4: Push up and pull the other skate in into a bent-knee V-stance!',
      passRule: 'Hold bent-knee V-stance for 1.5s',
      ruleId: 'low_v_stance',
      holdSeconds: 1.5,
      voiceFix: 'Keep your knees bent over your toes after standing up!',
      voicePass: 'Knight Stand passed! You stood up all by yourself!',
    },
  ],
  m2: [
    {
      id: 'l1-m2-s1',
      stepIdx: 0,
      title: 'V-Feet & Knees Over Toes',
      cameraAngle: 'side',
      voiceIntro: 'Checkpoint 1: Heels together in a V, bend knees until they cover your toes.',
      passRule: 'Knee bend 105°–160° for 1.5s',
      ruleId: 'low_v_stance',
      holdSeconds: 1.5,
      voiceFix: 'Bend your knees lower so they cover your skate toes.',
      voicePass: 'Great knee bend! Now keep arms forward for the full Golden Stance.',
    },
    {
      id: 'l1-m2-s2',
      stepIdx: 1,
      title: 'Full Golden Box-Carry Stance',
      cameraAngle: 'side',
      voiceIntro: 'Checkpoint 2: Chest up, slight forward lean, arms out like carrying a big box!',
      passRule: 'Bent knees + forward lean for 1.5s',
      ruleId: 'general_low_stance',
      holdSeconds: 1.5,
      voiceFix: 'Eyes ahead and hold both hands out in front.',
      voicePass: 'Golden Stance passed! Super steady!',
    },
  ],
  m3: [
    {
      id: 'l1-m3-s1',
      stepIdx: 0,
      title: 'Squat Low First',
      cameraAngle: 'side',
      voiceIntro: 'Step 1: Pretend you are losing balance and squat low right away!',
      passRule: 'Deep squat hold for 1.2s',
      ruleId: 'squat_ready',
      holdSeconds: 1.2,
      voiceFix: 'Drop your hips lower to get closer to the grass.',
      voicePass: 'Fast drop! Step 2: roll forward onto your knee pads!',
    },
    {
      id: 'l1-m3-s2',
      stepIdx: 1,
      title: 'Forward Knee-Pad Fall',
      cameraAngle: 'side',
      voiceIntro: 'Step 2: Tip gently forward onto knee pads with slightly bent arms.',
      passRule: 'Forward tuck hold for 1.2s',
      ruleId: 'forward_fall_tuck',
      holdSeconds: 1.2,
      voiceFix: 'Lean forward onto knee pads—never reach straight back.',
      voicePass: 'Nice forward tuck! Step 3: slide forward on wrist guards with bent arms!',
    },
    {
      id: 'l1-m3-s3',
      stepIdx: 2,
      title: 'Bent-Arm Wrist-Guard Slide',
      cameraAngle: 'side',
      voiceIntro: 'Step 3: Keep elbows slightly bent and slide forward gently on your wrist-guard splints!',
      passRule: 'Bent-arm forward slide hold for 1.2s',
      ruleId: 'forward_fall_tuck',
      holdSeconds: 1.2,
      voiceFix: 'Never lock elbows straight—keep arms slightly bent as you slide.',
      voicePass: 'Great slide! Final step: pop right back up with Knight Stand-Up!',
    },
    {
      id: 'l1-m3-s4',
      stepIdx: 3,
      title: 'Recover with Knight Stand-Up',
      cameraAngle: 'front',
      voiceIntro: 'Step 4: Stand right back up using Knight Stand-Up into a low V-stance!',
      passRule: 'Stand into low V-stance for 1.5s',
      ruleId: 'low_v_stance',
      holdSeconds: 1.5,
      voiceFix: 'Keep knees bent over toes after standing up.',
      voicePass: 'Safe Fall loop passed! No more fear of falling!',
    },
  ],
  m4: [
    {
      id: 'l1-m4-s1',
      stepIdx: 0,
      title: 'Lock Support Leg Low',
      cameraAngle: 'front',
      voiceIntro: 'Step 1: Hold your bent-knee V-stance and shift weight onto one skate.',
      passRule: 'Low stance hold for 1.5s',
      ruleId: 'low_v_stance',
      holdSeconds: 1.5,
      voiceFix: 'Keep your knees bent and upper body steady.',
      voicePass: 'Support leg locked! Step 2: lift the other skate slightly!',
    },
    {
      id: 'l1-m4-s2',
      stepIdx: 1,
      title: 'Lift Other Foot 2–3 cm',
      cameraAngle: 'front',
      voiceIntro: 'Step 2: Lift the free foot 2–3 cm straight up and hold for 1 second!',
      passRule: 'Single-foot lift hold for 1.2s',
      ruleId: 'weight_shift_lift',
      holdSeconds: 1.2,
      voiceFix: 'Shift weight completely to the standing skate before lifting.',
      voicePass: 'Weight Shift passed! Awesome balance!',
    },
  ],
  m5: [
    {
      id: 'l1-m5-s1',
      stepIdx: 0,
      title: 'V-Shape Penguin Steps',
      cameraAngle: 'front',
      voiceIntro: 'Step 1: Keep a V-stance and take small penguin steps!',
      passRule: 'Low V-stance hold for 1.5s',
      ruleId: 'low_v_stance',
      holdSeconds: 1.5,
      voiceFix: 'Stay low and keep steps small.',
      voicePass: 'Steady penguin steps! Step 2: Freeze into a knee-grab squat!',
    },
    {
      id: 'l1-m5-s2',
      stepIdx: 1,
      title: 'Emergency Squat & Grab Knees',
      cameraAngle: 'side',
      voiceIntro: 'Step 2: Stop! Grab both knees and squat down fast to freeze!',
      passRule: 'Hands-on-knees squat for 1.5s',
      ruleId: 'hands_on_knees_squat',
      holdSeconds: 1.5,
      voiceFix: 'Squat down and place both hands on your knees.',
      voicePass: 'Emergency Stop passed! Great save!',
    },
  ],
};

export function getDrillMeta(lesson: Lesson, moduleIdx: number, locale: Locale): DrillMeta {
  const drill = lesson.drills[moduleIdx] || lesson.drills[0];
  const durations = [4, 5, 6, 5, 6];
  const durationMin = drill?.durationMin ?? durations[moduleIdx % durations.length];
  const cue = lesson.cues[moduleIdx % lesson.cues.length] || lesson.cues[0] || '';
  const coachTip =
    drill?.coachTip ||
    (locale === 'en'
      ? `Focus on "${drill?.title.replace(/\s*\(.*\)$/, '')}": ${cue}`
      : `本组聚焦「${drill?.title.replace(/（.*）$/, '')}」：${cue}`);
  return { durationMin, coachTip };
}

export function getModuleCheckpoints(
  lesson: Lesson,
  moduleIdx: number,
  locale: Locale
): StepCheckpoint[] {
  if (lesson.id === 1) {
    const modIds = ['m1', 'm2', 'm3', 'm4', 'm5'];
    const modId = modIds[moduleIdx] || 'm1';
    const map = locale === 'en' ? L1_CHECKPOINTS_EN : L1_CHECKPOINTS_ZH;
    return map[modId] || map.m1;
  }

  const drill = lesson.drills[moduleIdx] || lesson.drills[0];
  if (drill) {
    const batch1Map = locale === 'en' ? BATCH1_CHECKPOINTS_EN : BATCH1_CHECKPOINTS_ZH;
    if (batch1Map[drill.id]) {
      return batch1Map[drill.id];
    }
    const batch2Map = locale === 'en' ? BATCH2_CHECKPOINTS_EN : BATCH2_CHECKPOINTS_ZH;
    if (batch2Map[drill.id]) {
      return batch2Map[drill.id];
    }
  }
  const shortName = (drill?.title || lesson.title).replace(/（.*）$|\s*\(.*\)$/, '');
  const cue = lesson.cues[moduleIdx % lesson.cues.length] || lesson.cues[0] || '';
  const isEn = locale === 'en';
  const baseId = `l${lesson.id}-m${moduleIdx + 1}`;

  return [
    {
      id: `${baseId}-s1`,
      stepIdx: 0,
      title: isEn ? `Ready Stance · ${shortName}` : `起手低重心 · ${shortName}`,
      cameraAngle: 'side',
      voiceIntro: isEn
        ? `Step 1 for ${shortName}: lock your bent-knee low stance and arms forward!`
        : `${shortName}第 1 步：先摆好屈膝低重心起手式，双手前平举！`,
      passRule: isEn ? 'Hold low ready stance for 1.5s' : '屈膝低重心保持 1.5 秒',
      ruleId: 'low_v_stance',
      holdSeconds: 1.5,
      voiceFix: isEn
        ? 'Bend your knees lower before starting the movement.'
        : '起手前膝盖再蹲低一点，稳住重心。',
      voicePass: isEn
        ? 'Great ready stance! Now Step 2: perform the core motion!'
        : '起手姿势很稳！下面第 2 步进入核心动作练习！',
    },
    {
      id: `${baseId}-s2`,
      stepIdx: 1,
      title: isEn ? `Core Execution · ${shortName}` : `核心动作执行 · ${shortName}`,
      cameraAngle: 'side',
      voiceIntro: isEn
        ? `Step 2: execute ${shortName}. Remember: ${cue}`
        : `第 2 步：开始做「${shortName}」，记住要领：${cue}`,
      passRule: isEn ? 'Maintain low stance & control for 1.5s' : '保持动作控制与低重心 1.5 秒',
      ruleId: lesson.id >= 6 && moduleIdx === 1 ? 'hands_on_knees_squat' : 'general_low_stance',
      holdSeconds: 1.5,
      voiceFix: isEn
        ? 'Stay low and keep your chest up while moving.'
        : '动作过程中不要起身太直，保持抬头挺胸微前倾。',
      voicePass: isEn
        ? 'Awesome control! Final step: hold steady finish!'
        : '动作控制得非常棒！最后第 3 步收势定住！',
    },
    {
      id: `${baseId}-s3`,
      stepIdx: 2,
      title: isEn ? `Controlled Finish · ${shortName}` : `稳健收势定住 · ${shortName}`,
      cameraAngle: 'front',
      voiceIntro: isEn
        ? `Step 3: finish smoothly and hold your balanced stance!`
        : `第 3 步：动作收尾后稳稳停住，保持平衡！`,
      passRule: isEn ? 'Hold balanced finish for 1.5s' : '收势低重心稳住 1.5 秒',
      ruleId: 'low_v_stance',
      holdSeconds: 1.5,
      voiceFix: isEn
        ? 'Keep knees bent and hands forward to stick the finish.'
        : '收尾时记得微屈膝、双手前平举稳住哦。',
      voicePass: isEn
        ? `Module "${shortName}" passed! Great teamwork!`
        : `太棒了！「${shortName}」闯关成功！`,
    },
  ];
}
