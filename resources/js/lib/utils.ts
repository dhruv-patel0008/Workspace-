import { type ClassValue, clsx } from 'clsx';
import { toast } from 'sonner';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function showFormErrors(errors: Record<string, string>) {
    Object.values(errors).forEach((error, i) => {
        setTimeout(() => {
            // Assuming you have a toast function to show error messages
            toast.error(error);
        }, i * 1000);
    });
}

export function getHumanHourMinutes(minutes: number): string {
    if (isNaN(minutes) || minutes < 0) {
        return "0m";
    }

    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;

    if (hours > 0 && mins > 0) {
        return `${hours}h ${mins}m`;
    } else if (hours > 0) {
        return `${hours}h`;
    } else {
        return `${mins}m`;
    }
}