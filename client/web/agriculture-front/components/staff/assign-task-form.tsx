"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"

import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Loader2, UserPlus, Users } from "lucide-react"
import { StaffAPI, type StaffDisplay, type Task } from "@/lib/api/staff"

interface AssignTaskFormProps {
  task: Task
  onSuccess?: () => void
}

export function AssignTaskForm({ task, onSuccess }: AssignTaskFormProps) {
  const [open, setOpen] = useState(false)
  const [staff, setStaff] = useState<StaffDisplay[]>([])
  const [selectedStaffIds, setSelectedStaffIds] = useState<string[]>([])
  const [notes, setNotes] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (open) {
      loadStaff()
      // Pre-select currently assigned staff
      const currentlyAssigned = task.assignments?.map(a => a.staffId) || []
      setSelectedStaffIds(currentlyAssigned)
    }
  }, [open, task.assignments])

  const loadStaff = async () => {
    try {
      const staffData = await StaffAPI.getStaff()
      setStaff(staffData.staff.filter(s => s.status === "ACTIVE"))
    } catch (err) {
      console.error("Failed to load staff:", err)
      setError("Failed to load staff list")
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      console.log('Submitting task assignment:', {
        taskId: task.id,
        selectedStaffIds,
        notes,
        staffCount: selectedStaffIds.length
      })
      
      if (selectedStaffIds.length === 0) {
        throw new Error("Please select at least one staff member")
      }
      
      await StaffAPI.assignTask(task.id, selectedStaffIds, notes || undefined)
      setOpen(false)
      setNotes("")
      onSuccess?.()
    } catch (err) {
      console.error('Assignment error:', err)
      setError(err instanceof Error ? err.message : "Failed to assign task")
    } finally {
      setLoading(false)
    }
  }

  const toggleStaffSelection = (staffId: string) => {
    setSelectedStaffIds(prev => 
      prev.includes(staffId) 
        ? prev.filter(id => id !== staffId)
        : [...prev, staffId]
    )
  }

  const getStaffInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
  }

  const currentlyAssigned = task.assignments?.map(a => a.staffId) || []
  const hasChanges = JSON.stringify(selectedStaffIds.sort()) !== JSON.stringify(currentlyAssigned.sort())

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <UserPlus className="mr-2 h-4 w-4" />
          Assign Staff
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Assign Staff to Task</DialogTitle>
          <p className="text-sm text-muted-foreground">{task.title}</p>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label>Select Staff Members</Label>
            <div className="space-y-2 max-h-60 overflow-y-auto border rounded-md p-2">
              {staff.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No active staff members found
                </p>
              ) : (
                staff.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center space-x-3 p-2 rounded-md hover:bg-muted/50 cursor-pointer"
                    onClick={() => toggleStaffSelection(member.id)}
                  >
                    <input
                      type="checkbox"
                      checked={selectedStaffIds.includes(member.id)}
                      onChange={() => toggleStaffSelection(member.id)}
                      className="w-4 h-4 text-primary bg-background border-gray-300 rounded focus:ring-primary focus:ring-2"
                    />
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                        {getStaffInitials(member.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <p className="text-sm font-medium">{member.name}</p>
                      <div className="flex gap-1 mt-1">
                        <Badge variant="outline" className="text-xs">
                          {member.role}
                        </Badge>
                        {member.department && (
                          <Badge variant="outline" className="text-xs">
                            {member.department}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
            {selectedStaffIds.length > 0 && (
              <p className="text-xs text-muted-foreground">
                {selectedStaffIds.length} staff member(s) selected
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Assignment Notes (Optional)</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add any specific instructions or notes..."
              rows={3}
            />
          </div>

          <div className="flex gap-2 pt-4">
            <Button 
              type="submit" 
              disabled={loading || !hasChanges} 
              className="flex-1"
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              <Users className="mr-2 h-4 w-4" />
              {selectedStaffIds.length === 0 ? "Remove All Assignments" : "Update Assignments"}
            </Button>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

