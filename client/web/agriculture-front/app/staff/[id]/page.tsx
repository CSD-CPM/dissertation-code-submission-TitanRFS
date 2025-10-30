import { ProtectedRoute } from "@/components/auth/protected-route"
import { MainLayout } from "@/components/main-layout"
import { StaffProfile } from "@/components/staff/staff-profile"

interface StaffProfilePageProps {
  params: {
    id: string
  }
}

export default function StaffProfilePage({ params }: StaffProfilePageProps) {
  return (
    <ProtectedRoute>
      <MainLayout>
        <StaffProfile staffId={params.id} />
      </MainLayout>
    </ProtectedRoute>
  )
}
