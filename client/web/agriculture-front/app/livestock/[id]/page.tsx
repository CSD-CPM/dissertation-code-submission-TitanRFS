import { ProtectedRoute } from "@/components/auth/protected-route"
import { MainLayout } from "@/components/main-layout"
import { LivestockDetails } from "@/components/livestock/livestock-details"

export default function LivestockDetailsPage({ params }: { params: { id: string } }) {
  return (
    <ProtectedRoute>
      <MainLayout>
        <LivestockDetails id={params.id} />
      </MainLayout>
    </ProtectedRoute>
  )
}
