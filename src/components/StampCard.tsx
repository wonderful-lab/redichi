import { dateKey, type History } from '../lib/history';

interface Props {
  history: History;
  today?: Date;
}

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

export default function StampCard({ history, today = new Date() }: Props) {
  const year = today.getFullYear();
  const month = today.getMonth();
  const leading = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();
  const todayKey = dateKey(today);
  const stamped = Object.keys(history).filter((key) => key.startsWith(todayKey.slice(0, 8))).length;

  return (
    <section
      aria-label="はんこカード"
      className="rounded-3xl border-2 border-ink bg-paper p-5 shadow-[6px_6px_0_0_#1D2840]"
    >
      <header className="mb-4 flex items-end justify-between border-b-2 border-dashed border-ink/30 pb-3">
        <div>
          <p className="text-xs font-bold tracking-widest text-ink-soft">{year}年</p>
          <h2 className="font-display text-2xl leading-tight">{month + 1}月のはんこカード</h2>
        </div>
        <p className="text-sm font-bold text-ink-soft">
          <span className="font-display text-2xl text-shu">{stamped}</span> 日
        </p>
      </header>

      <div className="grid grid-cols-7 gap-1.5 text-center">
        {WEEKDAYS.map((day) => (
          <div key={day} className="pb-1 text-xs font-bold text-ink-soft">
            {day}
          </div>
        ))}
        {Array.from({ length: leading }, (_, i) => (
          <div key={`blank-${i}`} />
        ))}
        {Array.from({ length: days }, (_, i) => {
          const date = new Date(year, month, i + 1);
          const key = dateKey(date);
          const record = history[key];
          const isToday = key === todayKey;
          return (
            <div
              key={key}
              className={`relative flex aspect-square items-start justify-start rounded-lg border p-1 text-[11px] font-bold ${
                isToday ? 'border-2 border-ink bg-white/60' : 'border-ink/20'
              }`}
            >
              <span className="text-ink-soft">{i + 1}</span>
              {record && (
                <span
                  aria-label={`${i + 1}日 ${record.score}点`}
                  className="absolute inset-1 flex -rotate-12 items-center justify-center rounded-full border-2 border-shu font-display text-xs text-shu"
                >
                  {record.score}
                </span>
              )}
            </div>
          );
        })}
      </div>
      <p className="mt-4 text-xs leading-relaxed text-ink-soft">
        体操を終えると、その日のいちばん良い点のはんこが押されます。記録はこのブラウザの中だけに残ります。
      </p>
    </section>
  );
}
