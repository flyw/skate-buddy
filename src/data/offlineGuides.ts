import type { Locale } from '../types/skating';

export interface OfflineMoveCard {
  id: string;
  title: string;
  duration: string;
  cue: string;
}

export interface ToolkitGuideCard {
  id: string;
  title: string;
  badge: string;
  items: string[];
}

export function getOfflineWarmupCards(locale: Locale): OfflineMoveCard[] {
  if (locale === 'en') {
    return [
      {
        id: 'w1',
        title: '1. Ankle Circles',
        duration: '60s',
        cue: 'Draw big slow circles with each toe, 10 times clockwise and 10 counterclockwise.',
      },
      {
        id: 'w2',
        title: '2. Knee Gentle Circles',
        duration: '60s',
        cue: 'Feet together, hands on knees, rotate gently in small circles without locking knees.',
      },
      {
        id: 'w3',
        title: '3. Hip & Waist Mobility',
        duration: '60s',
        cue: 'Hands on hips, draw wide slow hula-hoop circles to wake up core balance.',
      },
      {
        id: 'w4',
        title: '4. Wrist & Elbow Warmup',
        duration: '45s',
        cue: 'Interlace fingers and roll wrists gently before putting on wrist guards.',
      },
      {
        id: 'w5',
        title: '5. Mini Squat Activation',
        duration: '75s',
        cue: '10 slow half-squats with arms forward like carrying a box to wake up quads.',
      },
    ];
  }
  return [
    {
      id: 'w1',
      title: '1. 脚踝绕环激活',
      duration: '60 秒',
      cue: '单脚点地画大圆圈，左右脚各顺时针 10 圈、逆时针 10 圈。',
    },
    {
      id: 'w2',
      title: '2. 膝关节轻柔绕环',
      duration: '60 秒',
      cue: '双脚并拢微屈，双手扶膝轻柔画小圈，不要锁死膝盖。',
    },
    {
      id: 'w3',
      title: '3. 髋部转圈唤醒平衡',
      duration: '60 秒',
      cue: '双手叉腰像转呼啦圈一样慢速绕髋，唤醒核心稳定性。',
    },
    {
      id: 'w4',
      title: '4. 手腕与肘关节活动',
      duration: '45 秒',
      cue: '十指相扣绕手腕、甩松小臂，再佩戴护腕更安全。',
    },
    {
      id: 'w5',
      title: '5. 端箱子半蹲激活',
      duration: '75 秒',
      cue: '双手前平举做 10 次慢速半蹲，提前唤醒大腿前侧肌肉。',
    },
  ];
}

export function getOfflineStretchCards(locale: Locale): OfflineMoveCard[] {
  if (locale === 'en') {
    return [
      {
        id: 's1',
        title: '1. Sneaker Walk',
        duration: '60s',
        cue: 'Take off skates and walk barefoot or in sneakers for 1 minute to relax arches.',
      },
      {
        id: 's2',
        title: '2. Wall Calf Stretch',
        duration: '90s',
        cue: 'Hands on wall/parent, step one leg back with heel pressed down for 25–30s per side.',
      },
      {
        id: 's3',
        title: '3. Standing Quad Stretch',
        duration: '90s',
        cue: 'Hold parent or wall, pull one ankle gently behind you for 25–30s per side.',
      },
      {
        id: 's4',
        title: '4. Deep Breath Shake-Out',
        duration: '60s',
        cue: 'Shake out calves and shoulders with 3 deep belly breaths and a big high-five!',
      },
    ];
  }
  return [
    {
      id: 's1',
      title: '1. 脱鞋慢走放松足底',
      duration: '60 秒',
      cue: '脱掉轮滑鞋换运动鞋慢走 1 分钟，缓解足弓和脚踝紧绷。',
    },
    {
      id: 's2',
      title: '2. 扶墙拉伸小腿后侧',
      duration: '90 秒',
      cue: '双手扶墙或家长，一腿后撤脚跟踩实地面，每侧保持 25–30 秒。',
    },
    {
      id: 's3',
      title: '3. 勾脚拉伸大腿前侧',
      duration: '90 秒',
      cue: '单手扶稳，另一手向后轻拉脚背贴近臀部，左右各 25–30 秒。',
    },
    {
      id: 's4',
      title: '4. 抖腿深呼吸击掌',
      duration: '60 秒',
      cue: '轻轻抖动小腿和肩膀，做 3 次深呼吸并给宝贝一个大击掌！',
    },
  ];
}

export function getToolkitGuides(locale: Locale): ToolkitGuideCard[] {
  if (locale === 'en') {
    return [
      {
        id: 'gear-fit',
        title: 'Gear Fit & Sizing Quick Check',
        badge: 'Equipment',
        items: [
          'Helmet sits level covering the forehead; chin strap fits 1–2 fingers.',
          'Top ankle buckle is snug enough that ankles do not cave inward.',
          'Wrist guard plastic palm plate faces forward to slide on falls.',
        ],
      },
      {
        id: 'venue-scan',
        title: '30-Second Venue Safety Scan',
        badge: 'Environment',
        items: [
          'Dry, flat asphalt/concrete free of gravel, puddles, or steep slopes.',
          'Keep clear of busy bike lanes, car driveways, and stair edges.',
          'Keep a dry towel, water bottle, and spare socks handy.',
        ],
      },
      {
        id: 'fall-rescue',
        title: 'Emergency Fall & Parent Spotting Rules',
        badge: 'Safety',
        items: [
          'Never pull the child up by the wrists — guide them into Knight Stand.',
          'Spot beside or slightly behind the child’s waist/hips, not pulling forward.',
          'On loss of balance: drop knees low → fall forward onto knee pads.',
        ],
      },
    ];
  }
  return [
    {
      id: 'gear-fit',
      title: '护具穿戴与尺码自检',
      badge: '装备指南',
      items: [
        '头盔水平戴正遮住前额，下巴卡扣留 1–2 指空隙。',
        '鞋帮顶部芭扣拉紧，确保站立时脚踝不向内塌陷（不内倒刃）。',
        '护腕硬质塑料板朝向掌心前方，摔倒时才能顺滑卸力。',
      ],
    },
    {
      id: 'venue-scan',
      title: '场地 30 秒安全扫雷',
      badge: '场地评估',
      items: [
        '选择干燥平坦的水泥/沥青地，避开碎石、树枝、积水与斜坡。',
        '远离自行车道、停车场通道及台阶边缘。',
        '随身备好饮用水、擦汗毛巾和备用吸汗袜。',
      ],
    },
    {
      id: 'fall-rescue',
      title: '紧急摔倒与家长辅助原则',
      badge: '急救速查',
      items: [
        '绝不生拉硬拽手腕，摔倒后引导宝贝用「骑士起立法」自己站起。',
        '家长站在宝贝侧后方虚扶腰胯或肩膀，不要站在正前方挡路或拽手臂。',
        '失衡口诀：先屈膝下蹲 → 向前跪护膝 → 微弯臂护腕轻拍滑出。',
      ],
    },
  ];
}
