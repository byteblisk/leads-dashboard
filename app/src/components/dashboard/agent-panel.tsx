import { useEffect, useState } from "react"
import { BotIcon, CheckIcon, CopyIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { AgentResult, AgentStatus } from "@/data/mock-data"

// The lead follow-up agent's recommendation (SPEC.md, "סוכן מעקב לידים").
// The dashboard only shows it: it never runs the agent and never sends the message.

export const AGENT_STATUS_LABEL: Record<AgentStatus, string> = {
  ready: "מוכן",
  needs_review: "צריך בדיקה",
  duplicate: "כפול",
  failed: "נכשל",
}

const STATUS_CLASS: Record<AgentStatus, string> = {
  ready: "border-transparent bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
  needs_review: "border-transparent bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  duplicate: "border-transparent bg-muted text-muted-foreground",
  failed: "border-transparent bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200",
}

export function AgentStatusBadge({ status }: { status: AgentStatus }) {
  return <Badge className={STATUS_CLASS[status]}>{AGENT_STATUS_LABEL[status]}</Badge>
}

export function AgentPanel({ agent }: { agent: AgentResult }) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(t)
  }, [copied])

  async function copy() {
    try {
      await navigator.clipboard.writeText(agent.draft)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <section aria-label="המלצת הסוכן" className="flex flex-col gap-2 rounded-md border p-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 font-medium">
          <BotIcon className="size-4 text-chart-3" />
          המלצת הסוכן
        </h3>
        <AgentStatusBadge status={agent.status} />
      </div>

      {agent.status === "failed" ? (
        <p className="text-sm leading-relaxed">הסוכן לא הצליח לטפל בליד הזה. צריך לטפל בו ידנית.</p>
      ) : (
        <>
          {agent.action && (
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-muted-foreground">הצעד הבא</span>
              <p className="text-sm font-medium leading-relaxed">{agent.action}</p>
            </div>
          )}
          {agent.draft && (
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">הודעה מוצעת ללקוח</span>
                <Button size="sm" variant="ghost" className="h-7 px-2" onClick={copy}>
                  {copied ? <CheckIcon /> : <CopyIcon />}
                  {copied ? "הועתק" : "העתק"}
                </Button>
              </div>
              <p className="whitespace-pre-line rounded-md bg-muted/60 p-2.5 text-sm leading-relaxed">{agent.draft}</p>
            </div>
          )}
          {agent.reason && (
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-muted-foreground">למה</span>
              <p className="text-sm leading-relaxed">{agent.reason}</p>
            </div>
          )}
        </>
      )}

      <p className="text-xs text-muted-foreground">
        {agent.runAt ? "הסוכן רץ ב-" + new Date(agent.runAt).toLocaleString("he-IL") + ". " : ""}
        זו המלצה. הדשבורד לא שולח הודעות.
      </p>
    </section>
  )
}
