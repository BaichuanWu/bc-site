export const ALPHA_COLORS = [
    {
        value: "RED", label: "Red",
        className: "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200",
        rowClassName: "bg-red-50 hover:bg-red-100 dark:bg-red-950 dark:hover:bg-red-900",
    },
    {
        value: "YELLOW", label: "Yellow",
        className: "bg-yellow-100 text-yellow-900 dark:bg-yellow-950 dark:text-yellow-200",
        rowClassName: "bg-yellow-50 hover:bg-yellow-100 dark:bg-yellow-950 dark:hover:bg-yellow-900",
    },
    {
        value: "GREEN", label: "Green",
        className: "bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-200",
        rowClassName: "bg-green-50 hover:bg-green-100 dark:bg-green-950 dark:hover:bg-green-900",
    },
    {
        value: "BLUE", label: "Blue",
        className: "bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200",
        rowClassName: "bg-blue-50 hover:bg-blue-100 dark:bg-blue-950 dark:hover:bg-blue-900",
    },
    {
        value: "PURPLE", label: "Purple",
        className: "bg-purple-100 text-purple-900 dark:bg-purple-950 dark:text-purple-200",
        rowClassName: "bg-purple-50 hover:bg-purple-100 dark:bg-purple-950 dark:hover:bg-purple-900",
    },
]

export const ALPHA_COLOR_OPTIONS = ALPHA_COLORS.map(({ value, label }) => ({ value, label }))

export function getAlphaRowClassName(color: string | null | undefined) {
    const rowClassName = ALPHA_COLORS.find((option) => option.value === color)?.rowClassName
    // Cells paint their own backgrounds, including pinned cells and group hover.
    return rowClassName ? `${rowClassName} [&>td]:bg-inherit [&:hover>td]:bg-inherit` : undefined
}
