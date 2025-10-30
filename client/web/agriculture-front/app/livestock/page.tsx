import { ProtectedRoute } from "@/components/auth/protected-route"
import { MainLayout } from "@/components/main-layout"
import { LivestockOverview } from "@/components/livestock/livestock-overview"

export default function LivestockPage() {
  return (
    <ProtectedRoute>
      <MainLayout>
        <LivestockOverview />
      </MainLayout>
    </ProtectedRoute>
  )
}
