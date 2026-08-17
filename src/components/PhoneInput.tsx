import { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { COUNTRIES, DEFAULT_COUNTRY, countryFlag, stripLeadingZero, type Country } from "@/lib/phone";

interface PhoneInputProps {
  country: Country;
  onCountryChange: (c: Country) => void;
  localNumber: string;
  onLocalNumberChange: (v: string) => void;
  error?: string;
  onBlur?: () => void;
}

export function PhoneInput({
  country,
  onCountryChange,
  localNumber,
  onLocalNumberChange,
  error,
  onBlur,
}: PhoneInputProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return COUNTRIES;
    return COUNTRIES.filter(
      (c) => c.name.toLowerCase().includes(q) || c.dialCode.includes(q),
    );
  }, [search]);

  return (
    <div>
      <div className="flex gap-2">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="flex h-10 items-center gap-1 rounded-md border border-input bg-background px-3 text-sm"
            >
              <span>{countryFlag(country)}</span>
              <span>+{country.dialCode}</span>
              <ChevronDown className="h-3.5 w-3.5 opacity-60" />
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-64 p-2">
            <Input
              autoFocus
              placeholder="Search country..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="mb-2"
            />
            <div className="max-h-60 overflow-y-auto">
              {filtered.map((c) => (
                <button
                  key={c.iso2}
                  type="button"
                  className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent"
                  onClick={() => {
                    onCountryChange(c);
                    setOpen(false);
                    setSearch("");
                  }}
                >
                  <span>{countryFlag(c)}</span>
                  <span className="flex-1 truncate">{c.name}</span>
                  <span className="text-muted-foreground">+{c.dialCode}</span>
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>
        <Input
          inputMode="numeric"
          placeholder="10 1234 5678"
          value={localNumber}
          onChange={(e) => onLocalNumberChange(e.target.value.replace(/\D/g, ""))}
          onBlur={() => {
            onLocalNumberChange(stripLeadingZero(localNumber));
            onBlur?.();
          }}
          className="flex-1"
        />
      </div>
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  );
}

export { DEFAULT_COUNTRY };
