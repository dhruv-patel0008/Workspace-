import { CalendarIcon } from 'lucide-react';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface DateTimePickerProps {
    label: string;
    date: Date | undefined;
    onDateChange: (date: Date | undefined) => void;
    hour12: string;
    onHour12Change: (hour12: string) => void;
    minute: string;
    onMinuteChange: (minute: string) => void;
    ampm: 'AM' | 'PM';
    onAmpmChange: (ampm: 'AM' | 'PM') => void;
}

export function DateTimePicker({
    label,
    date,
    onDateChange,
    hour12,
    onHour12Change,
    minute,
    onMinuteChange,
    ampm,
    onAmpmChange,
}: DateTimePickerProps) {
    return (
        <div className="space-y-2">
            <Label>{label}</Label>
            <Popover>
                <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-start text-left font-normal">
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {date ? `${format(date, 'PPP')} at ${hour12}:${minute} ${ampm}` : 'Select date and time'}
                    </Button>
                </PopoverTrigger>
                <PopoverContent side="bottom" align="start" className="w-auto p-0">
                    <div className="flex flex-col sm:flex-row">
                        <div className="p-3 border-b sm:border-b-0 sm:border-r">
                            <Calendar mode="single" selected={date} onSelect={onDateChange} initialFocus />
                        </div>
                        <div className="p-3 flex-1">
                            <p className="text-sm font-medium mb-3">Time</p>
                            <div className="grid grid-cols-3 gap-2">
                                <div className="space-y-2">
                                    <Label className="text-xs">Hour</Label>
                                    <Select value={hour12} onValueChange={onHour12Change}>
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {Array.from({ length: 12 }, (_, i) => {
                                                const h = String(i + 1).padStart(2, '0');
                                                return <SelectItem key={h} value={h}>{h}</SelectItem>;
                                            })}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-xs">Minute</Label>
                                    <Select value={minute} onValueChange={onMinuteChange}>
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {['00', '15', '30', '45'].map((m) => (
                                                <SelectItem key={m} value={m}>{m}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-xs">AM/PM</Label>
                                    <Select value={ampm} onValueChange={(v) => onAmpmChange(v as 'AM' | 'PM')}>
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="AM">AM</SelectItem>
                                            <SelectItem value="PM">PM</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </div>
                    </div>
                </PopoverContent>
            </Popover>
        </div>
    );
}
