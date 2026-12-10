import type { GearCheckItem, SafetyItem } from '../types/skating';

export const SAFETY_ITEMS: SafetyItem[] = [
  { id: 'helmet', label: '头盔已戴好并扣紧下巴带', desc: '保护后脑勺与头部安全' },
  { id: 'wrist', label: '护腕已穿戴牢固（最关键）', desc: '硬板紧贴掌心内侧，防止撑地扭伤' },
  { id: 'knee', label: '护膝已固定在膝盖正中', desc: '练习向前跪摔时的核心缓冲' },
  { id: 'elbow', label: '护肘已穿戴舒适', desc: '防止侧摔擦伤手肘' },
  { id: 'buckle', label: '鞋带与脚踝芭扣已拉紧', desc: '确保脚踝不晃动、轮子不内倒' },
  { id: 'ground', label: '场地平坦、干燥、无小石子与坡度', desc: '避开积水和碎石，防止卡轮' },
];

export const L1_GEAR_CHECKS: GearCheckItem[] = [
  {
    id: 'g1',
    title: '1. 护具穿戴顺序',
    desc: '先戴护膝、护肘 → 再穿轮滑鞋 → 最后戴护腕和头盔（先戴护腕会没法系鞋带）。护腕硬质塑料板必须紧贴掌心和手腕内侧。',
  },
  {
    id: 'g2',
    title: '2. 脚踝锁定测试',
    desc: '系紧鞋带、扣紧中段魔术贴和顶部芭扣后，用手左右掰动鞋帮：脚踝完全无法在鞋内左右晃动，但脚趾仍能轻微活动不发麻。',
  },
  {
    id: 'g3',
    title: '3. 轮子与刹车检查',
    desc: '轻轻拨动 8 个轮子，确认都能顺畅转动且无异响，后跟刹车块螺丝无松动。',
  },
];

export const WARMUP_VIDEOS = {
  warmup: {
    id: 'UhzMz1vPm2Q',
    tab: '🔥 课前热身 (5 分钟)',
    caption: '轮滑前的热身运动（5分钟）— 柚子陪你学轮滑',
  },
  stretch: {
    id: '9MBK5lxG6uE',
    tab: '🧘 课后拉伸 (5 分钟)',
    caption: '轮滑后放松拉伸运动（5分钟）— 柚子陪你学轮滑',
  },
} as const;
