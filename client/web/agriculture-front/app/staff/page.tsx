import { ProtectedRoute } from "@/components/auth/protected-route"
import { MainLayout } from "@/components/main-layout"
import { StaffOverview } from "@/components/staff/staff-overview"

export default function StaffPage() {
  return (
    <ProtectedRoute>
      <MainLayout>
        <StaffOverview />
      </MainLayout>
    </ProtectedRoute>
  )
}
