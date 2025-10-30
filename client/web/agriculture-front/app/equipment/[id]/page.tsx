import { ProtectedRoute } from "@/components/auth/protected-route"
import { MainLayout } from "@/components/main-layout"
import { EquipmentDetails } from "@/components/equipment/equipment-details"

interface EquipmentPageProps {
  params: {
    id: string
  }
}

export default function EquipmentPage({ params }: EquipmentPageProps) {
  return (
    <ProtectedRoute>
      <MainLayout>
        <EquipmentDetails equipmentId={params.id} />
      </MainLayout>
    </ProtectedRoute>
  )
}
