"use client"

import { useEffect, useState } from "react"
import { equipmentInventoryApi } from "@/lib/api/equipment-inventory"
import { type Livestock, type MilkProduction, type FeedingEvent } from "@/lib/api/schemas"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function LivestockDetails({ id }: { id: string }) {
  const [item, setItem] = useState<Livestock | null>(null)
  const [milk, setMilk] = useState<MilkProduction[]>([])
  const [feeding, setFeeding] = useState<FeedingEvent[]>([])
  const [rations, setRations] = useState<any[]>([])

  const load = async () => {
    const data = await equipmentInventoryApi.getLivestockItem(id)
    setItem(data)
    const [milkRes, feedRes, rationsRes] = await Promise.all([
      equipmentInventoryApi.listMilk(id, { page: 1, limit: 50 }),
      equipmentInventoryApi.listFeeding(id, { page: 1, limit: 50 }),
      equipmentInventoryApi.listRations()
    ])
    setMilk(milkRes?.data || milkRes?.items || milkRes || [])
    setFeeding(feedRes?.data || feedRes?.items || feedRes || [])
    setRations(rationsRes || [])
  }

  useEffect(() => { load() }, [id])

  if (!item) return null

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>{item.tagId} {item.name ? `- ${item.name}` : ''}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div><strong>Species:</strong> {item.species}</div>
            <div><strong>Sex:</strong> {item.sex}</div>
            <div><strong>Status:</strong> {item.status}</div>
            <div><strong>Location:</strong> {item.location}</div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="milk">
        <TabsList>
          <TabsTrigger value="milk">Milk</TabsTrigger>
          <TabsTrigger value="feeding">Feeding</TabsTrigger>
        </TabsList>
        <TabsContent value="milk">
          <MilkTab id={id} milk={milk} onChange={load} />
        </TabsContent>
        <TabsContent value="feeding">
          <FeedingTab id={id} feeding={feeding} rations={rations} onChange={load} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

function MilkTab({ id, milk, onChange }: { id: string; milk: MilkProduction[]; onChange: () => void }) {
  const [form, setForm] = useState<{ date: string; quantityLiters: number; session?: 'morning'|'noon'|'evening'|'other'; notes?: string }>({ date: new Date().toISOString().slice(0,10), quantityLiters: 5 })
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-4 gap-3">
        <div>
          <Label>Date</Label>
          <Input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
        </div>
        <div>
          <Label>Quantity (L)</Label>
          <Input type="number" value={form.quantityLiters} onChange={e => setForm({ ...form, quantityLiters: Number(e.target.value) })} />
        </div>
        <div>
          <Label>Session</Label>
          <Input value={form.session || ''} onChange={e => setForm({ ...form, session: e.target.value as any })} placeholder="morning/noon/evening" />
        </div>
        <div>
          <Label>Notes</Label>
          <Input value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
        </div>
      </div>
      <Button onClick={async () => { await equipmentInventoryApi.addMilk(id, form as any); onChange() }}>Add</Button>
      <ul className="text-sm list-disc pl-5">
        {milk.map(m => (
          <li key={m.id}>{new Date(m.date).toLocaleDateString()} - {m.quantityLiters} L {m.session ? `(${m.session})` : ''}</li>
        ))}
      </ul>
    </div>
  )
}

function FeedingTab({ id, feeding, rations, onChange }: { id: string; feeding: FeedingEvent[]; rations: any[]; onChange: () => void }) {
  const [form, setForm] = useState<{ dateTime: string; quantityKg: number; rationId?: string; notes?: string }>({ 
    dateTime: new Date().toISOString(), 
    quantityKg: 2 
  })
  
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-4 gap-3">
        <div>
          <Label>Date/Time</Label>
          <Input type="datetime-local" value={form.dateTime.slice(0,16)} onChange={e => setForm({ ...form, dateTime: new Date(e.target.value).toISOString() })} />
        </div>
        <div>
          <Label>Ration</Label>
          <select 
            value={form.rationId || ''} 
            onChange={e => setForm({ ...form, rationId: e.target.value || undefined })}
            className="w-full p-2 border rounded"
          >
            <option value="">Select ration</option>
            {rations.map(ration => (
              <option key={ration.id} value={ration.id}>{ration.name}</option>
            ))}
          </select>
        </div>
        <div>
          <Label>Quantity (kg)</Label>
          <Input type="number" value={form.quantityKg} onChange={e => setForm({ ...form, quantityKg: Number(e.target.value) })} />
        </div>
        <div>
          <Label>Notes</Label>
          <Input value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
        </div>
      </div>
      <Button onClick={async () => { await equipmentInventoryApi.recordFeeding(id, form as any); onChange() }}>Record Feeding</Button>
      
      <div className="space-y-2">
        <h4 className="font-medium">Recent Feeding Events</h4>
        {feeding.length > 0 ? (
          <ul className="text-sm space-y-1">
            {feeding.map(f => {
              const ration = f.rationId ? rations.find(r => r.id === f.rationId) : null
              return (
                <li key={f.id} className="flex justify-between items-center p-2 border rounded">
                  <div>
                    <span className="font-medium">{new Date(f.dateTime).toLocaleString()}</span>
                    <span className="text-muted-foreground ml-2">- {f.quantityKg} kg</span>
                    {ration && <span className="text-primary ml-2">({ration.name})</span>}
                  </div>
                  {f.notes && <span className="text-xs text-muted-foreground">{f.notes}</span>}
                </li>
              )
            })}
          </ul>
        ) : (
          <div className="text-center py-4 text-muted-foreground">No feeding events recorded yet</div>
        )}
      </div>
    </div>
  )
}
