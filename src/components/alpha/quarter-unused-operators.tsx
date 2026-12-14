import { Badge } from "@/components/ui/badge"

/** undefined = not evaluated (e.g. non-FastExpr), null = usage unknown, [] = none unused. */
export function QuarterUnusedOperators({ names }: { names?: string[] | null }) {
    if (names === undefined) return <span className="text-muted-foreground">N/A</span>
    if (names === null) return <span className="text-muted-foreground">Unknown</span>
    if (!names.length) return <span className="text-muted-foreground">None</span>
    return (
        <div className="flex flex-wrap gap-1" title="Absent from this quarter’s submitted Regular FastExpr Alphas">
            {names.map(name => <Badge key={name} variant="default">{name}</Badge>)}
        </div>
    )
}
