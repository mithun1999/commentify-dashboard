import type { Control, FieldPath, FieldValues } from 'react-hook-form'
import {
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
} from '@/components/ui/form'
import { SelectDropdown } from '@/components/select-dropdown'
import {
  CHECKS_PER_DAY_OPTIONS,
  checksPerDayHint,
  type AgentOutput,
  type ChecksPerDay,
} from '../utils/checks-per-day'

interface ChecksPerDayFieldProps<T extends FieldValues> {
  control: Control<T>
  /** What this platform's agent posts. */
  noun: AgentOutput
}

/** Every commenting form uses this, so they all explain the limit the same way. */
export function ChecksPerDayField<
  T extends FieldValues & { checksPerDay: ChecksPerDay },
>({ control, noun }: ChecksPerDayFieldProps<T>) {
  return (
    <FormField
      control={control}
      name={'checksPerDay' as FieldPath<T>}
      render={({ field }) => (
        <FormItem className='max-w-xl'>
          <FormLabel className='text-foreground font-semibold'>
            Check for New Posts
          </FormLabel>
          <div className='w-44'>
            <SelectDropdown
              onValueChange={(v) => {
                if (v) field.onChange(v)
              }}
              defaultValue={field.value}
              items={CHECKS_PER_DAY_OPTIONS}
              isControlled={true}
            />
          </div>
          <FormDescription>
            {checksPerDayHint(field.value, noun)}
          </FormDescription>
        </FormItem>
      )}
    />
  )
}
