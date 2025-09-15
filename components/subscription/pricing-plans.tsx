"use client"

import React from "react"
import { useSession } from "next-auth/react"
import { useMutation } from "@tanstack/react-query"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Check } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

const plans = [
  {
    name: "Free",
    price: "$0",
    period: "forever",
    tier: "FREE",
    features: [
      "Basic social feed",
      "Post golf rounds",
      "Follow other golfers",
      "Basic search",
    ],
    cta: "Current Plan",
    popular: false,
  },
  {
    name: "Plus",
    price: "$9.99",
    period: "month",
    tier: "PLUS",
    features: [
      "Everything in Free",
      "Enhanced feed algorithms",
      "Longer video uploads (up to 60s)",
      "Advanced search filters",
      "Priority customer support",
    ],
    cta: "Upgrade to Plus",
    popular: true,
  },
  {
    name: "Pro",
    price: "$19.99",
    period: "month",
    tier: "PRO",
    features: [
      "Everything in Plus",
      "AI Caddy during rounds",
      "Advanced analytics & insights",
      "Ad-free experience",
      "Caddy marketplace priority",
      "Custom course recommendations",
    ],
    cta: "Upgrade to Pro",
    popular: false,
  },
]

export function PricingPlans() {
  const { data: session } = useSession()
  const { toast } = useToast()

  const createCheckoutMutation = useMutation({
    mutationFn: async (tier: string) => {
      const response = await fetch("/api/stripe/create-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tier }),
      })
      if (!response.ok) throw new Error("Failed to create checkout")
      return response.json()
    },
    onSuccess: (data) => {
      if (data.url) {
        window.location.href = data.url
      }
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to start checkout process",
        variant: "destructive",
      })
    },
  })

  const handleUpgrade = (tier: string) => {
    if (!session) {
      toast({
        title: "Sign in required",
        description: "Please sign in to upgrade your subscription",
        variant: "destructive",
      })
      return
    }

    createCheckoutMutation.mutate(tier)
  }

  return (
    <div className="grid md:grid-cols-3 gap-8 mt-12">
      {plans.map((plan) => (
        <Card
          key={plan.name}
          className={`relative ${
            plan.popular ? "border-primary shadow-lg scale-105" : ""
          }`}
        >
          {plan.popular && (
            <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
              <span className="bg-primary text-primary-foreground px-3 py-1 rounded-full text-sm font-semibold">
                Most Popular
              </span>
            </div>
          )}
          
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">{plan.name}</CardTitle>
            <div className="mt-4">
              <span className="text-3xl font-bold">{plan.price}</span>
              <span className="text-muted-foreground">/{plan.period}</span>
            </div>
          </CardHeader>
          
          <CardContent>
            <ul className="space-y-3 mb-6">
              {plan.features.map((feature) => (
                <li key={feature} className="flex items-center">
                  <Check className="h-4 w-4 text-green-500 mr-3" />
                  <span className="text-sm">{feature}</span>
                </li>
              ))}
            </ul>
            
            <Button
              className="w-full"
              variant={plan.popular ? "default" : "outline"}
              onClick={() => handleUpgrade(plan.tier)}
              disabled={createCheckoutMutation.isPending || plan.tier === "FREE"}
            >
              {createCheckoutMutation.isPending ? "Loading..." : plan.cta}
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}