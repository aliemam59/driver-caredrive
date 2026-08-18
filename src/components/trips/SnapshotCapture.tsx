import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Camera as CameraIcon, CheckCircle2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { Camera, CameraResultType, CameraSource } from "@capacitor/camera";
import { Button } from "@/components/ui/button";
import { uploadFile } from "@/api/base44";
import { TripEntity } from "@/api/entities";
import type { Trip } from "@/types";

/**
 * Driver-side capture only (spec AC9.1) — the parent viewing the resulting
 * snapshot is built separately in the parent app.
 */
export function SnapshotCapture({ trip }: { trip: Trip }) {
  const queryClient = useQueryClient();
  const [isUploading, setIsUploading] = useState(false);

  async function handleCapture() {
    let photoUri: string;
    try {
      const photo = await Camera.getPhoto({
        quality: 80,
        allowEditing: false,
        resultType: CameraResultType.Uri,
        source: CameraSource.Camera,
      });
      if (!photo.webPath) return;
      photoUri = photo.webPath;
    } catch {
      return; // user cancelled or denied camera permission
    }

    setIsUploading(true);
    try {
      const blob = await (await fetch(photoUri)).blob();
      const { file_url } = await uploadFile(blob, "snapshot.jpg");
      await TripEntity.update(trip.id, {
        camera_snapshot_url: file_url,
        camera_snapshot_at: new Date().toISOString(),
      });
      queryClient.invalidateQueries({ queryKey: ["trips"] });
      toast.success("Snapshot uploaded");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to upload snapshot");
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <>
      <Button variant="outline" size="sm" disabled={isUploading} onClick={handleCapture}>
        <CameraIcon className="h-4 w-4" /> {isUploading ? "Uploading..." : "Take Snapshot"}
      </Button>
      {trip.camera_snapshot_at && (
        <span className="flex items-center gap-1 text-xs text-muted-foreground">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
          Last snapshot {formatDistanceToNow(new Date(trip.camera_snapshot_at), { addSuffix: true })}
        </span>
      )}
    </>
  );
}
