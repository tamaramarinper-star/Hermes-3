import { SearchView } from "@/components/b2b/search-view";

export const metadata = { title: "Buscador de negocios", robots: { index: false, follow: false } };

export default function Buscar() {
  return <SearchView />;
}
