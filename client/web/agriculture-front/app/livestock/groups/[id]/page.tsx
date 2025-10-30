"use client"

import { useEffect, useState } from "react"
import { ProtectedRoute } from "@/components/auth/protected-route"
import { MainLayout } from "@/components/main-layout"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { equipmentInventoryApi } from "@/lib/api/equipment-inventory"

export default function GroupDetailsPage({ params }: { params: { id: string } }) {
  const id = params.id
  const [group, setGroup] = useState<any | null>(null)
  const [members, setMembers] = useState<any[]>([])
  const [milk, setMilk] = useState<any[]>([])
  const [addIds, setAddIds] = useState<string>("")
  const [removeIds, setRemoveIds] = useState<string>("")
  const [milkForm, setMilkForm] = useState<{ date: string; totalLiters: number; notes?: string }>({ date: new Date().toISOString().slice(0,10), totalLiters: 0 })

  const load = async () => {
    const gs = await equipmentInventoryApi.listGroups()
    setGroup(gs.find((g: any) => g.id === id) || null)
    // For simplicity, reusing APIs: list members via custom endpoint would be better; we only manage by IDs here
    const milkRes = await equipmentInventoryApi.listGroupMilk(id, { page: 1, limit: 50 })
    setMilk(milkRes?.data || milkRes?.items || milkRes || [])
  }

  useEffect(() => { load() }, [id])

  if (!group) return null

  return (
    <ProtectedRoute>
      <MainLayout>
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Group: {group.name}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Add Members (IDs comma-separated)</Label>
                    <Input value={addIds} onChange={e => setAddIds(e.target.value)} placeholder="uuid1, uuid2" />
                  </div>
                  <div>
                    <Label>Remove Members (IDs comma-separated)</Label>
                    <Input value={removeIds} onChange={e => setRemoveIds(e.target.value)} placeholder="uuid3, uuid4" />
                  </div>
                </div>
                <Button onClick={async () => {
                  const add = addIds.split(',').map(s => s.trim()).filter(Boolean)
                  const remove = removeIds.split(',').map(s => s.trim()).filter(Boolean)
                  await equipmentInventoryApi.updateGroupMembers(id, { addIds: add, removeIds: remove })
                  setAddIds(""); setRemoveIds("")
                }}>Apply Members Update</Button>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <Label>Date</Label>
                    <Input type="date" value={milkForm.date} onChange={e => setMilkForm({ ...milkForm, date: e.target.value })} />
                  </div>
                  <div>
                    <Label>Total Liters</Label>
                    <Input type="number" value={milkForm.totalLiters} onChange={e => setMilkForm({ ...milkForm, totalLiters: Number(e.target.value) })} />
                  </div>
                  <div>
                    <Label>Notes</Label>
                    <Input value={milkForm.notes || ''} onChange={e => setMilkForm({ ...milkForm, notes: e.target.value })} />
                  </div>
                </div>
                <Button onClick={async () => { await equipmentInventoryApi.recordGroupMilk(id, milkForm); load() }}>Record Group Milk</Button>

                <ul className="list-disc pl-5 text-sm">
                  {milk.map((m: any) => (
                    <li key={m.id}>{new Date(m.date).toLocaleDateString()} - {m.totalLiters} L</li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      </MainLayout>
    </ProtectedRoute>
  )
}
