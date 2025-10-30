import { ProtectedRoute } from "@/components/auth/protected-route"
import { MainLayout } from "@/components/main-layout"
import { AccountDetails } from "@/components/financial/account-details"

interface AccountPageProps {
  params: {
    id: string
  }
}

export default function AccountPage({ params }: AccountPageProps) {
  return (
    <ProtectedRoute>
      <MainLayout>
        <AccountDetails accountId={params.id} />
      </MainLayout>
    </ProtectedRoute>
  )
}
