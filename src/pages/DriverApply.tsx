import { useRef, useState } from "react";
import { toast } from "sonner";
import {
  User,
  Car,
  GraduationCap,
  MessageSquare,
  Camera,
  Image as ImageIcon,
  CheckCircle2,
  XCircle,
  Clock,
  Circle,
  ChevronRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { PhoneInput } from "@/components/PhoneInput";
import { Spinner } from "@/components/ui/spinner";
import { DEFAULT_COUNTRY, isValidEgyptianLocalNumber, parsePhoneE164, toE164, type Country } from "@/lib/phone";
import { uploadFile } from "@/api/base44";
import { updateProfile } from "@/api/auth";
import { DriverApplicationEntity } from "@/api/entities";
import { useAuth } from "@/hooks/useAuth";
import { useDriverApplication } from "@/hooks/useDriverApplication";
import type { DriverApplication } from "@/types";

const STAGES: Array<{
  key: keyof Pick<
    DriverApplication,
    "stage_personal_info" | "stage_car_info" | "stage_training" | "stage_interview"
  >;
  label: string;
  icon: typeof User;
  description: string;
}> = [
  { key: "stage_personal_info", label: "Personal Info", icon: User, description: "Your identity & contact details" },
  { key: "stage_car_info", label: "Car Details", icon: Car, description: "Vehicle make, model & plate" },
  { key: "stage_training", label: "Training", icon: GraduationCap, description: "Admin-managed onboarding session" },
  { key: "stage_interview", label: "Interview", icon: MessageSquare, description: "Admin-managed final interview" },
];

export default function DriverApply() {
  const { application, isFullyApproved, isLoading, refetch } = useDriverApplication();
  const [editingStage, setEditingStage] = useState<(typeof STAGES)[number]["key"] | null>(null);

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner />
      </div>
    );
  }

  if (!application) {
    return <IntakeForm onSubmitted={() => refetch()} />;
  }

  return (
    <div className="space-y-4">
      <h1 className="font-heading text-2xl font-bold">Driver Application</h1>

      {isFullyApproved && (
        <Card className="border-emerald-200 bg-emerald-50">
          <CardContent className="p-4">
            <p className="font-semibold text-emerald-900">Congratulations! You're approved.</p>
            <p className="text-sm text-emerald-700">
              Your driver account is now active. You can start accepting trips.
            </p>
          </CardContent>
        </Card>
      )}

      {(["stage_personal_info", "stage_car_info", "stage_training", "stage_interview"] as const).some(
        (k) => application[k] === "rejected",
      ) && (
        <Card className="border-destructive/40 bg-destructive/5">
          <CardContent className="p-4">
            <p className="font-semibold text-destructive">Application Rejected</p>
            {application.admin_note && <p className="text-sm text-muted-foreground">{application.admin_note}</p>}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Application Progress</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {STAGES.map((stage, i) => (
            <StageRow
              key={stage.key}
              index={i + 1}
              stage={stage}
              value={application[stage.key]}
              onClick={() => setEditingStage(stage.key)}
            />
          ))}
        </CardContent>
      </Card>

      <Dialog open={editingStage === "stage_personal_info"} onOpenChange={(open) => !open && setEditingStage(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Personal Info</DialogTitle>
            <DialogDescription>Saving changes will send this stage back for review.</DialogDescription>
          </DialogHeader>
          <PersonalInfoForm
            application={application}
            onSubmitted={() => {
              setEditingStage(null);
              refetch();
            }}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={editingStage === "stage_car_info"} onOpenChange={(open) => !open && setEditingStage(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{application.stage_car_info === "not_submitted" ? "Add Car Details" : "Edit Car Details"}</DialogTitle>
            <DialogDescription>Saving changes will send this stage back for review.</DialogDescription>
          </DialogHeader>
          <CarDetailsForm
            applicationId={application.id}
            initial={application}
            onSubmitted={() => {
              setEditingStage(null);
              refetch();
            }}
          />
        </DialogContent>
      </Dialog>

      <Dialog
        open={editingStage === "stage_training" || editingStage === "stage_interview"}
        onOpenChange={(open) => !open && setEditingStage(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingStage === "stage_training" ? "Training" : "Interview"}</DialogTitle>
            <DialogDescription>
              This step is scheduled and managed by our team — there's nothing to edit here. We'll update the
              status once it's complete.
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>

      {application.admin_note &&
        !(["stage_personal_info", "stage_car_info", "stage_training", "stage_interview"] as const).some(
          (k) => application[k] === "rejected",
        ) && (
          <Card>
            <CardContent className="p-4">
              <p className="font-semibold">Admin Note</p>
              <p className="text-sm text-muted-foreground">{application.admin_note}</p>
            </CardContent>
          </Card>
        )}
    </div>
  );
}

function StageRow({
  index,
  stage,
  value,
  onClick,
}: {
  index: number;
  stage: (typeof STAGES)[number];
  value: string;
  onClick: () => void;
}) {
  const Icon = stage.icon;
  const style =
    value === "approved"
      ? { border: "border-emerald-300", bg: "bg-emerald-50", icon: CheckCircle2, iconColor: "text-emerald-600" }
      : value === "rejected"
        ? { border: "border-destructive/40", bg: "bg-destructive/5", icon: XCircle, iconColor: "text-destructive" }
        : value === "pending"
          ? { border: "border-amber-300", bg: "bg-amber-50", icon: Clock, iconColor: "text-amber-600" }
          : { border: "border-border", bg: "bg-muted/40", icon: Circle, iconColor: "text-muted-foreground" };
  const StatusIcon = style.icon;
  const statusLabel =
    value === "approved" ? "Approved" : value === "rejected" ? "Rejected" : value === "pending" ? "Under Review" : "Not yet reached";

  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-md border p-3 text-left transition-opacity active:opacity-70 ${style.border} ${style.bg}`}
    >
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-background text-xs font-bold">
        {index}
      </span>
      <Icon className="h-5 w-5 shrink-0 text-muted-foreground" />
      <div className="flex-1">
        <p className="text-sm font-medium">{stage.label}</p>
        <p className="text-xs text-muted-foreground">{stage.description}</p>
      </div>
      <span className={`flex items-center gap-1 text-xs font-semibold ${style.iconColor}`}>
        <StatusIcon className="h-3.5 w-3.5" /> {statusLabel}
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
    </button>
  );
}

function PhotoSourceOptions({
  onTakePhoto,
  onChooseGallery,
}: {
  onTakePhoto: () => void;
  onChooseGallery: () => void;
}) {
  return (
    <>
      <button
        type="button"
        className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent"
        onClick={onTakePhoto}
      >
        <Camera className="h-4 w-4" /> Take Photo
      </button>
      <button
        type="button"
        className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent"
        onClick={onChooseGallery}
      >
        <ImageIcon className="h-4 w-4" /> Choose from Gallery
      </button>
    </>
  );
}

function PhotoUploadCircle({
  file,
  existingUrl,
  onChange,
  label,
}: {
  file: File | null;
  existingUrl?: string;
  onChange: (f: File) => void;
  label: string;
}) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const previewUrl = file ? URL.createObjectURL(file) : (existingUrl ?? null);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" className="flex flex-col items-center gap-2">
          <span className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-border bg-muted">
            {previewUrl ? (
              <img src={previewUrl} alt={label} className="h-full w-full object-cover" />
            ) : (
              <Camera className="h-8 w-8 text-muted-foreground" />
            )}
          </span>
          <span className="text-xs font-medium text-primary">{label}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="center" className="w-48 p-1">
        <PhotoSourceOptions
          onTakePhoto={() => {
            setOpen(false);
            cameraRef.current?.click();
          }}
          onChooseGallery={() => {
            setOpen(false);
            galleryRef.current?.click();
          }}
        />
      </PopoverContent>
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="user"
        className="hidden"
        onChange={(e) => e.target.files?.[0] && onChange(e.target.files[0])}
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => e.target.files?.[0] && onChange(e.target.files[0])}
      />
    </Popover>
  );
}

function DropzoneUpload({
  file,
  existingUrl,
  onChange,
  label,
}: {
  file: File | null;
  existingUrl?: string;
  onChange: (f: File) => void;
  label: string;
}) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const previewUrl = file ? URL.createObjectURL(file) : (existingUrl ?? null);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="flex h-32 w-full flex-col items-center justify-center gap-1 rounded-md border-2 border-dashed border-border bg-muted text-center"
        >
          {previewUrl ? (
            <img src={previewUrl} alt={label} className="h-full w-full rounded-md object-cover" />
          ) : (
            <>
              <Camera className="h-6 w-6 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">{label}</span>
            </>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="center" className="w-48 p-1">
        <PhotoSourceOptions
          onTakePhoto={() => {
            setOpen(false);
            cameraRef.current?.click();
          }}
          onChooseGallery={() => {
            setOpen(false);
            galleryRef.current?.click();
          }}
        />
      </PopoverContent>
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => e.target.files?.[0] && onChange(e.target.files[0])}
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => e.target.files?.[0] && onChange(e.target.files[0])}
      />
    </Popover>
  );
}

function IntakeForm({ onSubmitted }: { onSubmitted: () => void }) {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-heading text-2xl font-bold">Become a Driver</h1>
        <p className="text-sm text-muted-foreground">
          Fill in your details and upload required documents. An admin will review your application.
        </p>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {STAGES.map((stage, i) => (
          <div
            key={stage.key}
            className={`flex flex-col items-center gap-1 rounded-md p-2 text-center ${
              i === 0 ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
            }`}
          >
            <stage.icon className="h-5 w-5" />
            <span className="text-[10px] font-medium">{stage.label}</span>
          </div>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Step 1: Personal Information</CardTitle>
        </CardHeader>
        <CardContent>
          <PersonalInfoForm onSubmitted={onSubmitted} />
        </CardContent>
      </Card>
    </div>
  );
}

function PersonalInfoForm({
  application,
  onSubmitted,
}: {
  application?: DriverApplication;
  onSubmitted: () => void;
}) {
  const { user } = useAuth();
  const isEdit = !!application;
  const existingPhone = application?.mobile ?? user?.phone;
  const [fullName, setFullName] = useState(application?.full_name ?? user?.full_name ?? "");
  const [country, setCountry] = useState<Country>(
    () => (existingPhone ? parsePhoneE164(existingPhone).country : DEFAULT_COUNTRY),
  );
  const [localNumber, setLocalNumber] = useState(
    () => (existingPhone ? parsePhoneE164(existingPhone).localNumber : ""),
  );
  const [phoneError, setPhoneError] = useState<string>();
  const [age, setAge] = useState(application?.age ? String(application.age) : "");
  const [nationalId, setNationalId] = useState(application?.national_id ?? "");
  const [photo, setPhoto] = useState<File | null>(null);
  const [nationalIdPhoto, setNationalIdPhoto] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const ageNum = Number(age);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName.trim()) {
      toast.error("Please enter your full name");
      return;
    }
    if (!isValidEgyptianLocalNumber(localNumber)) {
      toast.error("Enter a valid Egyptian mobile number");
      return;
    }
    if (!(ageNum >= 21 && ageNum <= 65)) {
      toast.error("Age must be between 21 and 65");
      return;
    }
    if (!nationalId.trim()) {
      toast.error("Please enter your National ID number");
      return;
    }
    if (!isEdit && !photo) {
      toast.error("Please upload your photo");
      return;
    }
    if (!isEdit && !nationalIdPhoto) {
      toast.error("Please upload your National ID photo");
      return;
    }
    setIsSubmitting(true);
    try {
      const [photoRes, idPhotoRes] = await Promise.all([
        photo ? uploadFile(photo) : null,
        nationalIdPhoto ? uploadFile(nationalIdPhoto) : null,
      ]);
      const phoneE164 = toE164(country.dialCode, localNumber);
      if (phoneE164 !== user?.phone) {
        await updateProfile({ phone: phoneE164 });
      }
      if (isEdit) {
        await DriverApplicationEntity.update(application!.id, {
          full_name: fullName,
          mobile: phoneE164,
          age: ageNum,
          national_id: nationalId,
          ...(photoRes ? { photo_url: photoRes.file_url } : {}),
          ...(idPhotoRes
            ? {
                national_id_photo_url: idPhotoRes.file_url,
                national_id_back_photo_url: idPhotoRes.file_url,
                driving_license_photo_url: idPhotoRes.file_url,
              }
            : {}),
          stage_personal_info: "pending",
        });
        toast.success("Personal info updated! Waiting for admin review.");
      } else {
        await DriverApplicationEntity.create({
          user_id: user!.id,
          full_name: fullName,
          mobile: phoneE164,
          age: ageNum,
          national_id: nationalId,
          photo_url: photoRes!.file_url,
          national_id_photo_url: idPhotoRes!.file_url,
          national_id_back_photo_url: idPhotoRes!.file_url,
          driving_license_photo_url: idPhotoRes!.file_url,
          address: "N/A",
          has_nfc_phone: "false",
          status: "pending",
          stage: "personal_info",
          stage_personal_info: "pending",
          stage_car_info: "not_submitted",
          stage_training: "not_started",
          stage_interview: "not_started",
        });
        toast.success("Application submitted! Waiting for admin review.");
      }
      onSubmitted();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save personal info");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div className="flex justify-center">
        <PhotoUploadCircle
          file={photo}
          existingUrl={application?.photo_url}
          onChange={setPhoto}
          label={isEdit ? "Change Photo" : "Upload Photo *"}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="fullName">
          Full Name <span className="text-destructive">*</span>
        </Label>
        <Input id="fullName" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
      </div>

      <div className="space-y-1.5">
        <Label>
          Mobile Number <span className="text-destructive">*</span>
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
              setPhoneError("Enter a valid Egyptian mobile number");
            }
          }}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="age">
          Age <span className="text-destructive">*</span>
        </Label>
        <Input
          id="age"
          type="number"
          min={21}
          max={65}
          required
          value={age}
          onChange={(e) => setAge(e.target.value)}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="nationalId">
          National ID number <span className="text-destructive">*</span>
        </Label>
        <Input id="nationalId" required value={nationalId} onChange={(e) => setNationalId(e.target.value)} />
      </div>

      <div className="space-y-1.5">
        <Label>
          National ID photo {!isEdit && <span className="text-destructive">*</span>}
        </Label>
        <DropzoneUpload
          file={nationalIdPhoto}
          existingUrl={application?.national_id_photo_url}
          onChange={setNationalIdPhoto}
          label={isEdit ? "Change National ID photo" : "Upload National ID photo"}
        />
      </div>

      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? "Saving..." : isEdit ? "Save Changes" : "Submit Application"}
      </Button>
    </form>
  );
}

function CarDetailsForm({
  applicationId,
  initial,
  onSubmitted,
}: {
  applicationId: string;
  initial?: DriverApplication;
  onSubmitted: () => void;
}) {
  const isEdit = initial?.stage_car_info !== "not_submitted";
  const [make, setMake] = useState(initial?.car_make ?? "");
  const [model, setModel] = useState(initial?.car_model ?? "");
  const [year, setYear] = useState(initial?.car_year ? String(initial.car_year) : "");
  const [plate, setPlate] = useState(initial?.car_plate ?? "");
  const [carPhoto, setCarPhoto] = useState<File | null>(null);
  const [licenceFront, setLicenceFront] = useState<File | null>(null);
  const [licenceBack, setLicenceBack] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const hasLicenceFront = !!licenceFront || !!initial?.car_licence_photo_front_url;
  const hasLicenceBack = !!licenceBack || !!initial?.car_licence_photo_back_url;
  const formValid = make.trim() && model.trim() && year && plate.trim() && hasLicenceFront && hasLicenceBack;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!formValid) return;
    setIsSubmitting(true);
    try {
      const [carPhotoRes, licenceFrontRes, licenceBackRes] = await Promise.all([
        carPhoto ? uploadFile(carPhoto) : null,
        licenceFront ? uploadFile(licenceFront) : null,
        licenceBack ? uploadFile(licenceBack) : null,
      ]);
      await DriverApplicationEntity.update(applicationId, {
        car_make: make,
        car_model: model,
        car_year: Number(year),
        car_plate: plate,
        ...(carPhotoRes ? { car_photo_url: carPhotoRes.file_url } : {}),
        ...(licenceFrontRes ? { car_licence_photo_front_url: licenceFrontRes.file_url } : {}),
        ...(licenceBackRes ? { car_licence_photo_back_url: licenceBackRes.file_url } : {}),
        stage_car_info: "pending",
      });
      toast.success(isEdit ? "Car details updated!" : "Car details submitted!");
      onSubmitted();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save car details");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div className="space-y-1.5">
        <Label htmlFor="carMake">
          Car Make <span className="text-destructive">*</span>
        </Label>
        <Input id="carMake" required value={make} onChange={(e) => setMake(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="carModel">
          Car Model <span className="text-destructive">*</span>
        </Label>
        <Input id="carModel" required value={model} onChange={(e) => setModel(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="carYear">
          Year <span className="text-destructive">*</span>
        </Label>
        <Input
          id="carYear"
          type="number"
          min={2010}
          max={new Date().getFullYear() + 1}
          required
          value={year}
          onChange={(e) => setYear(e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="carPlate">
          License Plate <span className="text-destructive">*</span>
        </Label>
        <Input id="carPlate" required value={plate} onChange={(e) => setPlate(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label>
          Vehicle License (Front) <span className="text-destructive">*</span>
        </Label>
        <DropzoneUpload
          file={licenceFront}
          existingUrl={initial?.car_licence_photo_front_url}
          onChange={setLicenceFront}
          label="Upload vehicle license (front)"
        />
      </div>
      <div className="space-y-1.5">
        <Label>
          Vehicle License (Back) <span className="text-destructive">*</span>
        </Label>
        <DropzoneUpload
          file={licenceBack}
          existingUrl={initial?.car_licence_photo_back_url}
          onChange={setLicenceBack}
          label="Upload vehicle license (back)"
        />
      </div>
      <div className="space-y-1.5">
        <Label>Car photo (optional)</Label>
        <DropzoneUpload file={carPhoto} existingUrl={initial?.car_photo_url} onChange={setCarPhoto} label="Upload car photo" />
      </div>
      <Button type="submit" className="w-full" disabled={!formValid || isSubmitting}>
        {isSubmitting ? "Saving..." : isEdit ? "Save Changes" : "Submit Car Details"}
      </Button>
    </form>
  );
}
