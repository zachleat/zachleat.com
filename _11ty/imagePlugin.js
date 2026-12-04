import fs from "node:fs";
import path from "node:path";
import Image, { eleventyImageTransformPlugin } from "@11ty/eleventy-img";
import { getImageColors } from "@11ty/image-color";
import { getCreatedTimestamp } from "@11ty/eleventy/utils/git";
import Sparkline from "sparkline-svg";

const SIZES_INLINE = "(min-width: 75em) 44.5625em, (min-width: 61.25em) 40.6875em, (min-width: 41.25em) 36.8125em, 96vw";

const ONE_DAY = 24*60*60*1000;
const DEFAULT_CACHEBUSTER = "_20260908";
const CACHE_DURATION = process.env.ELEVENTY_RUN_MODE === "serve" ? "30d" : "1d";

// Same geometry as sparkline-svg, but stretched over at least `minRange` so small wiggles stay small.
function getMinRangePath(values, minRange, width, height) {
	let round = number => Math.round(number * 100) / 100;
	let numbers = values.map(Number);
	let min = Math.min(...numbers);
	let range = Math.max(Math.max(...numbers) - min, minRange);
	let getY = value => round(height - (value - min) / range * height);

	// one point has no run to divide by, so hold it flat across the full width
	if(numbers.length === 1) {
		return `M 0,${getY(numbers[0])} L ${width},${getY(numbers[0])}`;
	}

	let lastIndex = numbers.length - 1;
	let points = numbers.map((value, index) => `${round(index / lastIndex * width)},${getY(value)}`);

	return `M ${points.join(" L ")}`;
}

async function imageFactory(src, options = {}) {
	options = Object.assign({},{
		widths: ["auto"],
		formats: ["avif", "jpeg"],
		failOnError: false,
		transformOnRequest: process.env.ELEVENTY_RUN_MODE === "serve",
		urlPath: "/img/built/",
		outputDir: "./_site/img/built/",
		sharpAvifOptions: {},
		cacheOptions: {
			duration: CACHE_DURATION,
		},
	}, options);

	// @11ty/eleventy-img
	return {
		options,
		metadata: await Image(src, options),
	}
}

function getFullUrlFromPath(path) {
	let domain = "https://www.zachleat.com";
	return domain + path;
}

export function getImageServiceAvatarUrl(url) {
	return `https://v1.image.11ty.dev/${encodeURIComponent(url)}/jpeg/72/`;
}

export function getOpenGraphImageUrl(url, format = "") {
	let u = new URL(url);

	return `https://v1.opengraph.11ty.dev/${encodeURIComponent(u.toString())}/${format ? `auto/${format}/` : ""}`;
}

async function opengraphImageHtmlWithClass(targetUrl, alt = "", cls = "") {
	let fullUrl = getOpenGraphImageUrl(targetUrl);

	let options = {
		// careful, AVIF here is a little slow!
		formats: ["webp", "jpeg"],
		widths: [375, 650], // 1200 is not used, max rendered size is about 450px.
		statsOnly: true,
		urlFormat: function({width, format}) {
			let size;
			if(width <= 400) {
				size = "small";
			} else if(width <= 700) {
				size = "medium";
			} else {
				size = "auto";
			}

			return `${fullUrl}${size}/${format}/`;
		}
	};

	let stats = await Image(fullUrl, {
		...options,
		imageMetadataOverride: { width: 1200, height: 630 }
	});

	return Image.generateHTML(stats, {
		alt: alt ?? `OpenGraph image for ${targetUrl}`,
		loading: "lazy",
		decoding: "async",
		sizes: "(min-width: 64em) 50vw, 100vw",
		class: cls || "",
		"eleventy:ignore": "",
	});
}

