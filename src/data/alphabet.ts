/**
 * 星星森林小樂園 — 英文字母島課綱資料
 * 完整收錄 26 個英文字母（A~Z），分成 5 個探險站。
 * 每個字母包含大寫筆畫（strokes）與小寫筆畫（secondaryStrokes），座標範圍 15..85。
 *
 * 小寫字母的書寫基準線（仿四線格）：
 * - 上伸部頂端 y = 18（b、d、f、h、k、l、t）
 * - x 高度線   y = 42（a、c、e、m、n、o … 的頂部）
 * - 基線       y = 70
 * - 下伸部底端 y ≈ 84（g、j、p、q、y）
 */
import type { ExampleWord, LearningItem, StrokePath, StrokePoint } from '../types/game';

/** 五個探險站的名稱 */
const GROUP_NAMES: Record<number, string> = {
  1: '第一站：A B C D E 蘋果果園',
  2: '第二站：F G H I J 青蛙池塘',
  3: '第三站：K L M N O 月亮山丘',
  4: '第四站：P Q R S T 彩虹王國',
  5: '第五站：U V W X Y Z 斑馬草原',
};

/** 座標四捨五入到小數點後一位，並夾在 15..85 安全範圍內 */
function clampRound(v: number): number {
  return Math.round(Math.min(85, Math.max(15, v)) * 10) / 10;
}

/**
 * 產生橢圓弧線上的點列（畫布 y 軸向下）。
 * 角度單位為度：0 = 右、90 = 下、180 = 左、-90 = 上。
 * 角度遞增為順時針，遞減為逆時針（例如寫 c、o 時的方向）。
 */
function arc(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  fromDeg: number,
  toDeg: number,
  steps = 12,
): StrokePoint[] {
  const pts: StrokePoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const rad = ((fromDeg + ((toDeg - fromDeg) * i) / steps) * Math.PI) / 180;
    pts.push({ x: clampRound(cx + rx * Math.cos(rad)), y: clampRound(cy + ry * Math.sin(rad)) });
  }
  return pts;
}

/**
 * 建立單一筆畫：第一個參數為筆順提示，
 * 其後可混用 [x, y] 單點與 arc() 產生的弧線點列，會依序串接並去除重複點。
 */
function st(hint: string, ...parts: Array<[number, number] | StrokePoint[]>): StrokePath {
  const points: StrokePoint[] = [];
  for (const part of parts) {
    const seg: StrokePoint[] =
      typeof part[0] === 'number'
        ? [{ x: clampRound(part[0] as number), y: clampRound(part[1] as number) }]
        : (part as StrokePoint[]);
    for (const p of seg) {
      const last = points[points.length - 1];
      if (!last || last.x !== p.x || last.y !== p.y) points.push(p);
    }
  }
  return { hint, points };
}

/** 建立英文生活單字範例（subtext 為繁體中文翻譯） */
function en(word: string, subtext: string, emoji: string, speechText: string = word): ExampleWord {
  return { word, subtext, emoji, speechText, lang: 'en-US' };
}

/** 英文字母項目的精簡輸入格式 */
interface AlphabetInput {
  group: number;
  symbol: string;
  phonicsText: string;
  color: string;
  emoji: string;
  storyHint: string;
  strokes: StrokePath[];
  secondaryStrokes: StrokePath[];
  examples: ExampleWord[];
}

/** 補齊 id、島嶼、小寫、群組名稱與語言等共用欄位 */
function letter(input: AlphabetInput): LearningItem {
  const lower = input.symbol.toLowerCase();
  return {
    id: `abc-${lower}`,
    island: 'alphabet',
    group: input.group,
    groupName: GROUP_NAMES[input.group],
    symbol: input.symbol,
    secondarySymbol: lower,
    name: input.symbol,
    speechText: input.symbol,
    phonicsText: input.phonicsText,
    lang: 'en-US',
    color: input.color,
    emoji: input.emoji,
    storyHint: input.storyHint,
    strokes: input.strokes,
    secondaryStrokes: input.secondaryStrokes,
    examples: input.examples,
  };
}

