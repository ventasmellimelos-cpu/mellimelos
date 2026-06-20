import { useEffect, useState } from "react";
import { Link } from "react-router";
import { ArrowRight, BookOpen } from "lucide-react";
import { useSeo } from "@/hooks/useSeo";

interface BlogPost {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  author: string;
  category: string;
  tags: string[];
  coverImage: string | null;
  publishedAt: string;
  createdAt: string;
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("es-AR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function Blog() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useSeo({
    title: "Blog | Melli Melos — Consejos y Novedades de Ropa de Bebé",
    description:
      "Consejos de moda bebé, guías de tallas, cuidado de prendas y novedades de la temporada. El blog de Melli Melos.",
    path: "/blog",
  });

  useEffect(() => {
    fetch("/api/blog")
      .then((r) => r.json())
      .then((data: BlogPost[]) => {
        setPosts(data);
        setLoading(false);
      })
      .catch(() => {
        setError("No se pudieron cargar los artículos.");
        setLoading(false);
      });
  }, []);

  return (
    <main className="min-h-screen bg-[#FFF8F0]">
      {/* Header */}
      <section className="pt-24 pb-12 px-4 text-center">
        <p className="text-[#D4A5A5] font-display text-sm tracking-widest uppercase mb-3">
          Blog
        </p>
        <h1 className="font-display text-4xl md:text-5xl text-[#3D2B1F] leading-tight mb-4">
          Consejos para mamás
        </h1>
        <p className="font-body text-[#8B6F5E] max-w-xl mx-auto text-base md:text-lg">
          Guías de tallas, cuidado de prendas y novedades de la temporada.
        </p>
      </section>

      <section className="max-w-6xl mx-auto px-4 pb-24">
        {loading && (
          <div className="flex justify-center py-20">
            <div className="w-8 h-8 border-2 border-[#D4A5A5] border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {error && (
          <p className="text-center text-red-500 font-body py-12">{error}</p>
        )}

        {!loading && !error && posts.length === 0 && (
          <div className="flex flex-col items-center gap-6 py-24 text-center">
            <BookOpen className="w-12 h-12 text-[#D4A5A5] opacity-60" />
            <p className="font-display text-xl text-[#3D2B1F]">
              Próximamente artículos
            </p>
            <p className="font-body text-[#8B6F5E] max-w-sm">
              Todavía no hay publicaciones. Mientras tanto, explorá nuestro
              catálogo de ropa de bebé.
            </p>
            <Link
              to="/catalogo"
              className="inline-flex items-center gap-2 bg-[#D4A5A5] hover:bg-[#C89090] text-white font-body text-sm px-6 py-3 rounded-full transition-colors"
            >
              Ver catálogo <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

        {!loading && !error && posts.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {posts.map((post) => (
              <article
                key={post.id}
                className="group bg-white rounded-2xl border border-[#E8DDD8] overflow-hidden hover:shadow-md transition-shadow"
              >
                {post.coverImage && (
                  <div className="aspect-video overflow-hidden">
                    <img
                      src={post.coverImage}
                      alt={post.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                )}
                {!post.coverImage && (
                  <div className="aspect-video bg-[#FFF0EA] flex items-center justify-center">
                    <BookOpen className="w-10 h-10 text-[#D4A5A5] opacity-40" />
                  </div>
                )}

                <div className="p-5 flex flex-col gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-body uppercase tracking-wide text-[#D4A5A5] bg-[#FFF0EA] px-2 py-0.5 rounded-full">
                      {post.category}
                    </span>
                    <span className="text-xs text-[#B9A89E] font-body">
                      {formatDate(post.publishedAt)}
                    </span>
                  </div>
                  <h2 className="font-display text-lg text-[#3D2B1F] leading-snug group-hover:text-[#D4A5A5] transition-colors">
                    {post.title}
                  </h2>
                  <p className="font-body text-sm text-[#8B6F5E] line-clamp-3 leading-relaxed">
                    {post.excerpt}
                  </p>
                  <Link
                    to={`/blog/${post.slug}`}
                    className="mt-1 inline-flex items-center gap-1.5 text-sm font-body text-[#D4A5A5] hover:text-[#C89090] transition-colors"
                  >
                    Leer artículo <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
