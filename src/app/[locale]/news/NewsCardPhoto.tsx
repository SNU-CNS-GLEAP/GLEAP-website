"use client";

function markPortrait(image: HTMLImageElement | null) {
  if (image) image.toggleAttribute("data-portrait", image.naturalHeight > image.naturalWidth);
}

export function NewsCardPhoto({ src }: { src: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={markPortrait}
      onLoad={(event) => markPortrait(event.currentTarget)}
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      className="absolute inset-0 h-full w-full object-cover data-[portrait]:object-[center_75%]"
    />
  );
}
