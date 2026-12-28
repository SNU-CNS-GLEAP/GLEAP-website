const previewTitle = /^(?:로컬\s*미리보기|local\s+preview\b|\[(?:테스트|test|preview)\]|(?:테스트\s*(?:글|게시글)|test\s+post)(?:\s|:|$))/i;

export function isPreviewNews(post: { titleKo: string; titleEn: string | null }) {
  return previewTitle.test(post.titleKo.trim()) || previewTitle.test(post.titleEn?.trim() ?? "");
}

export function newsTypeLabel(type: string) {
  return type.replace(/저널\s+클럽/g, "저널클럽");
}
