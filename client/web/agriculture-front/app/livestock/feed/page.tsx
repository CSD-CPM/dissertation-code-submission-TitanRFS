import { ProtectedRoute } from "@/components/auth/protected-route"
import { MainLayout } from "@/components/main-layout"
import { FeedManagement } from "@/components/livestock/feed-management"

export default function FeedManagementPage() {
  return (
    <ProtectedRoute>
      <MainLayout>
        <FeedManagement />
      </MainLayout>
    </ProtectedRoute>
  )
}