function getScreenshotUrl(fullUrl, options = {}) {
	let o = [];
	for(let key in options) {
		o.push(`_${key}:${options[key]}`);
	}
	let suffix = "";
	if(o.length > 0) {
		suffix = o.join("") + "/";
	}
	return `https://screenshot.11ty.app/${encodeURIComponent(fullUrl)}/opengraph/${suffix}`;
}
function getScreenshotUrlFromPath(path, options, cacheBustOverride) {
	let u = new URL(getFullUrlFromPath(path));

	// bust cache for the screenshot target URL, useful when the open graph images need a refresh
	u.searchParams.set("cache", cacheBustOverride || DEFAULT_CACHEBUSTER);

	return getScreenshotUrl(u.toString(), options);
}

async function screenshotImageHtmlFullUrl(targetUrl) {
	let fullUrl = getScreenshotUrl(targetUrl);
	let options = {
		// format here is static
		formats: ["jpeg"],
		widths: ["auto"],
		statsOnly: true,
		urlFormat: function() {
			return fullUrl;
		}
	};

	let stats = await Image(fullUrl, {
		...options,
		imageMetadataOverride: { width: 1200, height: 630 }
	});

	return Image.generateHTML(stats, {
		alt: `Screenshot image for ${targetUrl}`,
		loading: "lazy",
		decoding: "async",
		class: "",
		"eleventy:ignore": "",
	});
}

export async function getFilteredImageColors(target) {
	if(process.env.ELEVENTY_RUN_MODE !== "build") {
		return [];
	}

	try {
		let colors = await getImageColors(target);
		return colors.filter(c => {
			// colors with good contrast with light text or extra good with dark text (white is boring)
			return (c.contrast.light >= 4.5 || c.contrast.dark > 7) && c.colorjs.oklch.l < .95;
		}).sort((a, b) => {
			// lightest + chroma colors first
			return (b.colorjs.oklch.l + b.colorjs.oklch.c) - (a.colorjs.oklch.l + a.colorjs.oklch.c);
		});
	} catch(e) {
		console.warn(`Error fetching colors for ${target}`, e.message);
		return [];
	}
}

