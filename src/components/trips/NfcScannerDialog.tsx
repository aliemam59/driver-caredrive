import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Nfc, CheckCircle2, XCircle, ChevronLeft, ChevronRight, Baby } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { callFunction } from "@/api/base44";
import { signNfcTap } from "@/api/nfcCrypto";
import { cn } from "@/lib/utils";

export type NfcAction = "checkin" | "checkout" | "return_checkin" | "return_checkout";

const TITLES: Record<NfcAction, string> = {
  checkin: "Check-In",
  checkout: "Check-Out",
  return_checkin: "Return Pick-Up",
  return_checkout: "Return Drop-Off",
};

interface Child {
  id: string;
  name: string;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tripId: string;
  action: NfcAction;
  children: Child[];
  alreadyScannedIds?: string[];
}

type Phase = "idle" | "scanning" | "success" | "error" | "unsupported";

interface TapResult {
  success: boolean;
  child_name?: string;
  message?: string;
  all_scanned?: boolean;
  checked_in_count?: number;
  total_children?: number;
  remaining?: number;
}

export function NfcScannerDialog({
  open,
  onOpenChange,
  tripId,
  action,
  children,
  alreadyScannedIds = [],
}: Props) {
  const queryClient = useQueryClient();
  const [phase, setPhase] = useState<Phase>("idle");
  const [childIndex, setChildIndex] = useState(0);
  const [scannedIds, setScannedIds] = useState<Set<string>>(new Set(alreadyScannedIds));
  const [mockMode, setMockMode] = useState(false);
  const [mockUid, setMockUid] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [lastResult, setLastResult] = useState<TapResult | null>(null);

  const multiChild = children.length > 1;
  const currentChild = children[childIndex];

  function reset() {
    setPhase("idle");
    setErrorMessage("");
    setLastResult(null);
    setMockMode(false);
    setMockUid("");
  }

  function handleClose() {
    reset();
    onOpenChange(false);
  }

  async function getUidFromRealNfc(): Promise<string> {
    const NDEFReaderCtor = (window as any).NDEFReader;
    if (!NDEFReaderCtor) throw new Error("unsupported");
    const reader = new NDEFReaderCtor();
    await reader.scan();
    return new Promise<string>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error("NFC scan timed out")), 30_000);
      reader.onreading = (event: any) => {
        clearTimeout(timeout);
        resolve((event.serialNumber || "").toUpperCase());
      };
      reader.onreadingerror = () => {
        clearTimeout(timeout);
        reject(new Error("Failed to read NFC tag"));
      };
    });
  }

  async function performTap(uid: string) {
    setPhase("scanning");
    try {
      const { challenge } = await callFunction<{ challenge: string; expires_in: number }>(
        "processNfcTap",
        { phase: "challenge" },
      );
      const upperUid = uid.toUpperCase();
      const signature = await signNfcTap(upperUid, challenge);
      const result = await callFunction<TapResult>("processNfcTap", {
        nfc_uid: upperUid,
        action,
        trip_id: tripId,
        challenge,
        signature,
      });

      if (!result.success) {
        setErrorMessage(result.message || "Verification failed");
        setPhase("error");
        return;
      }

      setLastResult(result);
      if (currentChild) {
        setScannedIds((prev) => new Set(prev).add(currentChild.id));
      }
      setPhase("success");
      queryClient.invalidateQueries({ queryKey: ["trips"] });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Something went wrong");
      setPhase("error");
    }
  }

  async function handleStartScan() {
    try {
      const uid = await getUidFromRealNfc();
      await performTap(uid);
    } catch {
      setPhase("unsupported");
    }
  }

  async function handleMockScan() {
    if (!mockUid.trim()) return;
    await performTap(mockUid.trim());
  }

  function handleScanNext() {
    setChildIndex((i) => Math.min(i + 1, children.length - 1));
    setPhase("idle");
    setLastResult(null);
  }

  const idleInstructions = multiChild
    ? `Scan ${currentChild?.name ?? "the child"}'s wristband to continue.`
    : `Hold the wristband near the phone to ${TITLES[action]}.`;

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) handleClose();
        else onOpenChange(v);
      }}
    >
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{TITLES[action]}</DialogTitle>
          {multiChild && action === "checkin" && (
            <DialogDescription>
              Children checked in {scannedIds.size} / {children.length}
            </DialogDescription>
          )}
        </DialogHeader>

        {multiChild && action === "checkin" && (
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full bg-emerald-500 transition-all"
              style={{ width: `${(scannedIds.size / children.length) * 100}%` }}
            />
          </div>
        )}

        {children.length > 0 && (
          <div className="flex items-center justify-center gap-3">
            {multiChild && (
              <button
                onClick={() => setChildIndex((i) => Math.max(i - 1, 0))}
                disabled={childIndex === 0}
                className="disabled:opacity-30"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}
            <div className="flex flex-col items-center gap-1">
              <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-accent text-lg font-bold text-accent-foreground">
                {currentChild ? currentChild.name.charAt(0).toUpperCase() : <Baby className="h-6 w-6" />}
                {scannedIds.has(currentChild?.id) && (
                  <CheckCircle2 className="absolute -bottom-1 -right-1 h-6 w-6 rounded-full bg-background text-emerald-500" />
                )}
              </div>
              <span className="text-sm font-medium">{currentChild?.name}</span>
            </div>
            {multiChild && (
              <button
                onClick={() => setChildIndex((i) => Math.min(i + 1, children.length - 1))}
                disabled={childIndex === children.length - 1}
                className="disabled:opacity-30"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>
        )}

        {multiChild && (
          <div className="flex justify-center gap-1.5">
            {children.map((c, i) => (
              <button
                key={c.id}
                onClick={() => setChildIndex(i)}
                className={cn(
                  "h-2 w-2 rounded-full",
                  scannedIds.has(c.id)
                    ? "bg-emerald-500"
                    : i === childIndex
                      ? "bg-primary"
                      : "bg-muted-foreground/30",
                )}
              />
            ))}
          </div>
        )}

        {phase === "idle" && (
          <div className="space-y-3 text-center">
            <p className="text-sm text-muted-foreground">{idleInstructions}</p>
            <Button className="w-full" onClick={handleStartScan}>
              <Nfc className="h-4 w-4" /> Start NFC Scan
            </Button>
            {!mockMode ? (
              <button
                className="w-full rounded-md border border-dashed border-border py-2 text-xs text-muted-foreground"
                onClick={() => setMockMode(true)}
              >
                Mock Scan (Test)
              </button>
            ) : (
              <div className="space-y-2 rounded-md border border-dashed border-border p-3">
                <Input
                  placeholder="Wristband UID"
                  value={mockUid}
                  onChange={(e) => setMockUid(e.target.value)}
                />
                <Button variant="secondary" className="w-full" onClick={handleMockScan}>
                  Run Mock Handshake
                </Button>
              </div>
            )}
          </div>
        )}

        {phase === "scanning" && (
          <div className="space-y-2 py-4 text-center">
            <Nfc className="mx-auto h-10 w-10 animate-pulse text-primary" />
            <p className="text-sm font-medium">Waiting for wristband...</p>
            <p className="text-xs text-muted-foreground">Hold the wristband near the phone.</p>
          </div>
        )}

        {phase === "success" && (
          <div className="space-y-3 py-2 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
            <p className="font-medium">{lastResult?.child_name || currentChild?.name}</p>
            {lastResult?.all_scanned ? (
              <p className="text-sm text-emerald-600">All children checked in — Trip Started! 🚀</p>
            ) : (
              <>
                <p className="text-sm text-emerald-600">{TITLES[action]} ✓ Verified</p>
                {typeof lastResult?.remaining === "number" && lastResult.remaining > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {lastResult.remaining} more child(ren) to scan
                  </p>
                )}
                {multiChild && scannedIds.size < children.length && (
                  <Button variant="secondary" className="w-full" onClick={handleScanNext}>
                    Scan Next Child
                  </Button>
                )}
              </>
            )}
          </div>
        )}

        {phase === "error" && (
          <div className="space-y-3 py-2 text-center">
            <XCircle className="mx-auto h-10 w-10 text-destructive" />
            <p className="font-medium">Verification Failed</p>
            <p className="text-sm text-muted-foreground">{errorMessage}</p>
            <Button variant="outline" className="w-full" onClick={() => setPhase("idle")}>
              Try Again
            </Button>
          </div>
        )}

        {phase === "unsupported" && (
          <div className="space-y-3 py-2 text-center">
            <XCircle className="mx-auto h-10 w-10 text-amber-500" />
            <p className="font-medium">NFC Not Supported</p>
            <p className="text-sm text-muted-foreground">
              Please use a device with NFC support, or use Mock Scan for testing.
            </p>
            <Button variant="outline" className="w-full" onClick={() => setPhase("idle")}>
              Back
            </Button>
          </div>
        )}

        <Button variant="ghost" className="w-full" onClick={handleClose}>
          {phase === "success" && (!multiChild || scannedIds.size === children.length)
            ? "Done"
            : "Cancel"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
