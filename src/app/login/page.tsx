
"use client"

import React, { useState, useEffect } from 'react';
import { useAuth, useUser, useFirebaseConfigured } from '@/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [loading, setLoading] = useState(false);
  const { user, loading: authLoading } = useUser();
  const auth = useAuth();
  const firebaseConfigured = useFirebaseConfigured();
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    if (!firebaseConfigured) {
      return;
    }

    if (!authLoading && user) {
      router.push('/');
    }
  }, [firebaseConfigured, user, authLoading, router]);

  if (authLoading) return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
    </div>
  );

  if (!firebaseConfigured || !auth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white p-4">
        <Card className="w-full max-w-lg border-2 rounded-none">
          <CardHeader className="space-y-1">
            <CardTitle className="text-3xl font-headline tracking-tighter">Firebase setup required</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-muted-foreground font-body leading-relaxed">
            <p>Authentication is disabled until the public Firebase environment variables are configured for this app.</p>
            <p>Add <code>NEXT_PUBLIC_FIREBASE_API_KEY</code>, <code>NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN</code>, <code>NEXT_PUBLIC_FIREBASE_PROJECT_ID</code>, <code>NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET</code>, <code>NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID</code>, and <code>NEXT_PUBLIC_FIREBASE_APP_ID</code>, then restart the dev server.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isRegistering) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
      router.push('/');
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Authentication Error",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      router.push('/');
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Google Sign-In Error",
        description: error.message,
      });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-white p-4">
      <Card className="w-full max-w-sm border-2 rounded-none">
        <CardHeader className="text-center space-y-1">
          <CardTitle className="text-3xl font-headline tracking-tighter">NoteFlow</CardTitle>
          <p className="text-sm text-muted-foreground font-body">Minimalist Digital Paper</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleAuth} className="space-y-4">
            <div className="space-y-2">
              <Input
                type="email"
                placeholder="Email"
                className="rounded-none border-foreground/20"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Input
                type="password"
                placeholder="Password"
                className="rounded-none border-foreground/20"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <Button type="submit" className="w-full rounded-none font-headline" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isRegistering ? 'Create Account' : 'Sign In'}
            </Button>
          </form>
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-foreground/10" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2 text-muted-foreground font-headline">Or continue with</span>
            </div>
          </div>
          <Button variant="outline" className="w-full rounded-none font-headline" onClick={handleGoogleSignIn}>
            Google
          </Button>
        </CardContent>
        <CardFooter>
          <button
            onClick={() => setIsRegistering(!isRegistering)}
            className="text-sm text-center w-full hover:underline font-body"
          >
            {isRegistering ? 'Already have an account? Sign in' : 'Don’t have an account? Sign up'}
          </button>
        </CardFooter>
      </Card>
    </div>
  );
}
