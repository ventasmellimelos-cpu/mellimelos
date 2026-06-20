import { useEffect, useState } from "react";
import { useParams, Link } from "react-router";
import { ArrowLeft, Calendar, User, Tag } from "lucide-react";
import { useSeo } from "@/hooks/useSeo";

interface BlogPostData {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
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

function useJsonLdBlogPosting(post: BlogPostData | null) {
  useEffect(() => {
    if (!post) return;
    const id = "jsonld-blog-posting";
    let script = document.querySelector<HTMLScriptElement>(`script#${id}`);
    if (!script) {
      script = document.createElement("script");
      script.id = id;
      script.type = "application/ld+json";
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: post.title,
      description: post.excerpt,
      image: post.coverImage ?? undefined,
      author: {
        "@type": "Person",
        name: post.author,
      },
      publisher: {
        "@type": "Organization",
        name: "Melli Melos",
        url: "https://www.mellimelos.site",
      },
      datePublished: post.publishedAt,
      dateModified: post.createdAt,
      mainEntityOfPage: {
        "@type": "WebPage",
        "@id": `https://www.mellimelos.site/blog/${post.slug}`,
      },
    });
    return () => {
      script?.remove();
    };
  }, [post]);
}

export default function BlogPost() {
  const { slug } = useParams<{ slug: string }>();
  const [post, setPost] = useState<BlogPostData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useSeo({
    title: post
      ? `${post.title} | Melli Melos Blog`
      : "Artículo | Melli Melos Blog",
    description: post?.excerpt,
    path: `/blog/${slug ?? ""}`,
  });

  useJsonLdBlogPosting(post);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setNotFound(false);
    fetch(`/api/blog/${encodeURIComponent(slug)}`)
      .then(async (r) => {
        if (r.status === 404) {
          setNotFound(true);
          setLoading(false);
          return;
        }
        const data: BlogPostData = await r.json();
        setPost(data);
        setLoading(false);
      })
      .catch(() => {
        setNotFound(true);
        setLoading(false);
      });
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FFF8F0] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[#D4A5A5] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (notFound || !post) {
    return (
      <main className="min-h-screen bg-[#FFF8F0] flex flex-col items-center justify-center gap-6 px-4 text-center">
        <p className="font-display text-2xl text-[#3D2B1F]">
          Artículo no encontrado
        </p>
        <Link
          to="/blog"
          className="inline-flex items-center gap-2 text-[#D4A5A5] font-body text-sm hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> Volver al blog
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#FFF8F0]">
      {/* Cover image */}
      {post.coverImage && (
        <div className="w-full max-h-[480px] overflow-hidden">
          <img
            src={post.coverImage}
            alt={post.title}
            className="w-full h-full object-cover"
          />
        </div>
      )}

      <article className="max-w-3xl mx-auto px-4 py-16">
        {/* Back */}
        <Link
          to="/blog"
          className="inline-flex items-center gap-1.5 text-sm font-body text-[#8B6F5E] hover:text-[#D4A5A5] transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" /> Blog
        </Link>

        {/* Category badge */}
        <span className="inline-block text-xs font-body uppercase tracking-wide text-[#D4A5A5] bg-[#FFF0EA] border border-[#E8DDD8] px-3 py-1 rounded-full mb-4">
          {post.category}
        </span>

        {/* Title */}
        <h1 className="font-display text-3xl md:text-4xl lg:text-5xl text-[#3D2B1F] leading-tight mb-6">
          {post.title}
        </h1>

        {/* Meta */}
        <div className="flex flex-wrap items-center gap-4 text-sm font-body text-[#8B6F5E] mb-8 pb-8 border-b border-[#E8DDD8]">
          <span className="flex items-center gap-1.5">
            <User className="w-4 h-4" /> {post.author}
          </span>
          <span className="flex items-center gap-1.5">
            <Calendar className="w-4 h-4" /> {formatDate(post.publishedAt)}
          </span>
          {post.tags.length > 0 && (
            <span className="flex items-center gap-1.5">
              <Tag className="w-4 h-4" />
              {post.tags.join(", ")}
            </span>
          )}
        </div>

        {/* Content — rendered as prose */}
        <div
          className="prose prose-stone prose-lg max-w-none
            prose-headings:font-display prose-headings:text-[#3D2B1F]
            prose-p:font-body prose-p:text-[#5C4033] prose-p:leading-relaxed
            prose-a:text-[#D4A5A5] prose-a:no-underline hover:prose-a:underline
            prose-strong:text-[#3D2B1F]
            prose-li:font-body prose-li:text-[#5C4033]"
          dangerouslySetInnerHTML={{ __html: post.content }}
        />
      </article>
    </main>
  );
}
