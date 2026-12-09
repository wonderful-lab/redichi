import { EXERCISES } from './taiso/exercises';

const DISPLAY_FONT = '1em "Dela Gothic One"';
// 運動の名前のほかに、見出しの書体で表示する漢字
const OTHER_KANJI = '前立頭足先映下腕動中月体操判定';

// Google Fontsは日本語の書体を細かい範囲に分けて配り、使う字が画面に出てから読み込む
// 体操の途中で字が代わりの書体から差し替わらないよう、見出しに使う字を先に読み込む
export function warmUpDisplayFont(): void {
  const text = EXERCISES.map((exercise) => exercise.name).join('') + OTHER_KANJI;
  document.fonts.load(DISPLAY_FONT, text).catch((err: unknown) => {
    console.warn('見出しの書体を先読みできませんでした', err);
  });
}
