import { View } from 'react-native';

import { addDays, formatDate, isValidISODate, today } from '@/lib/dates';
import { Chip, Field, Row } from './ui';

/**
 * Cross-platform date input (YYYY-MM-DD) with quick-pick chips.
 * Avoids native date-picker dependencies so it works identically on web, iOS and Android.
 */
export function DateField({
  label,
  value,
  onChange,
  quick = [
    { label: 'Hoy', days: 0 },
    { label: 'Ayer', days: -1 },
  ],
  clearable = true,
}: {
  label: string;
  value?: string;
  onChange: (v: string | undefined) => void;
  quick?: { label: string; days: number }[];
  clearable?: boolean;
}) {
  const invalid = !!value && !isValidISODate(value);
  return (
    <View style={{ gap: 6 }}>
      <Field
        label={label}
        value={value ?? ''}
        placeholder="AAAA-MM-DD"
        onChangeText={(t) => onChange(t.trim() ? t.trim() : undefined)}
        error={invalid ? 'Formato esperado: AAAA-MM-DD' : undefined}
        hint={value && !invalid ? formatDate(value) : undefined}
        maxLength={10}
        autoCorrect={false}
      />
      <Row wrap style={{ gap: 6 }}>
        {quick.map((q) => {
          const v = addDays(today(), q.days);
          return <Chip key={q.label} label={q.label} selected={value === v} onPress={() => onChange(v)} />;
        })}
        {clearable && value ? <Chip label="Quitar" icon="close" onPress={() => onChange(undefined)} /> : null}
      </Row>
    </View>
  );
}
