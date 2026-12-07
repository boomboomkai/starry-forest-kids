/**
 * 星星森林小樂園 — 注音符號島課綱資料
 * 完整收錄台灣 37 個注音符號，分成 6 個探險站，適合 3-5 歲幼兒循序遊玩。
 * 筆畫座標皆為 0..100 正規化座標，實際使用範圍限制在 15..85 之間，保留畫布邊界留白。
 */
import type { ExampleWord, LearningItem, StrokePath } from '../types/game';

/** 六個探險站的名稱 */
const GROUP_NAMES: Record<number, string> = {
  1: '第一站：ㄅㄆㄇㄈ 嘴唇小森林',
  2: '第二站：ㄉㄊㄋㄌ 舌尖小溪邊',
  3: '第三站：ㄍㄎㄏㄐㄑㄒ 蘑菇山谷',
  4: '第四站：ㄓㄔㄕㄖㄗㄘㄙ 風車小村',
  5: '第五站：ㄧㄨㄩㄚㄛㄜㄝ 彩虹湖畔',
  6: '第六站：ㄞㄟㄠㄡㄢㄣㄤㄥㄦ 星光城堡',
};

/** 建立單一筆畫：第一個參數為筆順提示，其後為 [x, y] 座標點 */
function st(hint: string, ...points: Array<[number, number]>): StrokePath {
  return { hint, points: points.map(([x, y]) => ({ x, y })) };
}

/** 建立中文生活詞彙範例（朗讀文字預設與詞彙相同） */
function zh(word: string, subtext: string, emoji: string, speechText: string = word): ExampleWord {
  return { word, subtext, emoji, speechText, lang: 'zh-TW' };
}

/** 注音項目的精簡輸入格式 */
interface BopomofoInput {
  id: string;
  group: number;
  symbol: string;
  /** 朗讀用的同音字（讓語音引擎唸得更準確） */
  speechText: string;
  color: string;
  emoji: string;
  storyHint: string;
  strokes: StrokePath[];
  examples: ExampleWord[];
}

/** 補齊島嶼、群組名稱與語言等共用欄位 */
function bpmf(input: BopomofoInput): LearningItem {
  return {
    id: input.id,
    island: 'bopomofo',
    group: input.group,
    groupName: GROUP_NAMES[input.group],
    symbol: input.symbol,
    name: input.symbol,
    speechText: input.speechText,
    lang: 'zh-TW',
    color: input.color,
    emoji: input.emoji,
    storyHint: input.storyHint,
    strokes: input.strokes,
    examples: input.examples,
  };
}

