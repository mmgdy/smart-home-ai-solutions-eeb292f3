import { useEffect, useState } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Loader2, AlertCircle } from "lucide-react";
import ArrowNarrowLeftIcon from "@/components/icons/arrow-narrow-left-icon";
import { useAnimatedIconTrigger } from "@/components/icons/AnimatedIconAction";
import { GoogleIcon } from "@/components/auth/GoogleIcon";
import { useLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";

function safeNext(raw: string | null): string {
  if (!raw) return "/";
  if (!raw.startsWith("/") || raw.startsWith("//")) return "/";
  return raw;
}

export default function Login() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { language, isRTL } = useLanguage();
  const { iconRef: backArrowRef, triggerProps: backTrigger } = useAnimatedIconTrigger();
  const next = safeNext(params.get("next"));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    fullName?: string;
    email?: string;
    password?: string;
  }>({});

  const isAr = language === "ar";

  const labels = {
    title: isAr ? "تسجيل الدخول" : "Sign In",
    welcome: isAr ? "مرحباً بك في أزكاسمارت" : "Welcome to AzkaSmart",
    signInToContinue:
      next !== "/"
        ? isAr
          ? "سجّل الدخول للمتابعة والعودة إلى ما كنت تقوم به."
          : "Sign in to continue and return to what you were doing."
        : isAr
        ? "سجّل الدخول للمتابعة."
        : "Sign in to continue.",
    signInWithGoogle: isAr ? "تسجيل الدخول باستخدام Google" : "Sign in with Google",
    orWithEmail: isAr ? "أو بالبريد الإلكتروني" : "or with email",
    tabSignIn: isAr ? "تسجيل الدخول" : "Sign In",
    tabSignUp: isAr ? "إنشاء حساب" : "Sign Up",
    email: isAr ? "البريد الإلكتروني" : "Email",
    password: isAr ? "كلمة المرور" : "Password",
    fullName: isAr ? "الاسم الكامل" : "Full Name",
    passwordMin: isAr ? "كلمة المرور (٦ أحرف على الأقل)" : "Password (min 6 characters)",
    btnSignIn: isAr ? "تسجيل الدخول" : "Sign In",
    btnSignUp: isAr ? "إنشاء حساب" : "Create Account",
    verificationNotice: isAr
      ? "سنرسل لك رابط تفعيل لتأكيد حسابك."
      : "We'll send you a verification link to activate your account.",
    backToStore: isAr ? "العودة للمتجر" : "Back to store",
    signInFailed: isAr ? "فشل تسجيل الدخول" : "Sign in failed",
    signUpFailed: isAr ? "فشل إنشاء الحساب" : "Sign up failed",
    checkEmail: isAr ? "تحقق من بريدك الإلكتروني" : "Check your email",
    verificationSent: isAr
      ? "أرسلنا لك رابط تفعيل لتأكيد حسابك."
      : "We sent you a verification link to activate your account.",
    googleFailed: isAr ? "فشل تسجيل الدخول بجوجل" : "Google sign in failed",
    checkCredentials: isAr ? "تحقق من بياناتك" : "Check your credentials",
    tryAgain: isAr ? "حاول مرة أخرى" : "Please try again",
  };

  useEffect(() => {
    const oauthError = params.get("error_description") || params.get("error");
    if (oauthError) {
      setFormError(oauthError);
      toast({
        variant: "destructive",
        title: labels.signInFailed,
        description: oauthError,
      });
    }

    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate(next, { replace: true });
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === "SIGNED_IN" || event === "INITIAL_SESSION") && session) {
        navigate(next, { replace: true });
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [navigate, next, params, toast, labels.signInFailed]);

  const validateFields = (mode: "signin" | "signup") => {
    const nextErrs: { fullName?: string; email?: string; password?: string } = {};
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrs.email = isAr ? "يرجى إدخال بريد إلكتروني صحيح" : "Please enter a valid email address";
    }
    if (!password || password.length < 6) {
      nextErrs.password = isAr ? "كلمة المرور يجب أن تكون ٦ أحرف على الأقل" : "Password must be at least 6 characters";
    }
    if (mode === "signup" && fullName.trim().length < 2) {
      nextErrs.fullName = isAr ? "الاسم الكامل مطلوب (حرفان على الأقل)" : "Full name must be at least 2 characters";
    }
    setFieldErrors(nextErrs);
    return Object.keys(nextErrs).length === 0;
  };

  const onSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!validateFields("signin")) return;

    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) {
      const msg = error.message || labels.checkCredentials;
      setFormError(msg);
      return toast({
        variant: "destructive",
        title: labels.signInFailed,
        description: msg,
      });
    }
    navigate(next, { replace: true });
  };

  const onSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!validateFields("signup")) return;

    setBusy(true);
    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}${next}`,
        data: { full_name: fullName.trim() },
      },
    });
    setBusy(false);
    if (error) {
      const msg = error.message || labels.tryAgain;
      setFormError(msg);
      return toast({
        variant: "destructive",
        title: labels.signUpFailed,
        description: msg,
      });
    }
    toast({
      title: labels.checkEmail,
      description: labels.verificationSent,
    });
  };

  const onGoogle = async () => {
    setFormError(null);
    setBusy(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/login?next=${encodeURIComponent(next)}`,
      },
    });
    if (error) {
      setBusy(false);
      setFormError(error.message);
      toast({
        variant: "destructive",
        title: labels.googleFailed,
        description: error.message,
      });
    }
  };

  return (
    <>
      <Helmet>
        <title>{`${labels.title} | AzkaSmart`}</title>
      </Helmet>
      <main
        className="min-h-screen flex items-center justify-center p-4 sm:p-6 bg-background"
        dir={isRTL ? "rtl" : "ltr"}
      >
        <div className="w-full max-w-md rounded-2xl azka-glass p-6 sm:p-8 relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent"
          />
          <h1 className="font-display text-2xl mb-1 text-foreground">{labels.welcome}</h1>
          <p className="text-sm text-muted-foreground mb-4">{labels.signInToContinue}</p>

          <Button
            variant="outline"
            className="w-full min-h-[44px] mb-4 gap-2"
            onClick={onGoogle}
            disabled={busy}
          >
            <GoogleIcon />
            {labels.signInWithGoogle}
          </Button>

          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-card px-2 text-muted-foreground">
                {labels.orWithEmail}
              </span>
            </div>
          </div>

          {formError && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          <Tabs
            defaultValue="signin"
            dir={isRTL ? "rtl" : "ltr"}
            onValueChange={() => {
              setFieldErrors({});
              setFormError(null);
            }}
          >
            <TabsList className="grid w-full grid-cols-2 min-h-[44px]">
              <TabsTrigger value="signin" className="min-h-[38px]">{labels.tabSignIn}</TabsTrigger>
              <TabsTrigger value="signup" className="min-h-[38px]">{labels.tabSignUp}</TabsTrigger>
            </TabsList>

            <TabsContent value="signin">
              <form onSubmit={onSignIn} noValidate className="space-y-3 pt-3">
                <div className="space-y-1.5">
                  <Label htmlFor="signin-email">{labels.email}</Label>
                  <Input
                    id="signin-email"
                    type="email"
                    dir="ltr"
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={fieldErrors.email ? "signin-email-error" : undefined}
                    className={cn("text-start min-h-[44px]", fieldErrors.email && "border-destructive")}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                    }}
                  />
                  {fieldErrors.email && (
                    <p id="signin-email-error" className="text-xs text-destructive">{fieldErrors.email}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="signin-password">{labels.password}</Label>
                  <Input
                    id="signin-password"
                    type="password"
                    dir="ltr"
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={fieldErrors.password ? "signin-password-error" : undefined}
                    className={cn("text-start min-h-[44px]", fieldErrors.password && "border-destructive")}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                    }}
                  />
                  {fieldErrors.password && (
                    <p id="signin-password-error" className="text-xs text-destructive">{fieldErrors.password}</p>
                  )}
                </div>
                <Button type="submit" className="w-full min-h-[44px]" disabled={busy}>
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : labels.btnSignIn}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="signup">
              <form onSubmit={onSignUp} noValidate className="space-y-3 pt-3">
                <div className="space-y-1.5">
                  <Label htmlFor="signup-name">{labels.fullName}</Label>
                  <Input
                    id="signup-name"
                    aria-invalid={Boolean(fieldErrors.fullName)}
                    aria-describedby={fieldErrors.fullName ? "signup-name-error" : undefined}
                    className={cn("min-h-[44px]", fieldErrors.fullName && "border-destructive")}
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (fieldErrors.fullName) setFieldErrors((p) => ({ ...p, fullName: undefined }));
                    }}
                  />
                  {fieldErrors.fullName && (
                    <p id="signup-name-error" className="text-xs text-destructive">{fieldErrors.fullName}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="signup-email">{labels.email}</Label>
                  <Input
                    id="signup-email"
                    type="email"
                    dir="ltr"
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={fieldErrors.email ? "signup-email-error" : undefined}
                    className={cn("text-start min-h-[44px]", fieldErrors.email && "border-destructive")}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                    }}
                  />
                  {fieldErrors.email && (
                    <p id="signup-email-error" className="text-xs text-destructive">{fieldErrors.email}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="signup-password">{labels.passwordMin}</Label>
                  <Input
                    id="signup-password"
                    type="password"
                    dir="ltr"
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={fieldErrors.password ? "signup-password-error" : undefined}
                    className={cn("text-start min-h-[44px]", fieldErrors.password && "border-destructive")}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                    }}
                  />
                  {fieldErrors.password && (
                    <p id="signup-password-error" className="text-xs text-destructive">{fieldErrors.password}</p>
                  )}
                </div>
                <Button type="submit" className="w-full min-h-[44px]" disabled={busy}>
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : labels.btnSignUp}
                </Button>
                <p className="text-xs text-muted-foreground text-center">
                  {labels.verificationNotice}
                </p>
              </form>
            </TabsContent>
          </Tabs>

          <p className="text-xs text-muted-foreground text-center mt-4">
            <Link
              to="/"
              {...backTrigger}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-2 text-muted-foreground hover:text-foreground underline transition-colors"
            >
              <ArrowNarrowLeftIcon ref={backArrowRef} size={14} strokeWidth={2} className={cn(isRTL && "rotate-180")} />
              <span>{labels.backToStore}</span>
            </Link>
          </p>
        </div>
      </main>
    </>
  );
}
