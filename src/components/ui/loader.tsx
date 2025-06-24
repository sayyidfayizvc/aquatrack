import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface LoaderProps {
    className?: string;
}

export function Loader({ className }: LoaderProps) {
    return (
        <div className={cn("flex justify-center items-center h-full py-8", className)}>
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
    );
}
