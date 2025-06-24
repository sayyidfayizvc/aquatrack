
import { SignupForm } from "@/components/signup/signup-form";

export default function SignupPage() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-background p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
            <h1 className="text-3xl font-bold tracking-tight text-primary">Join AquaTrack</h1>
            <p className="text-muted-foreground mt-2">Sign up to get started with our services.</p>
        </div>
        <SignupForm />
      </div>
    </div>
  );
}
