"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

interface TabsContextValue {
  value: string
  setValue: (value: string) => void
}

const TabsContext = React.createContext<TabsContextValue | null>(null)

export function Tabs({ 
  defaultValue, 
  value: controlledValue,
  onValueChange,
  children, 
  className 
}: { 
  defaultValue?: string; 
  value?: string;
  onValueChange?: (value: string) => void;
  children: React.ReactNode; 
  className?: string 
}) {
  const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue || '')
  
  // Use controlled value if provided, otherwise use uncontrolled
  const value = controlledValue !== undefined ? controlledValue : uncontrolledValue
  const setValue = (newValue: string) => {
    if (onValueChange) {
      onValueChange(newValue)
    } else {
      setUncontrolledValue(newValue)
    }
  }
  
  return (
    <TabsContext.Provider value={{ value, setValue }}>
      <div className={cn("space-y-2", className)}>
        {children}
      </div>
    </TabsContext.Provider>
  )
}

export function TabsList({ children, className }: { 
  children: React.ReactNode; 
  className?: string 
}) {
  return (
    <div className={cn("inline-flex h-10 items-center justify-center rounded-md bg-muted p-1 text-muted-foreground", className)}>
      {children}
    </div>
  )
}

export function TabsTrigger({ 
  value: triggerValue, 
  children, 
  className 
}: { 
  value: string; 
  children: React.ReactNode; 
  className?: string 
}) {
  const context = React.useContext(TabsContext)
  if (!context) {
    throw new Error("TabsTrigger must be used within a Tabs component")
  }
  
  const { value, setValue } = context
  const isActive = value === triggerValue
  
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
        isActive 
          ? "bg-background text-foreground shadow-sm" 
          : "hover:bg-background/50",
        className
      )}
      onClick={() => setValue(triggerValue)}
    >
      {children}
    </button>
  )
}

export function TabsContent({ 
  value: contentValue, 
  children, 
  className 
}: { 
  value: string; 
  children: React.ReactNode; 
  className?: string 
}) {
  const context = React.useContext(TabsContext)
  if (!context) {
    throw new Error("TabsContent must be used within a Tabs component")
  }
  
  const { value } = context
  
  if (value !== contentValue) {
    return null
  }
  
  return (
    <div className={cn("mt-2 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2", className)}>
      {children}
    </div>
  )
}
