'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/client'

export default function SplashPage() {
  const router = useRouter()
  const supabase = createClient()
  const [step, setStep] = useState(1)
  const [checkingAuth, setCheckingAuth] = useState(true)

  useEffect(() => {
    checkAuthStatus()
  }, [])

  const checkAuthStatus = async () => {
    try {
      // Check if user is already logged in
      const { data: { session } } = await supabase.auth.getSession()
      
      if (session) {
        // User is logged in, go directly to home
        router.push('/home')
        return
      }

      // Check if splash was already shown
      const splashShown = localStorage.getItem('splashShown')
      if (splashShown) {
        router.push('/login')
      } else {
        setCheckingAuth(false)
      }
    } catch (error) {
      setCheckingAuth(false)
    }
  }

  const handleGetStarted = () => {
    setStep(2)
  }

  const handleContinue = () => {
    localStorage.setItem('splashShown', 'true')
    router.push('/login')
  }

  if (checkingAuth) {
    return <div className="min-h-screen bg-white flex items-center justify-center">Loading...</div>
  }

  if (step === 1) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-md space-y-8 text-center">
          <div className="bg-amazon-orange w-24 h-24 rounded-md mx-auto flex items-center justify-center shadow-md">
            <span className="text-5xl font-bold text-white">UB</span>
          </div>
          <h1 className="text-4xl font-bold text-text-primary">
            UB CampusConnect
          </h1>
          <p className="text-xl text-text-secondary">
            Buy. Sell. Connect on Campus.
          </p>
          <Button 
            onClick={handleGetStarted}
            size="lg"
            className="w-full bg-amazon-orange hover:bg-amazon-orange-hover text-text-primary text-lg h-14 rounded font-bold shadow-md"
          >
            Get Started
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold text-text-primary">
            Join the UB Hustle
          </h1>
          <p className="text-xl text-text-secondary">
            Sell textbooks, services, and more
          </p>
        </div>
        <div className="bg-white rounded border border-border-gray p-8 shadow-sm">
          <ul className="space-y-4 mb-8">
            <li className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-amazon-orange/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-amazon-orange text-sm font-bold">✓</span>
              </div>
              <span className="text-text-primary">List items in seconds</span>
            </li>
            <li className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-amazon-orange/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-amazon-orange text-sm font-bold">✓</span>
              </div>
              <span className="text-text-primary">Chat with buyers instantly</span>
            </li>
            <li className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-amazon-orange/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-amazon-orange text-sm font-bold">✓</span>
              </div>
              <span className="text-text-primary">Safe campus transactions</span>
            </li>
          </ul>
          <Button 
            onClick={handleContinue}
            size="lg"
            className="w-full bg-amazon-orange hover:bg-amazon-orange-hover text-text-primary text-lg h-14 rounded font-bold shadow-md"
          >
            Continue
          </Button>
        </div>
      </div>
    </div>
  )
}
