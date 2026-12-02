//#region src/charts.ts
var e = Math.fround;
function t(t, n, r, i, a, o, s, c) {
	let l = c.map(([t, n, r, i, a, o]) => Object.freeze({
		name: t,
		lab: Object.freeze([
			e(n),
			e(r),
			e(i)
		]),
		x: e(a),
		y: e(o)
	}));
	return Object.freeze({
		name: t,
		ratio: e(n),
		radius: e(r),
		patches: c.length,
		size: i,
		middleGrey: a,
		white: o,
		black: s,
		values: Object.freeze(l)
	});
}
var n = Object.freeze([
	t("Xrite ColorChecker 24 before 2014", 2 / 3, .055, [4, 6], 21, 18, 23, [
		[
			"A1",
			37.986,
			13.555,
			14.059,
			.087,
			.125
		],
		[
			"A2",
			65.711,
			18.13,
			17.81,
			.25,
			.125
		],
		[
			"A3",
			49.927,
			-4.88,
			-21.905,
			.417,
			.125
		],
		[
			"A4",
			43.139,
			-13.095,
			21.905,
			.584,
			.125
		],
		[
			"A5",
			55.112,
			8.844,
			-25.399,
			.751,
			.125
		],
		[
			"A6",
			70.719,
			-33.397,
			-.199,
			.918,
			.125
		],
		[
			"B1",
			62.661,
			36.067,
			57.096,
			.087,
			.375
		],
		[
			"B2",
			40.02,
			10.41,
			-45.964,
			.25,
			.375
		],
		[
			"B3",
			51.124,
			48.239,
			16.248,
			.417,
			.375
		],
		[
			"B4",
			30.325,
			22.976,
			-21.587,
			.584,
			.375
		],
		[
			"B5",
			72.532,
			-23.709,
			57.255,
			.751,
			.375
		],
		[
			"B6",
			71.941,
			19.363,
			67.857,
			.918,
			.375
		],
		[
			"C1",
			28.778,
			14.179,
			-50.297,
			.087,
			.625
		],
		[
			"C2",
			55.261,
			-38.342,
			31.37,
			.25,
			.625
		],
		[
			"C3",
			42.101,
			53.378,
			28.19,
			.417,
			.625
		],
		[
			"C4",
			81.733,
			4.039,
			79.819,
			.584,
			.625
		],
		[
			"C5",
			51.935,
			49.986,
			-14.574,
			.751,
			.625
		],
		[
			"C6",
			51.038,
			-28.631,
			-28.638,
			.918,
			.625
		],
		[
			"D1",
			96.539,
			-.425,
			1.186,
			.087,
			.875
		],
		[
			"D2",
			81.257,
			-.638,
			-.335,
			.25,
			.875
		],
		[
			"D3",
			66.766,
			-.734,
			-.504,
			.417,
			.875
		],
		[
			"D4",
			50.867,
			-.153,
			-.27,
			.584,
			.875
		],
		[
			"D5",
			35.656,
			-.421,
			-1.231,
			.751,
			.875
		],
		[
			"D6",
			20.461,
			-.079,
			-.973,
			.918,
			.875
		]
	]),
	t("Xrite ColorChecker 24 after 2014", 2 / 3, .055, [4, 6], 21, 18, 23, [
		[
			"A1",
			37.54,
			14.37,
			14.92,
			.087,
			.125
		],
		[
			"A2",
			64.66,
			19.27,
			17.5,
			.25,
			.125
		],
		[
			"A3",
			49.32,
			-3.82,
			-22.54,
			.417,
			.125
		],
		[
			"A4",
			43.46,
			-12.74,
			22.72,
			.584,
			.125
		],
		[
			"A5",
			54.94,
			9.61,
			-24.79,
			.751,
			.125
		],
		[
			"A6",
			70.48,
			-32.26,
			-.37,
			.918,
			.125
		],
		[
			"B1",
			62.73,
			35.83,
			56.5,
			.087,
			.375
		],
		[
			"B2",
			39.43,
			10.75,
			-45.17,
			.25,
			.375
		],
		[
			"B3",
			50.57,
			48.64,
			16.67,
			.417,
			.375
		],
		[
			"B4",
			30.1,
			22.54,
			-20.87,
			.584,
			.375
		],
		[
			"B5",
			71.77,
			-24.13,
			58.19,
			.751,
			.375
		],
		[
			"B6",
			71.51,
			18.24,
			67.37,
			.918,
			.375
		],
		[
			"C1",
			28.37,
			15.42,
			-49.8,
			.087,
			.625
		],
		[
			"C2",
			54.38,
			-39.72,
			32.27,
			.25,
			.625
		],
		[
			"C3",
			42.43,
			51.05,
			28.62,
			.417,
			.625
		],
		[
			"C4",
			81.8,
			2.67,
			80.41,
			.584,
			.625
		],
		[
			"C5",
			50.63,
			51.28,
			-14.12,
			.751,
			.625
		],
		[
			"C6",
			49.57,
			-29.71,
			-28.32,
			.918,
			.625
		],
		[
			"D1",
			95.19,
			-1.03,
			2.93,
			.087,
			.875
		],
		[
			"D2",
			81.29,
			-.57,
			.44,
			.25,
			.875
		],
		[
			"D3",
			66.89,
			-.75,
			-.06,
			.417,
			.875
		],
		[
			"D4",
			50.76,
			-.13,
			.14,
			.584,
			.875
		],
		[
			"D5",
			35.63,
			-.46,
			-.48,
			.751,
			.875
		],
		[
			"D6",
			20.64,
			.07,
			-.46,
			.918,
			.875
		]
	]),
	t("Datacolor SpyderCheckr 24 before 2018", 2 / 3, .035, [4, 6], 3, 0, 5, [
		[
			"A1",
			96.04,
			2.16,
			2.6,
			.107,
			.844
		],
		[
			"A2",
			80.44,
			1.17,
			2.05,
			.264,
			.844
		],
		[
			"A3",
			65.52,
			.69,
			1.86,
			.421,
			.844
		],
		[
			"A4",
			49.62,
			.58,
			1.56,
			.579,
			.844
		],
		[
			"A5",
			33.55,
			.35,
			1.4,
			.736,
			.844
		],
		[
			"A6",
			16.91,
			1.43,
			-.81,
			.893,
			.844
		],
		[
			"B1",
			47.12,
			-32.5,
			-28.75,
			.107,
			.615
		],
		[
			"B2",
			50.49,
			53.45,
			-13.55,
			.264,
			.615
		],
		[
			"B3",
			83.61,
			3.36,
			87.02,
			.421,
			.615
		],
		[
			"B4",
			41.05,
			60.75,
			31.17,
			.579,
			.615
		],
		[
			"B5",
			54.14,
			-40.8,
			34.75,
			.736,
			.615
		],
		[
			"B6",
			24.75,
			13.78,
			-49.48,
			.893,
			.615
		],
		[
			"C1",
			60.94,
			38.21,
			61.31,
			.107,
			.385
		],
		[
			"C2",
			37.8,
			7.3,
			-43.04,
			.264,
			.385
		],
		[
			"C3",
			49.81,
			48.5,
			15.76,
			.421,
			.385
		],
		[
			"C4",
			28.88,
			19.36,
			-24.48,
			.579,
			.385
		],
		[
			"C5",
			72.45,
			-23.6,
			60.47,
			.736,
			.385
		],
		[
			"C6",
			71.65,
			23.74,
			72.28,
			.893,
			.385
		],
		[
			"D1",
			70.19,
			-31.9,
			1.98,
			.107,
			.155
		],
		[
			"D2",
			54.38,
			8.84,
			-25.71,
			.264,
			.155
		],
		[
			"D3",
			42.03,
			-15.8,
			22.93,
			.421,
			.155
		],
		[
			"D4",
			48.82,
			-5.11,
			-23.08,
			.579,
			.155
		],
		[
			"D5",
			65.1,
			18.14,
			18.68,
			.736,
			.155
		],
		[
			"D6",
			36.13,
			14.15,
			15.78,
			.893,
			.155
		]
	]),
	t("Datacolor SpyderCheckr 24 after 2018", 2 / 3, .035, [4, 6], 3, 0, 5, [
		[
			"A1",
			96.04,
			2.16,
			2.6,
			.107,
			.844
		],
		[
			"A2",
			80.44,
			1.17,
			2.05,
			.264,
			.844
		],
		[
			"A3",
			65.52,
			.69,
			1.86,
			.421,
			.844
		],
		[
			"A4",
			49.62,
			.58,
			1.56,
			.579,
			.844
		],
		[
			"A5",
			33.55,
			.35,
			1.4,
			.736,
			.844
		],
		[
			"A6",
			16.91,
			1.43,
			-.81,
			.893,
			.844
		],
		[
			"B1",
			47.12,
			-32.5,
			-28.75,
			.107,
			.615
		],
		[
			"B2",
			50.49,
			53.45,
			-13.55,
			.264,
			.615
		],
		[
			"B3",
			83.61,
			3.36,
			87.02,
			.421,
			.615
		],
		[
			"B4",
			41.05,
			60.75,
			31.17,
			.579,
			.615
		],
		[
			"B5",
			54.14,
			-40.8,
			34.75,
			.736,
			.615
		],
		[
			"B6",
			24.75,
			13.78,
			-49.48,
			.893,
			.615
		],
		[
			"C1",
			60.94,
			38.21,
			61.31,
			.107,
			.385
		],
		[
			"C2",
			37.8,
			7.3,
			-43.04,
			.264,
			.385
		],
		[
			"C3",
			49.81,
			48.5,
			15.76,
			.421,
			.385
		],
		[
			"C4",
			28.88,
			19.36,
			-24.48,
			.579,
			.385
		],
		[
			"C5",
			72.45,
			-23.57,
			60.47,
			.736,
			.385
		],
		[
			"C6",
			71.65,
			23.74,
			72.28,
			.893,
			.385
		],
		[
			"D1",
			70.19,
			-31.85,
			1.98,
			.107,
			.155
		],
		[
			"D2",
			54.38,
			8.84,
			-25.71,
			.264,
			.155
		],
		[
			"D3",
			42.03,
			-15.78,
			22.93,
			.421,
			.155
		],
		[
			"D4",
			48.82,
			-5.11,
			-23.08,
			.579,
			.155
		],
		[
			"D5",
			65.1,
			18.14,
			18.68,
			.736,
			.155
		],
		[
			"D6",
			36.13,
			14.15,
			15.78,
			.893,
			.155
		]
	]),
	t("Datacolor SpyderCheckr 48 before 2018", 2 / 3, .035, [8, 6], 21, 24, 29, [
		[
			"A1",
			61.35,
			34.81,
			18.38,
			.071,
			.107
		],
		[
			"A2",
			75.5,
			5.84,
			50.42,
			.071,
			.264
		],
		[
			"A3",
			66.82,
			-25.1,
			23.47,
			.071,
			.421
		],
		[
			"A4",
			60.53,
			-22.6,
			-20.4,
			.071,
			.579
		],
		[
			"A5",
			59.66,
			-2.03,
			-28.46,
			.071,
			.736
		],
		[
			"A6",
			59.15,
			30.83,
			-5.72,
			.071,
			.893
		],
		[
			"B1",
			82.68,
			5.03,
			3.02,
			.175,
			.107
		],
		[
			"B2",
			82.25,
			-2.42,
			3.78,
			.175,
			.264
		],
		[
			"B3",
			82.29,
			2.2,
			-2.04,
			.175,
			.421
		],
		[
			"B4",
			24.89,
			4.43,
			.78,
			.175,
			.579
		],
		[
			"B5",
			25.16,
			-3.88,
			2.13,
			.175,
			.736
		],
		[
			"B6",
			26.13,
			2.61,
			-5.03,
			.175,
			.893
		],
		[
			"C1",
			85.42,
			9.41,
			14.49,
			.279,
			.107
		],
		[
			"C2",
			74.28,
			9.05,
			27.21,
			.279,
			.264
		],
		[
			"C3",
			64.57,
			12.39,
			37.24,
			.279,
			.421
		],
		[
			"C4",
			44.49,
			17.23,
			26.24,
			.279,
			.579
		],
		[
			"C5",
			25.29,
			7.95,
			8.87,
			.279,
			.736
		],
		[
			"C6",
			22.67,
			2.11,
			-1.1,
			.279,
			.893
		],
		[
			"D1",
			92.72,
			1.89,
			2.76,
			.384,
			.107
		],
		[
			"D2",
			88.85,
			1.59,
			2.27,
			.384,
			.264
		],
		[
			"D3",
			73.42,
			.99,
			1.89,
			.384,
			.421
		],
		[
			"D4",
			57.15,
			.57,
			1.19,
			.384,
			.579
		],
		[
			"D5",
			41.57,
			.24,
			1.45,
			.384,
			.736
		],
		[
			"D6",
			25.65,
			1.24,
			.05,
			.384,
			.893
		],
		[
			"E1",
			96.04,
			2.16,
			2.6,
			.616,
			.107
		],
		[
			"E2",
			80.44,
			1.17,
			2.05,
			.616,
			.264
		],
		[
			"E3",
			65.52,
			.69,
			1.86,
			.616,
			.421
		],
		[
			"E4",
			49.62,
			.58,
			1.56,
			.616,
			.579
		],
		[
			"E5",
			33.55,
			.35,
			1.4,
			.616,
			.736
		],
		[
			"E6",
			16.91,
			1.43,
			-.81,
			.616,
			.893
		],
		[
			"F1",
			47.12,
			-32.5,
			-28.75,
			.721,
			.107
		],
		[
			"F2",
			50.49,
			53.45,
			-13.55,
			.721,
			.264
		],
		[
			"F3",
			83.61,
			3.36,
			87.02,
			.721,
			.421
		],
		[
			"F4",
			41.05,
			60.75,
			31.17,
			.721,
			.579
		],
		[
			"F5",
			54.14,
			-40.8,
			34.75,
			.721,
			.736
		],
		[
			"F6",
			24.75,
			13.78,
			-49.48,
			.721,
			.893
		],
		[
			"G1",
			60.94,
			38.21,
			61.31,
			.825,
			.107
		],
		[
			"G2",
			37.8,
			7.3,
			-43.04,
			.825,
			.264
		],
		[
			"G3",
			49.81,
			48.5,
			15.76,
			.825,
			.421
		],
		[
			"G4",
			28.88,
			19.36,
			-24.48,
			.825,
			.579
		],
		[
			"G5",
			72.45,
			-23.6,
			60.47,
			.825,
			.736
		],
		[
			"G6",
			71.65,
			23.74,
			72.28,
			.825,
			.893
		],
		[
			"H1",
			70.19,
			-31.9,
			1.98,
			.929,
			.107
		],
		[
			"H2",
			54.38,
			8.84,
			-25.71,
			.929,
			.264
		],
		[
			"H3",
			42.03,
			-15.8,
			22.93,
			.929,
			.421
		],
		[
			"H4",
			48.82,
			-5.11,
			-23.08,
			.929,
			.579
		],
		[
			"H5",
			65.1,
			18.14,
			18.68,
			.929,
			.736
		],
		[
			"H6",
			36.13,
			14.15,
			15.78,
			.929,
			.893
		]
	]),
	t("Datacolor SpyderCheckr 48 after 2018", 2 / 3, .035, [8, 6], 21, 24, 29, [
		[
			"A1",
			61.35,
			34.81,
			18.38,
			.071,
			.107
		],
		[
			"A2",
			75.5,
			5.84,
			50.42,
			.071,
			.264
		],
		[
			"A3",
			66.82,
			-25.1,
			23.47,
			.071,
			.421
		],
		[
			"A4",
			60.53,
			-22.62,
			-20.4,
			.071,
			.579
		],
		[
			"A5",
			59.66,
			-2.03,
			-28.46,
			.071,
			.736
		],
		[
			"A6",
			59.15,
			30.83,
			-5.72,
			.071,
			.893
		],
		[
			"B1",
			82.68,
			5.03,
			3.02,
			.175,
			.107
		],
		[
			"B2",
			82.25,
			-2.42,
			3.78,
			.175,
			.264
		],
		[
			"B3",
			82.29,
			2.2,
			-2.04,
			.175,
			.421
		],
		[
			"B4",
			24.89,
			4.43,
			.78,
			.175,
			.579
		],
		[
			"B5",
			25.16,
			-3.88,
			2.13,
			.175,
			.736
		],
		[
			"B6",
			26.13,
			2.61,
			-5.03,
			.175,
			.893
		],
		[
			"C1",
			85.42,
			9.41,
			14.49,
			.279,
			.107
		],
		[
			"C2",
			74.28,
			9.05,
			27.21,
			.279,
			.264
		],
		[
			"C3",
			64.57,
			12.39,
			37.24,
			.279,
			.421
		],
		[
			"C4",
			44.49,
			17.23,
			26.24,
			.279,
			.579
		],
		[
			"C5",
			25.29,
			7.95,
			8.87,
			.279,
			.736
		],
		[
			"C6",
			22.67,
			2.11,
			-1.1,
			.279,
			.893
		],
		[
			"D1",
			92.72,
			1.89,
			2.76,
			.384,
			.107
		],
		[
			"D2",
			88.85,
			1.59,
			2.27,
			.384,
			.264
		],
		[
			"D3",
			73.42,
			.99,
			1.89,
			.384,
			.421
		],
		[
			"D4",
			57.15,
			.57,
			1.19,
			.384,
			.579
		],
		[
			"D5",
			41.57,
			.24,
			1.45,
			.384,
			.736
		],
		[
			"D6",
			25.65,
			1.24,
			.05,
			.384,
			.893
		],
		[
			"E1",
			96.04,
			2.16,
			2.6,
			.616,
			.107
		],
		[
			"E2",
			80.44,
			1.17,
			2.05,
			.616,
			.264
		],
		[
			"E3",
			65.52,
			.69,
			1.86,
			.616,
			.421
		],
		[
			"E4",
			49.62,
			.58,
			1.56,
			.616,
			.579
		],
		[
			"E5",
			33.55,
			.35,
			1.4,
			.616,
			.736
		],
		[
			"E6",
			16.91,
			1.43,
			-.81,
			.616,
			.893
		],
		[
			"F1",
			47.12,
			-32.52,
			-28.75,
			.721,
			.107
		],
		[
			"F2",
			50.49,
			53.45,
			-13.55,
			.721,
			.264
		],
		[
			"F3",
			83.61,
			3.36,
			87.02,
			.721,
			.421
		],
		[
			"F4",
			41.05,
			60.75,
			31.17,
			.721,
			.579
		],
		[
			"F5",
			54.14,
			-40.76,
			34.75,
			.721,
			.736
		],
		[
			"F6",
			24.75,
			13.78,
			-49.48,
			.721,
			.893
		],
		[
			"G1",
			60.94,
			38.21,
			61.31,
			.825,
			.107
		],
		[
			"G2",
			37.8,
			7.3,
			-43.04,
			.825,
			.264
		],
		[
			"G3",
			49.81,
			48.5,
			15.76,
			.825,
			.421
		],
		[
			"G4",
			28.88,
			19.36,
			-24.48,
			.825,
			.579
		],
		[
			"G5",
			72.45,
			-23.57,
			60.47,
			.825,
			.736
		],
		[
			"G6",
			71.65,
			23.74,
			72.28,
			.825,
			.893
		],
		[
			"H1",
			70.19,
			-31.85,
			1.98,
			.929,
			.107
		],
		[
			"H2",
			54.38,
			8.84,
			-25.71,
			.929,
			.264
		],
		[
			"H3",
			42.03,
			-15.78,
			22.93,
			.929,
			.421
		],
		[
			"H4",
			48.82,
			-5.11,
			-23.08,
			.929,
			.579
		],
		[
			"H5",
			65.1,
			18.14,
			18.68,
			.929,
			.736
		],
		[
			"H6",
			36.13,
			14.15,
			15.78,
			.929,
			.893
		]
	]),
	t("Datacolor SpyderCheckr Photo", 106 / 150, .059, [8, 6], 24, 21, 29, [
		[
			"A1",
			61.35,
			34.81,
			18.38,
			.068,
			.146
		],
		[
			"A2",
			75.5,
			5.84,
			50.42,
			.068,
			.288
		],
		[
			"A3",
			66.82,
			-25.1,
			23.47,
			.068,
			.429
		],
		[
			"A4",
			60.53,
			-22.62,
			-20.4,
			.068,
			.571
		],
		[
			"A5",
			59.66,
			-2.03,
			-28.46,
			.068,
			.712
		],
		[
			"A6",
			59.15,
			30.83,
			-5.72,
			.068,
			.854
		],
		[
			"B1",
			82.68,
			5.03,
			3.02,
			.168,
			.146
		],
		[
			"B2",
			82.25,
			-2.42,
			3.78,
			.168,
			.288
		],
		[
			"B3",
			82.29,
			2.2,
			-2.04,
			.168,
			.429
		],
		[
			"B4",
			24.89,
			4.43,
			.78,
			.168,
			.571
		],
		[
			"B5",
			25.16,
			-3.88,
			2.13,
			.168,
			.712
		],
		[
			"B6",
			26.13,
			2.61,
			-5.03,
			.168,
			.854
		],
		[
			"C1",
			85.42,
			9.41,
			14.49,
			.268,
			.146
		],
		[
			"C2",
			74.28,
			9.05,
			27.21,
			.268,
			.288
		],
		[
			"C3",
			64.57,
			12.39,
			37.24,
			.268,
			.429
		],
		[
			"C4",
			44.49,
			17.23,
			26.24,
			.268,
			.571
		],
		[
			"C5",
			25.29,
			7.95,
			8.87,
			.268,
			.712
		],
		[
			"C6",
			22.67,
			2.11,
			-1.1,
			.268,
			.854
		],
		[
			"D1",
			92.72,
			1.89,
			2.76,
			.368,
			.146
		],
		[
			"D2",
			88.85,
			1.59,
			2.27,
			.368,
			.288
		],
		[
			"D3",
			73.42,
			.99,
			1.89,
			.368,
			.429
		],
		[
			"D4",
			57.15,
			.57,
			1.19,
			.368,
			.571
		],
		[
			"D5",
			41.57,
			.24,
			1.45,
			.368,
			.712
		],
		[
			"D6",
			25.65,
			1.24,
			.05,
			.368,
			.854
		],
		[
			"E1",
			96.04,
			2.16,
			2.6,
			.632,
			.146
		],
		[
			"E2",
			80.44,
			1.17,
			2.05,
			.632,
			.288
		],
		[
			"E3",
			65.52,
			.69,
			1.86,
			.632,
			.429
		],
		[
			"E4",
			49.62,
			.58,
			1.56,
			.632,
			.571
		],
		[
			"E5",
			33.55,
			.35,
			1.4,
			.632,
			.712
		],
		[
			"E6",
			16.91,
			1.43,
			-.81,
			.632,
			.854
		],
		[
			"F1",
			47.12,
			-32.52,
			-28.75,
			.732,
			.146
		],
		[
			"F2",
			50.49,
			53.45,
			-13.55,
			.732,
			.288
		],
		[
			"F3",
			83.61,
			3.36,
			87.02,
			.732,
			.429
		],
		[
			"F4",
			41.05,
			60.75,
			31.17,
			.732,
			.571
		],
		[
			"F5",
			54.14,
			-40.76,
			34.75,
			.732,
			.712
		],
		[
			"F6",
			24.75,
			13.78,
			-49.48,
			.732,
			.854
		],
		[
			"G1",
			60.94,
			38.21,
			61.31,
			.832,
			.146
		],
		[
			"G2",
			37.8,
			7.3,
			-43.04,
			.832,
			.288
		],
		[
			"G3",
			49.81,
			48.5,
			15.76,
			.832,
			.429
		],
		[
			"G4",
			28.88,
			19.36,
			-24.48,
			.832,
			.571
		],
		[
			"G5",
			72.45,
			-23.57,
			60.47,
			.832,
			.712
		],
		[
			"G6",
			71.65,
			23.74,
			72.28,
			.832,
			.854
		],
		[
			"H1",
			70.19,
			-31.85,
			1.98,
			.932,
			.146
		],
		[
			"H2",
			54.38,
			8.84,
			-25.71,
			.932,
			.288
		],
		[
			"H3",
			42.03,
			-15.78,
			22.93,
			.932,
			.429
		],
		[
			"H4",
			48.82,
			-5.11,
			-23.08,
			.932,
			.571
		],
		[
			"H5",
			65.1,
			18.14,
			18.68,
			.932,
			.712
		],
		[
			"H6",
			36.13,
			14.15,
			15.78,
			.932,
			.854
		]
	])
]);
function r(e) {
	return n[e] ?? n[1];
}
//#endregion
//#region src/deltae.ts
var i = Math.fround, a = i(Math.PI), o = i(6.283185307179586), s = (e) => i(i(e * a) / 180), c = (e) => i(i(e / a) * 180), l = (e) => i(e * e), u = (e) => i(Math.sqrt(e)), d = (e) => i(Math.cos(e)), f = (e) => i(Math.sin(e)), p = (e, t) => i(Math.sqrt(e * e + t * t)), m = i(.17), h = i(.24), g = i(.32), _ = i(.2), v = i(.015), y = i(.045), b = i(1e-6), x = i(6103515625);
function ee(e, t) {
	let [n, r, a] = e.map(i), [ee, S, C] = t.map(i), te = i(n - ee), ne = i(i(n + ee) / 2), re = i(i(p(r, a) + p(S, C)) / 2), ie = re > b ? re : b, w = i(re * re);
	w = i(w * w), w = i(w * w), w = i(w / ie);
	let T = u(i(w / i(w + x))), E = i(1 + i(.5 * i(1 - T))), D = i(r * E), O = i(S * E), k = p(D, a), A = p(O, C), ae = i(k - A), oe = i(i(k + A) / 2), j = i(Math.atan2(a, D)), M = i(Math.atan2(C, O));
	k === 0 && (j = 0), A === 0 && (M = 0), j < 0 && (j = i(o - j)), M < 0 && (M = i(o - M)), j = c(j), M = c(M);
	let N = i(M - j), P = Math.abs(N);
	A === 0 || k === 0 ? N = 0 : P <= 180 || (P > 180 && M <= j ? N = i(N + 360) : P > 180 && M > j && (N = i(N - 360))), P = Math.abs(N);
	let se = i(i(2 * u(i(A * k))) * f(i(s(N) / 2))), F = i(j + M);
	A === 0 || k === 0 || (P <= 180 ? F = i(F / 2) : P > 180 && F < 360 ? F = i(i(F + 360) / 2) : P > 180 && F >= 360 && (F = i(i(F - 360) / 2)));
	let ce = i(i(i(i(1 - i(m * d(s(i(F - 30))))) + i(h * d(i(2 * s(F))))) + i(g * d(i(i(3 * s(F)) + s(6))))) - i(_ * d(i(i(4 * s(F)) - s(63))))), le = i(1 + i(i(v * l(i(ne - 50))) / u(i(20 + l(i(ne - 50)))))), ue = i(1 + i(y * oe)), de = i(1 + i(i(v * oe) * ce)), fe = i(i(-2 * T) * f(i(s(60) * i(Math.exp(-l(i(i(F - 275) / 25))))))), pe = l(i(te / le)), me = l(i(ae / ue)), he = l(i(se / de));
	return u(i(i(i(pe + me) + he) + i(i(fe * i(ae / ue)) * i(se / de))));
}
var S = i(1.2), C = i(2.3), te = i(3.4);
function ne(e) {
	let t = 0, n = 0, r = 0;
	for (let a = 0; a < e.length; a++) t = i(t + e[a]), e[a] > n && (n = i(e[a]), r = a);
	return t = i(t / i(e.length)), {
		avg: t,
		max: n,
		worst: r,
		rating: t <= S ? "very good" : t <= C ? "good" : t <= te ? "passable" : "bad"
	};
}
var re = [
	[
		37.99,
		13.56,
		14.06
	],
	[
		65.71,
		18.13,
		17.81
	],
	[
		49.93,
		-4.88,
		-21.93
	],
	[
		43.14,
		-13.1,
		21.91
	],
	[
		55.11,
		8.84,
		-25.4
	],
	[
		70.72,
		-33.4,
		-.2
	],
	[
		62.66,
		36.07,
		57.1
	],
	[
		40.02,
		10.41,
		-45.96
	],
	[
		51.12,
		48.24,
		16.25
	],
	[
		30.33,
		22.98,
		-21.59
	],
	[
		72.53,
		-23.71,
		57.26
	],
	[
		71.94,
		19.36,
		67.86
	],
	[
		28.78,
		14.18,
		-50.3
	],
	[
		55.26,
		-38.34,
		31.37
	],
	[
		42.1,
		53.38,
		28.19
	],
	[
		81.73,
		4.04,
		79.82
	],
	[
		51.94,
		49.99,
		-14.57
	],
	[
		51.04,
		-28.63,
		-28.64
	],
	[
		96.54,
		-.43,
		1.19
	],
	[
		81.26,
		-.64,
		-.34
	],
	[
		66.77,
		-.73,
		-.5
	],
	[
		50.87,
		-.15,
		-.27
	],
	[
		35.66,
		-.42,
		-1.23
	],
	[
		20.46,
		-.08,
		-.97
	]
];
function ie(e) {
	for (let t of e.patches) Object.freeze(t);
	return Object.freeze(e.patches), Object.freeze(e);
}
var w = Object.freeze({
	colourSpace: "lab",
	anchor: "white",
	smoothness: 0
}), T = ie({
	patches: re.map((e) => ({
		source: e,
		target: e
	})),
	colourSpace: "xyz",
	anchor: "white",
	smoothness: 0
}), E = (e) => e.patches.every((e) => e.source[0] === e.target[0] && e.source[1] === e.target[1] && e.source[2] === e.target[2]), D = Math.fround, O = /* @__PURE__ */ new DataView(/* @__PURE__ */ new ArrayBuffer(4)), k = Object.freeze({
	scale: 1.1920928955078125e-7,
	bias: D(124.22551499),
	a: D(1.498030302),
	b: D(1.72587999),
	c: D(.3520887068)
}), A = D(.6931471805599453), ae = D(1e-8), { bias: oe, a: j, b: M, c: N } = k;
function P(e) {
	O.setFloat32(0, e, !0);
	let t = O.getUint32(0, !0);
	O.setUint32(0, (t & 8388607 | 1056964608) >>> 0, !0);
	let n = O.getFloat32(0, !0);
	return D(D(D(D(D(t) * k.scale) - oe) - D(j * n)) - D(M / D(N + n)));
}
function se(e, t) {
	let n = D(e[0] - t[0]), r = D(e[1] - t[1]), i = D(e[2] - t[2]), a = D(D(D(n * n) + D(r * r)) + D(i * i));
	return D(a * D(A * P(a > ae ? a : ae)));
}
function F(e, t, n) {
	t[n - 1] = n - 1;
	for (let r = 0; r < n; ++r) {
		let i = r;
		for (let t = r + 1; t < n; ++t) Math.abs(e[r + n * t]) > Math.abs(e[r + n * i]) && (i = t);
		t[r] = i;
		let a = e[r + n * i];
		if (e[r + n * i] = e[r + n * r], e[r + n * r] = a, a === 0) return !1;
		for (let t = r + 1; t < n; ++t) e[r + n * t] /= -a;
		if (r !== i) for (let t = r + 1; t < n; ++t) {
			let a = e[t + n * i];
			e[t + n * i] = e[t + n * r], e[t + n * r] = a;
		}
		for (let t = r + 1; t < n; ++t) for (let i = r + 1; i < n; ++i) e[i + n * t] += e[r + t * n] * e[i + r * n];
	}
	return !0;
}
function ce(e, t, n, r) {
	for (let i = 0; i < r - 1; ++i) {
		let a = t[i], o = n[a];
		n[a] = n[i], n[i] = o;
		for (let t = i + 1; t < r; ++t) n[t] += e[i + r * t] * o;
	}
	for (let t = r - 1; t > 0; --t) {
		n[t] /= e[t + r * t];
		let i = n[t];
		for (let a = 0; a < t; ++a) n[a] -= e[t + r * a] * i;
	}
	n[0] /= e[0];
}
function le(e, t, n) {
	let r = new Int32Array(n);
	return F(e, r, n) ? (ce(e, r, t, n), !0) : !1;
}
var ue = (e) => [
	D(e[0]),
	D(e[1]),
	D(e[2])
], de = D(1e-6), fe = (e, t) => D(e / (Math.abs(t) > de ? t : t < 0 || Object.is(t, -0) ? -de : de));
function pe(e, t, n) {
	let r = e.length, i = r + 4, a = e.map((e) => e[0]), o = e.map((e) => e[1]), s = e.map((e) => e[2]), c = t.map((e) => e[0]), l = t.map((e) => e[1]), u = t.map((e) => e[2]), d = new Float32Array(i), f = new Float32Array(i), p = new Float32Array(i);
	d[r + 1] = 1, f[r + 2] = 1, p[r + 3] = 1;
	let m = (e, t, n) => {
		let r = Float64Array.from(e.flat()), i = Float64Array.from(t);
		return le(r, i, t.length) ? (n(i), !0) : !1;
	};
	switch (r) {
		case 0: break;
		case 1:
			d[r + 1] = fe(c[0], a[0]), f[r + 2] = fe(l[0], o[0]), p[r + 3] = fe(u[0], s[0]);
			break;
		case 2:
			m([[1, a[0]], [1, a[1]]], [c[0], c[1]], (e) => {
				d[r] = e[0], d[r + 1] = e[1];
			}) && m([[1, o[0]], [1, o[1]]], [l[0], l[1]], (e) => {
				f[r] = e[0], f[r + 2] = e[1];
			}) && m([[1, s[0]], [1, s[1]]], [u[0], u[1]], (e) => {
				p[r] = e[0], p[r + 3] = e[1];
			});
			break;
		case 3:
			m([
				0,
				1,
				2
			].map((e) => [
				1,
				a[e],
				D(o[e] + s[e])
			]), [
				c[0],
				c[1],
				c[2]
			], (e) => {
				d[r] = e[0], d[r + 1] = e[1], d[r + 2] = e[2], d[r + 3] = e[2];
			}) && m([
				0,
				1,
				2
			].map((e) => [
				1,
				o[e],
				D(a[e] + s[e])
			]), [
				l[0],
				l[1],
				l[2]
			], (e) => {
				f[r] = e[0], f[r + 1] = e[2], f[r + 2] = e[1], f[r + 3] = e[2];
			}) && m([
				0,
				1,
				2
			].map((e) => [
				1,
				s[e],
				D(a[e] + o[e])
			]), [
				u[0],
				u[1],
				u[2]
			], (e) => {
				p[r] = e[0], p[r + 1] = e[2], p[r + 2] = e[2], p[r + 3] = e[1];
			});
			break;
		case 4: {
			let e = Float64Array.from([
				0,
				1,
				2,
				3
			].flatMap((e) => [
				1,
				a[e],
				o[e],
				s[e]
			])), t = /* @__PURE__ */ new Int32Array(4);
			if (!F(e, t, 4)) break;
			for (let [n, i] of [
				[c, d],
				[l, f],
				[u, p]
			]) {
				let a = Float64Array.from(n);
				ce(e, t, a, 4);
				for (let e = 0; e < 4; e++) i[r + e] = a[e];
			}
			break;
		}
		default: {
			let t = new Float64Array(i * i);
			for (let n = 0; n < r; ++n) for (let a = n; a < r; ++a) t[n * i + a] = t[a * i + n] = se(e[a], e[n]);
			for (let e = 0; e < r; ++e) t[e * i + r] = t[r * i + e] = 1, t[e * i + r + 1] = t[(r + 1) * i + e] = a[e], t[e * i + r + 2] = t[(r + 2) * i + e] = o[e], t[e * i + r + 3] = t[(r + 3) * i + e] = s[e];
			if (n > 0 && r > 1) {
				let e = 0;
				for (let n = 0; n < r; ++n) for (let a = 0; a < r; ++a) n !== a && (e += Math.abs(t[n * i + a]));
				let a = D(n * D(e / (r * (r - 1))));
				for (let e = 0; e < r; ++e) t[e * i + e] += a;
			}
			let m = new Int32Array(i);
			if (!F(t, m, i)) break;
			for (let [e, n] of [
				[c, d],
				[l, f],
				[u, p]
			]) {
				let a = new Float64Array(i);
				for (let t = 0; t < r; ++t) a[t] = e[t];
				ce(t, m, a, i);
				for (let e = 0; e < i; ++e) n[e] = a[e];
			}
		}
	}
	return {
		count: r,
		sources: e,
		coeff: [
			d,
			f,
			p
		]
	};
}
var me = D(.18), he = D(1e-6);
function ge(e, t) {
	let n = e.patches.slice(0, 49), r = n.length, i = n.map((e) => ue(e.source)), a = n.map((e) => ue(e.target)), o = 1, s = 1;
	if (e.colourSpace === "xyz") {
		let n = t && t.xyz.length >= r ? t : null, c = i.map((e, t) => n && !n.asTarget ? ue(n.xyz[t]) : Ie(e)), l = a.map((e, t) => n && n.asTarget ? ue(n.xyz[t]) : Ie(e)), u = 1, d = 1;
		if (e.anchor !== "none" && r > 0) {
			let t = 0, n = -34028234663852886e22;
			for (let i = 0; i < r; i++) {
				let r = c[i][1], a = e.anchor === "grey" ? -Math.abs(D(r - me)) : r;
				a > n && (n = a, t = i);
			}
			u = c[t][1], d = l[t][1];
		}
		u <= he && (u = 1), d <= he && (d = 1), o = D(1 / u), s = u, i = c.map((e) => Fe([
			D(e[0] / u),
			D(e[1] / u),
			D(e[2] / u)
		])), a = l.map((e) => Fe([
			D(e[0] / d),
			D(e[1] / d),
			D(e[2] / d)
		]));
	}
	return {
		...pe(i, a, D(e.smoothness)),
		scaleIn: o,
		scaleOut: s
	};
}
function _e(e, t) {
	let n = Math.min(49, t.referenceLab.length, t.measuredLab.length);
	return {
		...e,
		patches: Array.from({ length: n }, (e, n) => {
			let r = t.asTarget ? t.referenceLab[n] : t.measuredLab[n], i = t.asTarget ? t.measuredLab[n] : t.referenceLab[n];
			return {
				source: r,
				target: t.coloursOnly ? [
					r[0],
					i[1],
					i[2]
				] : i
			};
		})
	};
}
function ve(e) {
	return e < .04045 ? e / 12.92 : ((e + .055) / 1.055) ** 2.4;
}
function ye(e) {
	return Math.sign(e) * ve(Math.abs(e));
}
function be(e) {
	let t = Math.abs(e);
	return Math.sign(e) * (t < .0031308 ? t * 12.92 : 1.055 * t ** (1 / 2.4) - .055);
}
var xe = [
	.9642,
	1,
	.8249
], Se = [
	.4360747,
	.3850649,
	.1430804,
	.2225045,
	.7168786,
	.0606169,
	.0139322,
	.0971045,
	.7141733
];
function Ce(e) {
	let [t, n, r, i, a, o, s, c, l] = e, u = a * l - o * c, d = -(i * l - o * s), f = i * c - a * s, p = t * u + n * d + r * f;
	return [
		u / p,
		-(n * l - r * c) / p,
		(n * o - r * a) / p,
		d / p,
		(t * l - r * s) / p,
		-(t * o - r * i) / p,
		f / p,
		-(t * c - n * s) / p,
		(t * a - n * i) / p
	];
}
var we = Ce(Se), Te = 216 / 24389, Ee = 24389 / 27, De = Math.cbrt(Te);
function Oe(e, t) {
	return [
		e[0] * t[0] + e[1] * t[1] + e[2] * t[2],
		e[3] * t[0] + e[4] * t[1] + e[5] * t[2],
		e[6] * t[0] + e[7] * t[1] + e[8] * t[2]
	];
}
var ke = (e) => e > De ? e * e * e : (116 * e - 16) / Ee;
function Ae([e, t, n]) {
	let r = (e + 16) / 116, i = t / 500 + r, a = r - n / 200;
	return Oe(we, [
		ke(i) * xe[0],
		ke(r) * xe[1],
		ke(a) * xe[2]
	]);
}
function je(e) {
	let t = Ae(e);
	return [
		be(t[0]),
		be(t[1]),
		be(t[2])
	];
}
var I = Object.freeze({
	epsilon: D(216 / 24389),
	kappa: D(24389 / 27),
	cbrtEpsilon: D(.20689655172413796),
	white: Object.freeze([
		D(.9642),
		1,
		D(.8249)
	]),
	whiteInverse: Object.freeze([
		D(1 / D(.9642)),
		1,
		D(1 / D(.8249))
	]),
	a: D(1 / 500),
	L: D(1 / 116),
	b: D(-1 / 200)
}), L = I, Me = (e) => D(Math.cbrt(e)), Ne = (e) => e > L.epsilon ? Me(e) : D(D(D(L.kappa * e) + 16) / 116), Pe = (e) => e > L.cbrtEpsilon ? D(D(e * e) * e) : D(D(D(116 * e) - 16) / L.kappa);
function Fe(e) {
	let t = Ne(D(e[0] * L.whiteInverse[0])), n = Ne(D(e[1])), r = Ne(D(e[2] * L.whiteInverse[2]));
	return [
		D(D(116 * n) - 16),
		D(500 * D(t - n)),
		D(-200 * D(r - n))
	];
}
function Ie(e) {
	let t = D(D(e[1] + 0) * L.a), n = D(D(e[0] + 16) * L.L), r = D(D(e[2] + 0) * L.b);
	return [
		D(L.white[0] * Pe(D(t + n))),
		Pe(D(n + D(n * 0))),
		D(L.white[2] * Pe(D(r + n)))
	];
}
var Le = Float32Array.from(Se), Re = Float32Array.from(we), R = Math.fround;
function ze(e, t, n) {
	t[n - 1] = n - 1;
	for (let r = 0; r < n; r++) {
		let i = r;
		for (let t = r + 1; t < n; t++) Math.abs(e[r + n * t]) > Math.abs(e[r + n * i]) && (i = t);
		t[r] = i;
		let a = e[r + n * i];
		if (e[r + n * i] = e[r + n * r], e[r + n * r] = a, a === 0) return !1;
		for (let t = r + 1; t < n; t++) e[r + n * t] /= -a;
		if (r !== i) for (let t = r + 1; t < n; t++) {
			let a = e[t + n * i];
			e[t + n * i] = e[t + n * r], e[t + n * r] = a;
		}
		for (let t = r + 1; t < n; t++) for (let i = r + 1; i < n; i++) e[i + n * t] += e[r + t * n] * e[i + r * n];
	}
	return !0;
}
function Be(e, t, n, r) {
	for (let i = 0; i < r - 1; i++) {
		let a = t[i], o = n[a];
		n[a] = n[i], n[i] = o;
		for (let t = i + 1; t < r; t++) n[t] += e[i + r * t] * o;
	}
	for (let t = r - 1; t > 0; t--) {
		n[t] /= e[t + r * t];
		let i = n[t];
		for (let a = 0; a < t; a++) n[a] -= e[t + r * a] * i;
	}
	n[0] /= e[0];
}
function Ve(e, t) {
	let [n, r, i, a, o, s, c, l] = e.flatMap((e) => [R(e.x), R(e.y)]), [u, d, f, p, m, h, g, _] = t.flatMap((e) => [R(e.x), R(e.y)]), v = Float64Array.of(-n, -r, -1, 0, 0, 0, n * u, r * u, u, 0, 0, 0, -n, -r, -1, n * d, r * d, d, -i, -a, -1, 0, 0, 0, i * f, a * f, f, 0, 0, 0, -i, -a, -1, i * p, a * p, p, -o, -s, -1, 0, 0, 0, o * m, s * m, m, 0, 0, 0, -o, -s, -1, o * h, s * h, h, -c, -l, -1, 0, 0, 0, c * g, l * g, g, 0, 0, 0, -c, -l, -1, c * _, l * _, _, 0, 0, 0, 0, 0, 0, 0, 0, 1), y = /* @__PURE__ */ new Float64Array(9);
	y[8] = 1;
	let b = /* @__PURE__ */ new Int32Array(9);
	return ze(v, b, 9) ? (Be(v, b, y, 9), Float32Array.from(y)) : null;
}
function z(e, t) {
	let n = R(e.x), r = R(e.y), i = R(R(R(n * t[6]) + R(r * t[7])) + t[8]);
	return {
		x: R(R(R(R(n * t[0]) + R(r * t[1])) + t[2]) / i),
		y: R(R(R(R(n * t[3]) + R(r * t[4])) + t[5]) / i)
	};
}
function He(e, t) {
	let n = R(e.x), r = R(e.y), i = R(R(R(n * t[0]) + R(r * t[1])) + t[2]), a = R(R(R(n * t[3]) + R(r * t[4])) + t[5]), o = R(R(R(n * t[6]) + R(r * t[7])) + t[8]), s = R(R(t[0] * o) - R(t[6] * i)), c = R(R(t[1] * o) - R(t[7] * i)), l = R(R(t[3] * o) - R(t[6] * a)), u = R(R(t[4] * o) - R(t[7] * a)), d = R(o * o);
	return R(Math.abs(R(R(s * u) - R(c * l))) / R(d * d));
}
//#endregion
//#region src/measure.ts
var B = Math.fround, Ue = [
	{
		x: 0,
		y: 0
	},
	{
		x: 1,
		y: 0
	},
	{
		x: 1,
		y: 1
	},
	{
		x: 0,
		y: 1
	}
];
function We(e, t) {
	let n = B(e - 10), r = B(t - 10);
	return [
		{
			x: 10,
			y: 10
		},
		{
			x: n,
			y: 10
		},
		{
			x: n,
			y: r
		},
		{
			x: 10,
			y: r
		}
	];
}
function Ge(e) {
	let t = Ve(Ue, e), n = Ve(e, Ue);
	return t && n ? {
		forward: t,
		inverse: n
	} : null;
}
var Ke = Se.map(B), qe = [
	B(1 / B(.9642)),
	1,
	B(1 / B(.8249))
], Je = B(216 / 24389), Ye = B(24389 / 27);
function Xe(e) {
	let t = e.map((e, t) => {
		let n = B(e * qe[t]);
		return B(n > Je ? Math.cbrt(n) : B(B(Ye * n) + 16) / 116);
	});
	return [
		B(B(116 * B(t[1] - 0)) - 16),
		B(B(500 * B(t[0] - t[1])) - 0),
		B(B(-200 * B(t[2] - t[1])) - 0)
	];
}
function Ze(e, t) {
	let n = 0;
	for (let r = 0; r < 3; r++) n = B(n + B(t[r] * Ke[e * 3 + r]));
	return n;
}
function Qe(e, t) {
	let n = B(B(e.radius * B(Math.sqrt(1 + e.ratio * e.ratio))) * B(t));
	return {
		rx: n,
		ry: B(n / e.ratio)
	};
}
var $e = (e) => e >= 0 ? e : Infinity;
function et(e, t, n, r) {
	let i = Ge(t);
	if (!i) return null;
	let { width: a, height: o, data: s } = e, { rx: c, ry: l } = Qe(n, r);
	return n.values.map((e) => {
		let t = e.x, n = e.y, r = [
			{
				x: B(t - c),
				y: B(n - l)
			},
			{
				x: B(t + c),
				y: B(n - l)
			},
			{
				x: B(t + c),
				y: B(n + l)
			},
			{
				x: B(t - c),
				y: B(n + l)
			}
		], u = a - 1, d = 0, f = o - 1, p = 0;
		for (let e of r) {
			let t = z(e, i.forward);
			u = Math.min(u, $e(Math.floor(t.x))), d = Math.max(d, $e(Math.ceil(t.x))), f = Math.min(f, $e(Math.floor(t.y))), p = Math.max(p, $e(Math.ceil(t.y)));
		}
		u = Math.min(u, a - 1), d = Math.min(d, a - 1), f = Math.min(f, o - 1), p = Math.min(p, o - 1);
		let m = 0, h = 0, g = 0, _ = 0;
		for (let e = f; e < p; e++) for (let r = u; r < d; r++) {
			let o = z({
				x: B(r + .5),
				y: B(e + .5)
			}, i.inverse), u = B(o.x - t), d = B(o.y - n);
			if (u < c && u > -c && d < l && d > -l) {
				let t = (e * a + r) * 4;
				m = B(m + s[t]), h = B(h + s[t + 1]), g = B(g + s[t + 2]), _++;
			}
		}
		let v = [
			0,
			0,
			0
		], y = [
			0,
			0,
			0
		], b = [
			0,
			0,
			0
		];
		if (_ > 0) {
			let e = B(_);
			v = [
				B(m / e),
				B(h / e),
				B(g / e)
			], y = [
				Ze(0, v),
				Ze(1, v),
				Ze(2, v)
			], b = Xe(y);
		}
		return {
			rgb: v,
			xyz: y,
			lab: b,
			deltaE: ee(e.lab, b),
			count: _
		};
	});
}
function tt(e, t, n) {
	let { rx: r, ry: i } = Qe(e, n);
	return e.values.map((e) => {
		let n = {
			x: e.x,
			y: e.y
		}, [a, o, s, c] = [
			{
				x: B(n.x - r),
				y: B(n.y - i)
			},
			{
				x: B(n.x + r),
				y: B(n.y - i)
			},
			{
				x: B(n.x + r),
				y: B(n.y + i)
			},
			{
				x: B(n.x - r),
				y: B(n.y + i)
			}
		], l = [
			z(a, t),
			z(o, t),
			z(s, t),
			z(c, t)
		], u = B(Math.sqrt(He(n, t)));
		return {
			corners: l,
			centre: z(n, t),
			dotRadius: .25 * B(r + i) * u
		};
	});
}
//#endregion
//#region src/rt.ts
var V, H;
function nt(e) {
	H = e, V = e.react;
}
//#endregion
//#region src/scene-params.ts
var rt = "colour-look-up-table", it = `${rt}.scene`, at = [
	"active",
	"count",
	"spline",
	"splineHigh",
	"affine",
	"scale"
], ot = [
	"source",
	"target",
	"colourSpace",
	"anchor",
	"smoothness"
], st = [...at, ...ot], U = (e) => `${it}.${e}`, ct = 39, lt = 4, ut = ["lab", "xyz"], dt = [
	"white",
	"grey",
	"none"
];
function ft(e, t) {
	let n = new Float32Array(e + lt);
	return n[e + 1 + t] = 1, n;
}
function pt(e) {
	let t = e.coeff.map((e) => e.every(Number.isFinite));
	if (t.every(Boolean)) return e;
	let [n, r, i] = e.coeff.map((n, r) => t[r] ? n : ft(e.count, r));
	return {
		...e,
		coeff: [
			n,
			r,
			i
		]
	};
}
var mt = (e, t) => [...e, ...Array(4 * t - e.length).fill(0)], ht = (e, t) => Array.isArray(e) && e.length === t && e.every((e) => typeof e == "number" && Number.isFinite(e)), gt = (e, t) => e.flatMap((e) => [...e[t]]);
function W(e, t) {
	let n = e.patches.slice(0, 49), r = {
		...e,
		patches: n
	}, i = pt(ge(r, t)), [a, o, s] = i.coeff, c = i.count, l = i.sources.flatMap((e, t) => [
		...e,
		a[t],
		o[t],
		s[t]
	]);
	return {
		[U("active")]: +!E(r),
		[U("count")]: c,
		[U("spline")]: mt(l.slice(0, 144), 36),
		[U("splineHigh")]: mt(l.slice(144), ct),
		[U("affine")]: [
			a,
			o,
			s
		].flatMap((e) => [
			e[c],
			e[c + 1],
			e[c + 2],
			e[c + 3]
		]),
		[U("scale")]: [
			i.scaleIn,
			i.scaleOut,
			0,
			0
		],
		[U("source")]: gt(n, "source"),
		[U("target")]: gt(n, "target"),
		[U("colourSpace")]: ut.indexOf(e.colourSpace),
		[U("anchor")]: dt.indexOf(e.anchor),
		[U("smoothness")]: e.smoothness
	};
}
var _t = (e, t) => typeof e == "number" && Number.isInteger(e) && e >= 0 && e < t.length ? t[e] : void 0;
function vt(e) {
	let t = e[U("count")], n = e[U("source")], r = e[U("target")], i = _t(e[U("colourSpace")], ut), a = _t(e[U("anchor")], dt), o = e[U("smoothness")];
	return typeof t != "number" || !Number.isInteger(t) || t < 0 || t > 49 || !ht(n, 3 * t) || !ht(r, 3 * t) || i === void 0 || a === void 0 || typeof o != "number" || !(o >= 0 && o <= 1) ? T : {
		patches: Array.from({ length: t }, (e, t) => {
			let i = 3 * t;
			return {
				source: [
					n[i],
					n[i + 1],
					n[i + 2]
				],
				target: [
					r[i],
					r[i + 1],
					r[i + 2]
				]
			};
		}),
		colourSpace: i,
		anchor: a,
		smoothness: o
	};
}
var yt = () => W(T), bt = {
	encoding: "linear",
	primaries: "rec709"
}, xt = {
	encoding: "perceptual",
	primaries: "rec709"
};
function St() {
	return H.develop.capturePoints?.includes("stage-input") ? {
		point: "stage-input",
		stage: it
	} : {
		point: "scene",
		paramBag: { [U("active")]: 0 }
	};
}
function Ct(e) {
	let t = H.stores.useDevelopStore.getState();
	return H.develop.captureFloatFrame(t.params, {
		...St(),
		...e
	});
}
function wt(e, t) {
	let { data: n, width: r, height: i } = e, a = Math.floor(t.x), o = Math.floor(t.y);
	if (a < 0 || o < 0 || a >= r || o >= i) return null;
	let s = [
		0,
		0,
		0
	], c = 0;
	for (let e = Math.max(0, o - 2); e <= Math.min(i - 1, o + 2); e++) for (let t = Math.max(0, a - 2); t <= Math.min(r - 1, a + 2); t++) {
		let i = 4 * (e * r + t);
		for (let e = 0; e < 3; e++) s[e] += ye(n[i + e]);
		c++;
	}
	return [
		s[0] / c,
		s[1] / c,
		s[2] / c
	];
}
function Tt(e) {
	let t = Math.fround, n = Le, r = (r) => t(t(t(n[3 * r] * t(e[0])) + t(n[3 * r + 1] * t(e[1]))) + t(n[3 * r + 2] * t(e[2])));
	return Fe([
		r(0),
		r(1),
		r(2)
	]);
}
//#endregion
//#region src/calibration.ts
var G = Object.freeze({
	chart: "chart",
	safety: "safety",
	measureAsTarget: "measureAsTarget",
	coloursOnly: "coloursOnly",
	box: "box",
	lastCalibration: "lastCalibration"
}), Et = .5, K = null, Dt = null, Ot = null, kt = (e) => typeof e == "object" && !!e && Number.isFinite(e.x) && Number.isFinite(e.y), At = (e) => Array.isArray(e) && e.length === 4 && e.every(kt), jt = (e) => At(e) ? e : null, Mt = (e, t) => Array.isArray(t) && t.length === 3 && e.every((e, n) => e === t[n]);
function Nt(e) {
	if (typeof e != "object" || !e) return null;
	let t = e;
	if (!Array.isArray(t.patches)) return null;
	let n = vt(W(t));
	return n.colourSpace === t.colourSpace && n.anchor === t.anchor && n.smoothness === t.smoothness && n.patches.length === t.patches.length && n.patches.every((e, n) => Mt(e.source, t.patches?.[n]?.source) && Mt(e.target, t.patches?.[n]?.target)) ? n : null;
}
var Pt = (e) => typeof e == "number" && Number.isInteger(e) && e >= 0 && e < n.length ? e : 0, Ft = (e) => typeof e == "number" && e > 0 && e <= 1 ? e : Et;
function It() {
	let e = H.settings;
	K = H.stores.create(() => ({
		open: !1,
		chart: Pt(e.get(G.chart, 0)),
		safety: Ft(e.get(G.safety, Et)),
		asTarget: e.get(G.measureAsTarget, !1) === !0,
		coloursOnly: e.get(G.coloursOnly, !1) === !0,
		box: jt(e.get(G.box, null)),
		pending: null,
		accuracy: null
	})), Ot = H.stores.useDevelopStore.subscribe((e, t) => {
		e.photoId !== t.photoId && Y();
	});
}
function Lt() {
	Ot?.(), Ot = null, K?.getState().pending && H.develop.setViewValues(null), K = null, Dt = null;
}
function q() {
	if (!K) throw Error("[colour-look-up-table] calibration() called before activate()");
	return K;
}
var J = (e) => q().setState(e);
function Rt(e) {
	Dt = e;
}
function zt(e, t) {
	return {
		measuredLab: t.measured.map((e) => e.lab),
		referenceLab: r(t.chart).values.map((e) => e.lab),
		asTarget: e.asTarget,
		coloursOnly: e.coloursOnly
	};
}
function Bt(e, t) {
	return t.pending ? _e(e, zt(t, t.pending)) : null;
}
var Vt = () => vt(H.stores.useDevelopStore.getState().paramBag);
function Ht() {
	let e = q().getState(), t = e.pending;
	if (!t) return;
	let n = t.measured.map((e) => e.xyz), r = e.asTarget && e.coloursOnly ? void 0 : {
		xyz: n,
		asTarget: e.asTarget
	};
	H.develop.setViewValues(W(_e(Vt(), zt(e, t)), r));
}
function Y() {
	K?.getState().pending && (J({ pending: null }), H.develop.setViewValues(null));
}
function Ut(e) {
	e || Y(), J({ open: e });
}
function Wt(e) {
	H.settings.set(G.chart, e), Y(), J({
		chart: e,
		accuracy: null
	});
}
function Gt(e) {
	H.settings.set(G.safety, e), J({ safety: e });
}
function Kt(e) {
	H.settings.set(G.measureAsTarget, e), J({ asTarget: e }), Ht();
}
function qt(e) {
	H.settings.set(G.coloursOnly, e), J({ coloursOnly: e }), Ht();
}
function Jt(e) {
	H.settings.set(G.box, e), e === null ? (Y(), J({
		box: e,
		accuracy: null
	})) : J({ box: e });
}
function Yt(e, t, n) {
	let { rect: r } = e, i = ({ x: i, y: a }) => {
		let o = e.toScreen(i, a);
		return {
			x: (o.x - r.x) / r.w * t,
			y: (o.y - r.y) / r.h * n
		};
	}, [a, o, s, c] = e.box;
	return [
		i(a),
		i(o),
		i(s),
		i(c)
	];
}
async function Xt() {
	let e = Dt;
	if (!e) return;
	Y();
	let { chart: t, safety: n } = q().getState(), i = H.stores.useDevelopStore.getState().photoId, a = await Ct({ space: bt });
	if (!a || !K?.getState().open || H.stores.useDevelopStore.getState().photoId !== i) return;
	let o = et(a, Yt(e, a.width, a.height), r(t), n);
	if (!o) return;
	let s = o.map((e) => e.deltaE);
	J({
		pending: {
			chart: t,
			measured: o
		},
		accuracy: {
			summary: ne(s),
			deltas: s
		}
	}), Ht();
}
function Zt(e) {
	let t = q().getState(), n = t.pending;
	if (!n) return;
	let r = _e(vt(e.getParams()), zt(t, n));
	Y(), e.setParams(W(r)), e.commit("Colour Look Up Table calibration"), H.settings.set(G.lastCalibration, r);
}
function Qt(e) {
	let t = Nt(H.settings.get(G.lastCalibration, null));
	t && (Y(), e.setParams(W(t)), e.commit("Colour Look Up Table reuse calibration"));
}
//#endregion
//#region src/ChartOverlay.tsx
var $t = 15, en = 2.3, tn = 4.6;
function nn() {
	H.develop.setCanvasTool({
		overlay: dn,
		zoomable: !0,
		onEscape: () => Ut(!1)
	});
}
function rn() {
	H.develop.setCanvasTool(null);
}
var an = (e) => Math.round(e * 100) / 100, on = (e) => `rgb(${je(e).map((e) => Math.round(255 * Math.min(1, Math.max(0, e)))).join(", ")})`, sn = (e, t) => e.map((e) => Math.hypot(t.x - e.x, t.y - e.y) < $t);
function cn(e, t) {
	let n = t.x - e.from.x, r = t.y - e.from.y, [i, a, o, s] = e.start.map((t, i) => e.active[i] ? {
		x: t.x + n,
		y: t.y + r
	} : t);
	return [
		i,
		a,
		o,
		s
	];
}
function ln({ points: e, closed: t }) {
	let n = e.map((e, t) => `${t === 0 ? "M" : "L"}${an(e.x)} ${an(e.y)}`).join(" ") + (t ? " Z" : "");
	return /* @__PURE__ */ V.createElement(V.Fragment, null, /* @__PURE__ */ V.createElement("path", {
		d: n,
		fill: "none",
		stroke: "rgb(0, 0, 0)",
		strokeWidth: 5,
		strokeLinecap: "square"
	}), /* @__PURE__ */ V.createElement("path", {
		d: n,
		fill: "none",
		stroke: "rgb(255, 255, 255)",
		strokeWidth: 2,
		strokeLinecap: "square"
	}));
}
function un({ at: e, index: t, hot: n }) {
	let r = an(e.x), i = an(e.y);
	return /* @__PURE__ */ V.createElement("g", null, n ? [
		[
			-18,
			0,
			-9,
			0
		],
		[
			9,
			0,
			18,
			0
		],
		[
			0,
			-18,
			0,
			-9
		],
		[
			0,
			9,
			0,
			18
		]
	].map(([e, t, n, a], o) => /* @__PURE__ */ V.createElement("line", {
		key: o,
		x1: r + e,
		y1: i + t,
		x2: r + n,
		y2: i + a,
		stroke: "rgb(255, 255, 255)",
		strokeWidth: 2
	})) : null, /* @__PURE__ */ V.createElement("circle", {
		"data-corner": t,
		cx: r,
		cy: i,
		r: 8,
		fill: "none",
		stroke: "rgb(255, 255, 255)",
		strokeWidth: 2
	}), /* @__PURE__ */ V.createElement("circle", {
		cx: r,
		cy: i,
		r: 1.5,
		fill: "rgb(0, 0, 0)"
	}));
}
function dn(e) {
	let t = H.develop.useDevelopOverlay(), n = q()((e) => e), i = V.useRef(null), [a, o] = V.useState(null), [s, c] = V.useState([
		!1,
		!1,
		!1,
		!1
	]), { rect: l, toScreen: u, toImage: d } = t, f = V.useMemo(() => {
		if (!l) return null;
		let [e, t, n, r] = We(l.w, l.h).map((e) => ({
			x: l.x + e.x,
			y: l.y + e.y
		}));
		return [
			e,
			t,
			n,
			r
		];
	}, [l]), p = V.useMemo(() => {
		if (!n.box || !u) return null;
		let [e, t, r, i] = n.box.map((e) => u(e.x, e.y));
		return [
			e,
			t,
			r,
			i
		];
	}, [n.box, u]), m = a ?? p ?? f, h = V.useCallback((e) => {
		if (!d) return null;
		let [t, n, r, i] = e.map((e) => d(e.x, e.y));
		return [
			t,
			n,
			r,
			i
		];
	}, [d]);
	if (V.useEffect(() => {
		let e = m && (n.box ?? h(m));
		Rt(l && u && e ? {
			rect: l,
			toScreen: u,
			box: e
		} : null);
	}, [
		m,
		l,
		u,
		h,
		n.box
	]), V.useEffect(() => () => Rt(null), []), !m || !d) return null;
	let g = r(n.chart), _ = Ge(m), v = _ ? tt(g, _.forward, n.safety) : [], y = n.accuracy?.deltas, b = (e, t) => _ ? [z(e, _.forward), z(t, _.forward)] : [], x = (e) => H.develop.framePoint(e.currentTarget, e.clientX, e.clientY);
	return /* @__PURE__ */ V.createElement("div", {
		"data-chart-surface": "",
		style: {
			position: "absolute",
			inset: 0,
			pointerEvents: "auto",
			touchAction: "none",
			cursor: s.some(Boolean) || a ? "none" : H.cursors.resolve("default")
		},
		onPointerDown: (e) => {
			if (e.button !== 0) return;
			let t = x(e), n = sn(m, t);
			n.some(Boolean) && (e.preventDefault(), e.currentTarget.setPointerCapture?.(e.pointerId), i.current = {
				pointerId: e.pointerId,
				from: t,
				start: m,
				active: n
			}, o(m));
		},
		onPointerMove: (e) => {
			let t = i.current;
			if (t && t.pointerId === e.pointerId) {
				o(cn(t, x(e)));
				return;
			}
			let n = sn(m, x(e));
			n.some((e, t) => e !== s[t]) && c(n);
		},
		onPointerUp: (e) => {
			let t = i.current;
			if (!t || t.pointerId !== e.pointerId) return;
			i.current = null;
			let n = h(cn(t, x(e)));
			o(null), n && Jt(n);
		},
		onPointerCancel: () => {
			i.current = null, o(null);
		},
		onDoubleClick: () => {
			i.current = null, o(null), Jt(null);
		}
	}, /* @__PURE__ */ V.createElement("svg", {
		width: "100%",
		height: "100%",
		style: {
			position: "absolute",
			inset: 0,
			overflow: "visible",
			pointerEvents: "none"
		}
	}, /* @__PURE__ */ V.createElement(ln, { points: b({
		x: .5,
		y: 1
	}, {
		x: .5,
		y: 0
	}) }), /* @__PURE__ */ V.createElement(ln, { points: b({
		x: 0,
		y: .5
	}, {
		x: 1,
		y: .5
	}) }), v.map((e, t) => {
		let [n, r, i, a] = e.corners, o = y?.[t] ?? 0;
		return /* @__PURE__ */ V.createElement("g", {
			key: t,
			"data-patch": t
		}, /* @__PURE__ */ V.createElement(ln, {
			points: [
				n,
				r,
				i,
				a
			],
			closed: !0
		}), o > en ? /* @__PURE__ */ V.createElement(ln, { points: [n, i] }) : null, o > tn ? /* @__PURE__ */ V.createElement(ln, { points: [r, a] }) : null, /* @__PURE__ */ V.createElement("circle", {
			cx: an(e.centre.x),
			cy: an(e.centre.y),
			r: an(e.dotRadius),
			fill: on(g.values[t].lab)
		}));
	}), m.map((e, t) => /* @__PURE__ */ V.createElement(un, {
		key: t,
		at: e,
		index: t,
		hot: s[t] || a !== null && i.current?.active[t] === !0
	}))));
}
//#endregion
//#region src/patches.ts
var fn = Object.freeze({
	L: {
		min: -100,
		max: 200
	},
	ab: {
		min: -256,
		max: 256
	},
	C: {
		min: -128,
		max: 128
	}
}), pn = 128, mn = .01, hn = 1e-4, gn = (e, t, n) => e > n ? n : e < t ? t : e, _n = (e) => Math.sqrt(e[1] * e[1] + e[2] * e[2]);
function vn(e, t, n) {
	let { source: r, target: i } = e.patches[t];
	return n ? {
		L: i[0],
		a: i[1],
		b: i[2],
		C: _n(i)
	} : {
		L: i[0] - r[0],
		a: i[1] - r[1],
		b: i[2] - r[2],
		C: _n(i) - _n(r)
	};
}
function yn(e, t, n) {
	return t < 0 || t >= e.patches.length ? e : {
		...e,
		patches: e.patches.map((e, r) => r === t ? {
			source: e.source,
			target: n(e)
		} : e)
	};
}
var bn = (e, t, n, r) => yn(e, t, ({ source: e, target: t }) => [
	r ? n : e[0] + n,
	t[1],
	t[2]
]), xn = (e, t, n, r) => yn(e, t, ({ source: e, target: t }) => [
	t[0],
	gn(r ? n : e[1] + n, -128, pn),
	t[2]
]), Sn = (e, t, n, r) => yn(e, t, ({ source: e, target: t }) => [
	t[0],
	t[1],
	gn(r ? n : e[2] + n, -128, pn)
]), Cn = (e, t, n, r) => yn(e, t, ({ source: e, target: t }) => {
	let i = Math.max(hn, _n(t)), a = gn(r ? n : _n(e) + n, mn, pn);
	return [
		t[0],
		gn(t[1] * a / i, -128, pn),
		gn(t[2] * a / i, -128, pn)
	];
}), wn = (e, t) => yn(e, t, ({ source: e }) => e);
function Tn(e, t) {
	return t < 0 || t >= e.patches.length ? e : {
		...e,
		patches: e.patches.filter((e, n) => n !== t)
	};
}
var En = ({ source: e, target: t }) => Math.abs(t[0] - e[0]) > 1e-5 || Math.abs(t[1] - e[1]) > 1e-5 || Math.abs(t[2] - e[2]) > 1e-5;
function Dn(e) {
	return e > 24 ? {
		cols: 7,
		rows: 7
	} : {
		cols: 6,
		rows: 4
	};
}
var On = (e, t) => (e[0] - t[0]) ** 2 + (e[1] - t[1]) ** 2 + (e[2] - t[2]) ** 2;
function kn(e, t) {
	if (e.patches.length === 0) return null;
	let n = 0;
	for (let r = 1; r < e.patches.length; r++) On(t, e.patches[r].source) < On(t, e.patches[n].source) && (n = r);
	return n;
}
function An(e, t, n) {
	if (n.some((e) => Math.abs(e) <= .001) || e.patches.some(({ source: e }) => e.every((e, t) => Math.abs(n[t] - e) < .001))) return null;
	let r = {
		source: n,
		target: n
	}, i = e.patches.length;
	return i < 49 && (t < 0 || t >= i) ? {
		params: {
			...e,
			patches: [...e.patches, r]
		},
		index: i
	} : t < 0 || t >= i ? null : {
		params: {
			...e,
			patches: e.patches.map((e, n) => n === t ? r : e)
		},
		index: t
	};
}
//#endregion
//#region src/Grid.tsx
var jn = (e) => `rgb(${je(e).map((e) => Math.round(255 * Math.min(1, Math.max(0, e)))).join(", ")})`, Mn = (e) => e.toFixed(2), Nn = "Patches with an outline have been moved. Click or Enter to select, double-click or Backspace to reset, right-click or Delete to delete; with the picker on, Shift+click or Shift+Enter puts the picked colour here.", Pn = {
	ArrowLeft: [-1, 0],
	ArrowRight: [1, 0],
	ArrowUp: [0, -1],
	ArrowDown: [0, 1]
}, Fn = (e) => (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.key.toLowerCase() === "a" || e.code === "KeyA");
function In(e) {
	let t = new KeyboardEvent(e.type, {
		key: e.key,
		code: e.code,
		location: e.location,
		repeat: e.repeat,
		ctrlKey: e.ctrlKey,
		shiftKey: e.shiftKey,
		altKey: e.altKey,
		metaKey: e.metaKey,
		modifierAltGraph: e.getModifierState("AltGraph"),
		bubbles: !0,
		cancelable: !0
	}), n = H.keybindings.list().filter((e) => e.kind !== "wheel" && e.combo !== "").map((e) => e.id);
	return !Fn(e) && !n.some((n) => H.keybindings.matches(t, n) && !H.keybindings.matches(e, n)) ? !1 : (window.dispatchEvent(t), !0);
}
function Ln({ params: e, edits: t = e, selected: n, picked: r, onSelect: i, onEdit: a }) {
	let o = e.patches.length, { cols: s, rows: c } = Dn(o), l = (e, t, [n, r]) => {
		let i = t % s + n, a = Math.floor(t / s) + r;
		if (i < 0 || i >= s || a < 0 || a >= c) return;
		let o = e.parentElement?.children[a * s + i];
		o instanceof HTMLElement && o.focus();
	}, u = (s) => {
		let c = s < o ? e.patches[s] : null, u = c ? `L ${Mn(c.source[0])}  a ${Mn(c.source[1])}  b ${Mn(c.source[2])}\n${Nn}` : Nn, d = (e) => {
			if (e && r) {
				let e = An(t, s, r);
				if (!e) return;
				i(e.index), a(e.params, "picked patch");
			} else o > 0 && i(Math.min(s, o - 1));
		}, f = () => {
			s < t.patches.length && a(wn(t, s), "reset patch");
		}, p = () => {
			s < t.patches.length && a(Tn(t, s), "delete patch");
		}, m = (e) => {
			e.preventDefault(), p();
		}, h = (e) => {
			if (e.defaultPrevented) return;
			if (e.ctrlKey || e.metaKey) {
				In(e.nativeEvent) && e.preventDefault();
				return;
			}
			if (e.altKey) return;
			let t = Pn[e.key];
			if (t) l(e.currentTarget, s, t);
			else if (e.key === "Enter" || e.key === " ") d(e.shiftKey);
			else if (e.key === "Backspace") f();
			else if (e.key === "Delete") p();
			else return;
			e.preventDefault();
		}, g = c !== null && En(c), _ = c && s === n ? c.source[0] > 80 ? "#000" : "#fff" : null;
		return /* @__PURE__ */ V.createElement("div", {
			key: s,
			role: "button",
			"aria-label": c ? `Patch ${s + 1}` : "Empty cell",
			"aria-pressed": c ? s === n : void 0,
			"data-altered": g ? "true" : void 0,
			title: u,
			tabIndex: 0,
			"data-keyboard-capture": "",
			onClick: (e) => d(e.shiftKey),
			onDoubleClick: f,
			onContextMenu: m,
			onKeyDown: h,
			style: {
				position: "relative",
				background: c ? jn(c.source) : "transparent",
				boxShadow: g ? "inset 0 0 0 2px rgb(204, 204, 204), inset 0 0 0 3px rgb(51, 51, 51)" : void 0,
				cursor: "pointer"
			}
		}, _ ? /* @__PURE__ */ V.createElement("div", { style: {
			position: "absolute",
			inset: 4,
			border: `2px solid ${_}`,
			pointerEvents: "none"
		} }) : null);
	};
	return /* @__PURE__ */ V.createElement("div", {
		role: "group",
		"aria-label": "Patches",
		style: {
			display: "grid",
			gridTemplateColumns: `repeat(${s}, 1fr)`,
			gridTemplateRows: `repeat(${c}, 1fr)`,
			gap: 1,
			aspectRatio: `${s} / ${c}`,
			background: H.ui.tokens.surface0,
			padding: 1
		}
	}, Array.from({ length: s * c }, (e, t) => u(t)));
}
//#endregion
//#region src/presets.ts
var Rn = (e) => ({
	...w,
	patches: e.map((e) => ({
		source: e,
		target: e
	}))
}), zn = [
	[
		17.46094512939453,
		8.492887496948242,
		-.02357959747314453
	],
	[
		26.878498077392578,
		27.94782829284668,
		14.991056442260742
	],
	[
		34.900054931640625,
		43.8824462890625,
		26.443553924560547
	],
	[
		21.692604064941406,
		16.723676681518555,
		7.39055871963501
	],
	[
		32.18853759765625,
		39.17497253417969,
		23.30967140197754
	],
	[
		62.531227111816406,
		24.966419219970703,
		19.262432098388672
	],
	[
		18.933284759521484,
		8.822664260864258,
		3.136211633682251
	],
	[
		53.93611145019531,
		34.451812744140625,
		31.949621200561523
	],
	[
		69.15426635742188,
		18.39008903503418,
		16.144514083862305
	],
	[
		43.381229400634766,
		28.272598266601562,
		25.8939266204834
	],
	[
		57.797889709472656,
		10.193824768066406,
		12.271202087402344
	],
	[
		73.27630615234375,
		13.241470336914062,
		16.763805389404297
	],
	[
		53.175498962402344,
		43.65530776977539,
		53.904998779296875
	],
	[
		49.11137390136719,
		23.247600555419922,
		36.5373420715332
	],
	[
		63.169830322265625,
		23.308664321899414,
		32.93068313598633
	],
	[
		61.89610290527344,
		11.138319969177246,
		19.008804321289062
	],
	[
		67.85240936279297,
		18.200069427490234,
		32.25922393798828
	],
	[
		72.48951721191406,
		15.363990783691406,
		25.815582275390625
	],
	[
		70.93571472167969,
		11.173545837402344,
		26.509498596191406
	],
	[
		70.17300415039062,
		11.313735961914062,
		40.57270431518555
	],
	[
		77.78826904296875,
		15.059500694274902,
		88.3544692993164
	],
	[
		76.07074737548828,
		4.768699645996094,
		33.43460464477539
	],
	[
		68.64500427246094,
		3.060370683670044,
		9.5750093460083
	],
	[
		74.5029067993164,
		-3.687053918838501,
		41.2851676940918
	]
], Bn = [
	[
		10,
		48,
		16
	],
	[
		20,
		72,
		24
	],
	[
		30,
		72,
		24
	],
	[
		50,
		72,
		24
	],
	[
		70,
		72,
		24
	],
	[
		80,
		72,
		24
	],
	[
		90,
		72,
		24
	],
	[
		10,
		7,
		-25
	],
	[
		20,
		14,
		-50
	],
	[
		30,
		21,
		-75
	],
	[
		50,
		21,
		-75
	],
	[
		70,
		21,
		-75
	],
	[
		80,
		21,
		-75
	],
	[
		90,
		14,
		-50
	],
	[
		10,
		-20,
		16
	],
	[
		20,
		-40,
		32
	],
	[
		30,
		-40,
		32
	],
	[
		50,
		-40,
		32
	],
	[
		70,
		-40,
		32
	],
	[
		80,
		-40,
		32
	],
	[
		90,
		-40,
		32
	],
	[
		63,
		36,
		57
	],
	[
		72,
		19,
		68
	],
	[
		82,
		4,
		80
	],
	[
		72,
		-24,
		57
	],
	[
		43,
		-13,
		22
	],
	[
		71,
		-33,
		0
	],
	[
		51,
		-60,
		-60
	],
	[
		39,
		14,
		14
	],
	[
		65,
		19,
		17
	],
	[
		49,
		-4,
		-23
	],
	[
		55,
		9,
		-25
	],
	[
		52,
		75,
		-21
	],
	[
		31,
		50,
		-50
	],
	[
		41,
		33,
		-66
	],
	[
		17,
		8,
		0
	],
	[
		30,
		9,
		3
	],
	[
		26,
		28,
		15
	],
	[
		32,
		39,
		23
	],
	[
		54,
		34,
		32
	],
	[
		70,
		11,
		41
	],
	[
		76,
		5,
		33
	],
	[
		2,
		0,
		0
	],
	[
		18,
		0,
		0
	],
	[
		34,
		0,
		0
	],
	[
		50,
		0,
		0
	],
	[
		66,
		0,
		0
	],
	[
		82,
		0,
		0
	],
	[
		98,
		0,
		0
	]
], Vn = 1180;
function Hn(e) {
	if (e.length !== 2 * Vn) throw Error(`expected ${2 * Vn} hex digits, got ${e.length}`);
	let t = new DataView(new ArrayBuffer(Vn));
	for (let n = 0; n < Vn; n++) t.setUint8(n, parseInt(e.slice(2 * n, 2 * n + 2), 16));
	let [n, r, i, a, o, s] = [
		0,
		1,
		2,
		3,
		4,
		5
	].map((e) => Array.from({ length: 49 }, (n, r) => t.getFloat32(4 * (e * 49 + r), !0))), c = Math.min(49, Math.max(0, t.getInt32(1176, !0)));
	return {
		...w,
		patches: Array.from({ length: c }, (e, t) => ({
			source: [
				n[t],
				r[t],
				i[t]
			],
			target: [
				a[t],
				o[t],
				s[t]
			]
		}))
	};
}
var Un = [
	{
		id: "it8-skin-tones",
		label: "IT8 skin tones",
		params: Rn(zn)
	},
	{
		id: "expanded-checker",
		label: "Expanded colour checker",
		params: Rn(Bn)
	},
	{
		id: "helmholtz-kohlrausch",
		label: "Helmholtz–Kohlrausch monochrome",
		params: Hn("9738b84231c098426fb8814234a82d422ac41d422e3fa04100004843f7daa24257e09a422a1a984225113842f89cc9410836ca4295049542ad1c9242887370427cb32b427c512242b5a40742545bd141808740412cc6964262e484429604c44100000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000ef6d3bc152c2acc1ef6566c093a522c2e7d4e4c1a87c7cc100000000b4c4dd407af09e40d060df418afc7d421dadd0413ec5124097d79041fcba2642fc9f484183eb92415d6b7040fcdcdc41b8fe2f42b64a1740fc8612c1276defc144432ec100000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000d237eb4022a72842f5639742396d1442a2660d411c338b40000000006e35ca408df2054289658d4132327a4118427741d4cf08c0f8a4d5c03abed7c13fac36c23b41a6c03c2230c07d5088c26caff7c1e0e9c6bff14ecec073b028c29e0accc10000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000085f2b642a4ba9a423c9a8442a6493c428baf28425667b64100004843a836a142a84e9b4226719d421cb15d424c22ee4175fcca4211ae96426e6d9a4243878142ef45354222f82542629527420280ff416c2066417e3996420d838e424182e3410000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000fa370000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000c8b700000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000004837000000000000c8b60000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000018000000")
	},
	{
		id: "astia",
		label: "Fuji Astia emulation",
		params: Hn("20f59e427e278d42a2ae6f4218265742c69f4e4282bb1b4200831942eca40942d85cb641000048430000c842083a964214368d42fb258b42928b73424cad4d4231ab3e42093f3c42d38e0c42d828fb412299b841c6e7ad41b2a0a44296dd90422827874224e97c42f4606f425c795b42088b434229b7154206ff1442f61f074229a70442a620fa4120bc9b4160729b41bc109b41ce889441be73904110486e419878b940fa849142fc3c7d42e4d37442aed36f42c5b50d42877d0742e821a0411ae11341a871a4be4a1979c17d9794c18c26ebc17682e8bfec9823c1d2ae6cc03bca04c27ea111c10000000000000000bcda0b3f18478e40040b023f66ca9741097a96413c7eb14104090b41079b0b4236804a423a1624412c95ab41f8e0323f672c684136a909401fb4dc4134380e4188acfe400e6d3e425f60564040228d40b041904176f8dd41127986420bcc2a42b88bc041e7eaa9402ab50341e5f6f841a2dab840333c36426ae64fc106e5aac1a0eac5c19e42babf844ad8c139be78c198f65fc1101fa8bda089444163890b413a7f8a41c748b741979736422c2798413b18fc4024fde6414f3b73410000000000000000fcfb134234fb754246425b4140dc353f4487ce412cf53142ea844d41089ebb41bc42ed411c3d7641af131b41aea35ac0e48351c13f1a92c0b182a7c1892d8ac158c606c2406af6c1992d3ac1dd9ae2c149a950c2c608e7c0c0ff0dc268aaf3c1bf8b90c1aea004c21f564bc2db46c9c0a8a098bf5ee18cc20b3878c18de1d7c1e0c533c142ba1bc1ecd83cc106d411c20603e9c0907a30c0bea4a142fe288c42d48b6042a4c54e42ac414842f68a1542804a1442510b06429c18ac41264845435e58b24213c197428e4b8d4255e18c42ceb17542d0d64042d3293942f92f364293aa0f4296bc0c42b42fb841ceadb441ca69a542e67e984293338742c2248742a8c07c42ee3c6342923a5a429e07184213dc2042d6901f42301d0d42778a2442d6dfd74108a7b541baecc641de56e841bedfb3417a076f41ec9dc24123d19742081185424e427a427c4578424ab81942c07c224200eea94108d1134170d930bfd5e49ac143b4adc1e3180bc2248b4dbf3e6624c13e266bc034f6c6c1f5a3ecc000803bb9008890baf892bf3eb7ffc0400a16fd3f497ab04161009a416eddc941121a0d417b740d42cbf6354235603e4136ce9c41002c493eda48614199e90640ac88f64135230e41a69fac40dbb23c427bce3540a18b4d40f4ce5a41c7b0d84110816b42b4ddf741d01a98418d2510413dcc8b412331bd41efe896407578e64129fd98c1617010c2242005c23e4d85c05be37ac194fa68bf0178d2c028bacc3d46f2674121d83a413a349f416a60d141d6e0264272e8a2417c590f414c1cc241c4df634100e0f63a00b6003c1df73442b2b97442d4d78f41481be73f06bbca41d39c1642f48c674191c5a8414638b9413cc6794191c3354102e024c0262653c11276b8c07a3ad5c1d4d8c1c1e7b039c28ec129c2b5156ec1d82a26c2160a97c2626400c1bec74ac2fe5bf6c1465e87c13ab90dc2c5c47ec2581a2bc038ea0cbf06b38bc2488593c1f8140dc240a6b6c1689254c182c683c13e216cc2a03dd9c0028e10c031000000")
	},
	{
		id: "classic-chrome",
		label: "Fuji Classic Chrome emulation",
		params: Hn("d303b542eb5a9742ccdd7d4288707142ee9d40427af718427062d641000048430000c8420d96bc42faeaae429c32aa423a6ca9423c9ba7425993a0424e639542788d9242a722894260eb7f42d2876b420c724442dcba4042b6c02b42a8990b421276de41ac68c2410790a542393b9242a7279242a45d8f42a132864230e57e42002145426c3f44428a0b274204e62342b092fd41d68fcd41e02cbb419e07bb41ac2433413247b742a3ad9242006a924293d98142ae892e422cd42642366a26429c7ec44175d738c170f6d7c16fbc62c0116916c25d263dc13639f4c1352ac7c0000000000000000050176d3fe59a98400047863f168f2a401e8d0a41d72e8c418626bb4110dd5341c02f0e4270d9b03ef8c9fd4116fbb9411f8f6542391bfa41a0872f42815d56415e5f06420deec841b2d5b141de5f0841ee252342db21154160bd43405af34f40d5688e42624ea741f1799641242473400a34294238e8114241ee0f41383f184052f118c1724989c18c3c9ec0cf0decc138a006c29d4f65c0ef399fc1ea1696c17ba0f7405e30a741a026964231230042f235c641d6eee641aa7a5a410000000000000000b421d241467c8142ae6de741f7a0ee40a00da9423cb40742d6f24240461c864112558741c9ae1542089484423d261242e79d0a427392c240668cd341d554b241dd0ced40e72188c1091983c1e40b55c1f7b6cdc1304713c2360f12c0b8ca24c06a8319c232e36dc2a96dffc185040ac00e1ae8c1449c95c2c20370c29c0736bf6cce33c12c2200c2d0235cc177a125c2aa6f4fc11aab49c1bcb428c274a900c14babb542f2118d42489f6a42e4de5442c2153142be3202428ef2be4137584743b41ac3428d7dc042f9e4a7422c8fac425b61b04217c69a42d69e9b4255ec974210fa8c4298b687428a7a714282ef5f4292923942805242423c032d4222a90e421665d841a0dbda4154d9aa4255269e425ac99842d51a9a42a8bf8b4244637e42ea414542eac56a4280184042bb6d3542a4070042bf650242a7c111425a620642466841414be5b34248d59042e58c95422ef8814264842c423bef2542bc3f3742e63ac141fb61aac16444c7c1b455523ff40b0ec259efe8c055ec9cc166182cc00000fab800007ab97fc70fc15aec44c1c0eaa4bf4e5fe84072b9f9c0cf0a0041e0859641ac1d5241bb43b641d2a95840ce0bdb41420ca541583e2842c50aba416d47f641188f51410313b5416eec9f41b120c041284ba040a6b2e3417c0ffbbf711224407cdd2f40d2a2364219c555c0daaef1407be03240a8b5b4412e221e402cc6bcbe3067883f51cbc5c1e74603c2d25b09c188a03bc2be01abc1b07bb0c029248cc131a90ac1320d4a41a82c6e416a983f42cd15b741b8ef8941c00e88415aeaee400080ed390010d63a78ed0242dcc74f427ad0de41c023394128677642a7aecb4154458440d4f8504140563b41a9c3e64150812542f354c6414e45ba41bab6c240b6a49241c3a15c412c6e08410c168ec108f28cc1707549c18795ecc1a2b80cc2b861c2bf40480bc035b8d1c13b7a27c2875cb7c18a91acbfc9cd7ac13b382fc27eed03c2003cbe3abf62ecc03433dec17f0a69c1b58ae7c1fc0df5c09cbf17c143b7d6c124d68ac031000000")
	},
	{
		id: "monochrome",
		label: "Fuji Monochrome emulation",
		params: Hn("287bc242632bb84226d3b54263b1a142befa904280da8942e09a88426c9d67425e6254420abc3042000048438be5aa4213ca99420d748842548c7c42d00a5942a46147422410444227060042b8bfff41348ec742c672b04293a7aa425e7f9d425e779b421a2c9a422b1f9a42fd0b87420a1e7b426e0772429e404a422a3e4a4220fc47423e8d414290c1e8412c6ddd412422cf41cce0b7419cc96441050bc4427c9fc142cebba142dbe0a04224bba04239449f4206e96e42bcec42428292e341b63ed641ca5f2dc02cfe09bfeab32cc0ca08ccc1a49ebbc1640dfcc09c6465bf7de528c2828667c19a8516c2000000002024e040c553d1419ee5594166cd9d4102e2164294636342ae0a19427699cb41a4e0de3e24a60a3fca0aa24112b99040fe569340f8adb441dc810d42aa00f740e048cc3f226070428bc677410000fa3f1053a840e46ed341aea6494144836441a2fd2f42a702824152a14142a2ea103f00e426c1c897d0c1f462f6c1fbfea9c1cb29f1c1175d1ac1efcfb9c1175407c281b891c19ced14c161f0d04192d26b42863e9a41fd251042c58c5041189b884282c51641d981fa416aa89d413b0e1e4100000000ca02b040c8fafa3ffde2b541a4fc0641c47e2e429fb2da404125b14124141a3f7c06a53fc0aae9be3817c0c16f24a8c09a8cabc1e0f6fac154eb25c2927530c2389b4fc1e97a4cc210946ec23e2934c148e702c2400ce8c1257492c2c1fe84c15e791ac2868f90c2599db5c2f66fe9c082aa61c09e38abc0585464bfcec916c2f6cfb8c16b022bc14d3275c26955a0c11a2946c146d9fac1ccf5be428046ac4247acbe4208b697427529894244c87f421ac5874230733d42722546425c5c07426aca474358f8b9421ea1a6427ee58d42e7208842d2416a426a656742fa625742012c0f4280bafb414f0ec542b457bf42a8eab14292dd9c421c95a242e5e4a54279da9942574c8842ff55914222fd7a420e9c4b42f8c44842c2da59421ae935421a45fa4126010c42ecdbd1418a2bd94140c36041ec10bf424b81a9425cfd8f421fa88b42abfb8742d9a9994298f23242ad2f12422a33bd41c8dabb41008ae3bc00b209bc8045e4bc00e87dbb0028a0ba00606aba0028a0ba0000fab700007ab900b0b3390000fa3880fdefbc00d2d7bb00c406bb00f8a7ba007014ba00b033ba0020cbb900a08c390010a43900349ebb8051e2bc003248bc0044c5bb00f6d1bb00ccd8bb00007abb0010a4ba00d004bb003072ba00803bb900007ab90060eab90000fa3700b0b3390010a4390060ea390060ea3900e8003a0007e4bc0008cfbb00a00cbb00940ebb0010a4ba00f47bbb0000fa3700803b390030f2390000fa3920a14f3e8081733de017503e0041eb3c00ec103c0060d13b0012133c0000c8b80020b23a008419bb00001639404f593e00e6433d0094723c0044133c00ec903b000c943b0068583b00040dbb005421bb001d713de0eb4e3ec097b63d00442c3d807d313d005d453d007ee53c004a123c00ca693c00d8d63b0070ad3a0070ad3a00b8533b008009b9001c22bb00e012bb00d04fbb003847bb00b86cbbc0334f3e802f3e3d004e6d3c0038793c0012133c005fe63c008009b90088dbba007c5dbb00705fbb31000000")
	},
	{
		id: "provia",
		label: "Fuji Provia emulation",
		params: Hn("aa1fae42b13a98429c8997420bbc8f4264bb81424e3f76423a034642de774542b8522142000048430000c8422467bc42f123b2422c209e4282049842fc5b9342567d8b423c50704286f657424e153842deec2f4239fc0d428857de41de0aca414552bd4233bdb342973099428ddb95420af59442f7df9442f0a89442a73d874206ff75428c79704248b5484214c93e42aaee344234af074246a0d04156a284412c803b41f8d7ba4248029d42ddd3964200e884421e123142485c2c42c80e2c42ce24c441ff528ec1f8f123c14b9869c05c0bfdc18c4191bf6dc517c25d1ad6c1f2cd3ec176a711c200000000000000003242bd3fce19a2407cc67a41c7b6784152e27a41982e1142ecbd9f4142e53142f0da7d423b50ff41e574314270501140f6fad04154c232414eef50402f2ce040164c1c4184deb64190aa8f4048930a42bd5d46409d2f6642a6bd4841704e5c40e18dd441b6b79a42ca88dc41ee6e5542333e7d413cc16d3e39061ec16f90cec1c6736ac1143cefc14e0ad8c180ce9dc181d75dc0f5da2dc1b2ce4141fd67a4414d0d26427e43c6419a48664289f20042a8713f42c7dbc441c3dd52410000000000000000a1cd1242fab58242300db2427767e94004a1cd41aa56844166861442a95c5542b9287a41c117b340f682cb414e54c440fdeb76411c4c0bc1469f58c0cce3f0c1537f02c1c7768ac13a0a9ec1d151cdc1a43e47c0946b09c2e9b036c2b8de42c0a5de98c15c0722c2934588c22a7911c2ef9cddc1377a1ec072313dc18f46f2c125f1f7c0acb628c2367522c1fe682bc2c68d55c1af28ccc1ff7ab44211c69742e6f08d42e2918942b03c7842061e6c4265603b42dd9f3942ae882142cc0e48430e6dc842e4f5c2429960b942005490427ab3994210e68c4225cc86427ea6664270774a42fcf6394250a931427a111642226bce41de78d441963fc3425c07b44204ad9b42b72d9d42f9cb9f42d1f59c42bd9c9c4221488742c23a854240d87f4264c648426cb54a4264ce5642f4d92d429ef80d42accba741007f3b4154cabc42993ba44260959b422b7396421c5a3742f48a4a42397a2c429c51e14190161fc222ff73c16fe39dc0cbbd33c2e00058bffabb4bc283daf8c181095ac138a6f4c10000fa3800007a386881b1c15b5c03c24454f83f04aaa64170cd9141ca3cd641a618bc415d2c2042e1bf5542fd60054232552a42b6da20408ab1c14178bfa140f258b440c0e3ba3d66036e414efafa41aa6a3340158303424c05fe3fcbf3344231607a40a2e66440a045da4109637d425dbb6741f4002542b7c23141b018ff3d9b08fac10b2f6cc231a3c3c11e1a72c21ceed2c1b33887c1346393c0d2a38ac0c4c7b9416c71c34101e52d4208cce641b8fd5842397b14429dda1b42e4a2c841aab68d41000048b8000016b9a12f504214e69c422a9e8d42e6791241c41ed941b39a4a417a52144297102642dc4e2b41a152ca40086ac441748eb3404a6369413aac87c09cef18c1bb1805c2be0f4bc1a7bce6c1bc6701c26233f4c1b6b040c0909a26c2c2e040c290ca65c0aaa4b2c1bce85ac2df088fc2423808c2f7d5b5c1255fbcbfd0ad1cc1eef8eac10e2832c18df519c2df67f4c0accb37c26cf164c1f460a3c131000000")
	},
	{
		id: "velvia",
		label: "Fuji Velvia emulation",
		params: Hn("3f259c42b92693425c7b83420e107d42f86e4f4252a94b4293c32042db870442269da341000048430000c8427ee97f42ceca7342e81e6b42c9eb3e425514254248600f42c0fc0242ea69e941022bcd414624994222cb8d42f57d8842d77587428cea6e421c546c42b2a668429eda5e42da4a5e42242f2f42f37a1542c0fd0d42d0e30842867bab414eeca34154c46941482b5f41d08646415e552c41c512a5423390964242c7914260c07e42ea6176429c79744286010e4273310b42d6a28541fa0a4a41ca2161c0af9206c045d4f4c07ec5c3c1633ccec0d57efac17e2981c1f8449ec112a734c00000000000000000ad5fd440cb8a9441e0fab740a649a941f85d6b41387b2541888d2e42853cc241c33ad0406843c4408eb22d41c016713d7fd79541da99953f7d70c241ba600142f0d0273fd25e0541ceda4e42456b944138a29d41f76448424a941c41d0cc1642a54ba0412c030c428342874106e0e54032bfbdbfab3a48c13fe059c1d141a0c1e655c1c1ac9c49c190d038c1e3c242c094c185c0217c5ac075074e410485174251beb941c0c422412bf53c4282ada0410571a64130a5d93f584cab3e000000000000000004d88f4229c6ba4053185a41e8d51f4268579f41302c503f87e59a410806fe4085f0cf40e67992c190b1ccc0e75c45c19ee3d1c16677a1c11b6e81c1461c06c26c192cc1ef3128c2378125c29272b0c142de69c2154e7bc120564cc2d4a807c2aa6f15c12e2e82c20fa010c200327cc1fe8a4dc1502e4cc0a6debec11a4609c230e38cc112a5c5c042f01dc2b4aa7ec1fd3986c15abf8dc0282aa242f202994250707d429aed7b42604a51424c8b4e42efac1f4276070e426420a441d3d84443567fae4219ce83425a567b4214286242a8554642f1421e42c3f10d427cab1c426af6f5416221ce416de0a14206bf9242de7e8842d21d9142668d7d42465c7e42acb57c428ada5e42f4516242eaf9514232971f42c7522042028e2b42747af9410c8aef4158809141603adb4150e2a7411e1815413287a7429d2d9a420bea9c429a418d428ea5864280877f42687f3142e5cb0f42d85b9f4160000d41c30fbec0b4246fc03f0f46c19b1c1ac2f36b08c1f2513cc2b239b4c196fda7c1123632c000409cb90010a4ba349c76416a78ea410249f3404dfd00427f41974148854d4140604c42c70edc413bf6064131cc684008178941bcb2653fa9edaf4160fe4d40b8121a4222fd2a420238c03fd436d8405e0577429e85bb41f7b899419b5469426c50c541f7e217425da58e41c99c1442ef1690417ac27e416b5e56c0a5d1a5c12405f6c12c5e1bc26ab106c2c5a59ec142693dc0f43a11c082d65140698887c0efab9c41c5de6842b0e8054221f29041eeab36420440f241673fc6410201b4404822063f00e0123b001a1a3ce60f8242e6631e41ef649b41813329425bfeb741fea0973ff9f8d0419a453f41362007412eee15c128293fc18667b0c12eb0acc14bb20fc213a7ebc1281c0dc29cd587c1f61739c2f7974cc2ac6c08c2003c8fc2389bb6c119b5a2c214a74ec266f4ecc05264b6c2107819c2f476a9c17398a8c05af39dc02d6e5cc16d31cec11095f4c1fe9e20c1bfbd76c2d3adc1c12fea7fc196bf11c131000000")
	}
], Wn = null;
function Gn() {
	Wn = H.stores.create((e) => ({
		patch: 0,
		absolute: !1,
		picking: !1,
		picked: null,
		setPatch: (t) => e({ patch: t }),
		setAbsolute: (t) => e({ absolute: t }),
		setPicking: (t) => e(t ? { picking: t } : {
			picking: t,
			picked: null
		}),
		setPicked: (t) => e({ picked: t })
	}));
}
function X() {
	if (!Wn) throw Error("[colour-look-up-table] store() called before activate()");
	return Wn;
}
//#endregion
//#region src/Panel.tsx
var Kn = "linear-gradient(to right, rgb(0, 255, 51), rgb(255, 255, 255), rgb(255, 0, 51))", qn = "linear-gradient(to right, rgb(0, 0, 255), rgb(255, 255, 255), rgb(255, 255, 0))", Jn = [{
	value: "relative",
	label: "Relative"
}, {
	value: "absolute",
	label: "Absolute"
}], Yn = [{
	value: "lab",
	label: "CIE Lab"
}, {
	value: "xyz",
	label: "CIE XYZ"
}], Xn = [
	{
		value: "white",
		label: "White patch"
	},
	{
		value: "grey",
		label: "Middle grey"
	},
	{
		value: "none",
		label: "None"
	}
], Zn = {
	"very good": "very good",
	good: "good",
	passable: "passable",
	bad: "bad"
}, Z = {
	patch: "The patch to edit. With the picker on, click the photo to select the patch nearest that colour.",
	picker: "Pick a colour from the photo: selects the nearest patch, and Shift+click on the chart puts the colour on a patch. Esc ends.",
	L: "The target's lightness: lower darkens the patch's colour, higher brightens it.",
	a: "The target's green-magenta: lower shifts the patch's colour towards green, higher towards magenta.",
	b: "The target's blue-yellow: lower shifts the patch's colour towards blue, higher towards yellow.",
	C: "The target's saturation: scales its green-magenta and blue-yellow together, keeping the hue.",
	target: "Relative: the sliders show how far the target is from the patch's colour. Absolute: they show the target's Lab values.",
	colourSpace: "CIE Lab maps the patches' Lab values as they are. CIE XYZ first sets the exposure by a reference patch, so the photo's exposure is kept.",
	anchor: "The patch that sets the exposure in CIE XYZ: the brightest, the one nearest middle grey, or none.",
	smoothness: "Smooths the colour mapping: less overshoot, and less noise and edge amplification where colours change steeply, at the cost of a small fit error. 0 keeps the exact interpolation.",
	calibrate: "Fill the patches with the colours of a colour chart measured in the photo. Place the box's corners on the chart's corners.",
	chart: "The make and kind of your chart.",
	safety: "How much of each patch is read: lower keeps to its centre.",
	asTarget: "Write the measurement as the target and the chart's colours as the source: this turns a calibration into a look, such as a film simulation measured from a camera JPEG.",
	coloursOnly: "Keep the source's lightness on the measured target, so the calibration or look only changes the colours.",
	accuracy: "ΔE is the CIE 2000 colour difference between the chart's colours and the ones measured.",
	reuse: "Apply the last calibration accepted, on any photo.",
	measure: "Measure the chart in the photo, and preview the result.",
	accept: "Accept the measured colours and fill the patches."
}, Qn = .1, $n = .5, er = (e) => Math.round(e * 10) / 10 || 0, tr = (e, t) => e === t ? e : er(e), nr = (e) => Math.min(100, Math.max(0, Math.round(e / $n) * $n)), rr = .01, ir = (e) => Math.min(1, Math.max(0, Math.round(e * 100) / 100)), ar = 0, or = null;
function sr() {
	or !== null && clearTimeout(or), or = null, ar = 0;
}
function cr() {
	or !== null && clearTimeout(or), or = setTimeout(() => {
		or = null, !(ar > 0) && (X().getState().setPicking(!1), q().getState().open && (Ut(!1), rn()));
	}, 0);
}
function lr({ label: e, title: t, checked: n, onChange: r }) {
	let { Row: i, Text: a, Toggle: o } = H.ui;
	return /* @__PURE__ */ V.createElement("label", { style: { display: "block" } }, /* @__PURE__ */ V.createElement(i, {
		gap: 8,
		align: "center",
		justify: "space-between"
	}, /* @__PURE__ */ V.createElement(a, { title: t }, e), /* @__PURE__ */ V.createElement(o, {
		ariaLabel: e,
		title: t,
		checked: n,
		onChange: r
	})));
}
function ur({ onAccept: e, onReuse: t }) {
	let { Slider: r } = H.components, { Button: i, Field: a, Row: o, Select: s, Stack: c, Text: l } = H.ui, u = q()((e) => e), d = u.accuracy?.summary;
	return /* @__PURE__ */ V.createElement(c, { gap: 6 }, /* @__PURE__ */ V.createElement(a, { label: "Chart" }, /* @__PURE__ */ V.createElement(s, {
		ariaLabel: "Chart",
		title: Z.chart,
		value: String(u.chart),
		options: n.map((e, t) => ({
			value: String(t),
			label: e.name
		})),
		onChange: (e) => Wt(Number(e))
	})), /* @__PURE__ */ V.createElement(r, {
		label: "Patch scale",
		title: Z.safety,
		value: ir(u.safety),
		min: 0,
		max: 1,
		step: rr,
		defaultValue: .5,
		onChange: (e) => Gt(ir(e))
	}), /* @__PURE__ */ V.createElement(lr, {
		label: "Measure as target",
		title: Z.asTarget,
		checked: u.asTarget,
		onChange: Kt
	}), /* @__PURE__ */ V.createElement(lr, {
		label: "Measure only the colours, not the luminance",
		title: Z.coloursOnly,
		checked: u.coloursOnly,
		onChange: qt
	}), d ? /* @__PURE__ */ V.createElement(a, {
		label: "Source accuracy",
		title: Z.accuracy
	}, /* @__PURE__ */ V.createElement(c, { gap: 2 }, /* @__PURE__ */ V.createElement(l, { selectable: !0 }, Zn[d.rating]), /* @__PURE__ */ V.createElement(l, {
		selectable: !0,
		tone: "secondary"
	}, `Input ΔE: avg. ${d.avg.toFixed(2)}; max. ${d.max.toFixed(2)} (patch ${d.worst + 1})`))) : null, /* @__PURE__ */ V.createElement(o, {
		gap: 6,
		justify: "end",
		wrap: !0
	}, /* @__PURE__ */ V.createElement(i, {
		size: "sm",
		title: Z.reuse,
		onClick: t
	}, "Reuse last calibration"), /* @__PURE__ */ V.createElement(o, { gap: 6 }, /* @__PURE__ */ V.createElement(i, {
		size: "sm",
		title: Z.measure,
		onClick: () => void Xt()
	}, "Measure"), /* @__PURE__ */ V.createElement(i, {
		size: "sm",
		title: Z.accept,
		disabled: u.pending === null,
		onClick: e
	}, "Accept"))));
}
function dr() {
	let { useEffect: e, useRef: t } = V, { Slider: n, PickerIcon: r } = H.components, { Button: i, Field: a, Row: o, Section: s, Select: c, Stack: l, Toggle: u } = H.ui, d = H.develop.useParamScope(), f = X()((e) => e.patch), p = X()((e) => e.absolute), m = X()((e) => e.picking), h = X()((e) => e.picked), g = q()((e) => e), _ = H.develop.usePickDragHeld(), v = H.develop.useCanvasToolHeld(), y = d.maskId !== null, b = vt(d.getParams()), x = !y && Bt(b, g) || b, ee = () => vt(d.getParams()), S = (e) => {
		Y(), d.setParams(W(e));
	}, C = (e) => d.commit(`Colour Look Up Table ${e}`), te = t(null), ne = !y && g.open;
	e(() => {
		if (!y) return ar++, () => {
			ar--, cr();
		};
	}, [y]), e(() => {
		!y && m && !_ && X().getState().setPicking(!1);
	}, [
		y,
		m,
		_
	]), e(() => {
		!y && g.open && !v && Ut(!1);
	}, [
		y,
		g.open,
		v
	]);
	let re = (e) => {
		Ut(e), e ? nn() : rn();
	}, ie = x.patches.length, w = Math.min(f, ie - 1), T = w >= 0 ? vn(x, w, p) : null, E = w >= 0 ? x.patches[w].source : null, D = p && E ? Math.hypot(E[1], E[2]) : 0, O = (e, t, r, i, a, o, s) => /* @__PURE__ */ V.createElement(n, {
		label: e,
		title: t,
		value: er(r),
		min: i.min,
		max: i.max,
		step: Qn,
		defaultValue: a,
		trackBackground: s,
		onChange: (e) => S(o(ee(), w, tr(e, a), p)),
		onCommit: () => C(e.toLowerCase())
	}), k = (e, t) => {
		S({
			...ee(),
			...e
		}), C(t);
	};
	return /* @__PURE__ */ V.createElement(l, {
		gap: 6,
		style: y ? void 0 : { padding: 12 }
	}, /* @__PURE__ */ V.createElement(c, {
		ariaLabel: "Colour Look Up Table preset",
		value: "",
		placeholder: "Presets",
		options: Un.map((e) => ({
			value: e.id,
			label: e.label
		})),
		onChange: (e) => {
			let t = Un.find((t) => t.id === e);
			t && (Y(), d.setParams(W(t.params)), C(`preset: ${t.label}`));
		}
	}), /* @__PURE__ */ V.createElement(Ln, {
		params: x,
		edits: b,
		selected: w,
		picked: y ? null : h,
		onSelect: (e) => X().getState().setPatch(e),
		onEdit: (e, t) => {
			S(e), C(t);
		}
	}), T && E ? /* @__PURE__ */ V.createElement(V.Fragment, null, /* @__PURE__ */ V.createElement(o, {
		gap: 6,
		align: "stretch"
	}, /* @__PURE__ */ V.createElement("div", { style: {
		flex: 1,
		display: "flex",
		minWidth: 0
	} }, /* @__PURE__ */ V.createElement(c, {
		ariaLabel: "Patch",
		title: Z.patch,
		value: String(w),
		options: x.patches.map((e, t) => ({
			value: String(t),
			label: `Patch ${t + 1}`
		})),
		onChange: (e) => X().getState().setPatch(Number(e))
	})), y ? null : /* @__PURE__ */ V.createElement(i, {
		size: "sm",
		active: m,
		title: Z.picker,
		"aria-label": "Pick a colour",
		"aria-pressed": m,
		onClick: () => X().getState().setPicking(!m)
	}, /* @__PURE__ */ V.createElement(r, { size: 12 }))), /* @__PURE__ */ V.createElement(l, { gap: 2 }, O("Lightness", Z.L, T.L, fn.L, p ? E[0] : 0, bn), O("Tint", Z.a, T.a, fn.ab, p ? E[1] : 0, xn, Kn), O("Blue-yellow", Z.b, T.b, fn.ab, p ? E[2] : 0, Sn, qn), /* @__PURE__ */ V.createElement(n, {
		label: "Saturation",
		title: Z.C,
		value: er(T.C),
		min: fn.C.min,
		max: fn.C.max,
		step: Qn,
		defaultValue: D,
		onChange: (e) => {
			te.current ??= ee(), S(Cn(te.current, w, tr(e, D), p));
		},
		onCommit: () => {
			te.current = null, C("saturation");
		}
	})), /* @__PURE__ */ V.createElement(a, { label: "Target colour" }, /* @__PURE__ */ V.createElement(c, {
		ariaLabel: "Target colour",
		title: Z.target,
		value: p ? "absolute" : "relative",
		options: Jn,
		onChange: (e) => X().getState().setAbsolute(e === "absolute")
	}))) : null, /* @__PURE__ */ V.createElement(a, { label: "Colour space" }, /* @__PURE__ */ V.createElement(c, {
		ariaLabel: "Colour space",
		title: Z.colourSpace,
		value: b.colourSpace,
		options: Yn,
		onChange: (e) => k({ colourSpace: e }, "colour space")
	})), b.colourSpace === "xyz" ? /* @__PURE__ */ V.createElement(a, { label: "Exposure reference" }, /* @__PURE__ */ V.createElement(c, {
		ariaLabel: "Exposure reference",
		title: Z.anchor,
		value: b.anchor,
		options: Xn,
		onChange: (e) => k({ anchor: e }, "exposure reference")
	})) : null, /* @__PURE__ */ V.createElement(n, {
		label: "Smoothness",
		title: Z.smoothness,
		value: nr(100 * b.smoothness),
		min: 0,
		max: 100,
		step: $n,
		defaultValue: 0,
		onChange: (e) => S({
			...ee(),
			smoothness: nr(e) / 100
		}),
		onCommit: () => C("smoothness")
	}), y ? null : /* @__PURE__ */ V.createElement(s, {
		title: "Calibrate with a colour chart",
		titleTip: Z.calibrate,
		right: /* @__PURE__ */ V.createElement(u, {
			ariaLabel: "Calibrate with a colour chart",
			title: Z.calibrate,
			checked: ne,
			onChange: re
		})
	}, ne ? /* @__PURE__ */ V.createElement(ur, {
		onAccept: () => Zt(d),
		onReuse: () => Qt(d)
	}) : null));
}
//#endregion
//#region src/picker.ts
async function fr(e) {
	let t = await Ct({
		maxEdge: Infinity,
		space: xt
	}), n = t ? wt(t, e) : null;
	return n ? Tt(n) : null;
}
async function pr(e) {
	try {
		let t = H.stores.useDevelopStore.getState(), n = await fr(e), r = X().getState(), i = H.stores.useDevelopStore.getState();
		if (!n || !r.picking || i.photoId !== t.photoId) return;
		r.setPicked(n);
		let a = kn(vt(i.paramBag), n);
		a !== null && r.setPatch(a);
	} catch (e) {
		console.warn("[colour-look-up-table] pick failed:", e);
	}
}
var mr = { onPress: (e) => void pr(e) };
function hr() {
	return X().subscribe((e, t) => {
		e.picking !== t.picking && H.develop.setPickDrag(e.picking ? mr : null);
	});
}
//#endregion
//#region src/scene-stage.ts
function Q(e) {
	let t = e.toPrecision(10);
	return t.includes("e") ? e.toExponential(9) : t.includes(".") ? t : `${t}.0`;
}
function gr(e) {
	return `mat3(${[
		0,
		3,
		6,
		1,
		4,
		7,
		2,
		5,
		8
	].map((t) => Q(e[t])).join(", ")})`;
}
var _r = "12", vr = String(ct / 3), $ = {
	epsilon: Q(I.epsilon),
	kappa: Q(I.kappa),
	cbrtEpsilon: Q(I.cbrtEpsilon),
	white: `vec3(${I.white.map(Q).join(", ")})`,
	whiteInverse: `vec3(${I.whiteInverse.map(Q).join(", ")})`,
	a: Q(I.a),
	L: Q(I.L),
	b: Q(I.b)
}, yr = {
	scale: Q(k.scale),
	bias: Q(k.bias),
	a: Q(k.a),
	b: Q(k.b),
	c: Q(k.c)
}, br = `
highp vec3 csXyzFromRgb(highp vec3 rgb) {
  const mat3 toXyz = ${gr(Le)};
  return toXyz * rgb;
}
highp vec3 csRgbFromXyz(highp vec3 xyz) {
  const mat3 toRgb = ${gr(Re)};
  return toRgb * xyz;
}

// dt_XYZ_to_Lab and dt_Lab_to_XYZ, D50.
highp float csF(highp float t) {
  return t > ${$.epsilon} ? pow(t, 1.0 / 3.0) : (${$.kappa} * t + 16.0) / 116.0;
}
highp vec3 csLabFromXyz(highp vec3 xyz) {
  highp vec3 r = xyz * ${$.whiteInverse};
  highp float fx = csF(r.x);
  highp float fy = csF(r.y);
  highp float fz = csF(r.z);
  return vec3(116.0 * fy - 16.0, 500.0 * (fx - fy), -200.0 * (fz - fy));
}
highp float csFInv(highp float v) {
  return v > ${$.cbrtEpsilon} ? v * v * v : (116.0 * v - 16.0) / ${$.kappa};
}
highp vec3 csXyzFromLab(highp vec3 lab) {
  highp float fy = (lab.x + 16.0) * ${$.L};
  highp float fx = lab.y * ${$.a} + fy;
  highp float fz = lab.z * ${$.b} + fy;
  return vec3(csFInv(fx), csFInv(fy), csFInv(fz)) * ${$.white};
}

// darktable's fastlog2: the float's bits read as an integer give its
// exponent, and a rational fit of the mantissa does the rest.
highp float csFastLog2(highp float x) {
  highp uint bits = floatBitsToUint(x);
  highp float mx = uintBitsToFloat((bits & 0x007FFFFFu) | 0x3F000000u);
  highp float y = float(bits) * ${yr.scale};
  return y - ${yr.bias} - ${yr.a} * mx - ${yr.b} / (${yr.c} + mx);
}

// One output channel's affine part: the constant, then the L, a and b terms,
// summed in upstream's order.
highp float csAffine(highp vec4 r, highp vec3 x) {
  return r.x + ((r.y * x.x + r.z * x.y) + r.w * x.z);
}

// The thin-plate radial function r² ln r², floored inside the logarithm.
highp float csKernel(highp vec3 x, highp vec3 y) {
  highp vec3 d = x - y;
  highp float r2 = d.x * d.x + d.y * d.y + d.z * d.z;
  return r2 * (${Q(A)} * csFastLog2(max(${Q(ae)}, r2)));
}

// Two patches' radial terms added to the sum, the first patch's and then the
// second's, from their three packed rows: each patch's colour, then its
// weights.
void csAddPair(inout highp vec3 acc, highp vec3 x, highp vec4 r0, highp vec4 r1, highp vec4 r2) {
  acc += vec3(r0.w, r1.xy) * csKernel(x, r0.xyz);
  acc += r2.yzw * csKernel(x, vec3(r1.zw, r2.x));
}
`, xr = `
{
  if (active != 0) {
    highp vec3 csIn = csLabFromXyz(csXyzFromRgb(lin) * scale.x);
    highp vec3 csOut = vec3(csAffine(affine[0], csIn), csAffine(affine[1], csIn), csAffine(affine[2], csIn));
    for (int csP = 0; csP < ${_r}; csP++) {
      if (2 * csP >= count) break;
      csAddPair(csOut, csIn, spline[3 * csP], spline[3 * csP + 1], spline[3 * csP + 2]);
    }
    for (int csQ = 0; csQ < ${vr}; csQ++) {
      if (24 + 2 * csQ >= count) break;
      csAddPair(csOut, csIn, splineHigh[3 * csQ], splineHigh[3 * csQ + 1], splineHigh[3 * csQ + 2]);
    }
    lin = csRgbFromXyz(csXyzFromLab(csOut) * scale.y);
  }
}
`, Sr = {
	active: {
		glslType: "int",
		range: {
			min: 0,
			max: 1,
			step: 1
		}
	},
	count: {
		glslType: "int",
		range: {
			min: 0,
			max: 49,
			step: 1
		}
	}
}, Cr = {
	active: "active",
	count: "patches",
	spline: "patches 1 to 24 and their weights",
	splineHigh: "patches 25 to 49 and their weights",
	affine: "mapping base",
	scale: "exposure scales"
}, wr = {
	spline: 36,
	splineHigh: ct,
	affine: 3
};
function Tr() {
	let e = W(T);
	return at.map((t) => {
		let n = e[U(t)], r = Cr[t], i = Sr[t];
		if (i) return {
			key: t,
			glslType: i.glslType,
			default: n,
			label: r,
			range: i.range
		};
		let a = wr[t];
		return a === void 0 ? {
			key: t,
			glslType: "vec4",
			default: n,
			label: r
		} : {
			key: t,
			glslType: "vec4",
			length: a,
			default: n,
			label: r
		};
	});
}
function Er() {
	return {
		id: it,
		name: "Colour Look Up Table",
		phase: "scene-linear",
		priority: 60,
		space: {
			encoding: "linear",
			primaries: "rec709"
		},
		glsl: xr,
		helpers: br,
		uniforms: Tr(),
		dataKeys: [...ot],
		presetScope: "global",
		mask: { maskable: !0 },
		dormantWhen: { active: 0 }
	};
}
//#endregion
//#region src/index.tsx
var Dr = `${rt}.panel`, Or = null, kr = null;
function Ar() {
	Y();
	let e = H.stores.useDevelopStore.getState();
	e.setDynParams(yt()), e.commitEdit("Colour Look Up Table reset");
}
function jr(e) {
	nt(e), Gn(), It(), Or = e, kr = hr(), e.registerProcessingStage(Er()), e.registerPanel({
		id: Dr,
		title: "Colour Look Up Table",
		component: dr,
		defaultDock: {
			module: "develop",
			direction: "right",
			width: 268
		},
		modules: ["develop"],
		onReset: Ar,
		mask: {
			component: dr,
			owns: st.map(U)
		}
	});
}
function Mr() {
	let e = Or;
	if (e) {
		Or = null;
		try {
			sr(), X().getState().setPicking(!1), kr?.(), kr = null, e.develop.setPickDrag(null), q().getState().open && e.develop.setCanvasTool(null), Lt(), e.unregisterProcessingStage(it);
		} catch (e) {
			console.warn("[colour-look-up-table] deactivate failed:", e);
		}
	}
}
//#endregion
export { Dr as PANEL_ID, jr as activate, Mr as deactivate };

//# sourceMappingURL=index.js.map