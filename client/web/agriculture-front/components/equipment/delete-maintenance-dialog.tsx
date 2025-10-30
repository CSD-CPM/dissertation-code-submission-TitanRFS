"use client"

import React, { useState } from "react"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Loader2 } from "lucide-react"
import { EquipmentAPI, type MaintenanceRecord } from "@/lib/api/equipment"

interface DeleteMaintenanceDialogProps {
  record: MaintenanceRecord
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

export function DeleteMaintenanceDialog({ record, open, onOpenChange, onSuccess }: DeleteMaintenanceDialogProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const handleDelete = async () => {
    setError("")
    setLoading(true)

    try {
      await EquipmentAPI.deleteMaintenanceRecord(record.id)
      onOpenChange(false)
      onSuccess?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete maintenance record")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete Maintenance Record</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Are you sure you want to delete this maintenance record? This action cannot be undone.
          </p>
          
          <div className="rounded-md bg-muted p-3">
            <p className="text-sm"><strong>Record:</strong> {record.title}</p>
            <p className="text-sm"><strong>Type:</strong> {record.type}</p>
            <p className="text-sm"><strong>Scheduled:</strong> {new Date(record.scheduledDate).toLocaleDateString()}</p>
          </div>
          
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          
          <div className="flex gap-2 pt-4">
            <Button variant="outline" disabled={loading} onClick={() => onOpenChange(false)} className="flex-1">
              Cancel
            </Button>
            <Button
              onClick={handleDelete}
              disabled={loading}
              variant="destructive"
              className="flex-1"
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
