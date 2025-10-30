import { ProtectedRoute } from "@/components/auth/protected-route"
import { MainLayout } from "@/components/main-layout"
import { EquipmentOverview } from "@/components/equipment/equipment-overview"

export default function EquipmentPage() {
  return (
    <ProtectedRoute>
      <MainLayout>
        <EquipmentOverview />
      </MainLayout>
    </ProtectedRoute>
  )
}
