export interface PenaltyPreset {
  id: string
  name: string
  icon: string
  points: number
}

export interface PenaltyGroup {
  id: string
  name: string
  items: PenaltyPreset[]
}

export const CUSTOM_PENALTY_ID = 'custom'
export const MAX_PENALTY_POINTS = 100
export const MAX_PENALTY_REASON = 30
export const PENALTY_POINT_OPTIONS = [2, 5, 10, 20]

export const penaltyGroups: PenaltyGroup[] = [
  {
    id: 'study',
    name: '学习',
    items: [
      { id: 'homework-late', name: '作业超过 20:00 未完成', icon: '⏰', points: 10 },
      { id: 'homework-sloppy', name: '作业敷衍、字迹潦草', icon: '✏️', points: 5 },
      { id: 'homework-hidden', name: '漏报或瞒报作业', icon: '🙈', points: 10 },
      { id: 'forgot-supplies', name: '忘带课本或文具', icon: '🎒', points: 5 },
    ],
  },
  {
    id: 'routine',
    name: '作息',
    items: [
      { id: 'bedtime-late', name: '超过 22:15 未上床', icon: '🌙', points: 10 },
      { id: 'stay-in-bed', name: '早上赖床不起', icon: '🛏️', points: 5 },
      { id: 'screen-overtime', name: '看电视或玩游戏超时', icon: '📺', points: 10 },
    ],
  },
  {
    id: 'manners',
    name: '言行',
    items: [
      { id: 'swearing', name: '说脏话', icon: '🙊', points: 10 },
      { id: 'lying', name: '说谎', icon: '🤥', points: 10 },
      { id: 'tantrum', name: '乱发脾气、顶撞家人', icon: '😤', points: 5 },
    ],
  },
  {
    id: 'living',
    name: '生活',
    items: [
      { id: 'littering', name: '乱扔垃圾', icon: '🗑️', points: 5 },
      { id: 'messy-room', name: '东西乱放不收拾', icon: '🧸', points: 5 },
      { id: 'wasting-food', name: '浪费粮食', icon: '🍚', points: 5 },
    ],
  },
]
