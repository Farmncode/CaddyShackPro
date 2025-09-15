import React from "react"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"
import { PricingPlans } from "@/components/subscription/pricing-plans"
import { CurrentSubscription } from "@/components/subscription/current-subscription"

export default async function SubscriptionPage() {
  const session = await getServerSession(authOptions)
  
  if (!session) {
    redirect("/auth/signin")
  }

  return (
    <div className="container mx-auto py-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-center mb-8">
          Upgrade Your Golf Game
        </h1>
        
        <CurrentSubscription />
        
        <PricingPlans />
      </div>
    </div>
  )
}