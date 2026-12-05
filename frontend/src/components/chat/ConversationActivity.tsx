import { memo, useMemo } from 'react';
import type { Message } from '../../types/chat';
import { formatDay } from '../../utils/formatDate';
import { rowFocusClassName } from '../tabbar/rows';
import { Tooltip } from './shared/Tooltip';

const MS_PER_DAY = 86_400_000;

interface ActivityDay {
  dayNumber: number;
  date: Date;
  count: number;
  firstPrompt: number;
}

function localDayNumber(date: Date): number {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / MS_PER_DAY);
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function formatAxisDate(day: ActivityDay, todayDayNumber: number, short: boolean): string {
  if (day.dayNumber === todayDayNumber) return 'Today';
  const base = `${pad2(day.date.getDate())}.${pad2(day.date.getMonth() + 1)}`;
  return short ? base : `${base}.${day.date.getFullYear()}`;
}

function buildActivityDays(prompts: Message[]): { days: ActivityDay[]; maxCount: number } {
  const byDay = new Map<number, ActivityDay>();

  prompts.forEach((prompt, index) => {
    const date = new Date(prompt.timestamp ?? NaN);
    if (Number.isNaN(date.getTime())) return;

    const promptNumber = index + 1;
    const dayNumber = localDayNumber(date);
    const existing = byDay.get(dayNumber);
    if (existing) {
      existing.count++;
    } else {
      byDay.set(dayNumber, {
        dayNumber,
        date,
        count: 1,
        firstPrompt: promptNumber,
      });
    }
  });

  const days = Array.from(byDay.values()).sort((a, b) => a.dayNumber - b.dayNumber);
  const maxCount = Math.max(0, ...days.map((day) => day.count));

  return { days, maxCount };
}

export const ConversationActivity = memo(function ConversationActivity({
  prompts,
  onOpenPrompt,
}: {
  prompts: Message[];
  onOpenPrompt: (promptNumber: number) => void;
}) {
  const { days, maxCount } = useMemo(() => buildActivityDays(prompts), [prompts]);
  if (days.length < 2) return null;

  const now = new Date();
  const currentYear = now.getFullYear();
  const todayDayNumber = localDayNumber(now);
  const firstDay = days[0];
  const lastDay = days[days.length - 1];
  const sameYearAsNow = firstDay.date.getFullYear() === currentYear && lastDay.date.getFullYear() === currentYear;

  return (
    <div className="flex shrink-0 flex-col gap-2 rounded-ide border border-border bg-background-secondary px-3 pb-2.5 pt-2 mb-2">
      <div className="flex items-baseline justify-between gap-2 text-foreground-secondary">
        <span>Activity</span>
        <span className="truncate text-xs opacity-80 tabular-nums">
          {formatAxisDate(firstDay, todayDayNumber, sameYearAsNow)} – {formatAxisDate(lastDay, todayDayNumber, sameYearAsNow)}
        </span>
      </div>

      <div className="flex overflow-x-auto overflow-y-hidden [&::-webkit-scrollbar]:!h-[2px] [&::-webkit-scrollbar-thumb]:!border-0">
        {days.map((day) => {
          const heightPercent = Math.max(12, Math.round((day.count / maxCount) * 100));
          const tooltipText = `${formatDay(day.date, now)} · ${day.count} ${day.count === 1 ? 'prompt' : 'prompts'}`;

          return (
            <div key={day.dayNumber} className="h-9 min-w-[4px] max-w-8 flex-1 px-px first:ml-auto last:mr-auto">
              <Tooltip variant="minimal" content={tooltipText} className="h-full !w-full">
                <button
                  type="button"
                  aria-label={tooltipText}
                  onClick={() => onOpenPrompt(day.firstPrompt)}
                  className={`group flex h-full w-full items-end justify-center rounded-t-[2px] ${rowFocusClassName}`}
                >
                  <span
                    style={{ height: `${heightPercent}%` }}
                    className="min-h-[4px] w-full rounded-t-[2px] bg-foreground-secondary opacity-50 transition group-hover:bg-primary group-hover:opacity-100 group-focus-visible:bg-primary group-focus-visible:opacity-100"
                  />
                </button>
              </Tooltip>
            </div>
          );
        })}
      </div>
    </div>
  );
});
