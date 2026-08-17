import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { PhoneInput } from "@/components/PhoneInput";
import { DEFAULT_COUNTRY, isValidEgyptianLocalNumber, toE164, type Country } from "@/lib/phone";
import { useAuth } from "@/hooks/useAuth";
import { updateProfile, logout } from "@/api/auth";

export default function Settings() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.full_name ?? "");
  const [country, setCountry] = useState<Country>(DEFAULT_COUNTRY);
  const [localNumber, setLocalNumber] = useState(user?.phone?.replace(/^\+20/, "") ?? "");
  const [isSaving, setIsSaving] = useState(false);

  const [pushEnabled, setPushEnabled] = useState((user as any)?.push_notifications_enabled ?? true);
  const [emailEnabled, setEmailEnabled] = useState((user as any)?.email_notifications_enabled ?? true);
  const [smsEnabled, setSmsEnabled] = useState((user as any)?.sms_notifications_enabled ?? false);

  const [deleteConfirmText, setDeleteConfirmText] = useState("");

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setIsSaving(true);
    try {
      const data: Record<string, unknown> = { full_name: fullName };
      if (localNumber && isValidEgyptianLocalNumber(localNumber)) {
        data.phone = toE164(country.dialCode, localNumber);
      }
      await updateProfile(data);
      await refreshUser();
      toast.success("Profile updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update profile");
    } finally {
      setIsSaving(false);
    }
  }

  async function togglePref(
    key: "push_notifications_enabled" | "email_notifications_enabled" | "sms_notifications_enabled",
    value: boolean,
    setter: (v: boolean) => void,
    revert: boolean,
  ) {
    setter(value);
    try {
      await updateProfile({ [key]: value } as any);
      await refreshUser();
    } catch (err) {
      setter(revert);
      toast.error(err instanceof Error ? err.message : "Failed to update preference");
    }
  }

  async function handleDeleteAccount() {
    try {
      await updateProfile({ account_deleted: true, account_deleted_at: new Date().toISOString() } as any);
      toast.success("Account deleted");
      setTimeout(async () => {
        await logout();
        navigate("/login", { replace: true });
      }, 1500);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete account");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold">Settings</h1>
        <p className="text-sm text-muted-foreground">Manage your account and preferences</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Profile Information</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={handleSaveProfile}>
            <div className="space-y-1.5">
              <Label htmlFor="fullName">Full Name</Label>
              <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" value={user?.email ?? ""} disabled />
              <p className="text-xs text-muted-foreground">Email cannot be changed</p>
            </div>
            <div className="space-y-1.5">
              <Label>Phone</Label>
              <PhoneInput
                country={country}
                onCountryChange={setCountry}
                localNumber={localNumber}
                onLocalNumberChange={setLocalNumber}
              />
            </div>
            <Button type="submit" variant="warning" disabled={isSaving}>
              {isSaving ? "Saving..." : "Save Changes"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Notification Preferences</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <PrefRow
            label="Enable Notifications"
            checked={pushEnabled}
            onChange={(v) => togglePref("push_notifications_enabled", v, setPushEnabled, !v)}
          />
          <PrefRow
            label="Email Notifications"
            checked={emailEnabled}
            onChange={(v) => togglePref("email_notifications_enabled", v, setEmailEnabled, !v)}
          />
          <PrefRow
            label="SMS Notifications"
            checked={smsEnabled}
            onChange={(v) => togglePref("sms_notifications_enabled", v, setSmsEnabled, !v)}
          />
        </CardContent>
      </Card>

      <Card className="border-destructive/40">
        <CardHeader>
          <CardTitle className="text-base text-destructive">Danger Zone</CardTitle>
          <CardDescription>
            Deleting your account is permanent and cannot be undone.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive">Delete Account</Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete your account?</AlertDialogTitle>
                <AlertDialogDescription>
                  This cannot be undone. Type <strong>DELETE ACCOUNT</strong> to confirm.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <Input
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="DELETE ACCOUNT"
              />
              <AlertDialogFooter>
                <AlertDialogCancel onClick={() => setDeleteConfirmText("")}>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  disabled={deleteConfirmText !== "DELETE ACCOUNT"}
                  onClick={(e) => {
                    e.preventDefault();
                    handleDeleteAccount();
                  }}
                >
                  Delete my account
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardContent>
      </Card>
    </div>
  );
}

function PrefRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm font-medium">{label}</span>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
