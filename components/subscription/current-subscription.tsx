"use client"

import React from "react"
import { useSession } from "next-auth/react"
import { useQuery } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

interface Subscription {
  tier: string
  status: string
  currentPeriodEnd?: string
}

export function CurrentSubscription() {
  const { data: session } = useSession()

  const { data: subscription } = useQuery<Subscription>({
    queryKey: ["/api/subscription"],
    queryFn: async () => {
      const response = await fetch("/api/subscription")
      if (!response.ok) throw new Error("Failed to fetch subscription")
      return response.json()
    },
    enabled: !!session,
  })

  if (!session) return null

  const tierColors = {
    FREE: "bg-gray-100 text-gray-800",
    PLUS: "bg-blue-100 text-blue-800",
    PRO: "bg-purple-100 text-purple-800",
  }

  const statusColors = {
    active: "bg-green-100 text-green-800",
    cancelled: "bg-red-100 text-red-800",
    past_due: "bg-yellow-100 text-yellow-800",
  }

  return (
    <Card className="mb-8">
      <CardHeader>
        <CardTitle>Current Subscription</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium">Plan:</span>
              <Badge className={tierColors[subscription?.tier as keyof typeof tierColors] || tierColors.FREE}>
                {subscription?.tier || "FREE"}
              </Badge>
            </div>
            {subscription?.status && (
              <div className="flex items-center space-x-2">
                <span className="text-sm font-medium">Status:</span>
                <Badge className={statusColors[subscription.status as keyof typeof statusColors] || statusColors.active}>
                  {subscription.status}
                </Badge>
              </div>
            )}
            {subscription?.currentPeriodEnd && (
              <p className="text-sm text-muted-foreground">
                Next billing: {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}