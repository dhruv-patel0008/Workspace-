import { BookOpen, CircleHelp, LayoutGrid } from "lucide-react";

export const ICONS = {
    'layout-grid': LayoutGrid,
    'book-open': BookOpen,
} as const;

export function getIcon(name?: string){
    return name && name in ICONS ? ICONS[name as keyof typeof ICONS] : CircleHelp;
}