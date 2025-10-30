import { ProtectedRoute } from "@/components/auth/protected-route"
import { MainLayout } from "@/components/main-layout"
import { CreateFieldForm } from "@/components/fields/create-field-form"

export default function NewFieldPage() {
  return (
    <ProtectedRoute>
      <MainLayout>
        <CreateFieldForm />
      </MainLayout>
    </ProtectedRoute>
  )
}
