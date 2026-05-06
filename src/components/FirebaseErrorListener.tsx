
'use client';

import { useState, useEffect } from 'react';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ShieldAlert, X } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * An intelligent component that listens for globally emitted 'permission-error' events.
 * It provides a visual alert for security denials and allows the user to dismiss it.
 */
export function FirebaseErrorListener() {
  const [error, setError] = useState<FirestorePermissionError | null>(null);

  useEffect(() => {
    const handleError = (error: FirestorePermissionError) => {
      console.error("Firebase Security Denial:", error);
      setError(error);
    };

    errorEmitter.on('permission-error', handleError);
    return () => errorEmitter.off('permission-error', handleError);
  }, []);

  if (!error) return null;

  return (
    <div className="fixed bottom-4 right-4 left-4 md:left-auto md:w-96 z-[100] animate-in fade-in slide-in-from-bottom-2">
        <Alert variant="destructive" className="bg-destructive text-destructive-foreground shadow-2xl relative">
            <ShieldAlert className="h-4 w-4" />
            <AlertTitle>Security Denial</AlertTitle>
            <AlertDescription className="text-xs">
                Your account doesn't have permission to perform this action ({error.request.method} on {error.request.path.split('/').pop()}).
            </AlertDescription>
            <Button 
                variant="ghost" 
                size="icon" 
                className="absolute top-2 right-2 h-6 w-6 text-white hover:bg-white/20" 
                onClick={() => setError(null)}
            >
                <X className="h-4 w-4" />
            </Button>
        </Alert>
    </div>
  );
}