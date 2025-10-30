import { ProtectedRoute } from "@/components/auth/protected-route"
import { MainLayout } from "@/components/main-layout"
import { FieldDetails } from "@/components/fields/field-details"

interface FieldPageProps {
  params: {
    id: string
  }
}

export default function FieldPage({ params }: FieldPageProps) {
  return (
    <ProtectedRoute>
      <MainLayout>
        <FieldDetails fieldId={params.id} />
      </MainLayout>
    </ProtectedRoute>
  )
}
