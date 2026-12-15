"use client"

export const CODE_LANGUAGES = [
  { value: "tsx", label: "TSX / React" },
  { value: "ts", label: "TypeScript" },
  { value: "js", label: "JavaScript" },
  { value: "python", label: "Python" },
  { value: "sql", label: "SQL" },
  { value: "html", label: "HTML" },
  { value: "css", label: "CSS" },
  { value: "bash", label: "Terminal" },
  { value: "json", label: "JSON" },
]

/** Parses "react, hooks  , useEffect" into ["react","hooks","useeffect"]. */
export function parseTags(value: string) {
  return Array.from(
    new Set(
      value
        .split(",")
        .map((tag) => tag.trim().toLowerCase().replace(/\s+/g, "-"))
        .filter(Boolean),
    ),
  )
}
