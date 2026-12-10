/**
 * 星星森林小樂園 — 拼一拼小工坊教材（注音拼音 ＋ 英文自然發音拼讀）
 * 所有詞彙皆對應既有的原創水彩插畫，點擊個別音素會朗讀單音，拼合後朗讀完整詞彙。
 */

export interface BlendLesson {
  id: string;
  mode: 'bopomofo' | 'english';
  /** 拆解音素（顯示文字與朗讀設定） */
  parts: { label: string; speechText: string; lang: 'zh-TW' | 'en-US' }[];
  /** 拼合結果顯示 */
  resultLabel: string;
  /** 詞彙名稱（查水彩插畫用） */
  word: string;
  /** 中文說明 */
  meaning: string;
  emoji: string;
  /** 拼合後朗讀文字 */
  resultSpeech: string;
  resultLang: 'zh-TW' | 'en-US';
  color: string;
}

export const BOPOMOFO_BLENDS: BlendLesson[] = [
  { id: 'bl-zh-1', mode: 'bopomofo', parts: [{ label: 'ㄅ', speechText: 'ㄅ', lang: 'zh-TW' }, { label: 'ㄚ', speechText: 'ㄚ', lang: 'zh-TW' }], resultLabel: 'ㄅㄚˋ', word: '爸爸', meaning: '爸爸', emoji: '👨', resultSpeech: '爸爸', resultLang: 'zh-TW', color: '#FF8A80' },
  { id: 'bl-zh-2', mode: 'bopomofo', parts: [{ label: 'ㄇ', speechText: 'ㄇ', lang: 'zh-TW' }, { label: 'ㄠ', speechText: 'ㄠ', lang: 'zh-TW' }], resultLabel: 'ㄇㄠ', word: '貓咪', meaning: '貓咪', emoji: '🐱', resultSpeech: '貓咪', resultLang: 'zh-TW', color: '#FFB74D' },
  { id: 'bl-zh-3', mode: 'bopomofo', parts: [{ label: 'ㄈ', speechText: 'ㄈ', lang: 'zh-TW' }, { label: 'ㄟ', speechText: 'ㄟ', lang: 'zh-TW' }], resultLabel: 'ㄈㄟ', word: '飛機', meaning: '飛機', emoji: '✈️', resultSpeech: '飛機', resultLang: 'zh-TW', color: '#4FC3F7' },
  { id: 'bl-zh-4', mode: 'bopomofo', parts: [{ label: 'ㄍ', speechText: 'ㄍ', lang: 'zh-TW' }, { label: 'ㄡ', speechText: 'ㄡ', lang: 'zh-TW' }], resultLabel: 'ㄍㄡˇ', word: '小狗', meaning: '小狗', emoji: '🐶', resultSpeech: '小狗', resultLang: 'zh-TW', color: '#81C784' },
  { id: 'bl-zh-5', mode: 'bopomofo', parts: [{ label: 'ㄊ', speechText: 'ㄊ', lang: 'zh-TW' }, { label: 'ㄨ', speechText: 'ㄨ', lang: 'zh-TW' }], resultLabel: 'ㄊㄨˋ', word: '兔子', meaning: '兔子', emoji: '🐰', resultSpeech: '兔子', resultLang: 'zh-TW', color: '#F48FB1' },
  { id: 'bl-zh-6', mode: 'bopomofo', parts: [{ label: 'ㄉ', speechText: 'ㄉ', lang: 'zh-TW' }, { label: 'ㄢ', speechText: 'ㄢ', lang: 'zh-TW' }], resultLabel: 'ㄉㄢˋ', word: '蛋糕', meaning: '蛋糕', emoji: '🍰', resultSpeech: '蛋糕', resultLang: 'zh-TW', color: '#FFCC80' },
  { id: 'bl-zh-7', mode: 'bopomofo', parts: [{ label: 'ㄋ', speechText: 'ㄋ', lang: 'zh-TW' }, { label: 'ㄧ', speechText: 'ㄧ', lang: 'zh-TW' }, { label: 'ㄡ', speechText: 'ㄡ', lang: 'zh-TW' }], resultLabel: 'ㄋㄧㄡˊ', word: '牛奶', meaning: '牛奶', emoji: '🥛', resultSpeech: '牛奶', resultLang: 'zh-TW', color: '#90CAF9' },
  { id: 'bl-zh-8', mode: 'bopomofo', parts: [{ label: 'ㄏ', speechText: 'ㄏ', lang: 'zh-TW' }, { label: 'ㄨ', speechText: 'ㄨ', lang: 'zh-TW' }, { label: 'ㄚ', speechText: 'ㄚ', lang: 'zh-TW' }], resultLabel: 'ㄏㄨㄚ', word: '花朵', meaning: '花朵', emoji: '🌸', resultSpeech: '花朵', resultLang: 'zh-TW', color: '#CE93D8' },
  { id: 'bl-zh-9', mode: 'bopomofo', parts: [{ label: 'ㄆ', speechText: 'ㄆ', lang: 'zh-TW' }, { label: 'ㄧ', speechText: 'ㄧ', lang: 'zh-TW' }, { label: 'ㄥ', speechText: 'ㄥ', lang: 'zh-TW' }], resultLabel: 'ㄆㄧㄥˊ', word: '蘋果', meaning: '蘋果', emoji: '🍎', resultSpeech: '蘋果', resultLang: 'zh-TW', color: '#EF9A9A' },
  { id: 'bl-zh-10', mode: 'bopomofo', parts: [{ label: 'ㄒ', speechText: 'ㄒ', lang: 'zh-TW' }, { label: 'ㄧ', speechText: 'ㄧ', lang: 'zh-TW' }], resultLabel: 'ㄒㄧ', word: '西瓜', meaning: '西瓜', emoji: '🍉', resultSpeech: '西瓜', resultLang: 'zh-TW', color: '#A5D6A7' },
  { id: 'bl-zh-11', mode: 'bopomofo', parts: [{ label: 'ㄓ', speechText: 'ㄓ', lang: 'zh-TW' }, { label: 'ㄨ', speechText: 'ㄨ', lang: 'zh-TW' }], resultLabel: 'ㄓㄨ', word: '小豬', meaning: '小豬', emoji: '🐷', resultSpeech: '小豬', resultLang: 'zh-TW', color: '#F8BBD0' },
  { id: 'bl-zh-12', mode: 'bopomofo', parts: [{ label: 'ㄕ', speechText: 'ㄕ', lang: 'zh-TW' }, { label: 'ㄨ', speechText: 'ㄨ', lang: 'zh-TW' }], resultLabel: 'ㄕㄨ', word: '書本', meaning: '書本', emoji: '📖', resultSpeech: '書本', resultLang: 'zh-TW', color: '#80CBC4' },
];

