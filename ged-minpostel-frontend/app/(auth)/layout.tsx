// Layout des pages d'authentification (pas de sidebar ni header)
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
