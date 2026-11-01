import type { Content } from "@prismicio/client";
import type { SliceComponentProps } from "@prismicio/react";
import type { CSSProperties, FC } from "react";

import { getVideoEmbed } from "@/utils/video-embed";

/**
 * Props for `VideoAutoplayBlock`.
 */
export type VideoAutoplayBlockProps =
  SliceComponentProps<Content.VideoAutoplayBlockSlice>;

/**
 * Component for "VideoAutoplayBlock" Slices.
 *
 * Silent, looping, chromeless — the same decorative treatment as every other
 * video on the site. `.video-embed` makes the iframe ignore clicks so a stray
 * tap can't pause it.
 */
const VideoAutoplayBlock: FC<VideoAutoplayBlockProps> = ({ slice }) => {
  const video = getVideoEmbed(slice.primary.video, { autoplay: true });
  if (!video) return null;

  return (
    <figure
      className="video-block video-embed"
      style={{ "--video-ratio": video.aspectRatio } as CSSProperties}
    >
      <iframe
        src={video.src}
        title={video.title}
        loading="lazy"
        allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
      />
    </figure>
  );
};

export default VideoAutoplayBlock;
