import { Linking, Platform } from 'react-native';

export const FEEDBACK_EMAIL = 'info@ecr-academy.com';
export const APP_VERSION = '1.0.0';

/** Opens the user's mail app with a pre-filled feedback message */
export function openFeedback() {
  const subject = encodeURIComponent('Comentarios sobre la app Postulaciones ECR');
  const body = encodeURIComponent(
    [
      '¡Hola! Estos son mis comentarios sobre la app:',
      '',
      '¿Qué te gustó?',
      '',
      '¿Qué te resultó confuso o no funcionó?',
      '',
      '¿Qué te gustaría que tuviera?',
      '',
      '---',
      `Versión ${APP_VERSION} · ${Platform.OS}`,
    ].join('\n'),
  );
  return Linking.openURL(`mailto:${FEEDBACK_EMAIL}?subject=${subject}&body=${body}`);
}
