"use client"

import { useEffect, useState } from "react"
import { equipmentInventoryApi } from "@/lib/api/equipment-inventory"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, Tbody, Td, Th, Thead, Tr } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"

export function FeedManagement() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Feed Management</h1>
      </div>
      
      <Tabs defaultValue="rations">
        <TabsList>
          <TabsTrigger value="rations">Feed Rations</TabsTrigger>
          <TabsTrigger value="schedules">Feeding Schedules</TabsTrigger>
        </TabsList>
        <TabsContent value="rations">
          <RationsTab />
        </TabsContent>
        <TabsContent value="schedules">
          <SchedulesTab />
        </TabsContent>
      </Tabs>
    </div>
  )
}

function RationsTab() {
  const [rations, setRations] = useState<any[]>([])
  const [dialogOpen, setDialogOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  const fetchRations = async () => {
    setLoading(true)
    try {
      const data = await equipmentInventoryApi.listRations()
      setRations(data || [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRations()
  }, [])

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Feed Rations</CardTitle>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>Create Ration</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New Feed Ration</DialogTitle>
            </DialogHeader>
            <CreateRationForm onCreated={(created) => {
              setDialogOpen(false)
              setRations((prev) => [created, ...prev])
            }} />
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <Thead>
              <Tr>
                <Th>Name</Th>
                <Th>Description</Th>
                <Th>Dry Matter %</Th>
                <Th>Target kg/head/day</Th>
                <Th>Actions</Th>
              </Tr>
            </Thead>
            <Tbody>
              {rations.map(ration => (
                <Tr key={ration.id}>
                  <Td>{ration.name}</Td>
                  <Td>{ration.description}</Td>
                  <Td>{ration.dryMatterPercent}%</Td>
                  <Td>{ration.targetKgPerHeadPerDay} kg</Td>
                  <Td>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm">Edit</Button>
                      <Button 
                        variant="destructive" 
                        size="sm"
                        onClick={async () => {
                          await equipmentInventoryApi.deleteRation(ration.id)
                          setRations(prev => prev.filter(r => r.id !== ration.id))
                        }}
                      >
                        Delete
                      </Button>
                    </div>
                  </Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        </div>
        {loading && <div className="text-center py-4">Loading...</div>}
        {!loading && rations.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            No feed rations created yet. Create your first ration to get started.
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function CreateRationForm({ onCreated }: { onCreated: (created: any) => void }) {
  const [form, setForm] = useState({
    name: '',
    description: '',
    dryMatterPercent: 85,
    targetKgPerHeadPerDay: 5,
    ingredients: [{ name: '', percentage: 0 }]
  })
  const [submitting, setSubmitting] = useState(false)

  const addIngredient = () => {
    setForm(prev => ({
      ...prev,
      ingredients: [...prev.ingredients, { name: '', percentage: 0 }]
    }))
  }

  const updateIngredient = (index: number, field: string, value: any) => {
    setForm(prev => ({
      ...prev,
      ingredients: prev.ingredients.map((ing, i) => 
        i === index ? { ...ing, [field]: value } : ing
      )
    }))
  }

  const removeIngredient = (index: number) => {
    setForm(prev => ({
      ...prev,
      ingredients: prev.ingredients.filter((_, i) => i !== index)
    }))
  }

  const submit = async () => {
    setSubmitting(true)
    try {
      const created = await equipmentInventoryApi.createRation(form)
      onCreated(created)
      setForm({
        name: '',
        description: '',
        dryMatterPercent: 85,
        targetKgPerHeadPerDay: 5,
        ingredients: [{ name: '', percentage: 0 }]
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Name</Label>
          <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
        </div>
        <div>
          <Label>Description</Label>
          <Input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
        </div>
      </div>
      
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Dry Matter %</Label>
          <Input 
            type="number" 
            value={form.dryMatterPercent} 
            onChange={e => setForm({ ...form, dryMatterPercent: Number(e.target.value) })} 
          />
        </div>
        <div>
          <Label>Target kg/head/day</Label>
          <Input 
            type="number" 
            step="0.1"
            value={form.targetKgPerHeadPerDay} 
            onChange={e => setForm({ ...form, targetKgPerHeadPerDay: Number(e.target.value) })} 
          />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <Label>Ingredients</Label>
          <Button variant="outline" size="sm" onClick={addIngredient}>Add Ingredient</Button>
        </div>
        <div className="space-y-2">
          {form.ingredients.map((ingredient, index) => (
            <div key={index} className="flex gap-2">
              <Input 
                placeholder="Ingredient name"
                value={ingredient.name}
                onChange={e => updateIngredient(index, 'name', e.target.value)}
                className="flex-1"
              />
              <Input 
                type="number"
                placeholder="%"
                value={ingredient.percentage}
                onChange={e => updateIngredient(index, 'percentage', Number(e.target.value))}
                className="w-20"
              />
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => removeIngredient(index)}
                disabled={form.ingredients.length === 1}
              >
                Remove
              </Button>
            </div>
          ))}
        </div>
      </div>

      <Button onClick={submit} disabled={submitting || !form.name}>
        {submitting ? 'Creating...' : 'Create Ration'}
      </Button>
    </div>
  )
}

function SchedulesTab() {
  const [schedules, setSchedules] = useState<any[]>([])
  const [rations, setRations] = useState<any[]>([])
  const [dialogOpen, setDialogOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  const fetchData = async () => {
    setLoading(true)
    try {
      const [schedulesData, rationsData] = await Promise.all([
        equipmentInventoryApi.listFeedingSchedules(),
        equipmentInventoryApi.listRations()
      ])
      setSchedules(schedulesData || [])
      setRations(rationsData || [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Feeding Schedules</CardTitle>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>Create Schedule</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New Feeding Schedule</DialogTitle>
            </DialogHeader>
            <CreateScheduleForm 
              rations={rations}
              onCreated={(created) => {
                setDialogOpen(false)
                setSchedules((prev) => [created, ...prev])
              }} 
            />
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <Thead>
              <Tr>
                <Th>Name</Th>
                <Th>Group</Th>
                <Th>Feed Times</Th>
                <Th>Ration</Th>
                <Th>Amount per Feeding</Th>
                <Th>Actions</Th>
              </Tr>
            </Thead>
            <Tbody>
              {schedules.map(schedule => (
                <Tr key={schedule.id}>
                  <Td>
                    <div>
                      <div className="font-medium">{schedule.name}</div>
                      {schedule.description && (
                        <div className="text-xs text-muted-foreground">{schedule.description}</div>
                      )}
                    </div>
                  </Td>
                  <Td>{schedule.group?.name || 'All animals'}</Td>
                  <Td>{schedule.feedTimes?.join(', ')}</Td>
                  <Td>{schedule.ration?.name || 'N/A'}</Td>
                  <Td>{schedule.targetKgPerFeeding} kg</Td>
                  <Td>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm">Edit</Button>
                      <Button 
                        variant="destructive" 
                        size="sm"
                        onClick={async () => {
                          await equipmentInventoryApi.deleteFeedingSchedule(schedule.id)
                          setSchedules(prev => prev.filter(s => s.id !== schedule.id))
                        }}
                      >
                        Delete
                      </Button>
                    </div>
                  </Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        </div>
        {loading && <div className="text-center py-4">Loading...</div>}
        {!loading && schedules.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            No feeding schedules created yet. Create your first schedule to get started.
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function CreateScheduleForm({ rations, onCreated }: { rations: any[]; onCreated: (created: any) => void }) {
  const [form, setForm] = useState({
    name: '',
    description: '',
    feedTimes: ['08:00'],
    rationId: '',
    targetKgPerFeeding: 2,
    daysOfWeek: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
    groupId: ''
  })
  const [groups, setGroups] = useState<any[]>([])
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const fetchGroups = async () => {
      try {
        const groupsData = await equipmentInventoryApi.listGroups()
        setGroups(groupsData || [])
      } catch (error) {
        console.error('Failed to fetch groups:', error)
      }
    }
    fetchGroups()
  }, [])

  const addFeedTime = () => {
    setForm(prev => ({
      ...prev,
      feedTimes: [...prev.feedTimes, '12:00']
    }))
  }

  const updateFeedTime = (index: number, value: string) => {
    setForm(prev => ({
      ...prev,
      feedTimes: prev.feedTimes.map((time, i) => i === index ? value : time)
    }))
  }

  const removeFeedTime = (index: number) => {
    setForm(prev => ({
      ...prev,
      feedTimes: prev.feedTimes.filter((_, i) => i !== index)
    }))
  }

  const toggleDay = (day: string) => {
    setForm(prev => ({
      ...prev,
      daysOfWeek: prev.daysOfWeek.includes(day) 
        ? prev.daysOfWeek.filter(d => d !== day)
        : [...prev.daysOfWeek, day]
    }))
  }

  const submit = async () => {
    setSubmitting(true)
    try {
      const created = await equipmentInventoryApi.createFeedingSchedule(form)
      onCreated(created)
      setForm({
        name: '',
        description: '',
        feedTimes: ['08:00'],
        rationId: '',
        targetKgPerFeeding: 2,
        daysOfWeek: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
        groupId: ''
      })
    } finally {
      setSubmitting(false)
    }
  }

  const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Name</Label>
          <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
        </div>
        <div>
          <Label>Description</Label>
          <Input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div>
          <Label>Animal Group</Label>
          <select 
            value={form.groupId} 
            onChange={e => setForm({ ...form, groupId: e.target.value })}
            className="w-full p-2 border rounded"
          >
            <option value="">Select group (optional)</option>
            {groups.map(group => (
              <option key={group.id} value={group.id}>{group.name}</option>
            ))}
          </select>
        </div>
        <div>
          <Label>Ration</Label>
          <select 
            value={form.rationId} 
            onChange={e => setForm({ ...form, rationId: e.target.value })}
            className="w-full p-2 border rounded"
          >
            <option value="">Select ration</option>
            {rations.map(ration => (
              <option key={ration.id} value={ration.id}>{ration.name}</option>
            ))}
          </select>
        </div>
        <div>
          <Label>Amount per Feeding (kg)</Label>
          <Input 
            type="number" 
            step="0.1"
            value={form.targetKgPerFeeding} 
            onChange={e => setForm({ ...form, targetKgPerFeeding: Number(e.target.value) })} 
          />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <Label>Feed Times</Label>
          <Button variant="outline" size="sm" onClick={addFeedTime}>Add Time</Button>
        </div>
        <div className="space-y-2">
          {form.feedTimes.map((time, index) => (
            <div key={index} className="flex gap-2">
              <Input 
                type="time"
                value={time}
                onChange={e => updateFeedTime(index, e.target.value)}
                className="flex-1"
              />
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => removeFeedTime(index)}
                disabled={form.feedTimes.length === 1}
              >
                Remove
              </Button>
            </div>
          ))}
        </div>
      </div>

      <div>
        <Label>Days of Week</Label>
        <div className="flex gap-2 mt-2">
          {days.map(day => (
            <Button
              key={day}
              variant={form.daysOfWeek.includes(day) ? "default" : "outline"}
              size="sm"
              onClick={() => toggleDay(day)}
            >
              {day.slice(0, 3)}
            </Button>
          ))}
        </div>
      </div>

      <Button onClick={submit} disabled={submitting || !form.name}>
        {submitting ? 'Creating...' : 'Create Schedule'}
      </Button>
    </div>
  )
}
