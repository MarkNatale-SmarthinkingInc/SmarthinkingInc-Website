import type { Content } from "@prismicio/client";
import type { SliceComponentProps } from "@prismicio/react";
import type { CSSProperties, FC } from "react";

import { getVideoEmbed } from "@/utils/video-embed";

/**
 * Props for `VideoPlayerBlock`.
 */
export type VideoPlayerBlockProps =
  SliceComponentProps<Content.VideoPlayerBlockSlice>;

/**
 * Component for "VideoPlayerBlock" Slices.
 *
 * The exception to the site's autoplay rule: a normal YouTube/Vimeo player
 * with its own play button, controls and sound, for videos meant to be
 * watched rather than looped in the background.
 */
const VideoPlayerBlock: FC<VideoPlayerBlockProps> = ({ slice }) => {
  const video = getVideoEmbed(slice.primary.video, { autoplay: false });
  if (!video) return null;

  return (
    <figure
      className="video-block"
      style={{ "--video-ratio": video.aspectRatio } as CSSProperties}
    >
      <iframe
        src={video.src}
        title={video.title}
        loading="lazy"
        allow="autoplay; fullscreen; picture-in-picture; encrypted-media; web-share"
        allowFullScreen
      />
    </figure>
  );
};

export default VideoPlayerBlock;