/* ───────── 常用小寫圓圈（逆時針，從右上方起筆）───────── */
/** a、d、g、q 共用的小圓肚子 */
const lowerBowl = (): StrokePoint[] => arc(48, 56, 16, 14, -30, -390, 16);

export const ALPHABET_DATA: LearningItem[] = [
  // ───────── 第一站：A B C D E ─────────
  letter({
    group: 1,
    symbol: 'A',
    phonicsText: 'A says /æ/, /æ/, apple!',
    color: '#FFADAD',
    emoji: '🍎',
    storyHint: 'A 像一座尖尖的小山，山上長滿紅紅的蘋果！',
    strokes: [
      st('從山頂往左下斜斜畫', [50, 18], [22, 82]),
      st('從山頂往右下斜斜畫', [50, 18], [78, 82]),
      st('中間由左往右畫一條橫線', [33, 58], [67, 58]),
    ],
    secondaryStrokes: [
      st('從右上開始，逆時針畫一個圓', lowerBowl()),
      st('右邊由上往下畫直線', [64, 42], [64, 70]),
    ],
    examples: [
      en('Apple', '蘋果', '🍎'),
      en('Ant', '螞蟻', '🐜'),
      en('Airplane', '飛機', '✈️'),
    ],
  }),
  letter({
    group: 1,
    symbol: 'B',
    phonicsText: 'B says /b/, /b/, bear!',
    color: '#FFD6A5',
    emoji: '🐻',
    storyHint: 'B 有兩個圓圓的肚子，就像吃飽飽的小熊！',
    strokes: [
      st('由上往下畫一條直線', [28, 18], [28, 82]),
      st('從上面往右繞出第一個小肚子', [28, 18], arc(50, 34, 20, 16, -90, 90, 10), [28, 50]),
      st('再往右繞出第二個大肚子', [28, 50], arc(54, 66, 22, 16, -90, 90, 10), [28, 82]),
    ],
    secondaryStrokes: [
      st('由上往下畫一條長直線', [32, 18], [32, 70]),
      st('從左邊往右繞一個圓肚子', arc(48, 56, 16, 14, -180, 180, 16)),
    ],
    examples: [
      en('Bear', '熊', '🐻'),
      en('Ball', '球', '⚽'),
      en('Banana', '香蕉', '🍌'),
    ],
  }),
  letter({
    group: 1,
    symbol: 'C',
    phonicsText: 'C says /k/, /k/, cat!',
    color: '#FDFFB6',
    emoji: '🐱',
    storyHint: 'C 像一片咬了一口的餅乾，小貓咪最愛吃！',
    strokes: [st('從右上開始，逆時針畫一個大開口的圓', arc(52, 50, 30, 32, -40, -320, 16))],
    secondaryStrokes: [st('從右上開始，逆時針畫一個小開口的圓', arc(50, 56, 18, 14, -40, -320, 14))],
    examples: [
      en('Cat', '貓咪', '🐱'),
      en('Cake', '蛋糕', '🎂'),
      en('Car', '汽車', '🚗'),
    ],
  }),
  letter({
    group: 1,
    symbol: 'D',
    phonicsText: 'D says /d/, /d/, dog!',
    color: '#CAFFBF',
    emoji: '🐶',
    storyHint: 'D 像一扇半圓形的小門，小狗狗在門後面搖尾巴。',
    strokes: [
      st('由上往下畫一條直線', [28, 18], [28, 82]),
      st('從上面往右繞一個大半圓回到底部', [28, 18], arc(45, 50, 33, 32, -90, 90, 14), [28, 82]),
    ],
    secondaryStrokes: [
      st('從右上開始，逆時針畫一個圓', lowerBowl()),
      st('右邊由上往下畫一條長直線', [64, 18], [64, 70]),
    ],
    examples: [
      en('Dog', '小狗', '🐶'),
      en('Duck', '鴨子', '🦆'),
      en('Donut', '甜甜圈', '🍩'),
    ],
  }),
  letter({
    group: 1,
    symbol: 'E',
    phonicsText: 'E says /ɛ/, /ɛ/, egg!',
    color: '#9BF6FF',
    emoji: '🥚',
    storyHint: 'E 像一把有三根齒的小梳子，梳一梳，蛋寶寶滾出來囉！',
    strokes: [
      st('由上往下畫一條直線', [30, 18], [30, 82]),
      st('上面由左往右畫橫線', [30, 18], [74, 18]),
      st('中間由左往右畫短一點的橫線', [30, 50], [66, 50]),
      st('下面由左往右畫橫線', [30, 82], [74, 82]),
    ],
    secondaryStrokes: [
      st('先由左往右畫橫線，再逆時針繞一圈', [32, 56], [68, 56], arc(50, 56, 18, 14, 0, -320, 14)),
    ],
    examples: [
      en('Egg', '蛋', '🥚'),
      en('Elephant', '大象', '🐘'),
      en('Elf', '小精靈', '🧝'),
    ],
  }),

  // ───────── 第二站：F G H I J ─────────
  letter({
    group: 2,
    symbol: 'F',
    phonicsText: 'F says /f/, /f/, fish!',
    color: '#A0C4FF',
    emoji: '🐟',
    storyHint: 'F 像一面小旗子，小魚游過來說：嗨！',
    strokes: [
      st('由上往下畫一條直線', [30, 18], [30, 82]),
      st('上面由左往右畫橫線', [30, 18], [74, 18]),
      st('中間由左往右畫短一點的橫線', [30, 50], [66, 50]),
    ],
    secondaryStrokes: [
      st('從右上彎下來，再往下畫直線', arc(58, 28, 10, 10, -20, -180, 8), [48, 70]),
      st('在 x 高度線上畫一條短橫', [36, 42], [62, 42]),
    ],
    examples: [
      en('Fish', '魚', '🐟'),
      en('Frog', '青蛙', '🐸'),
      en('Flower', '花', '🌸'),
    ],
  }),
  letter({
    group: 2,
    symbol: 'G',
    phonicsText: 'G says /g/, /g/, grapes!',
    color: '#BDB2FF',
    emoji: '🍇',
    storyHint: 'G 像一個轉彎的溜滑梯，最後停在一串葡萄旁邊。',
    strokes: [
      st('從右上開始，逆時針畫大圓，最後停在右邊', arc(52, 50, 30, 32, -40, -360, 16)),
      st('在右邊中間往左畫一小橫', [82, 52], [58, 52]),
    ],
    secondaryStrokes: [
      st('從右上開始，逆時針畫一個圓', lowerBowl()),
      st('右邊由上往下畫，再往左彎一個小鉤子', [64, 42], [64, 76], arc(50, 76, 14, 8, 0, 160, 8)),
    ],
    examples: [
      en('Grapes', '葡萄', '🍇'),
      en('Gift', '禮物', '🎁'),
      en('Goat', '山羊', '🐐'),
    ],
  }),
  letter({
    group: 2,
    symbol: 'H',
    phonicsText: 'H says /h/, /h/, hat!',
    color: '#FFC6FF',
    emoji: '🏠',
    storyHint: 'H 像一架小梯子，爬上去就能看到我們的房子。',
    strokes: [
      st('左邊由上往下畫直線', [26, 18], [26, 82]),
      st('右邊由上往下畫直線', [74, 18], [74, 82]),
      st('中間由左往右畫橫線', [26, 50], [74, 50]),
    ],
    secondaryStrokes: [
      st('由上往下畫一條長直線', [32, 18], [32, 70]),
      st('從中間往右上拱起一座小橋，再往下', [32, 54], arc(48, 54, 16, 12, -180, 0, 10), [64, 70]),
    ],
    examples: [
      en('Hat', '帽子', '👒'),
      en('Horse', '馬', '🐴'),
      en('House', '房子', '🏠'),
    ],
  }),
  letter({
    group: 2,
    symbol: 'I',
    phonicsText: 'I says /ɪ/, /ɪ/, insect!',
    color: '#FFADAD',
    emoji: '🐞',
    storyHint: 'I 像一根站得直直的柱子，小瓢蟲在上面散步。',
    strokes: [
      st('由上往下畫一條直線', [50, 18], [50, 82]),
      st('上面由左往右畫短橫', [34, 18], [66, 18]),
      st('下面由左往右畫短橫', [34, 82], [66, 82]),
    ],
    secondaryStrokes: [
      st('由上往下畫一條短直線', [50, 42], [50, 70]),
      st('最上面點一個小圓點', [50, 28], [50, 31]),
    ],
    examples: [
      en('Insect', '昆蟲', '🐞'),
      en('Igloo', '冰屋', '🧊'),
      en('Ink', '墨水', '🖋️'),
    ],
  }),
  letter({
    group: 2,
    symbol: 'J',
    phonicsText: 'J says /dʒ/, /dʒ/, juice!',
    color: '#B5EAD7',
    emoji: '🧃',
    storyHint: 'J 像一支彎彎的拐杖糖，喝口果汁休息一下。',
    strokes: [
      st('上面由左往右畫橫線', [40, 18], [78, 18]),
      st('由上往下畫，最後往左彎起來', [62, 18], [62, 62], arc(44, 62, 18, 18, 0, 180, 10)),
    ],
    secondaryStrokes: [
      st('由上往下畫，最後往左彎一個小鉤子', [56, 42], [56, 76], arc(44, 76, 12, 8, 0, 170, 8)),
      st('最上面點一個小圓點', [56, 28], [56, 31]),
    ],
    examples: [
      en('Juice', '果汁', '🧃'),
      en('Jacket', '夾克', '🧥'),
      en('Jet', '噴射機', '🛩️'),
    ],
  }),

  // ───────── 第三站：K L M N O ─────────
  letter({
    group: 3,
    symbol: 'K',
    phonicsText: 'K says /k/, /k/, kite!',
    color: '#C7CEEA',
    emoji: '🪁',
    storyHint: 'K 像一個人伸出手臂和腳，在草地上放風箏！',
    strokes: [
      st('由上往下畫一條直線', [28, 18], [28, 82]),
      st('從右上往左斜到中間', [74, 18], [28, 54]),
      st('從中間往右下斜斜畫', [40, 46], [76, 82]),
    ],
    secondaryStrokes: [
      st('由上往下畫一條長直線', [34, 18], [34, 70]),
      st('從右上往左斜到中間', [64, 42], [34, 58]),
      st('從中間往右下斜斜畫', [44, 53], [66, 70]),
    ],
    examples: [
      en('Kite', '風箏', '🪁'),
      en('Key', '鑰匙', '🔑'),
      en('Koala', '無尾熊', '🐨'),
    ],
  }),
  letter({
    group: 3,
    symbol: 'L',
    phonicsText: 'L says /l/, /l/, lion!',
    color: '#FFDAC1',
    emoji: '🦁',
    storyHint: 'L 像一隻伸長腿坐著的獅子，正在曬太陽。',
    strokes: [st('由上往下畫直線，再往右畫橫線', [30, 18], [30, 82], [74, 82])],
    secondaryStrokes: [st('由上往下畫一條長直線', [50, 18], [50, 70])],
    examples: [
      en('Lion', '獅子', '🦁'),
      en('Lemon', '檸檬', '🍋'),
      en('Leaf', '葉子', '🍃'),
    ],
  }),
  letter({
    group: 3,
    symbol: 'M',
    phonicsText: 'M says /m/, /m/, moon!',
    color: '#E2F0CB',
    emoji: '🌙',
    storyHint: 'M 像兩座相連的小山，月亮從山谷中間升起來。',
    strokes: [
      st('左邊由上往下畫直線', [22, 18], [22, 82]),
      st('從左上斜下到山谷，再斜上到右上', [22, 18], [50, 62], [78, 18]),
      st('右邊由上往下畫直線', [78, 18], [78, 82]),
    ],
    secondaryStrokes: [
      st('由上往下畫一條短直線', [24, 42], [24, 70]),
      st('拱起第一座小橋', [24, 52], arc(36, 52, 12, 10, -180, 0, 8), [48, 70]),
      st('再拱起第二座小橋', [48, 52], arc(60, 52, 12, 10, -180, 0, 8), [72, 70]),
    ],
    examples: [
      en('Moon', '月亮', '🌙'),
      en('Monkey', '猴子', '🐒'),
      en('Milk', '牛奶', '🥛'),
    ],
  }),
  letter({
    group: 3,
    symbol: 'N',
    phonicsText: 'N says /n/, /n/, nest!',
    color: '#F9C6D3',
    emoji: '🪺',
    storyHint: 'N 像一條往下滑再爬上去的小路，通往鳥巢。',
    strokes: [
      st('左邊由上往下畫直線', [26, 18], [26, 82]),
      st('從左上往右下斜斜畫', [26, 18], [74, 82]),
      st('右邊由上往下畫直線', [74, 18], [74, 82]),
    ],
    secondaryStrokes: [
      st('由上往下畫一條短直線', [32, 42], [32, 70]),
      st('拱起一座小橋，再往下', [32, 54], arc(48, 54, 16, 12, -180, 0, 10), [64, 70]),
    ],
    examples: [
      en('Nest', '鳥巢', '🪺'),
      en('Nose', '鼻子', '👃'),
      en('Nut', '堅果', '🥜'),
    ],
  }),
  letter({
    group: 3,
    symbol: 'O',
    phonicsText: 'O says /ɑ/, /ɑ/, octopus!',
    color: '#AEE6E6',
    emoji: '🐙',
    storyHint: 'O 圓圓的像泡泡，章魚吹出一個又一個大泡泡！',
    strokes: [st('從最上面開始，逆時針畫一個大圓', arc(50, 50, 30, 32, -90, -450, 20))],
    secondaryStrokes: [st('從最上面開始，逆時針畫一個小圓', arc(50, 56, 18, 14, -90, -450, 16))],
    examples: [
      en('Octopus', '章魚', '🐙'),
      en('Orange', '柳橙', '🍊'),
      en('Ox', '公牛', '🐂'),
    ],
  }),

  // ───────── 第四站：P Q R S T ─────────
  letter({
    group: 4,
    symbol: 'P',
    phonicsText: 'P says /p/, /p/, pig!',
    color: '#FFE5A5',
    emoji: '🐷',
    storyHint: 'P 像一支棒棒糖，小豬豬開心地舔一口。',
    strokes: [
      st('由上往下畫一條直線', [28, 18], [28, 82]),
      st('從上面往右繞一個圓肚子回到中間', [28, 18], arc(52, 34, 22, 16, -90, 90, 10), [28, 50]),
    ],
    secondaryStrokes: [
      st('由上往下畫直線，穿過基線到下面', [34, 42], [34, 84]),
      st('從左邊往右繞一個圓肚子', arc(50, 56, 16, 14, -180, 180, 16)),
    ],
    examples: [
      en('Pig', '小豬', '🐷'),
      en('Panda', '熊貓', '🐼'),
      en('Pizza', '披薩', '🍕'),
    ],
  }),
  letter({
    group: 4,
    symbol: 'Q',
    phonicsText: 'Q says /kw/, /kw/, queen!',
    color: '#FFB5C2',
    emoji: '👸',
    storyHint: 'Q 像一個圓圓的皇冠珠寶，下面多了一條小尾巴。',
    strokes: [
      st('從最上面開始，逆時針畫一個大圓', arc(50, 50, 30, 32, -90, -450, 20)),
      st('在右下方畫一條小尾巴', [56, 64], [80, 84]),
    ],
    secondaryStrokes: [
      st('從右上開始，逆時針畫一個圓', lowerBowl()),
      st('右邊由上往下畫直線，穿過基線到下面', [64, 42], [64, 84]),
    ],
    examples: [
      en('Queen', '皇后', '👸'),
      en('Quilt', '被子', '🛏️'),
      en('Quiet', '安靜', '🤫'),
    ],
  }),
  letter({
    group: 4,
    symbol: 'R',
    phonicsText: 'R says /r/, /r/, rabbit!',
    color: '#FFD6A5',
    emoji: '🐰',
    storyHint: 'R 像一隻抬起腳的小兔子，準備蹦蹦跳去看彩虹。',
    strokes: [
      st('由上往下畫一條直線', [28, 18], [28, 82]),
      st('從上面往右繞一個圓肚子回到中間', [28, 18], arc(52, 34, 22, 16, -90, 90, 10), [28, 50]),
      st('從中間往右下斜斜踢出去', [46, 50], [76, 82]),
    ],
    secondaryStrokes: [
      st('由上往下畫一條短直線', [38, 42], [38, 70]),
      st('從中間往右上彎出一個小樹枝', [38, 54], arc(52, 54, 14, 10, -180, -45, 8)),
    ],
    examples: [
      en('Rabbit', '兔子', '🐰'),
      en('Rainbow', '彩虹', '🌈'),
      en('Robot', '機器人', '🤖'),
    ],
  }),
  letter({
    group: 4,
    symbol: 'S',
    phonicsText: 'S says /s/, /s/, sun!',
    color: '#FDFFB6',
    emoji: '🐍',
    storyHint: 'S 像一條彎彎的小蛇，在太陽下嘶嘶嘶地扭來扭去。',
    strokes: [
      st(
        '從右上往左彎，再往右彎下來，像小蛇一樣',
        arc(50, 34, 22, 16, -20, -270, 10),
        arc(50, 66, 24, 16, -90, 160, 10),
      ),
    ],
    secondaryStrokes: [
      st(
        '從右上往左彎，再往右彎下來，小小的蛇',
        arc(50, 49, 14, 7, -20, -270, 8),
        arc(50, 63, 15, 7, -90, 160, 8),
      ),
    ],
    examples: [
      en('Sun', '太陽', '☀️'),
      en('Snake', '蛇', '🐍'),
      en('Star', '星星', '⭐'),
    ],
  }),
  letter({
    group: 4,
    symbol: 'T',
    phonicsText: 'T says /t/, /t/, tiger!',
    color: '#CAFFBF',
    emoji: '🐯',
    storyHint: 'T 像一棵張開手臂的大樹，小老虎在樹下乘涼。',
    strokes: [
      st('上面由左往右畫一條長橫線', [20, 18], [80, 18]),
      st('從中間由上往下畫直線', [50, 18], [50, 82]),
    ],
    secondaryStrokes: [
      st('由上往下畫，最後往右彎一點', [48, 24], [48, 62], arc(58, 62, 10, 8, 180, 30, 8)),
      st('在 x 高度線上畫一條短橫', [36, 42], [62, 42]),
    ],
    examples: [
      en('Tiger', '老虎', '🐯'),
      en('Tree', '樹', '🌳'),
      en('Train', '火車', '🚂'),
    ],
  }),

  // ───────── 第五站：U V W X Y Z ─────────
  letter({
    group: 5,
    symbol: 'U',
    phonicsText: 'U says /ʌ/, /ʌ/, umbrella!',
    color: '#9BF6FF',
    emoji: '☂️',
    storyHint: 'U 像一個接雨的杯子，下雨天記得撐雨傘喔！',
    strokes: [
      st('由上往下，繞過底部再往上', [26, 18], [26, 58], arc(50, 58, 24, 24, 180, 0, 12), [74, 18]),
    ],
    secondaryStrokes: [
      st('由上往下，繞過底部再往上', [34, 42], [34, 58], arc(50, 58, 16, 12, 180, 0, 10), [66, 42]),
      st('右邊由上往下畫直線', [66, 42], [66, 70]),
    ],
    examples: [
      en('Umbrella', '雨傘', '☂️'),
      en('Up', '向上', '⬆️'),
      en('Under', '在下面', '👇'),
    ],
  }),
  letter({
    group: 5,
    symbol: 'V',
    phonicsText: 'V says /v/, /v/, violin!',
    color: '#A0C4FF',
    emoji: '🎻',
    storyHint: 'V 像一個尖尖的山谷，拉小提琴的聲音在山谷裡迴盪。',
    strokes: [st('從左上斜下到谷底，再斜上到右上', [22, 18], [50, 82], [78, 18])],
    secondaryStrokes: [st('從左上斜下到底，再斜上到右上', [32, 42], [50, 70], [68, 42])],
    examples: [
      en('Violin', '小提琴', '🎻'),
      en('Van', '廂型車', '🚐'),
      en('Volcano', '火山', '🌋'),
    ],
  }),
  letter({
    group: 5,
    symbol: 'W',
    phonicsText: 'W says /w/, /w/, whale!',
    color: '#BDB2FF',
    emoji: '🐳',
    storyHint: 'W 像起起伏伏的海浪，大鯨魚在浪裡噴水花！',
    strokes: [st('一筆完成：下、上、下、上', [16, 18], [32, 82], [50, 36], [68, 82], [84, 18])],
    secondaryStrokes: [st('一筆完成：下、上、下、上', [22, 42], [36, 70], [50, 48], [64, 70], [78, 42])],
    examples: [
      en('Whale', '鯨魚', '🐳'),
      en('Watermelon', '西瓜', '🍉'),
      en('Water', '水', '💧'),
    ],
  }),
  letter({
    group: 5,
    symbol: 'X',
    phonicsText: 'X says /ks/, /ks/, fox!',
    color: '#FFC6FF',
    emoji: '🦊',
    storyHint: 'X 像兩根交叉的小樹枝，小狐狸在這裡藏了寶藏！',
    strokes: [
      st('從左上往右下斜斜畫', [24, 18], [76, 82]),
      st('從右上往左下斜斜畫', [76, 18], [24, 82]),
    ],
    secondaryStrokes: [
      st('從左上往右下斜斜畫', [34, 42], [66, 70]),
      st('從右上往左下斜斜畫', [66, 42], [34, 70]),
    ],
    examples: [
      en('Fox', '狐狸', '🦊'),
      en('Box', '箱子', '📦'),
      en('Six', '六', '6️⃣'),
    ],
  }),
  letter({
    group: 5,
    symbol: 'Y',
    phonicsText: 'Y says /j/, /j/, yo-yo!',
    color: '#FFDAC1',
    emoji: '🪀',
    storyHint: 'Y 像一隻舉起雙手歡呼的小朋友：耶！玩溜溜球囉！',
    strokes: [
      st('從左上斜斜畫到中間', [24, 18], [50, 50]),
      st('從右上斜斜畫到中間', [76, 18], [50, 50]),
      st('從中間由上往下畫直線', [50, 50], [50, 82]),
    ],
    secondaryStrokes: [
      st('從左上斜斜畫到基線', [32, 42], [50, 70]),
      st('從右上一路斜斜畫到下面', [68, 42], [40, 84]),
    ],
    examples: [
      en('Yo-yo', '溜溜球', '🪀'),
      en('Yellow', '黃色', '💛'),
      en('Yak', '犛牛', '🐃'),
    ],
  }),
  letter({
    group: 5,
    symbol: 'Z',
    phonicsText: 'Z says /z/, /z/, zebra!',
    color: '#B5EAD7',
    emoji: '🦓',
    storyHint: 'Z 像一道閃電，斑馬聽到轟隆隆，趕快跑回家！',
    strokes: [st('往右畫橫線，斜斜往左下，再往右畫橫線', [24, 18], [76, 18], [24, 82], [76, 82])],
    secondaryStrokes: [st('往右畫橫線，斜斜往左下，再往右畫橫線', [32, 42], [68, 42], [32, 70], [68, 70])],
    examples: [
      en('Zebra', '斑馬', '🦓'),
      en('Zero', '零', '0️⃣'),
      en('Zigzag', '之字形', '⚡'),
    ],
  }),
];
