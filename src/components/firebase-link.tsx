import { ExternalLink } from "lucide-react"

const CONSOLE_BASE =
  "https://console.firebase.google.com/project/essence-prod/firestore/databases/(default)/data"

interface FirebaseLinkProps {
  path: string
  label?: string
}

export function FirebaseLink({ path, label }: FirebaseLinkProps) {
  const url = `${CONSOLE_BASE}/${path}`

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
    >
      <ExternalLink className="h-3 w-3" />
      {label ?? "View in Firebase"}
    </a>
  )
}
