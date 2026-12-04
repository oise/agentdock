import { memo, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Message } from '../../types/chat';
import { formatDay } from '../../utils/formatDate';
import { rowFocusClassName } from '../tabbar/rows';
import { Tooltip } from './shared/Tooltip';

const MS_PER_DAY = 86_400_000;
const SHORT_LABEL_MIN_WIDTH_PX = 40;
const LONG_LABEL_MIN_WIDTH_PX = 70;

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
  const chartRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);

  const visible = days.length >= 2;
  useLayoutEffect(() => {
    if (!visible) return;
    const el = chartRef.current;
    if (!el) return;
    const update = () => setContainerWidth(el.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [visible]);

  if (!visible) return null;

  const now = new Date();
  const currentYear = now.getFullYear();
  const todayDayNumber = localDayNumber(now);
  const firstDay = days[0];
  const lastDay = days[days.length - 1];
  const sameYearAsNow = firstDay.date.getFullYear() === currentYear && lastDay.date.getFullYear() === currentYear;

  const minLabelWidth = sameYearAsNow ? SHORT_LABEL_MIN_WIDTH_PX : LONG_LABEL_MIN_WIDTH_PX;
  const showBarLabels = containerWidth / days.length >= minLabelWidth;
  const barColumnClassName = showBarLabels
    ? `flex min-w-0 flex-1 flex-col ${sameYearAsNow ? 'max-w-[44px]' : 'max-w-[74px]'}`
    : 'flex min-w-[4px] max-w-8 flex-1 flex-col';

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-ide-small text-foreground-secondary">Activity</span>

      <div ref={chartRef} className="relative">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-11 -mt-px border-b border-border" />

        <div
          className={
            showBarLabels
              ? 'flex'
              : 'flex overflow-x-auto overflow-y-hidden [&::-webkit-scrollbar]:!h-[2px] [&::-webkit-scrollbar-thumb]:!border-0'
          }
        >
          {days.map((day) => {
            const heightPercent = Math.max(12, Math.round((day.count / maxCount) * 100));
            const tooltipText = `${formatDay(day.date, now)} · ${day.count} ${day.count === 1 ? 'prompt' : 'prompts'}`;

            return (
              <div key={day.dayNumber} className={barColumnClassName}>
                <div className={`h-11 pb-px pt-1 ${showBarLabels ? 'px-0.5' : 'px-px'}`}>
                  <Tooltip variant="minimal" content={tooltipText} className="h-full !w-full">
                    <button
                      type="button"
                      aria-label={tooltipText}
                      onClick={() => onOpenPrompt(day.firstPrompt)}
                      className={`group flex h-full w-full items-end justify-center rounded-t-[2px] ${rowFocusClassName}`}
                    >
                      <span
                        style={{ height: `${heightPercent}%` }}
                        className="min-h-[4px] w-full max-w-7 rounded-t-[2px] bg-foreground-secondary opacity-50 transition group-hover:bg-primary group-hover:opacity-100 group-focus-visible:bg-primary group-focus-visible:opacity-100"
                      />
                    </button>
                  </Tooltip>
                </div>
                {showBarLabels && (
                  <span className="pt-1 text-center text-xs text-foreground-secondary opacity-70 tabular-nums">
                    {formatAxisDate(day, todayDayNumber, sameYearAsNow)}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {!showBarLabels && (
          <div className="pt-1 truncate text-xs text-foreground-secondary opacity-70 tabular-nums">
            {formatAxisDate(firstDay, todayDayNumber, sameYearAsNow)} – {formatAxisDate(lastDay, todayDayNumber, sameYearAsNow)}
          </div>
        )}
      </div>
    </div>
  );
});
