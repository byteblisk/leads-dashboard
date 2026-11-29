import * as React from "react"
import {
  createColumnHelper,
  createPaginatedRowModel,
  createSortedRowModel,
  FlexRender,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type SortingState,
} from "@tanstack/react-table"
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon, ChevronLeftIcon, ChevronRightIcon, TriangleAlertIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Money } from "@/lib/currency"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { SOURCE_LABEL, STATUS_LABEL, TEMP_LABEL, fmtDate, fmtNum, type Lead, type Temp } from "@/lib/leads"
import { cn } from "@/lib/utils"
import { AGENT_STATUS_LABEL } from "./agent-panel"

const PAGE_SIZE = 20

const features = tableFeatures({
  rowPaginationFeature,
  rowSortingFeature,
  paginatedRowModel: createPaginatedRowModel(),
  sortedRowModel: createSortedRowModel(),
})

const col = createColumnHelper<typeof features, Lead>()

const TEMP_STYLE: Record<Temp, string> = {
  hot: "border-transparent bg-chart-4 text-white dark:bg-chart-4 dark:text-neutral-950",
  warm: "border-transparent bg-chart-1 text-neutral-950 dark:text-white",
  cold: "text-muted-foreground",
  closed: "border-dashed text-muted-foreground",
}

export function TempBadge({ temp }: { temp: Temp }) {
  return (
    <Badge variant="outline" className={TEMP_STYLE[temp]}>
      {TEMP_LABEL[temp]}
    </Badge>
  )
}

const columns = col.columns([
  col.accessor("score", {
    header: "ציון",
    cell: ({ row }) => (
      <span className="inline-flex items-center gap-2 tabular-nums">
        <span className="w-6 font-medium">{row.original.score}</span>
        <TempBadge temp={row.original.temp} />
      </span>
    ),
  }),
  col.accessor((l) => l.aiScore ?? -1, {
    id: "aiScore",
    header: "ציון AI",
    cell: ({ row }) => {
      const agent = row.original.agent
      const flag = agent && (agent.status === "needs_review" || agent.status === "duplicate") ? AGENT_STATUS_LABEL[agent.status] : null
      return (
        <span className="inline-flex items-center gap-1">
          {row.original.aiScore != null ? (
            <span className="font-medium tabular-nums">{row.original.aiScore}</span>
          ) : (
            <span className="text-muted-foreground">-</span>
          )}
          {flag && (
            <span title={"הסוכן: " + flag} className="inline-flex text-amber-600 dark:text-amber-400">
              <TriangleAlertIcon className="size-3.5" aria-hidden />
              <span className="sr-only">{"הסוכן: " + flag}</span>
            </span>
          )}
        </span>
      )
    },
  }),
  col.accessor("name", { header: "שם", cell: ({ row }) => <span className="font-medium">{row.original.name}</span> }),
  col.accessor("company", { header: "עסק" }),
  col.accessor((l) => SOURCE_LABEL[l.source], { id: "source", header: "מקור" }),
  col.accessor("owner", { header: "נציג" }),
  col.accessor((l) => STATUS_LABEL[l.status], {
    id: "status",
    header: "סטטוס",
    cell: ({ row }) => (
      <span className="inline-flex flex-wrap items-center gap-1.5">
        {STATUS_LABEL[row.original.status]}
        {row.original.flags.includes("sla") && (
          <Badge variant="outline" className="border-status-critical/50 text-status-critical">SLA</Badge>
        )}
        {row.original.flags.includes("stale") && (
          <Badge variant="outline" className="border-status-warning/60 text-status-warning">בלי קשר</Badge>
        )}
      </span>
    ),
  }),
  col.accessor("created", { header: "נוצר", cell: ({ row }) => <span className="tabular-nums">{fmtDate(row.original.created)}</span> }),
  col.accessor("value", { header: "שווי", cell: ({ row }) => <Money value={row.original.value} /> }),
  col.accessor("next", { header: "פעולה הבאה", enableSorting: false }),
])

export function LeadsTable({
  rows,
  sorting,
  onSortingChange,
  onOpen,
}: {
  rows: Lead[]
  sorting: SortingState
  onSortingChange: React.Dispatch<React.SetStateAction<SortingState>>
  onOpen: (id: string) => void
}) {
  const [pagination, setPagination] = React.useState({ pageIndex: 0, pageSize: PAGE_SIZE })

  // Any change to the filtered rows starts again from the first page.
  React.useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }))
  }, [rows])

  const table = useTable({
    features,
    data: rows,
    columns,
    state: { sorting, pagination },
    getRowId: (row) => row.id,
    onSortingChange,
    onPaginationChange: setPagination,
    autoResetPageIndex: false,
  })

  const pageCount = Math.max(1, table.getPageCount())

  return (
    <Card className="gap-3 py-3 shadow-xs xl:min-h-0">
      <CardHeader className="gap-1 px-3">
        <CardTitle className="text-sm">
          לידים <span className="font-normal text-muted-foreground">({fmtNum(rows.length)})</span>
        </CardTitle>
        <CardDescription className="text-xs">לחיצה על שורה פותחת את כרטיס הליד. לחיצה על כותרת עמודה ממיינת.</CardDescription>
        <CardAction className="text-xs text-muted-foreground tabular-nums">
          עמוד {pagination.pageIndex + 1} מתוך {pageCount}
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 px-3 xl:min-h-0 xl:flex-1 xl:px-2">
        {/* On wide screens this frame scrolls, and the column titles stay on top. */}
        <div className="overflow-hidden rounded-md border xl:min-h-0 xl:flex-1 xl:[&>[data-slot=table-container]]:h-full xl:[&>[data-slot=table-container]]:overflow-auto">
          <Table className="text-[13px]">
            <TableHeader className="sticky top-0 z-10 bg-muted">
              {table.getHeaderGroups().map((hg) => (
                <TableRow key={hg.id}>
                  {hg.headers.map((header) => {
                    const sorted = header.column.getIsSorted()
                    const canSort = header.column.getCanSort()
                    return (
                      <TableHead
                        key={header.id}
                        className="h-9 px-1.5"
                        aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : undefined}
                      >
                        {canSort ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="-ms-1.5 h-7 gap-1 px-1.5 text-[13px] font-medium"
                            onClick={header.column.getToggleSortingHandler()}
                          >
                            <FlexRender header={header} />
                            {sorted === "asc" ? (
                              <ArrowUpIcon className="size-3.5" />
                            ) : sorted === "desc" ? (
                              <ArrowDownIcon className="size-3.5" />
                            ) : (
                              <ArrowUpDownIcon className="size-3.5 text-muted-foreground" />
                            )}
                          </Button>
                        ) : (
                          <FlexRender header={header} />
                        )}
                      </TableHead>
                    )
                  })}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.length ? (
                table.getRowModel().rows.map((row) => (
                  <TableRow
                    key={row.id}
                    tabIndex={0}
                    className="cursor-pointer focus-visible:bg-muted/60 focus-visible:outline-none"
                    onClick={() => onOpen(row.original.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") onOpen(row.original.id)
                    }}
                  >
                    {row.getAllCells().map((cell) => (
                      <TableCell key={cell.id} className={cn("px-1.5 py-1.5", cell.column.id === "next" && "min-w-28 whitespace-normal")}>
                        <FlexRender cell={cell} />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={columns.length} className="h-24 text-center text-muted-foreground">
                    אין לידים שמתאימים לסינון.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        <div className="flex shrink-0 items-center justify-end gap-2">
          <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>
            <ChevronRightIcon />
            הקודם
          </Button>
          <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
            הבא
            <ChevronLeftIcon />
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
