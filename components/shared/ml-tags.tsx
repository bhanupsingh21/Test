import { GENRE_COLORS, HOOK_COLORS, TONE_COLORS, CLIFFHANGER_COLORS } from "@/lib/constants"
import type { Genre, Hook, Tone, CliffhangerStyle } from "@/lib/types"
import { cn } from "@/lib/utils"

interface MLTagsProps {
  genre?: Genre
  hooks?: Hook[]
  tone?: Tone
  cliffhangerStyle?: CliffhangerStyle
  category?: string
  language?: string
  compact?: boolean
  className?: string
  maxHooks?: number
}

function TagPill({
  label,
  colorClass,
  compact,
}: {
  label: string
  colorClass: string
  compact?: boolean
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border font-medium",
        compact ? "px-1 py-0 text-[9px]" : "px-1.5 py-0.5 text-[10px]",
        colorClass
      )}
    >
      {label}
    </span>
  )
}

export function MLTags({
  genre,
  hooks,
  tone,
  cliffhangerStyle,
  category,
  language,
  compact = false,
  className,
  maxHooks = 2,
}: MLTagsProps) {
  return (
    <div className={cn("flex flex-wrap items-center gap-1", className)}>
      {genre && (
        <TagPill
          label={genre}
          colorClass={GENRE_COLORS[genre] || "bg-gray-100 text-gray-700 border-gray-200"}
          compact={compact}
        />
      )}
      {category && (
        <TagPill
          label={category}
          colorClass="bg-slate-100 text-slate-600 border-slate-200"
          compact={compact}
        />
      )}
      {tone && (
        <TagPill label={tone} colorClass={TONE_COLORS} compact={compact} />
      )}
      {hooks &&
        hooks.slice(0, maxHooks).map((hook) => (
          <TagPill
            key={hook}
            label={hook.replace(/-/g, " ")}
            colorClass={HOOK_COLORS}
            compact={compact}
          />
        ))}
      {hooks && hooks.length > maxHooks && (
        <span className="text-[9px] text-muted-foreground">+{hooks.length - maxHooks}</span>
      )}
      {cliffhangerStyle && (
        <TagPill
          label={`cliff: ${cliffhangerStyle}`}
          colorClass={CLIFFHANGER_COLORS}
          compact={compact}
        />
      )}
      {language && language !== "English" && (
        <TagPill
          label={language}
          colorClass="bg-violet-50 text-violet-700 border-violet-200"
          compact={compact}
        />
      )}
    </div>
  )
}
