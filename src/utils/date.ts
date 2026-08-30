import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'
import customParseFormat from 'dayjs/plugin/customParseFormat'

dayjs.extend(customParseFormat)
dayjs.locale('zh-cn')

export { dayjs }

/** 周一为一周起点，返回 [周一, 周日] */
export function weekRange(d: dayjs.Dayjs): [dayjs.Dayjs, dayjs.Dayjs] {
  const dow = (d.day() + 6) % 7
  const start = d.subtract(dow, 'day').startOf('day')
  return [start, start.add(6, 'day')]
}

export function monthRange(d: dayjs.Dayjs): [dayjs.Dayjs, dayjs.Dayjs] {
  return [d.startOf('month'), d.endOf('month')]
}

export const todayStr = (): string => dayjs().format('YYYY-MM-DD')
export const yesterdayStr = (): string => dayjs().subtract(1, 'day').format('YYYY-MM-DD')

/** '2026-08-30' -> '8月30日 周日' */
export function dateLabel(date: string): string {
  const d = dayjs(date)
  return `${d.month() + 1}月${d.date()}日 ${d.format('周dd')}`
}

/** '2026-08-30' -> '08-30'（同年份下的短标签） */
export function dateShort(date: string): string {
  const d = dayjs(date)
  return d.format('MM-DD')
}

export function monthLabel(d: dayjs.Dayjs): string {
  return d.format('YYYY年M月')
}

/** 周标签：'8月24日 - 8月30日'（跨月/跨年自动带上年份） */
export function weekLabel(range: [dayjs.Dayjs, dayjs.Dayjs]): string {
  const [s, e] = range
  if (s.year() !== e.year()) return `${s.format('YYYY年M月D日')} - ${e.format('YYYY年M月D日')}`
  if (s.month() !== e.month()) return `${s.format('M月D日')} - ${e.format('M月D日')}`
  return `${s.month() + 1}月${s.date()}日 - ${e.date()}日`
}

export function isSameMonth(date: string, d: dayjs.Dayjs): boolean {
  return dayjs(date).isSame(d, 'month')
}

export function inRange(date: string, range: [dayjs.Dayjs, dayjs.Dayjs]): boolean {
  const t = dayjs(date)
  return !t.isBefore(range[0], 'day') && !t.isAfter(range[1], 'day')
}

/** 遍历区间内每一天的日期字符串 */
export function eachDay(range: [dayjs.Dayjs, dayjs.Dayjs]): string[] {
  const days: string[] = []
  let cur = range[0].startOf('day')
  while (!cur.isAfter(range[1], 'day')) {
    days.push(cur.format('YYYY-MM-DD'))
    cur = cur.add(1, 'day')
  }
  return days
}
