import { InputHTMLAttributes } from 'react';

interface RadioProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange'> {
  checked: boolean;
  onCheckedChange?: (checked: boolean) => void;
}

/** The dot is the input's own background, so pixel snapping at fractional zoom keeps it centred in the circle. */
export function Radio({ checked, onCheckedChange, className = '', ...props }: RadioProps) {
  return <input {...props} type="radio" checked={checked} onChange={(event) => onCheckedChange?.(event.target.checked)}
    className={`m-0 h-4 w-4 shrink-0 appearance-none rounded-full border border-radio-border bg-background p-0
      [--radio-dot:theme(colors.primary.foreground)] checked:border-transparent checked:bg-primary
      checked:bg-[radial-gradient(circle,var(--radio-dot)_2.5px,transparent_3.5px)]
      disabled:border-radio-border disabled:bg-transparent disabled:[--radio-dot:theme(colors.foreground.secondary)]
      focus:shadow-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-[var(--ide-Button-default-focusColor)] focus-visible:outline-offset-2
      ${className}`} />;
}
