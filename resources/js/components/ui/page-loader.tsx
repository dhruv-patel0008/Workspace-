import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface PageLoaderProps {
    isLoading: boolean;
    text?: string;
    className?: string;
}

export default function PageLoader({
    isLoading,
    text = "Loading data...",
    className
}: PageLoaderProps) {
    if (!isLoading) return null;

    return (
        <div className={cn(
            "fixed inset-0 z-[100] flex items-center justify-center bg-background/80 backdrop-blur-sm transition-all duration-200",
            className
        )}>
            <div className="flex flex-col items-center gap-4 p-6 rounded-lg animate-in fade-in zoom-in duration-300">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="text-sm font-medium text-muted-foreground animate-pulse">
                    {text}
                </p>
            </div>
        </div>
    );
}
