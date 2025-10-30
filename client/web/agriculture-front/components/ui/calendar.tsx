"use client"

import * as React from "react"
import { DayPicker, type DayPickerProps } from "react-day-picker"
import "react-day-picker/style.css"

export type CalendarProps = DayPickerProps

function Calendar({
  showOutsideDays = true,
  ...props
}: CalendarProps) {
  return (
    <div style={{ fontSize: '16px', padding: '16px' }}>
      <DayPicker
        showOutsideDays={showOutsideDays}
        {...props}
      />
    </div>
  )
}
Calendar.displayName = "Calendar"

export { Calendar }
