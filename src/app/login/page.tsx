
import { LoginForm } from "@/components/login/login-form";
import { Droplets } from "lucide-react";

export default function LoginPage() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-background p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
            <Droplets className="mx-auto h-12 w-12 text-primary" />
            <h1 className="text-3xl font-bold tracking-tight text-primary mt-2">Welcome Back</h1>
            <p className="text-muted-foreground mt-2">Sign in to your AquaTrack account.</p>
        </div>
        <LoginForm />
      </div>
    </div>
  );
}
