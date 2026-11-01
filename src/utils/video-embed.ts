import { type EmbedField, isFilled } from "@prismicio/client";

import { getVimeoEmbedUrl } from "@/utils/vimeo";

export type VideoEmbed = {
	src: string;
	/** Width ÷ height, so vertical videos (Shorts, reels) keep their shape. */
	aspectRatio: number;
	title: string;
};

const DEFAULT_ASPECT_RATIO = 16 / 9;

/**
 * YouTube ids are 11 characters; this covers watch, youtu.be, embed, Shorts
 * and live links — whichever one the editor happened to copy.
 */
function getYouTubeId(embed: EmbedField): string | null {
	if (!isFilled.embed(embed)) return null;

	const sources = [embed.embed_url ?? "", embed.html ?? ""];

	for (const source of sources) {
		const match = source.match(
			/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/))([\w-]{11})/,
		);
		if (match) return match[1];
	}

	return null;
}

/**
 * youtube-nocookie keeps YouTube from setting cookies until the video plays.
 * Autoplay only works muted, and looping a single video needs `playlist` set
 * to its own id. `rel=0` keeps the end screen to the same channel.
 */
function getYouTubeEmbedUrl(videoId: string, autoplay: boolean): string {
	const params = autoplay
		? [
				"autoplay=1",
				"mute=1",
				"loop=1",
				`playlist=${videoId}`,
				"controls=0",
				"playsinline=1",
				"rel=0",
			]
		: ["playsinline=1", "rel=0"];

	return `https://www.youtube-nocookie.com/embed/${videoId}?${params.join("&")}`;
}

/**
 * oEmbed reports the provider's own frame size. Use its ratio when both sides
 * are there; otherwise assume landscape HD.
 */
function getAspectRatio(embed: EmbedField): number {
	if (!isFilled.embed(embed)) return DEFAULT_ASPECT_RATIO;

	const width = Number(embed.width);
	const height = Number(embed.height);

	return width > 0 && height > 0 ? width / height : DEFAULT_ASPECT_RATIO;
}

/**
 * Turn a pasted YouTube or Vimeo link into an iframe source. Returns null for
 * an empty field or any other provider, so the slice renders nothing rather
 * than a broken player.
 */
export function getVideoEmbed(
	embed: EmbedField,
	{ autoplay }: { autoplay: boolean },
): VideoEmbed | null {
	if (!isFilled.embed(embed)) return null;

	const title = embed.title ? String(embed.title) : "Video";
	const aspectRatio = getAspectRatio(embed);

	// YouTube first: the Vimeo parser's html fallback is loose enough that it
	// shouldn't be the one deciding what a YouTube embed is.
	const youTubeId = getYouTubeId(embed);
	if (youTubeId) {
		return {
			src: getYouTubeEmbedUrl(youTubeId, autoplay),
			aspectRatio,
			title,
		};
	}

	const vimeoSrc = getVimeoEmbedUrl(embed, { autoplay });
	if (vimeoSrc) return { src: vimeoSrc, aspectRatio, title };

	return null;
}
