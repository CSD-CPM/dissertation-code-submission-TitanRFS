import { ProtectedRoute } from "@/components/auth/protected-route"
import { MainLayout } from "@/components/main-layout"
import { FinancialOverview } from "@/components/financial/financial-overview"

export default function FinancialPage() {
  return (
    <ProtectedRoute>
      <MainLayout>
        <FinancialOverview />
      </MainLayout>
    </ProtectedRoute>
  )
}
