interface ToggleSwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
  size?: 'sm' | 'md';
}

export function ToggleSwitch({
  checked,
  onChange,
  label,
  disabled = false,
  size = 'md',
}: ToggleSwitchProps) {
  const isSm = size === 'sm';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex shrink-0 items-center rounded-full border transition-colors duration-150 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
        isSm ? 'h-5 w-9' : 'h-6 w-11'
      } ${
        checked
          ? 'bg-[#1D4ED8] border-[#1D4ED8]'
          : 'bg-[#CBD5E1] border-[#CBD5E1] dark:bg-[#2A3446] dark:border-[#3A465C]'
      }`}
    >
      <span
        aria-hidden="true"
        className={`inline-block rounded-full bg-white shadow-xs transition-transform duration-150 ease-out ${
          isSm ? 'h-3.5 w-3.5' : 'h-4.5 w-4.5'
        } ${
          checked
            ? isSm
              ? 'translate-x-4.5'
              : 'translate-x-5.5'
            : 'translate-x-0.5'
        }`}
      />
    </button>
  );
}
