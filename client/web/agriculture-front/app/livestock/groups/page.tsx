"use client"

import { useEffect, useState } from "react"
import { ProtectedRoute } from "@/components/auth/protected-route"
import { MainLayout } from "@/components/main-layout"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { equipmentInventoryApi } from "@/lib/api/equipment-inventory"

export default function LivestockGroupsPage() {
  const [groups, setGroups] = useState<any[]>([])
  const [form, setForm] = useState<{ name: string; description?: string }>({ name: '' })

  const load = async () => {
    const data = await equipmentInventoryApi.listGroups()
    setGroups(data)
  }

  useEffect(() => { load() }, [])

  return (
    <ProtectedRoute>
      <MainLayout>
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Livestock Groups</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2 mb-4">
                <Input placeholder="Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                <Input placeholder="Description" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
                <Button onClick={async () => { await equipmentInventoryApi.createGroup(form); setForm({ name: '' }); load() }}>Create</Button>
              </div>
              <ul className="list-disc pl-5">
                {groups.map(g => (
                  <li key={g.id} className="flex items-center justify-between">
                    <span>{g.name}</span>
                    <div className="flex gap-2">
                      <a className="text-primary underline" href={`/livestock/groups/${g.id}`}>Manage</a>
                      <Button variant="ghost" onClick={async () => { await equipmentInventoryApi.deleteGroup(g.id); load() }}>Delete</Button>
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      </MainLayout>
    </ProtectedRoute>
  )
}
