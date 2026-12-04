export function leftpad(str, length = 3) {
	let padding = Array.from({length}).map(t => "0").join("");
	return (padding + str).slice(-1 * length);
}

// Where a value first appears along a sparkline (or the center of its bar), as a 0–1 fraction of its width.
function getPointPosition(counts, value, isBar) {
	let index = counts.indexOf(value);
	if(isBar) {
		return Math.round((index + .5) / counts.length * 1000) / 1000;
	}
	return counts.length > 1 ? Math.round(index / (counts.length - 1) * 1000) / 1000 : 0.5;
}

// A sparkline's or bar chart's low, high, start and end, with where each sits on the graph (for tiny-trend.html).
export function getSparkLabels(counts = [], chart = "line") {
	let isBar = chart === "bar";
	if(!counts.length) {
		return null;
	}

	let min = Math.min(...counts);
	let max = Math.max(...counts);
	let start = counts[0];
	let end = counts.at(-1);
	// a point's height on the graph, 0 at the bottom to 1 at the top (sparkline-svg draws from 0, not the low)
	let getY = value => max > 0 ? Math.round(value / max * 1000) / 1000 : 0.5;

	return {
		min,
		max,
		start,
		end,
		minX: getPointPosition(counts, min, isBar),
		maxX: getPointPosition(counts, max, isBar),
		// a bar's low label goes under the baseline, since the bar fills the space below its top
		minY: isBar ? 0 : getY(min),
		startY: getY(start),
		endY: getY(end),
	};
}
