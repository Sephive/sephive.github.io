export interface FriendLink {
  id: string
  name: string
  description: string
  url: string
  icon: string
}

export const friendLinks: FriendLink[] = [
  {
    id: 'vibelearn',
    name: '互动课件',
    description: '打开互动课件，边看边练。',
    url: 'https://carsoncff.github.io/VibeLearn/',
    icon: '🧩',
  },
  {
    id: 'knowledge-graph',
    name: '知识图谱',
    description: '按知识点查漏补缺。',
    url: 'https://math.pansgo.com/',
    icon: '🗺️',
  },
  {
    id: 'phonics',
    name: '自然拼读',
    description: '跟着拼读大冒险，练字母发音。',
    url: 'https://phonics.lipeaks.cloud',
    icon: '🔤',
  },
]
