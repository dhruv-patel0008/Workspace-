import { differenceInMinutes } from 'date-fns';

export function combineDateTime(date: Date | string, time: string): Date {
    const datePart = typeof date === 'string' ? date.split('T')[0] : date.toISOString().split('T')[0];
    return new Date(`${datePart}T${time}:00`);
}

export function formatDurationMinutes(totalMinutes: number): string {
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (hours === 0) return `${minutes}m`;
    if (minutes === 0) return `${hours}h`;
    return `${hours}h ${minutes}m`;
}

export function formatDuration(
    startDate: Date | string | undefined,
    startTime: string | undefined,
    endDate: Date | string | undefined,
    endTime: string | undefined,
): string | null {
    if (!startDate || !startTime || !endDate || !endTime) return null;

    const start = combineDateTime(startDate, startTime);
    const end = combineDateTime(endDate, endTime);
    const totalMinutes = differenceInMinutes(end, start);

    if (totalMinutes <= 0) return null;
    return formatDurationMinutes(totalMinutes);
}
