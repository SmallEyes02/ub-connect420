import { redirect } from 'next/navigation'

export default function RootPage() {
  // Check if splash was shown before
  redirect('/splash')
}
