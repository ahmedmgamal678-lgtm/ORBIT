import { Nav } from "./Nav";
import { Footer } from "./Footer";
import { ScrollMotion } from "./ScrollMotion";

export function Page({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Nav />
      <main>
        <ScrollMotion>{children}</ScrollMotion>
      </main>
      <Footer />
    </>
  );
}
