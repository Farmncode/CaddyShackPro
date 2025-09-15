"use client"

import React from "react"
import { signIn } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export function SignInForm() {
  const handleGoogleSignIn = () => {
    signIn("google", { callbackUrl: "/" })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-center">Welcome to CaddyShack</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <Button 
            onClick={handleGoogleSignIn}
            className="w-full"
            variant="outline"
          >
            Continue with Google
          </Button>
          
          <div className="text-center text-sm text-muted-foreground">
            Join the golf community and connect with players worldwide
          </div>
        </div>
      </CardContent>
    </Card>
  )
}