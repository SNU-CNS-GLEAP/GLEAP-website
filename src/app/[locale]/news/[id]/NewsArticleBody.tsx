import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { parseImageSrc } from "@/lib/image-width";
import { ArticlePhotos } from "./ArticlePhotos";
import { readArticlePhotos, rehypeArticlePhotos } from "./article-photos";
import styles from "./article.module.css";

const markdownComponents: Components = {
  h1: ({ children }) => <h2>{children}</h2>,
  h2: ({ children }) => <h3>{children}</h3>,
  h3: ({ children }) => <h4>{children}</h4>,
  h4: ({ children }) => <h5>{children}</h5>,
  h5: ({ children }) => <h6>{children}</h6>,
  a: ({ href, title, children }) => <a href={href} title={title} target="_blank" rel="noopener noreferrer">{children}</a>,
  ul: ({ children }) => <ul className="list-disc space-y-2 pl-6">{children}</ul>,
  ol: ({ children, start }) => <ol start={start} className="list-decimal space-y-2 pl-6">{children}</ol>,
  blockquote: ({ children }) => <blockquote className="border-l-2 border-accent bg-surface px-5 py-4 text-muted">{children}</blockquote>,
  code: ({ className, children }) => <code className={`rounded bg-surface px-1 py-0.5 text-sm ${className ?? ""}`}>{children}</code>,
  pre: ({ children }) => <pre className="max-w-full overflow-x-auto bg-surface p-4">{children}</pre>,
  table: ({ children }) => (
    <div className="max-w-full overflow-x-auto">
      <table className="w-full border-collapse [&_td]:border [&_td]:border-border [&_td]:p-2 [&_th]:border [&_th]:border-border [&_th]:bg-surface [&_th]:p-2">{children}</table>
    </div>
  ),
  img: ({ src: rawSrc, alt, title }) => {
    const { src } = parseImageSrc(String(rawSrc ?? ""));
    if (!src) return null;
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt ?? ""} title={title} className={styles.inlinePhoto} />;
  },
};

export function NewsArticleBody({ text, lang, locale }: { text: string; lang?: string; locale: string }) {
  return (
    <div className={`${styles.body} mt-10 text-[17px] leading-[1.8] text-[#344054]`} lang={lang} data-article-body>
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeArticlePhotos]} components={{
        ...markdownComponents,
        div: ({ node, children }) => {
          if (!node?.properties.dataArticlePhotos) return <div>{children}</div>;
          const photos = readArticlePhotos(node);
          return photos.length ? <ArticlePhotos photos={photos} locale={locale} /> : null;
        },
      }}>{text}</ReactMarkdown>
    </div>
  );
}
