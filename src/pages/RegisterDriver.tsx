import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PhoneInput } from "@/components/PhoneInput";
import { DEFAULT_COUNTRY, isValidEgyptianLocalNumber, toE164, type Country } from "@/lib/phone";
import { useAuth } from "@/hooks/useAuth";
import * as authApi from "@/api/auth";

type Step = "form" | "otp";

const NAME_RE = /^[A-Za-z؀-ۿ\s]{1,15}$/;
const OTP_SECONDS = 300;

export default function RegisterDriver() {
  const navigate = useNavigate();
  const { refreshUser, loginWithGoogle } = useAuth();

  const [step, setStep] = useState<Step>("form");
  const [fullName, setFullName] = useState("");
  const [country, setCountry] = useState<Country>(DEFAULT_COUNTRY);
  const [localNumber, setLocalNumber] = useState("");
  const [phoneError, setPhoneError] = useState<string>();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const [otp, setOtp] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(OTP_SECONDS);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval>>();

  useEffect(() => {
    if (step !== "otp") return;
    timerRef.current = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [step]);

  const nameValid = NAME_RE.test(fullName);
  const phoneValid = isValidEgyptianLocalNumber(localNumber);
  const passwordsMatch = password.length >= 6 && password === confirmPassword;
  const formValid = nameValid && phoneValid && !!email && passwordsMatch;

  async function handleGoogle() {
    setIsGoogleLoading(true);
    try {
      await loginWithGoogle();
      await authApi.assignDriverRole();
      await refreshUser();
      navigate("/home", { replace: true });
      navigate("/driver-apply");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Google sign-in failed");
    } finally {
      setIsGoogleLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!phoneValid) {
      setPhoneError("Enter a valid Egyptian mobile number (e.g. 010 1234 5678)");
      return;
    }
    if (!formValid) return;

    setIsSubmitting(true);
    try {
      await authApi.register(email, password);
      setSecondsLeft(OTP_SECONDS);
      setStep("otp");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setIsVerifying(true);
    try {
      await authApi.verifyOtp(email, otp);
      await authApi.updateProfile({
        full_name: fullName,
        phone: toE164(country.dialCode, localNumber),
      });
      await authApi.assignDriverRole();
      await refreshUser();
      toast.success("Welcome to CareDrive!");
      navigate("/home", { replace: true });
      navigate("/driver-apply");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Invalid or expired code");
    } finally {
      setIsVerifying(false);
    }
  }

  async function handleResend() {
    setIsResending(true);
    try {
      await authApi.resendOtp(email);
      setSecondsLeft(OTP_SECONDS);
      toast.success("Code resent");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to resend code");
    } finally {
      setIsResending(false);
    }
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  if (step === "otp") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4 safe-top safe-bottom">
        <Card className="w-full max-w-sm">
          <CardHeader>
            <CardTitle>Verify your email</CardTitle>
            <CardDescription>We sent a 6-digit code to {email}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form className="space-y-4" onSubmit={handleVerifyOtp}>
              <Input
                inputMode="numeric"
                maxLength={6}
                placeholder="123456"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                className="text-center text-lg tracking-[0.5em]"
              />
              <p className="text-center text-xs text-muted-foreground">
                {secondsLeft > 0 ? (
                  <>Code expires in {mm}:{ss}</>
                ) : (
                  <span className="text-destructive">Code expired — request a new one</span>
                )}
              </p>
              <Button type="submit" className="w-full" disabled={isVerifying || otp.length !== 6}>
                {isVerifying ? "Verifying..." : "Verify"}
              </Button>
            </form>
            <button
              className="w-full text-center text-sm font-medium text-primary disabled:opacity-50"
              disabled={isResending}
              onClick={handleResend}
            >
              {isResending ? "Resending..." : "Resend code"}
            </button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4 safe-top safe-bottom">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <button
            className="mb-2 flex items-center gap-1 text-sm text-muted-foreground"
            onClick={() => navigate("/login")}
          >
            <ChevronLeft className="h-4 w-4" /> Back to login
          </button>
          <CardTitle>Driver Registration</CardTitle>
          <CardDescription>One step — create your driver account</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button
            type="button"
            variant="outline"
            className="w-full"
            disabled={isGoogleLoading}
            onClick={handleGoogle}
          >
            {isGoogleLoading ? "Opening Google sign-in..." : "Continue with Gmail"}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            Uses your verified Google email — no password needed.
          </p>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <div className="h-px flex-1 bg-border" />
            or register with email
            <div className="h-px flex-1 bg-border" />
          </div>

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="space-y-1.5">
              <Label htmlFor="fullName">
                Full Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="fullName"
                required
                maxLength={15}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
              {fullName.length > 0 && !nameValid && (
                <p className="text-xs text-destructive">
                  Letters and spaces only, up to 15 characters
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>
                Phone <span className="text-destructive">*</span>
              </Label>
              <PhoneInput
                country={country}
                onCountryChange={setCountry}
                localNumber={localNumber}
                onLocalNumberChange={(v) => {
                  setLocalNumber(v);
                  setPhoneError(undefined);
                }}
                error={phoneError}
                onBlur={() => {
                  if (localNumber && !isValidEgyptianLocalNumber(localNumber)) {
                    setPhoneError("Enter a valid Egyptian mobile number (e.g. 010 1234 5678)");
                  }
                }}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email">
                Email <span className="text-destructive">*</span>
              </Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">
                Password <span className="text-destructive">*</span>
              </Label>
              <Input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword">
                Confirm Password <span className="text-destructive">*</span>
              </Label>
              <Input
                id="confirmPassword"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
              {confirmPassword.length > 0 && !passwordsMatch && (
                <p className="text-xs text-destructive">Passwords must match (min 6 characters)</p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting || !formValid}>
              {isSubmitting ? "Creating account..." : "Create driver account"}
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <button className="font-medium text-primary" onClick={() => navigate("/login")}>
              Log in
            </button>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
