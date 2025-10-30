import { ProtectedRoute } from "@/components/auth/protected-route"
import { MainLayout } from "@/components/main-layout"
import { FieldsOverview } from "@/components/fields/fields-overview"

export default function FieldsPage() {
  return (
    <ProtectedRoute>
      <MainLayout>
        <FieldsOverview />
      </MainLayout>
    </ProtectedRoute>
  )
}
