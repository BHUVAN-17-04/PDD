import { Redirect } from 'expo-router';

export default function ForgotPinRedirect() {
  return <Redirect href="/auth/reset-pin" />;
}
