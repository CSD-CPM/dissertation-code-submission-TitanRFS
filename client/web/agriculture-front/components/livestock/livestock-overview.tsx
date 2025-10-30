"use client"

import { useEffect, useState } from "react"
import { equipmentInventoryApi } from "@/lib/api/equipment-inventory"
import { type Livestock } from "@/lib/api/schemas"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, Tbody, Td, Th, Thead, Tr } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"

export function LivestockOverview() {
  const [items, setItems] = useState<Livestock[]>([])
  const [groups, setGroups] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [species, setSpecies] = useState<string | undefined>()
  const [status, setStatus] = useState<string | undefined>()
  const [location, setLocation] = useState<string>("")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [groupDialogOpen, setGroupDialogOpen] = useState(false)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [selectedGroup, setSelectedGroup] = useState<string>("")

  const fetchData = async () => {
    setLoading(true)
    try {
      const [livestockRes, groupsRes] = await Promise.all([
        equipmentInventoryApi.getLivestock({ page: 1, limit: 50, sortOrder: 'desc', species, status, location }),
        equipmentInventoryApi.listGroups()
      ])
      setItems(livestockRes?.data || livestockRes?.items || livestockRes || [])
      setGroups(groupsRes || [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Livestock Management</CardTitle>
          <div className="flex gap-2">
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button>Add Livestock</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>New Livestock</DialogTitle>
                </DialogHeader>
                <CreateLivestockForm onCreated={(created) => {
                  setDialogOpen(false)
                  setItems((prev) => [created, ...prev])
                }} />
              </DialogContent>
            </Dialog>
            <BulkAddLivestock onCreated={(created) => setItems(prev => [...created, ...prev])} />
            <Dialog open={groupDialogOpen} onOpenChange={setGroupDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline">Manage Groups</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Group Management</DialogTitle>
                </DialogHeader>
                <GroupManagement groups={groups} onUpdate={fetchData} />
              </DialogContent>
            </Dialog>
            <CullSelected selectedIds={selectedIds} onCulled={(ids) => {
              setItems(prev => prev.map(i => ids.includes(i.id) ? { ...i, status: 'culled' as any } : i))
              setSelectedIds([])
            }} />
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2 mb-4">
            <Select value={species} onValueChange={setSpecies}>
              <SelectTrigger className="w-40"><SelectValue placeholder="Species" /></SelectTrigger>
              <SelectContent>
                {['cattle','sheep','goat','buffalo','camel','pig','other'].map(s => (
                  <SelectItem key={s} value={s}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="w-40"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                {['active','sold','deceased','culled','transferred'].map(s => (
                  <SelectItem key={s} value={s}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input placeholder="Location" value={location} onChange={e => setLocation(e.target.value)} className="w-60" />
            <Select value={selectedGroup} onValueChange={setSelectedGroup}>
              <SelectTrigger className="w-40"><SelectValue placeholder="Group" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">All Groups</SelectItem>
                {groups.map(g => (
                  <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={fetchData} disabled={loading}>Filter</Button>
          </div>

          {selectedIds.length > 0 && (
            <div className="mb-4 p-3 bg-muted rounded-md">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">{selectedIds.length} selected</span>
                <div className="flex gap-2">
                  <Select onValueChange={async (groupId) => {
                    if (groupId && selectedIds.length) {
                      await equipmentInventoryApi.updateGroupMembers(groupId, { addIds: selectedIds })
                      setSelectedIds([])
                      fetchData()
                    }
                  }}>
                    <SelectTrigger className="w-48"><SelectValue placeholder="Add to group" /></SelectTrigger>
                    <SelectContent>
                      {groups.map(g => (
                        <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button variant="outline" onClick={() => setSelectedIds([])}>Clear</Button>
                </div>
              </div>
            </div>
          )}

          <div className="rounded-md border">
            <Table>
              <Thead>
                <Tr>
                  <Th> </Th>
                  <Th>Tag</Th>
                  <Th>Name</Th>
                  <Th>Species</Th>
                  <Th>Sex</Th>
                  <Th>Status</Th>
                  <Th>Location</Th>
                  <Th>Groups</Th>
                  <Th> </Th>
                </Tr>
              </Thead>
              <Tbody>
                {items.map(item => (
                  <Tr key={item.id}>
                    <Td>
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(item.id)}
                        onChange={(e) => {
                          setSelectedIds(prev => e.target.checked ? [...prev, item.id] : prev.filter(id => id !== item.id))
                        }}
                      />
                    </Td>
                    <Td>{item.tagId}</Td>
                    <Td>{item.name}</Td>
                    <Td>{item.species}</Td>
                    <Td>{item.sex}</Td>
                    <Td>{item.status}</Td>
                    <Td>{item.location}</Td>
                    <Td>
                      <div className="text-xs text-muted-foreground">
                        {item.groups && item.groups.length > 0 
                          ? item.groups.map((g: any) => g.name).join(', ')
                          : '-'
                        }
                      </div>
                    </Td>
                    <Td>
                      <div className="text-right">
                        <a className="text-primary underline" href={`/livestock/${item.id}`}>Details</a>
                        <Button variant="ghost" className="ml-2" onClick={async () => {
                          try {
                            await equipmentInventoryApi.cullOne(item.id, { reason: 'Culled from list' })
                            setItems(prev => prev.map(i => i.id === item.id ? { ...i, status: 'culled' as any } : i))
                          } catch (error) {
                            console.error('Failed to cull livestock:', error)
                            alert('Failed to cull livestock. Please try again.')
                          }
                        }}>Cull</Button>
                      </div>
                    </Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function CreateLivestockForm({ onCreated }: { onCreated: (created: Livestock) => void }) {
  const [form, setForm] = useState<{ tagId: string; name?: string; species?: string; breed?: string; sex?: 'male'|'female'; birthDate?: string; purchaseDate?: string; location?: string; notes?: string }>({ tagId: '' })
  const [submitting, setSubmitting] = useState(false)

  const submit = async () => {
    setSubmitting(true)
    try {
      if (!form.species || !form.sex) return
      const created = await equipmentInventoryApi.createLivestock({
        tagId: form.tagId,
        name: form.name,
        species: form.species,
        breed: form.breed,
        sex: form.sex,
        birthDate: form.birthDate,
        purchaseDate: form.purchaseDate,
        location: form.location,
        notes: form.notes,
      })
      onCreated(created)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Tag ID</Label>
          <Input value={form.tagId} onChange={e => setForm({ ...form, tagId: e.target.value })} />
        </div>
        <div>
          <Label>Name</Label>
          <Input value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
        </div>
        <div>
          <Label>Species</Label>
          <Select value={form.species} onValueChange={(v) => setForm({ ...form, species: v })}>
            <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
            <SelectContent>
              {['cattle','sheep','goat','buffalo','camel','pig','other'].map(s => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Sex</Label>
          <Select value={form.sex} onValueChange={(v) => setForm({ ...form, sex: v as any })}>
            <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
            <SelectContent>
              {['male','female'].map(s => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Breed</Label>
          <Input value={form.breed || ''} onChange={e => setForm({ ...form, breed: e.target.value })} />
        </div>
        <div>
          <Label>Location</Label>
          <Input value={form.location || ''} onChange={e => setForm({ ...form, location: e.target.value })} />
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="outline">Cancel</Button>
        <Button onClick={submit} disabled={submitting || !form.tagId || !form.species || !form.sex}>Create</Button>
      </div>
    </div>
  )
}

function BulkAddLivestock({ onCreated }: { onCreated: (created: Livestock[]) => void }) {
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<{ tagPrefix: string; startNumber: number; zeroPad: number; count: number; species?: string; sex?: 'male'|'female'; ageCategory?: string; location?: string }>({ tagPrefix: '', startNumber: 1, zeroPad: 3, count: 10 })
  const [submitting, setSubmitting] = useState(false)

  const submit = async () => {
    setSubmitting(true)
    try {
      if (!form.species || !form.sex) return
      const payload = {
        count: form.count,
        tagPrefix: form.tagPrefix,
        startNumber: form.startNumber,
        zeroPad: form.zeroPad,
        defaults: {
          species: form.species,
          sex: form.sex,
          ageCategory: form.ageCategory,
          location: form.location,
        },
      }
      const created = await equipmentInventoryApi.bulkCreateLivestock(payload as any)
      onCreated(created)
      setOpen(false)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">Bulk Add</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Bulk Add Livestock</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Tag Prefix</Label>
              <Input value={form.tagPrefix} onChange={e => setForm({ ...form, tagPrefix: e.target.value })} />
            </div>
            <div>
              <Label>Start Number</Label>
              <Input type="number" value={form.startNumber} onChange={e => setForm({ ...form, startNumber: Number(e.target.value) })} />
            </div>
            <div>
              <Label>Zero Pad</Label>
              <Input type="number" value={form.zeroPad} onChange={e => setForm({ ...form, zeroPad: Number(e.target.value) })} />
            </div>
            <div>
              <Label>Count</Label>
              <Input type="number" value={form.count} onChange={e => setForm({ ...form, count: Number(e.target.value) })} />
            </div>
            <div>
              <Label>Species</Label>
              <Select value={form.species} onValueChange={(v) => setForm({ ...form, species: v })}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  {['cattle','sheep','goat','buffalo','camel','pig','other'].map(s => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Sex</Label>
              <Select value={form.sex} onValueChange={(v) => setForm({ ...form, sex: v as any })}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  {['male','female'].map(s => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Age Category</Label>
              <Select value={form.ageCategory} onValueChange={(v) => setForm({ ...form, ageCategory: v })}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  {['kid','lamb','calf','juvenile','adult','senior','other'].map(s => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Location</Label>
              <Input value={form.location || ''} onChange={e => setForm({ ...form, location: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={submit} disabled={submitting || !form.tagPrefix || !form.species || !form.sex || !form.count}>Create</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function CullSelected({ selectedIds, onCulled }: { selectedIds: string[]; onCulled: (ids: string[]) => void }) {
  const [submitting, setSubmitting] = useState(false)
  const cull = async () => {
    if (selectedIds.length === 0) return
    setSubmitting(true)
    try {
      await equipmentInventoryApi.cullMany({ ids: selectedIds, reason: 'Bulk cull' })
      onCulled(selectedIds)
    } catch (error) {
      console.error('Failed to cull livestock:', error)
      alert('Failed to cull livestock. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }
  return (
    <Button variant="destructive" onClick={cull} disabled={submitting || selectedIds.length === 0}>
      {submitting ? 'Culling...' : 'Cull Selected'}
    </Button>
  )
}

function GroupManagement({ groups, onUpdate }: { groups: any[]; onUpdate: () => void }) {
  const [form, setForm] = useState<{ name: string; description?: string }>({ name: '' })
  const [selectedGroup, setSelectedGroup] = useState<any | null>(null)
  const [milkForm, setMilkForm] = useState<{ date: string; totalLiters: number; notes?: string }>({ 
    date: new Date().toISOString().slice(0,10), 
    totalLiters: 0 
  })
  const [groupMilk, setGroupMilk] = useState<any[]>([])

  const loadGroupMilk = async () => {
    if (selectedGroup) {
      const milk = await equipmentInventoryApi.listGroupMilk(selectedGroup.id, { page: 1, limit: 50 })
      setGroupMilk(milk?.data || milk?.items || milk || [])
    }
  }

  useEffect(() => { loadGroupMilk() }, [selectedGroup?.id])

  return (
    <div className="space-y-4">
      {/* Create Group */}
      <div className="flex gap-2">
        <Input placeholder="Group Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
        <Input placeholder="Description" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
        <Button onClick={async () => { 
          await equipmentInventoryApi.createGroup(form); 
          setForm({ name: '' }); 
          onUpdate(); 
        }}>Create</Button>
      </div>

      {/* Groups List */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <h4 className="font-medium mb-2">Groups</h4>
          <div className="space-y-1">
            {groups.map(g => (
              <div key={g.id} className="flex items-center justify-between p-2 border rounded">
                <span 
                  className="cursor-pointer hover:text-primary" 
                  onClick={() => setSelectedGroup(g)}
                >
                  {g.name}
                </span>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={async () => { 
                    await equipmentInventoryApi.deleteGroup(g.id); 
                    if (selectedGroup?.id === g.id) setSelectedGroup(null); 
                    onUpdate(); 
                  }}
                >
                  Delete
                </Button>
              </div>
            ))}
          </div>
        </div>

        {/* Group Details */}
        <div>
          {selectedGroup && (
            <div className="space-y-3">
              <h4 className="font-medium">Group: {selectedGroup.name}</h4>
              
              {/* Record Group Milk */}
              <div className="space-y-2">
                <Label>Record Group Milk Production</Label>
                <div className="grid grid-cols-3 gap-2">
                  <Input 
                    type="date" 
                    value={milkForm.date} 
                    onChange={e => setMilkForm({ ...milkForm, date: e.target.value })} 
                  />
                  <Input 
                    type="number" 
                    placeholder="Liters"
                    value={milkForm.totalLiters} 
                    onChange={e => setMilkForm({ ...milkForm, totalLiters: Number(e.target.value) })} 
                  />
                  <Input 
                    placeholder="Notes" 
                    value={milkForm.notes || ''} 
                    onChange={e => setMilkForm({ ...milkForm, notes: e.target.value })} 
                  />
                </div>
                <Button 
                  onClick={async () => { 
                    await equipmentInventoryApi.recordGroupMilk(selectedGroup.id, milkForm); 
                    loadGroupMilk(); 
                  }}
                  className="w-full"
                >
                  Record Milk
                </Button>
              </div>

              {/* Milk History */}
              <div>
                <Label>Recent Milk Production</Label>
                <div className="mt-2 max-h-32 overflow-y-auto">
                  {groupMilk.length > 0 ? (
                    <ul className="space-y-1 text-sm">
                      {groupMilk.map((m: any) => (
                        <li key={m.id} className="flex justify-between">
                          <span>{new Date(m.date).toLocaleDateString()}</span>
                          <span>{m.totalLiters} L</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="text-sm text-muted-foreground">No milk records yet</div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
