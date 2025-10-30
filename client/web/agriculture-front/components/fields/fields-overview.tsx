"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { FieldsAPI, type Field } from "@/lib/api/fields"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { MapPin, Plus, Search, Calendar, Ruler, Trash2, AlertCircle } from "lucide-react"
import { toast } from "sonner"

export function FieldsOverview() {
  const [fields, setFields] = useState<Field[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [error, setError] = useState("")
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [fieldToDelete, setFieldToDelete] = useState<Field | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    loadFields()
  }, [])

  const loadFields = async () => {
    try {
      setLoading(true)
      const data = await FieldsAPI.getFields()
      setFields(data.fields || [])
    } catch (err) {
      setError("Failed to load fields")
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteField = async () => {
    if (!fieldToDelete) return
    
    try {
      setDeleting(true)
      await FieldsAPI.deleteField(fieldToDelete.id)
      toast.success("Field deleted successfully")
      setDeleteDialogOpen(false)
      setFieldToDelete(null)
      await loadFields() // Reload fields after deletion
    } catch (err: any) {
      console.error("Failed to delete field:", err)
      const errorMessage = err?.message || "Failed to delete field"
      toast.error(errorMessage)
    } finally {
      setDeleting(false)
    }
  }

  const openDeleteDialog = (field: Field, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setFieldToDelete(field)
    setDeleteDialogOpen(true)
  }

  const filteredFields = fields.filter(
    (field) =>
      field.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      field.soilType?.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-64 mt-2" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-4 w-48" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-20 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Field Management</h2>
          <p className="text-muted-foreground">Manage your agricultural fields and crop operations</p>
        </div>
        <Button asChild>
          <Link href="/fields/new">
            <Plus className="mr-2 h-4 w-4" />
            Add Field
          </Link>
        </Button>
      </div>

      {/* Search and Filters */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search fields..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-md bg-destructive/15 p-4">
          <p className="text-sm text-destructive">{error}</p>
        </div>
      )}

      {/* Fields Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredFields.map((field) => (
          <Card key={field.id} className="hover:shadow-md transition-shadow">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-lg">{field.name}</CardTitle>
                  <CardDescription className="mt-1">{field.soilType || "No soil type specified"}</CardDescription>
                </div>
                <Badge variant="outline" className="ml-2">
                  {field.soilType || "Unknown"}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Ruler className="h-4 w-4" />
                  <span>{field.areaHa} hectares</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="h-4 w-4" />
                  <span>GPS Coordinates Available</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  <span>Created {new Date(field.createdAt).toLocaleDateString()}</span>
                </div>
                <div className="flex gap-2 pt-2">
                  <Button asChild variant="outline" className="flex-1 bg-transparent">
                    <Link href={`/fields/${field.id}`}>View Details</Link>
                  </Button>
                  <Button 
                    variant="outline" 
                    size="icon"
                    className="text-destructive hover:bg-destructive hover:text-destructive-foreground"
                    onClick={(e) => openDeleteDialog(field, e)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredFields.length === 0 && !loading && (
        <div className="text-center py-12">
          <MapPin className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-4 text-lg font-semibold">No fields found</h3>
          <p className="text-muted-foreground">
            {searchTerm ? "Try adjusting your search terms." : "Get started by adding your first field."}
          </p>
          {!searchTerm && (
            <Button asChild className="mt-4">
              <Link href="/fields/new">
                <Plus className="mr-2 h-4 w-4" />
                Add Field
              </Link>
            </Button>
          )}
        </div>
      )}

      {/* Delete confirmation dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Field</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Are you sure you want to delete <strong>{fieldToDelete?.name}</strong>? This action cannot be undone.
            </p>
            <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3">
              <p className="text-sm text-yellow-800">
                <AlertCircle className="h-4 w-4 inline mr-1" />
                Warning: If this field has active crop schedules, the deletion may be prevented by the server.
              </p>
            </div>
            <div className="flex gap-2 justify-end">
              <Button 
                variant="outline" 
                onClick={() => setDeleteDialogOpen(false)}
                disabled={deleting}
              >
                Cancel
              </Button>
              <Button 
                variant="destructive" 
                onClick={handleDeleteField}
                disabled={deleting}
              >
                {deleting ? "Deleting..." : "Delete Field"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
