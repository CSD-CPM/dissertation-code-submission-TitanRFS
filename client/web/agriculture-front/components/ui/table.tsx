import * as React from "react"
import { cn } from "@/lib/utils"

type WithChildren = { children?: React.ReactNode; className?: string }

export function Table({ children, className }: WithChildren) {
  return <table className={cn("w-full text-sm", className)}>{children}</table>
}
export function Thead({ children, className }: WithChildren) {
  return <thead className={cn("bg-muted/40", className)}>{children}</thead>
}
export function Tbody({ children, className }: WithChildren) {
  return <tbody className={className}>{children}</tbody>
}
export function Tr({ children, className }: WithChildren) {
  return <tr className={cn("border-b last:border-0", className)}>{children}</tr>
}
export function Th({ children, className }: WithChildren) {
  return <th className={cn("px-3 py-2 text-left font-medium", className)}>{children}</th>
}
export function Td({ children, className }: WithChildren) {
  return <td className={cn("px-3 py-2", className)}>{children}</td>
}