export const ENGLISH_BLENDS: BlendLesson[] = [
  { id: 'bl-en-1', mode: 'english', parts: [{ label: 'C', speechText: 'C', lang: 'en-US' }, { label: 'A', speechText: 'A', lang: 'en-US' }, { label: 'T', speechText: 'T', lang: 'en-US' }], resultLabel: 'Cat', word: 'Cat', meaning: '貓咪', emoji: '🐱', resultSpeech: 'Cat', resultLang: 'en-US', color: '#FF8A80' },
  { id: 'bl-en-2', mode: 'english', parts: [{ label: 'D', speechText: 'D', lang: 'en-US' }, { label: 'O', speechText: 'O', lang: 'en-US' }, { label: 'G', speechText: 'G', lang: 'en-US' }], resultLabel: 'Dog', word: 'Dog', meaning: '小狗', emoji: '🐶', resultSpeech: 'Dog', resultLang: 'en-US', color: '#FFB74D' },
  { id: 'bl-en-3', mode: 'english', parts: [{ label: 'P', speechText: 'P', lang: 'en-US' }, { label: 'I', speechText: 'I', lang: 'en-US' }, { label: 'G', speechText: 'G', lang: 'en-US' }], resultLabel: 'Pig', word: 'Pig', meaning: '小豬', emoji: '🐷', resultSpeech: 'Pig', resultLang: 'en-US', color: '#F48FB1' },
  { id: 'bl-en-4', mode: 'english', parts: [{ label: 'S', speechText: 'S', lang: 'en-US' }, { label: 'U', speechText: 'U', lang: 'en-US' }, { label: 'N', speechText: 'N', lang: 'en-US' }], resultLabel: 'Sun', word: 'Sun', meaning: '太陽', emoji: '☀️', resultSpeech: 'Sun', resultLang: 'en-US', color: '#FFD54F' },
  { id: 'bl-en-5', mode: 'english', parts: [{ label: 'H', speechText: 'H', lang: 'en-US' }, { label: 'A', speechText: 'A', lang: 'en-US' }, { label: 'T', speechText: 'T', lang: 'en-US' }], resultLabel: 'Hat', word: 'Hat', meaning: '帽子', emoji: '🎩', resultSpeech: 'Hat', resultLang: 'en-US', color: '#90CAF9' },
  { id: 'bl-en-6', mode: 'english', parts: [{ label: 'C', speechText: 'C', lang: 'en-US' }, { label: 'A', speechText: 'A', lang: 'en-US' }, { label: 'R', speechText: 'R', lang: 'en-US' }], resultLabel: 'Car', word: 'Car', meaning: '汽車', emoji: '🚗', resultSpeech: 'Car', resultLang: 'en-US', color: '#4FC3F7' },
  { id: 'bl-en-7', mode: 'english', parts: [{ label: 'F', speechText: 'F', lang: 'en-US' }, { label: 'O', speechText: 'O', lang: 'en-US' }, { label: 'X', speechText: 'X', lang: 'en-US' }], resultLabel: 'Fox', word: 'Fox', meaning: '狐狸', emoji: '🦊', resultSpeech: 'Fox', resultLang: 'en-US', color: '#FFAB91' },
  { id: 'bl-en-8', mode: 'english', parts: [{ label: 'B', speechText: 'B', lang: 'en-US' }, { label: 'O', speechText: 'O', lang: 'en-US' }, { label: 'X', speechText: 'X', lang: 'en-US' }], resultLabel: 'Box', word: 'Box', meaning: '箱子', emoji: '📦', resultSpeech: 'Box', resultLang: 'en-US', color: '#BCAAA4' },
  { id: 'bl-en-9', mode: 'english', parts: [{ label: 'A', speechText: 'A', lang: 'en-US' }, { label: 'N', speechText: 'N', lang: 'en-US' }, { label: 'T', speechText: 'T', lang: 'en-US' }], resultLabel: 'Ant', word: 'Ant', meaning: '螞蟻', emoji: '🐜', resultSpeech: 'Ant', resultLang: 'en-US', color: '#A5D6A7' },
  { id: 'bl-en-10', mode: 'english', parts: [{ label: 'E', speechText: 'E', lang: 'en-US' }, { label: 'G', speechText: 'G', lang: 'en-US' }, { label: 'G', speechText: 'G', lang: 'en-US' }], resultLabel: 'Egg', word: 'Egg', meaning: '雞蛋', emoji: '🥚', resultSpeech: 'Egg', resultLang: 'en-US', color: '#FFE082' },
  { id: 'bl-en-11', mode: 'english', parts: [{ label: 'V', speechText: 'V', lang: 'en-US' }, { label: 'A', speechText: 'A', lang: 'en-US' }, { label: 'N', speechText: 'N', lang: 'en-US' }], resultLabel: 'Van', word: 'Van', meaning: '廂型車', emoji: '🚐', resultSpeech: 'Van', resultLang: 'en-US', color: '#80DEEA' },
  { id: 'bl-en-12', mode: 'english', parts: [{ label: 'N', speechText: 'N', lang: 'en-US' }, { label: 'U', speechText: 'U', lang: 'en-US' }, { label: 'T', speechText: 'T', lang: 'en-US' }], resultLabel: 'Nut', word: 'Nut', meaning: '堅果', emoji: '🥜', resultSpeech: 'Nut', resultLang: 'en-US', color: '#CE93D8' },
];
