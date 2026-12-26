import type { Element, ElementContent, Root, RootContent } from "hast";
import { parseImageSrc } from "@/lib/image-width";

export type ArticlePhoto = {
  src: string;
  alt: string;
  caption?: string;
  href?: string;
};

function isImage(node: RootContent): node is Element & { tagName: "img" } {
  return node.type === "element" && node.tagName === "img";
}

function isPhoto(node: RootContent): node is Element & { tagName: "img" | "a" } {
  return isImage(node) || (node.type === "element" && node.tagName === "a" && node.children.length === 1 && isImage(node.children[0]));
}

function groupPhotoNodes<Content extends RootContent>(nodes: Content[]): (Content | Element)[] {
  const blocks: (Content | Element)[] = [];
  let photos: Element[] = [];

  function flushPhotos() {
    if (!photos.length) return;
    blocks.push({ type: "element", tagName: "div", properties: { dataArticlePhotos: true }, children: photos });
    photos = [];
  }

  for (const node of nodes) {
    if (node.type === "element" && node.tagName === "p" && node.children.some(isPhoto)) {
      let text: ElementContent[] = [];
      function flushText() {
        if (text.some((part) => part.type !== "text" || part.value.trim())) {
          flushPhotos();
          blocks.push({ ...node, children: text });
        }
        text = [];
      }

      for (const part of node.children) {
        if (isPhoto(part)) {
          flushText();
          photos.push(part);
        } else {
          text.push(part);
        }
      }
      flushText();
    } else if (photos.length && node.type === "text" && !node.value.trim()) {
      continue;
    } else {
      flushPhotos();
      if (node.type === "element" && ["blockquote", "ul", "ol", "li"].includes(node.tagName)) {
        node.children = groupPhotoNodes(node.children);
      }
      blocks.push(node);
    }
  }
  flushPhotos();
  return blocks;
}

export function rehypeArticlePhotos() {
  return (tree: Root) => { tree.children = groupPhotoNodes(tree.children); };
}

export function readArticlePhotos(node: Element): ArticlePhoto[] {
  return node.children.flatMap((child) => {
    if (!isPhoto(child)) return [];
    const image = isImage(child) ? child : child.children[0];
    if (!isImage(image)) return [];

    const { src } = parseImageSrc(String(image.properties.src ?? ""));
    if (!src) return [];
    const alt = image.properties.alt?.trim() ?? "";
    const caption = String(image.properties.title ?? "").trim() || alt;
    const href = child.tagName === "a" ? child.properties.href : undefined;
    return [{ src, alt, caption, href }];
  });
}
