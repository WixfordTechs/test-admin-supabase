'use client'

import AuthWrapper from '@/components/AuthWrapper'
import DashboardLayout from '@/app/dashboard/components/DashboardLayout'
import ZikirManagement from './components/ZikirManagement'
import { Toaster } from 'react-hot-toast'

export default function ZikirPage() {
  return (
    <AuthWrapper requireAdmin>
      {({ user, adminUser }) => (
        <DashboardLayout user={user} adminUser={adminUser}>
          <Toaster />
          <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Zikir</h1>
              <p className="text-gray-600 mt-2">
                Categories, dhikr and daily quotes shown in the app
              </p>
            </div>
            <ZikirManagement />
          </div>
        </DashboardLayout>
      )}
    </AuthWrapper>
  )
}
