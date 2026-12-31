export const CASUAL_GAME_REWARD_ID = 'reward-extra-game'
export const CASUAL_PLAY_SECONDS = 5 * 60

export interface CasualGame {
  id: string
  name: string
  description: string
  icon: string
  path: string
}

export const casualGames: CasualGame[] = [
  {
    id: 'pohe',
    name: '破核',
    description: '弹球闯关，把核心打穿。',
    icon: '🟠',
    path: 'games/pohe/index.html',
  },
  {
    id: 'detective',
    name: '小侦探记忆卡',
    description: '观察线索，找出记忆卡里的秘密。',
    icon: '🕵️',
    path: 'games/detective/index.html',
  },
  {
    id: 'plop',
    name: 'Plop 解压小玩具',
    description: '按花瓣、戳果冻、切软沙，玩得越多解锁越多。需要联网。',
    icon: '🌼',
    path: 'https://plop.toys/',
  },
]

export function casualGameById(id: string): CasualGame | undefined {
  return casualGames.find((item) => item.id === id)
}

export function isExternalGame(game: CasualGame): boolean {
  return game.path.startsWith('https://')
}

export function casualGameUrl(game: CasualGame, base = import.meta.env.BASE_URL): string {
  if (isExternalGame(game)) return game.path
  const prefix = base.endsWith('/') ? base : `${base}/`
  return `${prefix}${game.path}`
}
