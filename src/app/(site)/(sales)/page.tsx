import { getCurrentUser, getCurrentUserToken } from '@/app/_actions/user'
import { AuthTokenProvider } from '@/components/auth-token-provider'
import {
  AwardsHomeBanner,
  getAwardsBanner,
} from '@/components/awards-v2/banner'
import { Sales } from '@/components/sales/sales'

export default async function Home() {
  const user = await getCurrentUser()
  const token = user ? await getCurrentUserToken() : undefined
  const awardsBanner = await getAwardsBanner(token)

  return (
    <div className="my-10 px-4 sm:container">
      {awardsBanner && (
        <AwardsHomeBanner data={awardsBanner} className="mb-8" />
      )}
      <AuthTokenProvider token={token}>
        <Sales user={user} />
      </AuthTokenProvider>
    </div>
  )
}