export default function(eleventyConfig) {
	let TEMP_DIR = ".cache/@11ty/img/";
	let IMAGE_OUTPUT_DIR = path.join(eleventyConfig.directories.output, "img/built/");
	let USE_TEMP_DIR = process.env.ELEVENTY_RUN_MODE === "build" && Boolean(process.env.PRODUCTION_BUILD);

	eleventyConfig.addPlugin(eleventyImageTransformPlugin, {
		urlPath: "/img/built/",
		// go through .cache on production builds
		outputDir: USE_TEMP_DIR ? TEMP_DIR : IMAGE_OUTPUT_DIR,
		failOnError: false,
		formats: ["svg", "avif", "jpeg"],
		svgShortCircuit: true,
		htmlOptions: {
			imgAttributes: {
				loading: "lazy",
				decoding: "async",
				sizes: SIZES_INLINE
			},
			pictureAttributes: {},
		}
	});

	if(USE_TEMP_DIR) {
		// copy .cache to output folder
		eleventyConfig.on("eleventy.after", () => {
			fs.cpSync(TEMP_DIR, IMAGE_OUTPUT_DIR, { recursive: true });
		});
	}


	// Only one image format, and return only the URL
	eleventyConfig.addAsyncShortcode("getUrlForImage", async (src, width = "auto", format = "auto") => {
		let options = {
			eleventyConfig,
			formats: [ format ],
			widths: [ width ],
		};
		let { metadata } = await imageFactory(src, options);
		let outputFormat = Object.keys(metadata).pop();
		return metadata[outputFormat][0].url;
	});

	/* Hosted image service to optimize webmention photos */
	eleventyConfig.addLiquidFilter("eleventyImageServiceAvatar", getImageServiceAvatarUrl);

	// Screenshots
	eleventyConfig.addLiquidShortcode("screenshotImageHtmlFullUrl", screenshotImageHtmlFullUrl);
	// Universal, not Liquid-only: web/opengraph.njk calls these too.
	eleventyConfig.addShortcode("rawScreenshotImageFromFullUrl", function(fullUrl, options) {
		return getScreenshotUrl(fullUrl, options);
	});
	eleventyConfig.addShortcode("rawScreenshotImage", function(postUrl, options) {
		return getScreenshotUrlFromPath(postUrl, options);
	});

	// Used to add eleventy:ignore to opengraph images that aren’t yet available for image optimization (would result in 404 not found opengraph images)
	function isRecentDate(date) {
		return (Date.now() - date.getTime()) < ONE_DAY*60;
	}
	eleventyConfig.addFilter("shouldSkipOpenGraphImageOptimization", async post => {
		return isRecentDate(post.date);
	});
	eleventyConfig.addLiquidShortcode("ogImageSource", async function({url, inputPath, date}) {
		let cacheBustOverride;

		if(isRecentDate(date)) {
			let hasGitCreatedTimestamp = Boolean(await getCreatedTimestamp(inputPath));
			if(!hasGitCreatedTimestamp) {
				// if not checked into git
				return "";
			} else if(process.env.PRODUCTION_BUILD) {
				// recent posts have a cache bust specific to the latest build time (race condition, atomic deploys no longer exist apparently)
				cacheBustOverride = `_p${Date.now()}`;
			}
		}

		return getScreenshotUrlFromPath(`/opengraph/?page=${encodeURIComponent(url)}`, undefined, cacheBustOverride);
	});

	eleventyConfig.addShortcode("sparklineDataUri", function sparkline(values, width, height, color, strokeWidth = 1, minRange = 0) {
		if(typeof values === "string") {
			values = values.split(",");
		}

		let line = new Sparkline.default(values || []);
		line.setViewBoxHeight(height);
		line.setViewBoxWidth(width);
		line.setStrokeWidth(strokeWidth);

		if(color) {
			line.setStroke(color || "#000000");
		}

		// The library plots points across the full viewBox, so strokes at the
		// minimum/maximum values (or the first/last points) are clipped in half by
		// the SVG edges. Inset the drawing by expanding the viewBox to fit the stroke.
		let inset = strokeWidth / 2;
		let svg = line.outerHTML
			.replace(`viewBox="0 0 ${width} ${height}"`, `viewBox="${-inset} ${-inset} ${width + strokeWidth} ${height + strokeWidth}"`)
			// round joins/caps keep miter spikes inside the inset, and a non-scaling stroke stays even when the SVG stretches
			.replace(/<path\b/g, `$& stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"`);

		if(minRange > 0 && values.length > 0) {
			svg = svg.replace(/ d="[^"]*"/, ` d="${getMinRangePath(values, minRange, width, height)}"`);
		}

		return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
	});

	eleventyConfig.addShortcode("barChartDataUri", function barChart(values, width, height, color) {
		if(typeof values === "string") {
			values = values.split(",");
		}
		values = (values || []).map(Number);

		let max = Math.max(0, ...values);
		let barWidth = values.length ? width / values.length : 0;
		// gaps would eat most of a bar narrower than 4 units, so dense charts draw as a solid histogram
		let gap = barWidth >= 4 ? 1 : 0;
		let bars = values.map((value, index) => {
			// zero draws as a 1-unit line so empty periods still read as part of the chart
			let barHeight = Math.max(max > 0 ? value / max * height : 0, 1);
			let round = n => Math.round(n * 100) / 100;
			return `<rect x="${round(index * barWidth + gap / 2)}" y="${round(height - barHeight)}" width="${round(Math.max(barWidth - gap, 0))}" height="${round(barHeight)}"/>`;
		}).join("");

		let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" fill="${color || "#000000"}">${bars}</svg>`;
		return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
	});
};

export {
	screenshotImageHtmlFullUrl,
	opengraphImageHtmlWithClass as opengraphImageHtml,
};

