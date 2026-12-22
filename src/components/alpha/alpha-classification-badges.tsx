import { Badge } from "@/components/ui/badge"
import { formatClassificationLabel, parseAlphaClassifications } from "@/lib/wqb-alpha-display"

/** Saved platform classifications as compact labels; renders nothing when none are known. */
export function AlphaClassificationBadges({ classifications }: { classifications: unknown }) {
    const items = parseAlphaClassifications(classifications)
    if (!items.length) return null
    return (
        <>
            {items.map((item) => (
                <Badge
                    key={item.id}
                    variant="outline"
                    className="h-4 cursor-help rounded px-1 py-0 text-[10px] font-medium leading-none text-violet-700 border-violet-300 dark:text-violet-300 dark:border-violet-700"
                    title={item.name ?? item.id}
                >
                    {formatClassificationLabel(item)}
                </Badge>
            ))}
        </>
    )
}
