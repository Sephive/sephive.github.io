export type DailyQuoteKind = 'essay' | 'habit'

export interface DailyQuoteItem {
  kind: DailyQuoteKind
  text: string
}

export const DAILY_QUOTE_KIND_LABEL: Record<DailyQuoteKind, string> = {
  essay: '作文金句',
  habit: '学习习惯',
}

export const dailyQuotes: DailyQuoteItem[] = [
  { kind: 'essay', text: '清晨的阳光像一层薄纱，轻轻盖在窗台上。' },
  { kind: 'habit', text: '写作业前先把桌面收拾干净。' },
  { kind: 'essay', text: '雨点敲着玻璃，像在悄悄说话。' },
  { kind: 'habit', text: '读题两遍再动笔，少走冤枉路。' },
  { kind: 'essay', text: '教室里静悄悄的，只听见笔尖沙沙作响。' },
  { kind: 'habit', text: '先做最难的一项，后面会轻松很多。' },
  { kind: 'essay', text: '风吹过树叶，沙沙沙，像有人在翻书。' },
  { kind: 'habit', text: '做完一题，先检查单位和得数。' },
  { kind: 'essay', text: '夕阳把小路染成橙色，影子被拉得很长。' },
  { kind: 'habit', text: '不会的题先做记号，问完再改。' },
  { kind: 'essay', text: '妈妈的手很暖，像一盏小小的灯。' },
  { kind: 'habit', text: '错题当天订正，第二天就不容易再忘。' },
  { kind: 'essay', text: '开头点题，中间说清楚，结尾写出感受。' },
  { kind: 'habit', text: '每天固定时间开始写作业。' },
  { kind: 'essay', text: '描写要具体：看见什么，听到什么，心里怎么想。' },
  { kind: 'habit', text: '书包晚上收拾好，早上就不慌张。' },
  { kind: 'essay', text: '一句话写清楚，比写很多空话更有力量。' },
  { kind: 'habit', text: '坐姿端正，眼睛离书本大约一尺远。' },
  { kind: 'essay', text: '操场上的笑声，一下子把冬天吵醒了。' },
  { kind: 'habit', text: '语文要出声朗读，英语单词要跟着读。' },
  { kind: 'essay', text: '失败并不可怕，可怕的是停在原地。' },
  { kind: 'habit', text: '学习一会儿就让眼睛歇一歇，看看远处。' },
  { kind: 'essay', text: '把一件小事写细，文章就会慢慢亮起来。' },
  { kind: 'habit', text: '开始计时前，先把其他屏幕关掉。' },
  { kind: 'essay', text: '好词要用在合适的地方，不要堆在一起。' },
  { kind: 'habit', text: '今天的作业今天完成，不把任务拖到明天。' },
  { kind: 'essay', text: '对话要像平时说话，读起来才自然。' },
  { kind: 'habit', text: '遇到卡壳先想三分钟，再去请教别人。' },
  { kind: 'essay', text: '结尾收住，不要把已经说过的话再讲一遍。' },
  { kind: 'habit', text: '检查作业时，按题目顺序一项一项过。' },
]
