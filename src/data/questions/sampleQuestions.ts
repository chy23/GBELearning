import type { Question } from '@core/types';

/**
 * 開發初期範例題庫（國語、數學、社會各 2 題）。
 * 正式上線後將由 Google 試算表 Questions_Mandarin / Questions_Math / Questions_Social 動態載入。
 */
export const SAMPLE_QUESTIONS: Question[] = [
  {
    id: 'M-001',
    subject: 'mandarin',
    unit: '第一單元・字音字形',
    type: 'choice',
    stem: '「畫蛇添足」這個成語用來比喻什麼？',
    options: [
      '多此一舉，反而弄巧成拙',
      '畫畫技巧非常高超',
      '做事非常有耐心',
      '幫助別人完成工作',
    ],
    answer: '多此一舉，反而弄巧成拙',
    explanation: '「畫蛇添足」原指畫好蛇又幫蛇加上腳，比喻做了多餘的事反而把事情弄壞。',
    difficulty: 1,
  },
  {
    id: 'M-002',
    subject: 'mandarin',
    unit: '第二單元・詞語運用',
    type: 'choice',
    stem: '下列哪一個「」中的字讀音和其他三個不同？',
    options: ['「教」室', '「教」學', '「教」導', '「教」書'],
    answer: '「教」書',
    explanation: '「教書」的「教」讀 ㄐㄧㄠ（一聲），其餘三者讀 ㄐㄧㄠˋ（四聲）。',
    difficulty: 2,
  },
  {
    id: 'MATH-001',
    subject: 'math',
    unit: '第一單元・四則運算',
    type: 'choice',
    stem: '一盒鉛筆有 12 枝，老師買了 4 盒，平分給 8 位小朋友，每位小朋友可以分到幾枝鉛筆？',
    options: ['4 枝', '6 枝', '8 枝', '12 枝'],
    answer: '6 枝',
    explanation: '先算總共有 12 × 4 = 48 枝，再平分給 8 人：48 ÷ 8 = 6 枝。',
    difficulty: 1,
  },
  {
    id: 'MATH-002',
    subject: 'math',
    unit: '第二單元・周長與面積',
    type: 'choice',
    stem: '一個長方形花圃的長是 8 公尺、寬是 5 公尺，這個花圃的周長是多少公尺？',
    options: ['13 公尺', '26 公尺', '40 公尺', '20 公尺'],
    answer: '26 公尺',
    explanation: '長方形周長 = (長 + 寬) × 2 = (8 + 5) × 2 = 26 公尺。',
    difficulty: 1,
  },
  {
    id: 'SOC-001',
    subject: 'social',
    unit: '第一單元・臺灣地理',
    type: 'choice',
    stem: '臺灣最高峰是哪一座山？',
    options: ['雪山', '玉山', '阿里山', '合歡山'],
    answer: '玉山',
    explanation: '玉山主峰海拔 3,952 公尺，是臺灣與東北亞的最高峰。',
    difficulty: 1,
  },
  {
    id: 'SOC-002',
    subject: 'social',
    unit: '第二單元・家鄉與生活',
    type: 'choice',
    stem: '下列哪一項做法最符合節能減碳、愛護環境的精神？',
    options: [
      '隨手關燈並自備環保杯',
      '冷氣開一整天不關',
      '每次買東西都多拿塑膠袋',
      '垃圾全部丟同一袋不分類',
    ],
    answer: '隨手關燈並自備環保杯',
    explanation: '隨手關燈可節約用電，自備環保杯可減少一次性垃圾，最環保！',
    difficulty: 1,
  },
];
