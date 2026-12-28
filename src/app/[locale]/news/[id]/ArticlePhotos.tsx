"use client";

import { useEffect, useRef, useState } from "react";
import type { ArticlePhoto } from "./article-photos";
import styles from "./article.module.css";

type Size = { width: number; height: number };

export function ArticlePhotos({ photos, locale }: { photos: ArticlePhoto[]; locale: string }) {
  const [sizes, setSizes] = useState<Record<number, Size>>({});
  const [expanded, setExpanded] = useState<ArticlePhoto>();
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const en = locale === "en";
  const enlargeLabel = en ? "Enlarge photo" : "사진 크게 보기";
  const closeLabel = en ? "Close photo" : "사진 닫기";
  const pairs = new Set<number>();

  for (let i = 0; i < photos.length - 1; i++) {
    const first = sizes[i];
    const second = sizes[i + 1];
    if (first && second && first.height > first.width && second.height > second.width) {
      pairs.add(i);
      pairs.add(++i);
    }
  }

  useEffect(() => {
    if (expanded && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [expanded]);

  function readSize(index: number, image: HTMLImageElement) {
    const { naturalWidth: width, naturalHeight: height } = image;
    if (width && height) {
      setSizes((current) => current[index]?.width === width && current[index]?.height === height
        ? current
        : { ...current, [index]: { width, height } });
    }
  }

  return (
    <div className={styles.photos} data-article-photos>
      {photos.map((photo, index) => {
        const size = sizes[index];
        const framed = size && (size.width <= size.height || size.width < 720);

        return (
          <figure key={`${index}-${photo.src}`} className={styles.figure} data-paired={pairs.has(index) ? "" : undefined}>
            <button
              type="button"
              className={styles.photoButton}
              data-framed={framed ? "" : undefined}
              aria-haspopup="dialog"
              aria-label={photo.alt || photo.caption ? `${enlargeLabel} – ${photo.alt || photo.caption}` : enlargeLabel}
              onClick={(event) => {
                opener.current = event.currentTarget;
                setExpanded(photo);
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.src}
                alt={photo.alt}
                loading="lazy"
                decoding="async"
                ref={(image) => { if (image?.complete) readSize(index, image); }}
                onLoad={(event) => readSize(index, event.currentTarget)}
              />
            </button>
            {(photo.caption || photo.href) && (
              <figcaption className={styles.caption}>
                {photo.caption}
                {photo.href && <a className={photo.caption ? "ml-2" : undefined} href={photo.href} target="_blank" rel="noopener noreferrer">{en ? "Photo link" : "사진 링크"}</a>}
              </figcaption>
            )}
          </figure>
        );
      })}

      <dialog
        ref={dialog}
        className={styles.photoDialog}
        aria-label={expanded?.alt || expanded?.caption || enlargeLabel}
        onClose={() => {
          setExpanded(undefined);
          opener.current?.focus({ preventScroll: true });
        }}
        onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
      >
        {expanded && (
          <div className={styles.expandedPhoto}>
            <button type="button" aria-label={closeLabel} className={styles.closePhoto} onClick={() => dialog.current?.close()}>
              <span aria-hidden="true">×</span>
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={expanded.src} alt={expanded.alt} />
          </div>
        )}
      </dialog>
    </div>
  );
}
