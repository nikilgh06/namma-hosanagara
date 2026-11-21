import { Suspense } from 'react';
import UserLoginForm from './UserLoginForm';
import { getT } from '@/lib/i18n/server';

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t('userLogin.metaTitle') };
}

export default function UserLoginPage() {
  return (
    <Suspense>
      <UserLoginForm />
    </Suspense>
  );
}
