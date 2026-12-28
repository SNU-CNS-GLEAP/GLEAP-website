type PortraitCrop = {
  position: string;
  zoom: number;
  sourceAspect: number;
};

// These adjustments frame the original photos inside the roster thumbnails.
export const portraitCrops: Record<string, PortraitCrop | undefined> = {
  "/members/14용현정.jpg": { position: "55% 75%", zoom: 1.1, sourceAspect: 845 / 843 },
  "/members/14원동현.jpg": { position: "50% 59%", zoom: 1.28, sourceAspect: 1733 / 1731 },
  "/members/14김희주.jpg": { position: "54% 50%", zoom: 1, sourceAspect: 1 },
  "/members/14박정민.jpg": { position: "58% 50%", zoom: 1, sourceAspect: 1 },
  "/members/14박준형.jpg": { position: "45% 45%", zoom: 1, sourceAspect: 1 },
  "/members/14배영주.jpg": { position: "44% 58%", zoom: 1.32, sourceAspect: 1 },
  "/members/14민현기.jpg": { position: "0% 50%", zoom: 1, sourceAspect: 1 },
  "/members/14신재훈.jpg": { position: "72% 50%", zoom: 1, sourceAspect: 1 },
  "/members/14양정윤.jpg": { position: "0% 48%", zoom: 1.04, sourceAspect: 1 },
  "/members/14오석훈.jpg": { position: "56% 0%", zoom: 1.28, sourceAspect: 1294 / 1318 },
  "/members/15고주형.jpg": { position: "50% 42%", zoom: 1, sourceAspect: 827 / 1063 },
  "/members/15김도현.jpg": { position: "56% 30%", zoom: 1.25, sourceAspect: 1400 / 1491 },
  "/members/15김민채.jpg": { position: "0% 0%", zoom: 1, sourceAspect: 1 },
  "/members/15김성민.jpg": { position: "100% 70%", zoom: 1, sourceAspect: 1 },
  "/members/15문현호.jpg": { position: "32% 38%", zoom: 1, sourceAspect: 1 },
  "/members/15서채원.jpg": { position: "44% 28%", zoom: 1.44, sourceAspect: 2922 / 4000 },
  "/members/15이다인.jpg": { position: "46% 0%", zoom: 1, sourceAspect: 3040 / 1748 },
  "/members/15정지혜.jpg": { position: "53% 19%", zoom: 1.25, sourceAspect: 1601 / 1600 },
  "/members/15차혜린.jpg": { position: "52% 41%", zoom: 1, sourceAspect: 591 / 787 },
  "/members/15한수민.jpg": { position: "50% 46%", zoom: 1.43, sourceAspect: 1170 / 1540 },
};
