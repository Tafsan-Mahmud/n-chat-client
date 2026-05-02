"use client";

import * as React from "react";
import {
  useMemo,
  useState,
  useCallback,
  useRef,
  useEffect,
  useDeferredValue,
} from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
  CommandGroup,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Country, CountryData } from "@/public/country";
import { FixedSizeList } from "react-window";

interface CountryOption {
  value: string;
  label: string;
  callCode: string;
  id: string;
}

interface CountrySelectProps {
  err: boolean;
  value: string | null;
  onChange: (selectedOption: CountryOption | null) => void;
}

const ITEM_HEIGHT = 36;
const MAX_LIST_HEIGHT = 252; // exactly 7 items × 36px

const CountrySelect: React.FC<CountrySelectProps> = ({ err, value, onChange }) => {
  const [open, setOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const deferredSearchValue = useDeferredValue(searchValue);

  const countryOptions: CountryOption[] = useMemo(() =>
    Country.map((country: CountryData) => ({
      value: country.name,
      label: country.name,
      id: country.id,
      callCode: country.callingCode,
    })), []);

  const countryMap = useMemo(() =>
    new Map(countryOptions.map((o) => [o.value, o])),
    [countryOptions]);

  const selectedOptionLabel = useMemo(() =>
    value ? countryMap.get(value)?.label ?? "Select country..." : "Select country...",
    [value, countryMap]);

  const filteredOptions = useMemo(() => {
    if (!deferredSearchValue) return countryOptions;
    const q = deferredSearchValue.toLowerCase();
    return countryOptions.filter((o) => o.label.toLowerCase().includes(q));
  }, [countryOptions, deferredSearchValue]);

  const listRef = useRef<FixedSizeList>(null);

  useEffect(() => {
    if (open && listRef.current && value && filteredOptions.length > 0) {
      const idx = filteredOptions.findIndex((o) => o.value === value);
      if (idx !== -1) requestAnimationFrame(() => listRef.current?.scrollToItem(idx, "center"));
    }
  }, [open, value, filteredOptions]);

  const handleSelect = useCallback((currentValue: string) => {
    onChange(countryMap.get(currentValue) ?? null);
    setOpen(false);
    setSearchValue("");
  }, [onChange, countryMap]);

  const Row = useCallback(({ index, style }: { index: number; style: React.CSSProperties }) => {
    const option = filteredOptions[index];
    if (!option) return null;
    const isSelected = value === option.value;
    return (
      <CommandItem
        key={option.id}
        value={option.value}
        onSelect={() => handleSelect(option.value)}
        style={style}
        className={cn(
          "flex items-center gap-2 px-2 rounded-sm text-sm cursor-pointer select-none",
          "text-text-base",
          // hover
          "aria-selected:bg-surface-hover aria-selected:text-text-base",
          // selected
          isSelected && "!bg-primary-soft text-text-base"
        )}
      >
        <Check className={cn("w-4 h-4 shrink-0 text-primary", isSelected ? "opacity-100" : "opacity-0")} />
        {option.label}
      </CommandItem>
    );
  }, [filteredOptions, handleSelect, value]);

  return (
    <Popover open={open} onOpenChange={setOpen}>

      <PopoverTrigger asChild>

        {/* Trigger — matches SelectTrigger style */}
        <button
          type="button"
          aria-expanded={open}
          style={err ? { borderColor: "var(--danger)" } : {}}
          className={cn(
            "flex w-full items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm outline-none",
            "bg-surface border-input-border",
            "hover:bg-surface-hover",
            "focus-visible:border-input-focus focus-visible:ring-2 focus-visible:ring-input-focus/30",
            "transition-[color,box-shadow]",
            "disabled:cursor-not-allowed disabled:opacity-50",
            "h-9",
            value ? "text-text-base" : "text-text-subtle"
          )}
        >
          <span className="truncate">{selectedOptionLabel}</span>
          <ChevronsUpDown className="w-4 h-4 text-text-subtle shrink-0 opacity-50" />
        </button>
      </PopoverTrigger>

      <PopoverContent

        className={cn(
          // match SelectContent style
          "p-0 pt-1  w-[var(--radix-popover-trigger-width)]",
          "bg-surface border border-border-base rounded-md shadow-md",
          "text-text-base"
        )}
      >
        <Command className="bg-transparent">

          {/* Search input */}
          <CommandInput
            placeholder="Search country..."
            value={searchValue}
            onValueChange={setSearchValue}
            className=" text-text-base placeholder:text-text-subtle shadow-none text-sm"
          />

          <CommandList
            // ── Kill CommandList's own overflow so only FixedSizeList scrolls ──
            className="overflow-hidden max-h-none"
          >
            {filteredOptions.length === 0 ? (
              <CommandEmpty className="py-6 text-center text-sm text-text-subtle">
                No country found.
              </CommandEmpty>
            ) : (
              <CommandGroup className="p-1 overflow-hidden">
                <FixedSizeList
                  ref={listRef}
                  height={Math.min(filteredOptions.length * ITEM_HEIGHT, MAX_LIST_HEIGHT)}
                  itemCount={filteredOptions.length}
                  itemSize={ITEM_HEIGHT}
                  width="100%"
                  className="country-list-scroll"
                  style={{ overflowX: "hidden" }} // only vertical scroll, no horizontal
                >
                  {Row}
                </FixedSizeList>
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};

export default CountrySelect;