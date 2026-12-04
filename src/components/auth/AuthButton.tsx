import { useState } from 'react';
import { LogOut, User, Loader2, LogIn as LogInIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/lib/i18n';
import { useToast } from '@/hooks/use-toast';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { GoogleIcon } from './GoogleIcon';

interface AuthButtonProps {
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg';
  showProfile?: boolean;
  compact?: boolean;
  className?: string;
}

export const AuthButton = ({
  variant = 'outline',
  size = 'default',
  showProfile = true,
  compact = false,
  className,
}: AuthButtonProps) => {
  const { user, loading, signOut } = useAuth();
  const { language } = useLanguage();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');

  const isAr = language === 'ar';

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      toast({ title: isAr ? 'مرحباً بعودتك!' : 'Welcome back!' });
      setOpen(false);
      setPassword('');
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: isAr ? 'فشل تسجيل الدخول' : 'Sign in failed',
        description: err?.message || (isAr ? 'تحقق من بياناتك' : 'Check your credentials'),
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/`,
          data: { full_name: fullName.trim() },
        },
      });
      if (error) throw error;
      toast({
        title: isAr ? 'تحقق من بريدك' : 'Check your email',
        description: isAr ? 'أرسلنا رابط التفعيل لبريدك' : 'We sent you a verification link to activate your account.',
      });
      setOpen(false);
      setPassword('');
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: isAr ? 'فشل التسجيل' : 'Sign up failed',
        description: err?.message || (isAr ? 'حاول مرة أخرى' : 'Please try again'),
      });
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setBusy(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (error) {
      setBusy(false);
      toast({
        variant: 'destructive',
        title: isAr ? 'فشل تسجيل الدخول بجوجل' : 'Google sign in failed',
        description: error.message,
      });
    }
    // On success the browser leaves for Google's consent screen.
  };

  if (loading) {
    return (
      <Button
        variant={variant}
        size={size}
        disabled
        className={cn(!compact && 'min-h-[44px] min-w-[44px]', className)}
      >
        <Loader2 className="h-4 w-4 animate-spin" />
      </Button>
    );
  }

  if (user) {
    const displayName = user.user_metadata?.full_name || user.email?.split('@')[0] || '';
    if (compact) {
      return (
        <div className="flex items-center gap-1 shrink-0">
          {showProfile && (
            <Link to="/profile" title={displayName} aria-label={displayName}>
              <Button variant="ghost" size="sm" className="h-8 px-2 min-[1420px]:px-2.5 gap-1.5 rounded-full">
                <User className="h-4 w-4 shrink-0" />
                <span className="hidden min-[1420px]:inline max-w-[92px] truncate text-xs font-medium">
                  {displayName}
                </span>
              </Button>
            </Link>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={signOut}
            className="h-8 w-8 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10"
            title={isAr ? 'خروج' : 'Sign Out'}
            aria-label={isAr ? 'خروج' : 'Sign Out'}
          >
            <LogOut className="h-3.5 w-3.5" />
          </Button>
        </div>
      );
    }
    return (
      <div className={cn("flex items-center gap-2", className)}>
        {showProfile && (
          <Link to="/profile">
            <Button variant="ghost" size="sm" className="gap-2">
              <User className="h-4 w-4" />
              <span className="hidden sm:inline max-w-[120px] truncate">
                {displayName}
              </span>
            </Button>
          </Link>
        )}
        <Button variant={variant} size={size} onClick={signOut} className="gap-2">
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">{isAr ? 'خروج' : 'Sign Out'}</span>
        </Button>
      </div>
    );
  }

  return (
    <>
      {compact ? (
        <Button
          variant={variant}
          size={size}
          onClick={() => setOpen(true)}
          className={cn("h-8 px-2.5 gap-1.5 rounded-full text-xs", className)}
          title={isAr ? 'دخول' : 'Sign In'}
          aria-label={isAr ? 'دخول' : 'Sign In'}
        >
          <LogInIcon className="h-4 w-4 shrink-0" />
          <span className="hidden min-[1340px]:inline">{isAr ? 'دخول' : 'Sign In'}</span>
        </Button>
      ) : (
        <Button
          variant={variant}
          size={size}
          onClick={() => setOpen(true)}
          aria-label={isAr ? 'دخول' : 'Sign In'}
          className={cn("min-h-[44px] min-w-[44px] gap-2", className)}
        >
          <LogInIcon className="h-4 w-4" />
          <span className="hidden sm:inline">{isAr ? 'دخول' : 'Sign In'}</span>
        </Button>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">
              {isAr ? 'مرحباً بأزكاسمارت' : 'Welcome to AzkaSmart'}
            </DialogTitle>
            <DialogDescription>
              {isAr ? 'سجل دخول أو أنشئ حساب جديد' : 'Sign in or create a new account'}
            </DialogDescription>
          </DialogHeader>

          <Button variant="outline" className="w-full gap-2" onClick={handleGoogle} disabled={busy}>
            <GoogleIcon />
            {isAr ? 'المتابعة باستخدام جوجل' : 'Continue with Google'}
          </Button>

          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">
                {isAr ? 'أو بالبريد الإلكتروني' : 'or with email'}
              </span>
            </div>
          </div>

          <Tabs defaultValue="signin">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signin">{isAr ? 'تسجيل الدخول' : 'Sign In'}</TabsTrigger>
              <TabsTrigger value="signup">{isAr ? 'إنشاء حساب' : 'Sign Up'}</TabsTrigger>
            </TabsList>

            <TabsContent value="signin">
              <form onSubmit={handleSignIn} className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label htmlFor="signin-email">{isAr ? 'البريد الإلكتروني' : 'Email'}</Label>
                  <Input id="signin-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signin-password">{isAr ? 'كلمة المرور' : 'Password'}</Label>
                  <Input id="signin-password" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
                </div>
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : (isAr ? 'دخول' : 'Sign In')}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="signup">
              <form onSubmit={handleSignUp} className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label htmlFor="signup-name">{isAr ? 'الاسم الكامل' : 'Full Name'}</Label>
                  <Input id="signup-name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-email">{isAr ? 'البريد الإلكتروني' : 'Email'}</Label>
                  <Input id="signup-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-password">{isAr ? 'كلمة المرور (٦ أحرف على الأقل)' : 'Password (min 6 chars)'}</Label>
                  <Input id="signup-password" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
                </div>
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : (isAr ? 'إنشاء حساب' : 'Create Account')}
                </Button>
                <p className="text-xs text-muted-foreground text-center">
                  {isAr ? 'هنبعتلك إيميل تفعيل' : "We'll send you a verification email"}
                </p>
              </form>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </>
  );
};
