import { Nav } from "./Nav";
import { Footer } from "./Footer";

export function Page({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Nav />
      <main>
{children}
      </main>
      <Footer />
    </>
  );
}
