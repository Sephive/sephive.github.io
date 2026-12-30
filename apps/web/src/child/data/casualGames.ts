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
]

export function casualGameById(id: string): CasualGame | undefined {
  return casualGames.find((item) => item.id === id)
}

export function casualGameUrl(game: CasualGame, base = import.meta.env.BASE_URL): string {
  const prefix = base.endsWith('/') ? base : `${base}/`
  return `${prefix}${game.path}`
}
