// The calendar for finance UI (AD-7): ui/ reads "today", day offsets, month grids and day
// changes through its own app/ layer, which takes them from core/domain/calendar, the only
// source.
export { addDays, monthWeeks, onDayChange, today } from '../../../core/domain/calendar';