export const BOPOMOFO_DATA: LearningItem[] = [
  // ───────── 第一站：ㄅㄆㄇㄈ（雙唇與唇齒音）─────────
  bpmf({
    id: 'bpmf-b',
    group: 1,
    symbol: 'ㄅ',
    speechText: '玻',
    color: '#FFB5C2',
    emoji: '👨',
    storyHint: 'ㄅㄅㄅ，爸爸張開手臂抱抱你，暖暖的好舒服！',
    strokes: [
      st('先從上方往左下畫一撇', [42, 18], [26, 48]),
      st('接在撇的中間往右畫橫，再往下彎，最後往左勾起', [34, 38], [74, 38], [70, 74], [54, 82]),
    ],
    examples: [
      zh('爸爸', 'ㄅㄚˋ ˙ㄅㄚ', '👨'),
      zh('杯子', 'ㄅㄟ ˙ㄗ', '🥤'),
      zh('冰淇淋', 'ㄅㄧㄥ ㄑㄧˊ ㄌㄧㄣˊ', '🍦'),
    ],
  }),
  bpmf({
    id: 'bpmf-p',
    group: 1,
    symbol: 'ㄆ',
    speechText: '坡',
    color: '#FFD6A5',
    emoji: '🍇',
    storyHint: 'ㄆㄆㄆ，一串紫色葡萄圓滾滾，咬一口好甜喔！',
    strokes: [
      st('先往左下撇，再往右畫橫，最後轉往左下長撇', [40, 18], [28, 38], [68, 38], [38, 82]),
      st('從中間往右下畫一捺', [42, 54], [74, 80]),
    ],
    examples: [
      zh('葡萄', 'ㄆㄨˊ ㄊㄠˊ', '🍇'),
      zh('蘋果', 'ㄆㄧㄥˊ ㄍㄨㄛˇ', '🍎'),
      zh('螃蟹', 'ㄆㄤˊ ㄒㄧㄝˋ', '🦀'),
    ],
  }),
  bpmf({
    id: 'bpmf-m',
    group: 1,
    symbol: 'ㄇ',
    speechText: '摸',
    color: '#FDFFB6',
    emoji: '🐱',
    storyHint: 'ㄇㄇㄇ，小貓咪喵喵叫，鑽進媽媽的帽子裡睡午覺。',
    strokes: [
      st('左邊由上往下畫直線', [28, 22], [28, 80]),
      st('往右畫橫線，再往下畫，最後輕輕勾起', [28, 22], [72, 22], [72, 80], [64, 74]),
    ],
    examples: [
      zh('媽媽', 'ㄇㄚ ˙ㄇㄚ', '👩'),
      zh('貓咪', 'ㄇㄠ ㄇㄧ', '🐱'),
      zh('帽子', 'ㄇㄠˋ ˙ㄗ', '👒'),
    ],
  }),
  bpmf({
    id: 'bpmf-f',
    group: 1,
    symbol: 'ㄈ',
    speechText: '佛',
    color: '#CAFFBF',
    emoji: '✈️',
    storyHint: 'ㄈㄈㄈ，飛機咻咻飛上天，飛過一座座小房子。',
    strokes: [
      st('上面由左往右畫橫線', [28, 22], [74, 22]),
      st('由上往下畫，再轉彎往右畫橫線', [28, 22], [28, 78], [76, 78]),
    ],
    examples: [
      zh('飛機', 'ㄈㄟ ㄐㄧ', '✈️'),
      zh('蜂蜜', 'ㄈㄥ ㄇㄧˋ', '🍯'),
      zh('房子', 'ㄈㄤˊ ˙ㄗ', '🏠'),
    ],
  }),

  // ───────── 第二站：ㄉㄊㄋㄌ（舌尖音）─────────
  bpmf({
    id: 'bpmf-d',
    group: 2,
    symbol: 'ㄉ',
    speechText: '得',
    color: '#9BF6FF',
    emoji: '🐘',
    storyHint: 'ㄉㄉㄉ，大象甩甩長鼻子，幫弟弟吹蠟燭吃蛋糕。',
    strokes: [
      st('往右畫橫線，轉彎往下，最後往左勾', [28, 25], [70, 25], [68, 75], [56, 82]),
      st('從上面往下再往左下撇', [45, 25], [42, 52], [22, 78]),
    ],
    examples: [
      zh('大象', 'ㄉㄚˋ ㄒㄧㄤˋ', '🐘'),
      zh('蛋糕', 'ㄉㄢˋ ㄍㄠ', '🎂'),
      zh('弟弟', 'ㄉㄧˋ ˙ㄉㄧ', '👦'),
    ],
  }),
  bpmf({
    id: 'bpmf-t',
    group: 2,
    symbol: 'ㄊ',
    speechText: '特',
    color: '#A0C4FF',
    emoji: '🐰',
    storyHint: 'ㄊㄊㄊ，小兔子跳跳跳，在太陽下找糖果。',
    strokes: [
      st('由左往右畫一條長橫線', [20, 28], [80, 28]),
      st('往左下撇，再轉彎往右畫', [52, 28], [28, 70], [72, 66]),
      st('最後往右下點一點', [60, 52], [74, 78]),
    ],
    examples: [
      zh('兔子', 'ㄊㄨˋ ˙ㄗ', '🐰'),
      zh('太陽', 'ㄊㄞˋ ㄧㄤˊ', '☀️'),
      zh('糖果', 'ㄊㄤˊ ㄍㄨㄛˇ', '🍬'),
    ],
  }),
  bpmf({
    id: 'bpmf-n',
    group: 2,
    symbol: 'ㄋ',
    speechText: '訥',
    color: '#BDB2FF',
    emoji: '🥛',
    storyHint: 'ㄋㄋㄋ，喝一杯香香的牛奶，長得高又壯！',
    strokes: [
      st(
        '一筆完成：往右、往左下、再往右，最後往下勾起來',
        [28, 20],
        [62, 20],
        [40, 45],
        [72, 45],
        [70, 74],
        [58, 82],
      ),
    ],
    examples: [
      zh('牛奶', 'ㄋㄧㄡˊ ㄋㄞˇ', '🥛'),
      zh('檸檬', 'ㄋㄧㄥˊ ㄇㄥˊ', '🍋'),
      zh('南瓜', 'ㄋㄢˊ ㄍㄨㄚ', '🎃'),
    ],
  }),
  bpmf({
    id: 'bpmf-l',
    group: 2,
    symbol: 'ㄌ',
    speechText: '勒',
    color: '#FFC6FF',
    emoji: '🐯',
    storyHint: 'ㄌㄌㄌ，老虎拍拍籃球，力氣好大喔！',
    strokes: [
      st('往右畫橫線，轉彎往下，最後往左勾', [30, 32], [70, 32], [68, 74], [56, 82]),
      st('從上面往下，再往左下撇出去', [42, 18], [40, 55], [22, 80]),
    ],
    examples: [
      zh('老虎', 'ㄌㄠˇ ㄏㄨˇ', '🐯'),
      zh('籃球', 'ㄌㄢˊ ㄑㄧㄡˊ', '🏀'),
      zh('蠟燭', 'ㄌㄚˋ ㄓㄨˊ', '🕯️'),
    ],
  }),

  // ───────── 第三站：ㄍㄎㄏ（舌根音）ㄐㄑㄒ（舌面音）─────────
  bpmf({
    id: 'bpmf-g',
    group: 3,
    symbol: 'ㄍ',
    speechText: '哥',
    color: '#FFADAD',
    emoji: '🐶',
    storyHint: 'ㄍㄍㄍ，哥哥帶著狗狗，一起去公園餵鴿子。',
    strokes: [
      st('左邊先往左下，再往右下折回來', [42, 18], [24, 50], [42, 82]),
      st('右邊也一樣，往左下再往右下', [68, 18], [50, 50], [68, 82]),
    ],
    examples: [
      zh('哥哥', 'ㄍㄜ ˙ㄍㄜ', '👦'),
      zh('狗狗', 'ㄍㄡˇ ˙ㄍㄡ', '🐶'),
      zh('鴿子', 'ㄍㄜ ˙ㄗ', '🕊️'),
    ],
  }),
  bpmf({
    id: 'bpmf-k',
    group: 3,
    symbol: 'ㄎ',
    speechText: '科',
    color: '#B5EAD7',
    emoji: '🦖',
    storyHint: 'ㄎㄎㄎ，小恐龍學用筷子，夾起一顆小豆子。',
    strokes: [
      st('上面由左往右畫橫線', [24, 22], [76, 22]),
      st('往下一點、往右畫橫，再往下勾起', [36, 22], [30, 45], [68, 45], [66, 74], [54, 82]),
    ],
    examples: [
      zh('恐龍', 'ㄎㄨㄥˇ ㄌㄨㄥˊ', '🦖'),
      zh('褲子', 'ㄎㄨˋ ˙ㄗ', '👖'),
      zh('筷子', 'ㄎㄨㄞˋ ˙ㄗ', '🥢'),
    ],
  }),
  bpmf({
    id: 'bpmf-h',
    group: 3,
    symbol: 'ㄏ',
    speechText: '喝',
    color: '#C7CEEA',
    emoji: '🦋',
    storyHint: 'ㄏㄏㄏ，蝴蝶飛到花朵上，河馬在旁邊打哈欠。',
    strokes: [
      st('上面由左往右畫橫線', [28, 22], [78, 22]),
      st('從左邊往下，再往左下撇', [30, 22], [30, 55], [18, 82]),
    ],
    examples: [
      zh('河馬', 'ㄏㄜˊ ㄇㄚˇ', '🦛'),
      zh('花朵', 'ㄏㄨㄚ ㄉㄨㄛˇ', '🌸'),
      zh('蝴蝶', 'ㄏㄨˊ ㄉㄧㄝˊ', '🦋'),
    ],
  }),
  bpmf({
    id: 'bpmf-j',
    group: 3,
    symbol: 'ㄐ',
    speechText: '基',
    color: '#FFDAC1',
    emoji: '🐠',
    storyHint: 'ㄐㄐㄐ，小金魚吐泡泡，想吃一口甜甜的橘子。',
    strokes: [
      st('左邊往下畫，再往右上提', [35, 25], [35, 60], [58, 50]),
      st('右邊由上往下畫長直線，最後往左勾', [62, 18], [62, 80], [54, 74]),
    ],
    examples: [
      zh('雞蛋', 'ㄐㄧ ㄉㄢˋ', '🥚'),
      zh('橘子', 'ㄐㄩˊ ˙ㄗ', '🍊'),
      zh('金魚', 'ㄐㄧㄣ ㄩˊ', '🐠'),
    ],
  }),
  bpmf({
    id: 'bpmf-q',
    group: 3,
    symbol: 'ㄑ',
    speechText: '欺',
    color: '#E2F0CB',
    emoji: '🎈',
    storyHint: 'ㄑㄑㄑ，青蛙抓著氣球，呱呱呱飛上天！',
    strokes: [st('一筆完成：往左下斜，再轉往右下', [65, 18], [32, 50], [65, 82])],
    examples: [
      zh('氣球', 'ㄑㄧˋ ㄑㄧㄡˊ', '🎈'),
      zh('青蛙', 'ㄑㄧㄥ ㄨㄚ', '🐸'),
      zh('企鵝', 'ㄑㄧˋ ㄜˊ', '🐧'),
    ],
  }),
  bpmf({
    id: 'bpmf-x',
    group: 3,
    symbol: 'ㄒ',
    speechText: '希',
    color: '#F9C6D3',
    emoji: '🍉',
    storyHint: 'ㄒㄒㄒ，熊貓抱著大西瓜，抬頭數星星。',
    strokes: [
      st('上面由左往右畫橫線', [22, 25], [78, 25]),
      st('從中間由上往下畫直線', [50, 25], [50, 82]),
      st('右邊輕輕點一點', [64, 46], [74, 62]),
    ],
    examples: [
      zh('西瓜', 'ㄒㄧ ㄍㄨㄚ', '🍉'),
      zh('星星', 'ㄒㄧㄥ ㄒㄧㄥ', '⭐'),
      zh('熊貓', 'ㄒㄩㄥˊ ㄇㄠ', '🐼'),
    ],
  }),

  // ───────── 第四站：ㄓㄔㄕㄖ（捲舌音）ㄗㄘㄙ（舌尖前音）─────────
  bpmf({
    id: 'bpmf-zh',
    group: 4,
    symbol: 'ㄓ',
    speechText: '知',
    color: '#AEE6E6',
    emoji: '🕷️',
    storyHint: 'ㄓㄓㄓ，小蜘蛛在竹子上織網，章魚游過來打招呼。',
    strokes: [
      st('中間由上往下畫直線', [50, 18], [50, 62]),
      st('左邊往下畫，再轉彎往右畫平', [28, 34], [28, 62], [72, 62]),
      st('右邊由上往下畫直線', [72, 34], [72, 62]),
      st('最下面畫一條長長的橫線', [22, 80], [78, 80]),
    ],
    examples: [
      zh('蜘蛛', 'ㄓ ㄓㄨ', '🕷️'),
      zh('竹子', 'ㄓㄨˊ ˙ㄗ', '🎋'),
      zh('章魚', 'ㄓㄤ ㄩˊ', '🐙'),
    ],
  }),
  bpmf({
    id: 'bpmf-ch',
    group: 4,
    symbol: 'ㄔ',
    speechText: '吃',
    color: '#FFE5A5',
    emoji: '🦒',
    storyHint: 'ㄔㄔㄔ，長頸鹿拿著叉子，一起來吃飯囉！',
    strokes: [
      st('上面往左下撇一小撇', [52, 18], [30, 40]),
      st('再往左下撇一長撇', [56, 38], [26, 66]),
      st('從中間由上往下畫直線', [40, 54], [40, 84]),
    ],
    examples: [
      zh('長頸鹿', 'ㄔㄤˊ ㄐㄧㄥˇ ㄌㄨˋ', '🦒'),
      zh('叉子', 'ㄔㄚ ˙ㄗ', '🍴'),
      zh('吃飯', 'ㄔ ㄈㄢˋ', '🍚'),
    ],
  }),
  bpmf({
    id: 'bpmf-sh',
    group: 4,
    symbol: 'ㄕ',
    speechText: '詩',
    color: '#FFB5C2',
    emoji: '🦁',
    storyHint: 'ㄕㄕㄕ，獅子大王翻開書本，邊看邊吃水果。',
    strokes: [
      st('往右畫橫線，再往下折', [30, 22], [72, 22], [72, 40]),
      st('中間由左往右畫橫線', [30, 40], [72, 40]),
      st('左邊往下畫，再往左下撇', [30, 22], [30, 60], [18, 84]),
    ],
    examples: [
      zh('獅子', 'ㄕ ˙ㄗ', '🦁'),
      zh('書本', 'ㄕㄨ ㄅㄣˇ', '📖'),
      zh('水果', 'ㄕㄨㄟˇ ㄍㄨㄛˇ', '🍓'),
    ],
  }),
  bpmf({
    id: 'bpmf-r',
    group: 4,
    symbol: 'ㄖ',
    speechText: '日',
    color: '#FFD6A5',
    emoji: '🌅',
    storyHint: 'ㄖㄖㄖ，日出了！乳牛哞哞叫，早安小朋友。',
    strokes: [
      st('左邊由上往下畫直線', [30, 22], [30, 72]),
      st('往右畫橫線，再往下畫長一點', [30, 22], [70, 22], [70, 84]),
      st('中間由左往右畫短橫', [30, 47], [70, 47]),
      st('下面由左往右畫橫線', [30, 72], [70, 72]),
    ],
    examples: [
      zh('日出', 'ㄖˋ ㄔㄨ', '🌅'),
      zh('乳牛', 'ㄖㄨˇ ㄋㄧㄡˊ', '🐄'),
      zh('熱狗', 'ㄖㄜˋ ㄍㄡˇ', '🌭'),
    ],
  }),
  bpmf({
    id: 'bpmf-z',
    group: 4,
    symbol: 'ㄗ',
    speechText: '資',
    color: '#FDFFB6',
    emoji: '⚽',
    storyHint: 'ㄗㄗㄗ，張開嘴巴笑哈哈，一起去踢足球！',
    strokes: [
      st('往右畫橫線，往下折，最後往左勾', [30, 22], [70, 22], [68, 52], [60, 48]),
      st('左邊由上往下畫長直線', [34, 22], [34, 84]),
    ],
    examples: [
      zh('紫色', 'ㄗˇ ㄙㄜˋ', '🟣'),
      zh('嘴巴', 'ㄗㄨㄟˇ ˙ㄅㄚ', '👄'),
      zh('足球', 'ㄗㄨˊ ㄑㄧㄡˊ', '⚽'),
    ],
  }),
  bpmf({
    id: 'bpmf-c',
    group: 4,
    symbol: 'ㄘ',
    speechText: '疵',
    color: '#CAFFBF',
    emoji: '🍓',
    storyHint: 'ㄘㄘㄘ，小刺蝟背著草莓，走過彩虹橋。',
    strokes: [
      st('由左往右畫一條微微向上的橫線', [24, 46], [76, 38]),
      st('從上方由上往下畫，轉彎往右，最後往上勾', [44, 18], [44, 78], [78, 78], [78, 66]),
    ],
    examples: [
      zh('草莓', 'ㄘㄠˇ ㄇㄟˊ', '🍓'),
      zh('刺蝟', 'ㄘˋ ㄨㄟˋ', '🦔'),
      zh('彩虹', 'ㄘㄞˇ ㄏㄨㄥˊ', '🌈'),
    ],
  }),
  bpmf({
    id: 'bpmf-s',
    group: 4,
    symbol: 'ㄙ',
    speechText: '思',
    color: '#9BF6FF',
    emoji: '🐿️',
    storyHint: 'ㄙㄙㄙ，小松鼠在森林裡，偷偷藏起三明治。',
    strokes: [
      st('往左下撇，再轉彎往右畫', [50, 20], [26, 72], [70, 66]),
      st('右下方點一點', [60, 50], [74, 80]),
    ],
    examples: [
      zh('森林', 'ㄙㄣ ㄌㄧㄣˊ', '🌳'),
      zh('松鼠', 'ㄙㄨㄥ ㄕㄨˇ', '🐿️'),
      zh('三明治', 'ㄙㄢ ㄇㄧㄥˊ ㄓˋ', '🥪'),
    ],
  }),

  // ───────── 第五站：ㄧㄨㄩ（介音）ㄚㄛㄜㄝ（單韻母）─────────
  bpmf({
    id: 'bpmf-i',
    group: 5,
    symbol: 'ㄧ',
    speechText: '衣',
    color: '#A0C4FF',
    emoji: '🦆',
    storyHint: 'ㄧㄧㄧ，一條直直的小路，小鴨子穿著新衣服走過去。',
    strokes: [st('由左往右畫一條長橫線', [18, 50], [82, 50])],
    examples: [
      zh('衣服', 'ㄧ ˙ㄈㄨ', '👕'),
      zh('鴨子', 'ㄧㄚ ˙ㄗ', '🦆'),
      zh('眼鏡', 'ㄧㄢˇ ㄐㄧㄥˋ', '👓'),
    ],
  }),
  bpmf({
    id: 'bpmf-u',
    group: 5,
    symbol: 'ㄨ',
    speechText: '烏',
    color: '#BDB2FF',
    emoji: '🐢',
    storyHint: 'ㄨㄨㄨ，小烏龜慢慢爬，穿上襪子去散步。',
    strokes: [
      st('從右上往左下撇', [72, 20], [26, 82]),
      st('從左上往右下畫', [30, 22], [76, 82]),
    ],
    examples: [
      zh('烏龜', 'ㄨ ㄍㄨㄟ', '🐢'),
      zh('襪子', 'ㄨㄚˋ ˙ㄗ', '🧦'),
      zh('飯碗', 'ㄈㄢˋ ㄨㄢˇ', '🍚'),
    ],
  }),
  bpmf({
    id: 'bpmf-yu',
    group: 5,
    symbol: 'ㄩ',
    speechText: '迂',
    color: '#FFC6FF',
    emoji: '🌙',
    storyHint: 'ㄩㄩㄩ，像一個小碗接雨水，小魚在月亮下游來游去。',
    strokes: [
      st('左邊由上往下畫，再轉彎往右', [28, 24], [28, 76], [72, 76]),
      st('右邊由上往下畫直線', [72, 24], [72, 76]),
    ],
    examples: [
      zh('小魚', 'ㄒㄧㄠˇ ㄩˊ', '🐟'),
      zh('雨傘', 'ㄩˇ ㄙㄢˇ', '☂️'),
      zh('月亮', 'ㄩㄝˋ ˙ㄌㄧㄤ', '🌙'),
    ],
  }),
  bpmf({
    id: 'bpmf-a',
    group: 5,
    symbol: 'ㄚ',
    speechText: '啊',
    color: '#FFADAD',
    emoji: '🛋️',
    storyHint: 'ㄚㄚㄚ，嘴巴張大大，像小樹枝分兩邊，啊～',
    strokes: [
      st('從左上往中間斜斜畫', [28, 20], [50, 50]),
      st('從右上往中間斜斜畫', [72, 20], [50, 50]),
      st('從中間由上往下畫直線', [50, 50], [50, 84]),
    ],
    examples: [
      zh('阿姨', 'ㄚ ㄧˊ', '👩'),
      zh('沙發', 'ㄕㄚ ㄈㄚ', '🛋️'),
      zh('喇叭', 'ㄌㄚˇ ˙ㄅㄚ', '📯'),
    ],
  }),
  bpmf({
    id: 'bpmf-o',
    group: 5,
    symbol: 'ㄛ',
    speechText: '喔',
    color: '#B5EAD7',
    emoji: '🐓',
    storyHint: 'ㄛㄛㄛ，公雞喔喔叫，叫婆婆起床吃菠蘿。',
    strokes: [
      st('上面由左往右畫橫線', [24, 24], [76, 24]),
      st('從中右往下、往左畫橫，再往下彎鉤', [60, 24], [64, 46], [34, 46], [34, 72], [52, 82]),
    ],
    examples: [
      zh('婆婆', 'ㄆㄛˊ ˙ㄆㄛ', '👵'),
      zh('菠蘿', 'ㄅㄛ ㄌㄨㄛˊ', '🍍'),
      zh('摸摸', 'ㄇㄛ ˙ㄇㄛ', '🤗'),
    ],
  }),
  bpmf({
    id: 'bpmf-e',
    group: 5,
    symbol: 'ㄜ',
    speechText: '鵝',
    color: '#C7CEEA',
    emoji: '🦢',
    storyHint: 'ㄜㄜㄜ，大白鵝喝口水，開心地唱首歌。',
    strokes: [
      st('最上面輕輕點一小點', [50, 16], [52, 24]),
      st('由左往右畫橫線', [24, 32], [76, 32]),
      st('從中右往下、往左畫橫，再往下彎鉤', [60, 32], [64, 52], [34, 52], [34, 74], [52, 83]),
    ],
    examples: [
      zh('白鵝', 'ㄅㄞˊ ㄜˊ', '🦢'),
      zh('唱歌', 'ㄔㄤˋ ㄍㄜ', '🎤'),
      zh('喝水', 'ㄏㄜ ㄕㄨㄟˇ', '💧'),
    ],
  }),
  bpmf({
    id: 'bpmf-eh',
    group: 5,
    symbol: 'ㄝ',
    speechText: 'ㄝ',
    color: '#FFDAC1',
    emoji: '🍃',
    storyHint: 'ㄝㄝㄝ，樹葉輕輕飄，落在蝴蝶的翅膀上。',
    strokes: [
      st('往右畫橫線，再往下折', [22, 38], [72, 32], [68, 52]),
      st('中間由上往下畫直線', [46, 18], [46, 62]),
      st('左邊往下畫，轉彎往右拉長', [28, 28], [28, 78], [80, 78]),
    ],
    examples: [
      zh('椰子', 'ㄧㄝˊ ˙ㄗ', '🥥'),
      zh('蝴蝶', 'ㄏㄨˊ ㄉㄧㄝˊ', '🦋'),
      zh('樹葉', 'ㄕㄨˋ ㄧㄝˋ', '🍃'),
    ],
  }),

  // ───────── 第六站：ㄞㄟㄠㄡ（複韻母）ㄢㄣㄤㄥ（聲隨韻母）ㄦ（捲舌韻母）─────────
  bpmf({
    id: 'bpmf-ai',
    group: 6,
    symbol: 'ㄞ',
    speechText: '哀',
    color: '#E2F0CB',
    emoji: '❤️',
    storyHint: 'ㄞㄞㄞ，送給奶奶一顆大愛心，奶奶笑咪咪。',
    strokes: [
      st('上面由左往右畫橫線', [24, 22], [76, 22]),
      st('往左下撇，再轉彎往右畫平', [50, 22], [30, 50], [66, 48]),
      st('往下撇，轉彎往右拉平', [56, 48], [32, 80], [74, 76]),
    ],
    examples: [
      zh('愛心', 'ㄞˋ ㄒㄧㄣ', '❤️'),
      zh('白菜', 'ㄅㄞˊ ㄘㄞˋ', '🥬'),
      zh('奶奶', 'ㄋㄞˇ ˙ㄋㄞ', '👵'),
    ],
  }),
  bpmf({
    id: 'bpmf-ei',
    group: 6,
    symbol: 'ㄟ',
    speechText: '欸',
    color: '#F9C6D3',
    emoji: '🌹',
    storyHint: 'ㄟㄟㄟ，妹妹摘了一朵玫瑰，送給好朋友小黑熊。',
    strokes: [st('先往右畫一小橫，再斜斜往右下拉長', [24, 36], [46, 30], [64, 58], [76, 80])],
    examples: [
      zh('妹妹', 'ㄇㄟˋ ˙ㄇㄟ', '👧'),
      zh('玫瑰', 'ㄇㄟˊ ㄍㄨㄟ', '🌹'),
      zh('黑熊', 'ㄏㄟ ㄒㄩㄥˊ', '🐻'),
    ],
  }),
  bpmf({
    id: 'bpmf-ao',
    group: 6,
    symbol: 'ㄠ',
    speechText: '凹',
    color: '#AEE6E6',
    emoji: '🥟',
    storyHint: 'ㄠㄠㄠ，熱呼呼的包子出爐囉，老鷹也想咬一口。',
    strokes: [
      st('往左下撇，再轉彎往右', [46, 18], [32, 42], [54, 40]),
      st('再往左下撇，轉彎往右拉長', [56, 32], [28, 78], [72, 72]),
      st('右下方點一點', [62, 56], [74, 80]),
    ],
    examples: [
      zh('包子', 'ㄅㄠ ˙ㄗ', '🥟'),
      zh('老鷹', 'ㄌㄠˇ ㄧㄥ', '🦅'),
      zh('跑步', 'ㄆㄠˇ ㄅㄨˋ', '🏃'),
    ],
  }),
  bpmf({
    id: 'bpmf-ou',
    group: 6,
    symbol: 'ㄡ',
    speechText: '歐',
    color: '#FFE5A5',
    emoji: '🐒',
    storyHint: 'ㄡㄡㄡ，小猴子戴上手套，和小狗一起盪鞦韆。',
    strokes: [
      st('往右畫橫線，再往左下撇', [26, 24], [72, 24], [36, 82]),
      st('從左邊往右下畫一捺', [36, 42], [80, 80]),
    ],
    examples: [
      zh('猴子', 'ㄏㄡˊ ˙ㄗ', '🐒'),
      zh('手套', 'ㄕㄡˇ ㄊㄠˋ', '🧤'),
      zh('小狗', 'ㄒㄧㄠˇ ㄍㄡˇ', '🐕'),
    ],
  }),
  bpmf({
    id: 'bpmf-an',
    group: 6,
    symbol: 'ㄢ',
    speechText: '安',
    color: '#FFB5C2',
    emoji: '⛵',
    storyHint: 'ㄢㄢㄢ，小帆船載著籃子，安安穩穩地回家。',
    strokes: [
      st('往右畫橫線，往下折，最後往左勾', [30, 22], [72, 22], [70, 60], [60, 56]),
      st('由上往下畫，轉彎往右，最後往上勾', [40, 36], [40, 80], [78, 80], [78, 70]),
    ],
    examples: [
      zh('帆船', 'ㄈㄢ ㄔㄨㄢˊ', '⛵'),
      zh('盤子', 'ㄆㄢˊ ˙ㄗ', '🍽️'),
      zh('籃子', 'ㄌㄢˊ ˙ㄗ', '🧺'),
    ],
  }),
  bpmf({
    id: 'bpmf-en',
    group: 6,
    symbol: 'ㄣ',
    speechText: '恩',
    color: '#FFD6A5',
    emoji: '☁️',
    storyHint: 'ㄣㄣㄣ，打開大門看一看，白白的雲朵在跟你揮手。',
    strokes: [
      st('上面往左下畫一撇', [48, 18], [26, 48]),
      st('接在撇中間往下畫，轉彎往右，最後往上勾', [38, 36], [38, 78], [78, 78], [78, 66]),
    ],
    examples: [
      zh('大門', 'ㄉㄚˋ ㄇㄣˊ', '🚪'),
      zh('盆栽', 'ㄆㄣˊ ㄗㄞ', '🪴'),
      zh('雲朵', 'ㄩㄣˊ ㄉㄨㄛˇ', '☁️'),
    ],
  }),
  bpmf({
    id: 'bpmf-ang',
    group: 6,
    symbol: 'ㄤ',
    speechText: '骯',
    color: '#FDFFB6',
    emoji: '🍌',
    storyHint: 'ㄤㄤㄤ，小羊吃香蕉，還在鋼琴上跳舞呢！',
    strokes: [
      st('由左往右畫一條長橫線', [20, 34], [80, 34]),
      st('從上面往下，再往左下撇', [50, 18], [48, 50], [24, 82]),
      st('往下畫，轉彎往右，最後往上勾', [56, 34], [56, 78], [82, 80], [82, 70]),
    ],
    examples: [
      zh('香蕉', 'ㄒㄧㄤ ㄐㄧㄠ', '🍌'),
      zh('小羊', 'ㄒㄧㄠˇ ㄧㄤˊ', '🐑'),
      zh('鋼琴', 'ㄍㄤ ㄑㄧㄣˊ', '🎹'),
    ],
  }),
  bpmf({
    id: 'bpmf-eng',
    group: 6,
    symbol: 'ㄥ',
    speechText: 'ㄥ',
    color: '#CAFFBF',
    emoji: '🪁',
    storyHint: 'ㄥㄥㄥ，風箏飛高高，小蜜蜂嗡嗡嗡追著跑。',
    strokes: [st('一筆完成：往左下撇，再轉彎往右拉長', [58, 18], [26, 76], [78, 74])],
    examples: [
      zh('燈籠', 'ㄉㄥ ㄌㄨㄥˊ', '🏮'),
      zh('蜜蜂', 'ㄇㄧˋ ㄈㄥ', '🐝'),
      zh('風箏', 'ㄈㄥ ㄓㄥ', '🪁'),
    ],
  }),
  bpmf({
    id: 'bpmf-er',
    group: 6,
    symbol: 'ㄦ',
    speechText: '兒',
    color: '#BDB2FF',
    emoji: '👂',
    storyHint: 'ㄦㄦㄦ，豎起小耳朵，聽聽星星森林的悄悄話。',
    strokes: [
      st('左邊往下，再往左下撇', [40, 22], [38, 60], [20, 82]),
      st('右邊往下，轉彎往右，最後往上勾', [60, 22], [60, 76], [82, 78], [82, 68]),
    ],
    examples: [
      zh('耳朵', 'ㄦˇ ˙ㄉㄨㄛ', '👂'),
      zh('兒童', 'ㄦˊ ㄊㄨㄥˊ', '🧒'),
      zh('數字二', 'ㄕㄨˋ ㄗˋ ㄦˋ', '2️⃣'),
    ],
  }),
];
