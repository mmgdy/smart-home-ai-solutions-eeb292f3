import { recoveryAdmin } from '@/lib/commerceRecovery';
import { useState } from 'react';
import { Lock, User, Eye, EyeOff, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ToastAction } from '@/components/ui/toast';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface AdminLoginProps {
  recovery?: boolean;
  onLogin: (token: string, admin: { id: string; username: string }) => void;
}

export function AdminLogin({ onLogin, recovery }: AdminLoginProps) {
  const { toast } = useToast();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!username || !password) {
      toast({
        title: 'Error',
        description: 'Please enter email and password',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);

    try {
      if (recovery) {
        if (!/^azka_[A-Za-z0-9_-]{48,120}$/.test(password)) throw Error('Use your dedicated recovery key');
        const auth=username.trim().toLowerCase()+'|'+password;
        if (!(await recoveryAdmin(auth)).success) throw Error('Verification failed');
        onLogin(auth,{id:'commerce',username});
        return;
      }
      if (password.startsWith('azka_') && password.length>=53) throw Error('Use the recovery login');
      const { data, error } = await supabase.functions.invoke('admin-auth', {
        body: { action: 'login', email: username, password },
      });

      // An upstream restriction is independent of the password. Do not prompt
      // the administrator to reset credentials or repeat authentication.
      if (error?.context?.status === 402) {
        throw new Error('Admin sign-in is temporarily unavailable because the service quota was reached. Your password was not checked.');
      }
      if (error || !data?.success) {
        throw new Error(data?.error || 'Login failed');
      }

      // Store token in localStorage
      localStorage.setItem('admin_token', data.token);
      
      toast({
        title: 'Welcome back!',
        description: `Logged in as ${data.admin.username}`,
      });

      onLogin(data.token, data.admin);
    } catch (error: any) {
      toast({
        title: 'Login Failed',
        // Explicitly switch forms. Never forward a legacy password to the Worker.
        action: recovery ? undefined : (
          <ToastAction altText="Open recovery login for new orders" asChild>
            <a href="/admin?recovery=1">Recovery login</a>
          </ToastAction>
        ),
        description: error.message || 'Invalid credentials',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="w-full max-w-md p-6 sm:p-8">
        <div className="azka-glass rounded-2xl p-8">
          <div className="text-center mb-8">
            <div className="azka-gradient-ring w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Lock className="w-8 h-8 text-primary" />
            </div>
            <h1 className="text-2xl font-bold">Admin Login</h1>
            <p className="text-muted-foreground mt-2">Enter your credentials to access the admin panel</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="username">Email</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="username"
                  type="email"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter admin email"
                  className="pl-10"
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">{recovery ? 'Recovery key' : 'Password'}</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={recovery?'Enter recovery key':'Enter password'}
                  className="pl-10 pr-10"
                  autoComplete={recovery ? 'off' : 'current-password'}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Logging in...
                </>
              ) : (
                'Login'
              )}
            </Button>
          </form>
          {!recovery && <a href="/admin?recovery=1" className="block text-center text-sm text-primary hover:underline mt-5">Recovery login</a>}

        </div>
      </div>
    </div>
  );
}
