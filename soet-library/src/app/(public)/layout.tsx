type LayoutProps = {
  children: React.ReactNode;
};

export default function PublicLayout({ children }: LayoutProps) {
  return (
    <>
      <main className="container mt-4 mb-5">{children}</main>
    </>
  );
}
