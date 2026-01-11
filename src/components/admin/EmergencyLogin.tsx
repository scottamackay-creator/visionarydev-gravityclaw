import { useState } from 'react';
import { Shield, Lock, AlertTriangle, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface EmergencyLoginProps {
  onAuthenticate: (passphrase: string) => Promise<boolean>;
  loading: boolean;
  error: string | null;
}

export function EmergencyLogin({ onAuthenticate, loading, error }: EmergencyLoginProps) {
  const [passphrase, setPassphrase] = useState('');
  const [showPassphrase, setShowPassphrase] = useState(false);
  const [attempts, setAttempts] = useState(0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passphrase.trim() || loading) return;

    const success = await onAuthenticate(passphrase);
    if (!success) {
      setAttempts(prev => prev + 1);
      setPassphrase('');
    }
  };

  const isLocked = attempts >= 5;

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4">
      {/* Subtle grid background */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:50px_50px]" />
      
      <Card className="w-full max-w-md bg-zinc-900 border-zinc-800 relative z-10">
        <CardHeader className="text-center space-y-4">
          <div className="mx-auto p-4 rounded-full bg-red-500/10 w-fit">
            <Shield className="h-8 w-8 text-red-500" />
          </div>
          <div>
            <CardTitle className="text-xl text-zinc-100">Emergency Access</CardTitle>
            <CardDescription className="text-zinc-400">
              This is an isolated admin environment
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {isLocked ? (
            <Alert variant="destructive" className="bg-red-900/20 border-red-900">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Too many failed attempts. Access locked for 30 minutes.
              </AlertDescription>
            </Alert>
          ) : (
            <>
              {error && (
                <Alert variant="destructive" className="bg-red-900/20 border-red-900">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {attempts > 0 && attempts < 5 && (
                <p className="text-sm text-yellow-500 text-center">
                  {5 - attempts} attempts remaining
                </p>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
                  <Input
                    type={showPassphrase ? 'text' : 'password'}
                    placeholder="Enter emergency passphrase"
                    value={passphrase}
                    onChange={(e) => setPassphrase(e.target.value)}
                    className="pl-10 pr-10 bg-zinc-800 border-zinc-700 text-zinc-100 placeholder:text-zinc-500 focus:border-red-500"
                    disabled={loading || isLocked}
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassphrase(!showPassphrase)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                  >
                    {showPassphrase ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>

                <Button
                  type="submit"
                  disabled={!passphrase.trim() || loading || isLocked}
                  className="w-full bg-red-600 hover:bg-red-700 text-white"
                >
                  {loading ? 'Authenticating...' : 'Access Control Room'}
                </Button>
              </form>
            </>
          )}

          <p className="text-xs text-center text-zinc-600">
            This environment operates independently of the main application
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
