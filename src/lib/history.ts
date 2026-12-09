import type { Mode } from './taiso/exercises';

export interface DayRecord {
  score: number;
  mode: Mode;
}

// 2026-12-09という形式の日付をキーにする
export type History = Record<string, DayRecord>;

const STORAGE_KEY = 'radio-taiso-hanko:history:v1';

export function dateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function loadHistory(): History {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    return parsed && typeof parsed === 'object' ? (parsed as History) : {};
  } catch {
    return {};
  }
}

// その日のいちばん良い点を残す
export function recordToday(score: number, mode: Mode, now = new Date()): History {
  const history = loadHistory();
  const key = dateKey(now);
  if (!history[key] || history[key].score < score) history[key] = { score, mode };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  } catch (err) {
    // プライベートブラウズ等で保存できなくても、今回の結果は表示する
    console.warn('はんこカードを保存できませんでした', err);
  }
  return history;
}
