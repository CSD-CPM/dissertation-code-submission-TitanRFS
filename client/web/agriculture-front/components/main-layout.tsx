import type React from "react"
import { SidebarNav } from "@/components/sidebar-nav"
import { NotificationCenter } from "@/components/notifications/notification-center"

interface MainLayoutProps {
  children: React.ReactNode
}

export function MainLayout({ children }: MainLayoutProps) {
  return (
    <div className="flex min-h-screen">
      <SidebarNav />
      <div className="flex flex-1 flex-col">
        <header className="flex h-14 items-center gap-4 border-b bg-background px-4 md:px-6">
          <div className="flex items-center gap-4 md:hidden">
            <SidebarNav />
          </div>
          <div className="flex-1">
            <h1 className="text-lg font-semibold md:text-xl">Agricultural Resource Management</h1>
          </div>
          <NotificationCenter />
        </header>
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  )
}
