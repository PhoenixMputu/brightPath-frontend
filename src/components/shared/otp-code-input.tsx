"use client";

import { REGEXP_ONLY_DIGITS } from "input-otp";

import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { VERIFICATION_CODE_LENGTH } from "@/schemas/auth";

type OtpCodeInputProps = {
  id: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  /** Called once all six digits are typed or pasted. */
  onComplete: () => void;
  ref: React.Ref<HTMLInputElement>;
  disabled?: boolean;
  invalid?: boolean;
  "aria-describedby"?: string;
};

/** The 6-digit code field (3 + 3 digits) used by every emailed code. */
export function OtpCodeInput({ invalid, ...props }: OtpCodeInputProps) {
  return (
    <InputOTP
      {...props}
      maxLength={VERIFICATION_CODE_LENGTH}
      pattern={REGEXP_ONLY_DIGITS}
      autoComplete="one-time-code"
      autoFocus
      aria-invalid={invalid}
      containerClassName="gap-2 sm:gap-3"
    >
      {[
        [0, 1, 2],
        [3, 4, 5],
      ].map((group, groupIndex) => (
        <div key={groupIndex} className="contents">
          {groupIndex > 0 && <InputOTPSeparator className="text-muted-foreground" />}
          <InputOTPGroup>
            {group.map((index) => (
              <InputOTPSlot
                key={index}
                index={index}
                aria-invalid={invalid}
                className="size-11 text-lg tabular-nums sm:size-12"
              />
            ))}
          </InputOTPGroup>
        </div>
      ))}
    </InputOTP>
  );
}
