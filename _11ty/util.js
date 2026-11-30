export function leftpad(str, length = 3) {
	let padding = Array.from({length}).map(t => "0").join("");
	return (padding + str).slice(-1 * length);
}

/* Date utilities */
const ONE_DAY = 24*60*60*1000;

export function getEndDateFromWeekNumber(year, weekNumber) {
	let startOfYear = new Date(year, 0 , 1);
	let timeDiffMs = (weekNumber + 1) * 7 * ONE_DAY;
	return new Date(startOfYear.getTime() + timeDiffMs - 1);
}

export function getDayOfYear(date) {
	let startOfYear = new Date(date.getFullYear(), 0 , 1);
	return Math.floor((date.getTime() - startOfYear.getTime()) / ONE_DAY);
}

export function getWeekOfYear(date) {
	return Math.floor(getDayOfYear(date) / 7);
}

// Where a value first appears along a sparkline, as a 0–1 fraction of its width.
function getPointPosition(counts, value) {
	let index = counts.indexOf(value);
	return counts.length > 1 ? Math.round(index / (counts.length - 1) * 1000) / 1000 : 0.5;
}

// A sparkline's low, high, start and end, with where each sits on the graph (for spark-labeled.html).
export function getSparkLabels(counts = []) {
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
		minX: getPointPosition(counts, min),
		maxX: getPointPosition(counts, max),
		minY: getY(min),
		startY: getY(start),
		endY: getY(end),
	};
}
