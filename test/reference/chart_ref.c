/*
    The reference for the Colour Look Up Table extension's chart calibration
    tests: darktable's own code, compiled with gcc.

    Every section between the "darktable" markers below is copied verbatim
    from darktable 5.6.1 (tag release-5.6.1) and its colour chart code:
      src/iop/colorchecker.h         Copyright (C) 2020-2023 darktable developers.
      src/iop/colorchecker.c         Copyright (C) 2016-2026 darktable developers.
      src/iop/gaussian_elimination.h Copyright (C) 2017-2023 darktable developers.
      src/chart/common.c             Copyright (C) 2016-2020 darktable developers.
      src/common/math.h              Copyright (C) 2009-2026 darktable developers.
      src/common/colorspaces_inline_conversions.h
                                     Copyright (C) 2009-2026 darktable developers.
    darktable is free software: you can redistribute it and/or modify it
    under the terms of the GNU General Public License as published by the
    Free Software Foundation, either version 3 of the License, or (at your
    option) any later version.

    The rest is a shim standing in for darktable's headers, and a driver that
    prints the chart tables, the homography, CIEDE2000, the patch extraction
    and the accuracy summary for a set of cases, as JSON.

    Regenerate test/reference/chart-vectors.json with
    `node test/reference/chart-build.cjs`.
*/

#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* The float libm calls, pinned to the correctly rounded value: the double
   function rounded once to float. Libms differ from each other by an ulp in
   places (MinGW's cbrtf is off in about one input in twelve), so this keeps
   chart-vectors.json the same whatever machine regenerates it, and is what
   the TypeScript port computes. */
#define cbrtf(x) ((float)cbrt((double)(x)))
#define sinf(x) ((float)sin((double)(x)))
#define cosf(x) ((float)cos((double)(x)))
#define expf(x) ((float)exp((double)(x)))
#define atan2f(y, x) ((float)atan2((double)(y), (double)(x)))
#define hypotf(x, y) ((float)sqrt((double)(x) * (double)(x) + (double)(y) * (double)(y)))

#define TRUE 1
#define FALSE 0
#define MIN(a, b) ((a) < (b) ? (a) : (b))
#define MAX(a, b) ((a) > (b) ? (a) : (b))
#define CLAMP(a, mn, mx) ((a) < (mn) ? (mn) : ((a) > (mx) ? (mx) : (a)))
#define M_PI_F 3.14159265358979323846f
#define DT_2PI_F 6.28318530717958647693f
#define DT_OMP_DECLARE_SIMD(...)
#define DT_OMP_SIMD(...)
#define DT_OMP_PRAGMA(...)
#define __DT_CLONE_TARGETS__
#define for_each_channel(c) for(int c = 0; c < 4; c++)
#define for_three_channels(c) for(size_t c = 0; c < 3; c++)
#define dt_alloc_align_float(n) ((float *)calloc((n), sizeof(float)))
#define dt_is_valid_colormatrix(x) (!isnan(x) && (x) != 0.0f)
#define MAX_PATCHES 64
#define copy_pixel(dst, src) memcpy((dst), (src), 4 * sizeof(float))

typedef int gboolean;

typedef float dt_aligned_pixel_t[4];
typedef float dt_colormatrix_t[4][4];
typedef struct point_t { float x, y; } point_t;

typedef struct dt_iop_roi_t { int width, height; } dt_iop_roi_t;
typedef struct dt_iop_module_t { int unused; } dt_iop_module_t;
typedef struct dt_iop_order_iccprofile_info_t { dt_colormatrix_t matrix_in; } dt_iop_order_iccprofile_info_t;

/* the parts of darktable's gui data that the extraction reads and writes */
struct dt_color_checker_t;
typedef struct dt_iop_colorchecker_gui_data_t
{
  const struct dt_color_checker_t *checker;
  float safety_margin;
  float homography[9];
  float inverse_homography[9];
  float *measured_lab;
  float *measured_XYZ;
  float *delta_E_in;
  int measured_xyz_valid;
} dt_iop_colorchecker_gui_data_t;

/* ── darktable: src/iop/colorchecker.h ── */
typedef enum dt_color_checker_targets
{
  COLOR_CHECKER_XRITE_24_2000 = 0,
  COLOR_CHECKER_XRITE_24_2014 = 1,
  COLOR_CHECKER_SPYDER_24     = 2,
  COLOR_CHECKER_SPYDER_24_V2  = 3,
  COLOR_CHECKER_SPYDER_48     = 4,
  COLOR_CHECKER_SPYDER_48_V2  = 5,
  COLOR_CHECKER_SPYDER_PHOTO  = 6,
  COLOR_CHECKER_LAST
} dt_color_checker_targets;

// helper to deal with patch color
typedef struct dt_color_checker_patch
{
  const char *name;        // mnemonic name for the patch
  dt_aligned_pixel_t Lab;  // reference color in CIE Lab

  // (x, y) position of the patch center, relatively to the guides (white dots)
  // in ratio of the grid dimension along that axis
  struct {
    float x;
    float y;
  };
} dt_color_checker_patch;

typedef struct dt_color_checker_t
{
  const char *name;
  const char *author;
  const char *date;
  const char *manufacturer;
  dt_color_checker_targets type;

  float ratio;                        // format ratio of the chart, guide to guide (white dots)
  float radius;                       // radius of a patch in ratio of the checker diagonal
  size_t patches;                     // number of patches in target
  size_t size[2];                     // dimension along x, y axes
  size_t middle_grey;                 // index of the closest patch to 20% neutral grey
  size_t white;                       // index of the closest patch to pure white
  size_t black;                       // index of the closest patch to pure black
  dt_color_checker_patch values[];    // array of colors
} dt_color_checker_t;


dt_color_checker_t xrite_24_2000 = { .name = "Xrite ColorChecker 24 before 2014",
                                    .author = "X-Rite",
                                    .date = "3/27/2000",
                                    .manufacturer = "X-Rite/Gretag Macbeth",
                                    .type = COLOR_CHECKER_XRITE_24_2000,
                                    .radius = 0.055f,
                                    .ratio = 2.f / 3.f,
                                    .patches = 24,
                                    .size = { 4, 6 },
                                    .middle_grey = 21,
                                    .white = 18,
                                    .black = 23,
                                    .values = {
                                              { "A1", { 37.986,  13.555,  14.059 }, { 0.087, 0.125}},
                                              { "A2", { 65.711,  18.13,   17.81  }, { 0.250, 0.125}},
                                              { "A3", { 49.927, -04.88,  -21.905 }, { 0.417, 0.125}},
                                              { "A4", { 43.139, -13.095,  21.905 }, { 0.584, 0.125}},
                                              { "A5", { 55.112,  08.844, -25.399 }, { 0.751, 0.125}},
                                              { "A6", { 70.719, -33.397,  -0.199 }, { 0.918, 0.125}},
                                              { "B1", { 62.661,  36.067,  57.096 }, { 0.087, 0.375}},
                                              { "B2", { 40.02,   10.41,  -45.964 }, { 0.250, 0.375}},
                                              { "B3", { 51.124,  48.239,  16.248 }, { 0.417, 0.375}},
                                              { "B4", { 30.325,  22.976, -21.587 }, { 0.584, 0.375}},
                                              { "B5", { 72.532, -23.709,  57.255 }, { 0.751, 0.375}},
                                              { "B6", { 71.941,  19.363,  67.857 }, { 0.918, 0.375}},
                                              { "C1", { 28.778,  14.179, -50.297 }, { 0.087, 0.625}},
                                              { "C2", { 55.261, -38.342,  31.37  }, { 0.250, 0.625}},
                                              { "C3", { 42.101,  53.378,  28.19  }, { 0.417, 0.625}},
                                              { "C4", { 81.733,  04.039,  79.819 }, { 0.584, 0.625}},
                                              { "C5", { 51.935,  49.986, -14.574 }, { 0.751, 0.625}},
                                              { "C6", { 51.038, -28.631, -28.638 }, { 0.918, 0.625}},
                                              { "D1", { 96.539,  -0.425,   1.186 }, { 0.087, 0.875}},
                                              { "D2", { 81.257,  -0.638,  -0.335 }, { 0.250, 0.875}},
                                              { "D3", { 66.766,  -0.734,  -0.504 }, { 0.417, 0.875}},
                                              { "D4", { 50.867,  -0.153,  -0.27  }, { 0.584, 0.875}},
                                              { "D5", { 35.656,  -0.421,  -1.231 }, { 0.751, 0.875}},
                                              { "D6", { 20.461,  -0.079,  -0.973 }, { 0.918, 0.875}} } };


dt_color_checker_t xrite_24_2014 = { .name = "Xrite ColorChecker 24 after 2014",
                                    .author = "X-Rite",
                                    .date = "3/28/2015",
                                    .manufacturer = "X-Rite/Gretag Macbeth",
                                    .type = COLOR_CHECKER_XRITE_24_2014,
                                    .radius = 0.055f,
                                    .ratio = 2.f / 3.f,
                                    .patches = 24,
                                    .size = { 4, 6 },
                                    .middle_grey = 21,
                                    .white = 18,
                                    .black = 23,
                                    .values = {
                                              { "A1", { 37.54,   14.37,   14.92 }, { 0.087, 0.125}},
                                              { "A2", { 64.66,   19.27,   17.50 }, { 0.250, 0.125}},
                                              { "A3", { 49.32,  -03.82,  -22.54 }, { 0.417, 0.125}},
                                              { "A4", { 43.46,  -12.74,   22.72 }, { 0.584, 0.125}},
                                              { "A5", { 54.94,   09.61,  -24.79 }, { 0.751, 0.125}},
                                              { "A6", { 70.48,  -32.26,  -00.37 }, { 0.918, 0.125}},
                                              { "B1", { 62.73,   35.83,   56.50 }, { 0.087, 0.375}},
                                              { "B2", { 39.43,   10.75,  -45.17 }, { 0.250, 0.375}},
                                              { "B3", { 50.57,   48.64,   16.67 }, { 0.417, 0.375}},
                                              { "B4", { 30.10,   22.54,  -20.87 }, { 0.584, 0.375}},
                                              { "B5", { 71.77,  -24.13,   58.19 }, { 0.751, 0.375}},
                                              { "B6", { 71.51,   18.24,   67.37 }, { 0.918, 0.375}},
                                              { "C1", { 28.37,   15.42,  -49.80 }, { 0.087, 0.625}},
                                              { "C2", { 54.38,  -39.72,   32.27 }, { 0.250, 0.625}},
                                              { "C3", { 42.43,   51.05,   28.62 }, { 0.417, 0.625}},
                                              { "C4", { 81.80,   02.67,   80.41 }, { 0.584, 0.625}},
                                              { "C5", { 50.63,   51.28,  -14.12 }, { 0.751, 0.625}},
                                              { "C6", { 49.57,  -29.71,  -28.32 }, { 0.918, 0.625}},
                                              { "D1", { 95.19,  -01.03,   02.93 }, { 0.087, 0.875}},
                                              { "D2", { 81.29,  -00.57,   00.44 }, { 0.250, 0.875}},
                                              { "D3", { 66.89,  -00.75,  -00.06 }, { 0.417, 0.875}},
                                              { "D4", { 50.76,  -00.13,   00.14 }, { 0.584, 0.875}},
                                              { "D5", { 35.63,  -00.46,  -00.48 }, { 0.751, 0.875}},
                                              { "D6", { 20.64,   00.07,  -00.46 }, { 0.918, 0.875}} } };


// dimensions between reference dots : 197 mm width × 135 mm height
// patch width : 26×26 mm
// outer gutter : 8 mm
// internal gutters (gap between patches) : 5 mm
dt_color_checker_t spyder_24 = {  .name = "Datacolor SpyderCheckr 24 before 2018",
                                  .author = "Aurélien PIERRE",
                                  .date = "dec, 9 2016",
                                  .manufacturer = "DataColor",
                                  .type = COLOR_CHECKER_SPYDER_24,
                                  .ratio = 2.f / 3.f,
                                  .radius = 0.035,
                                  .patches = 24,
                                  .size = { 4, 6 },
                                  .middle_grey = 03,
                                  .white = 00,
                                  .black = 05,
                                  .values = { { "A1", { 96.04,	 2.16,	 2.60 }, { 0.107, 0.844 } },
                                              { "A2", { 80.44,	 1.17,	 2.05 }, { 0.264, 0.844 } },
                                              { "A3", { 65.52,	 0.69,	 1.86 }, { 0.421, 0.844 } },
                                              { "A4", { 49.62,	 0.58,	 1.56 }, { 0.579, 0.844 } },
                                              { "A5", { 33.55,	 0.35,	 1.40 }, { 0.736, 0.844 } },
                                              { "A6", { 16.91,	 1.43,	-0.81 }, { 0.893, 0.844 } },
                                              { "B1", { 47.12, -32.50, -28.75 }, { 0.107, 0.615 } },
                                              { "B2", { 50.49,	53.45, -13.55 }, { 0.264, 0.615 } },
                                              { "B3", { 83.61,	 3.36,	87.02 }, { 0.421, 0.615 } },
                                              { "B4", { 41.05,	60.75,	31.17 }, { 0.579, 0.615 } },
                                              { "B5", { 54.14, -40.80,	34.75 }, { 0.736, 0.615 } },
                                              { "B6", { 24.75,	13.78, -49.48 }, { 0.893, 0.615 } },
                                              { "C1", { 60.94,	38.21,	61.31 }, { 0.107, 0.385 } },
                                              { "C2", { 37.80,	 7.30, -43.04 }, { 0.264, 0.385 } },
                                              { "C3", { 49.81,	48.50,	15.76 }, { 0.421, 0.385 } },
                                              { "C4", { 28.88,	19.36, -24.48 }, { 0.579, 0.385 } },
                                              { "C5", { 72.45, -23.60,	60.47 }, { 0.736, 0.385 } },
                                              { "C6", { 71.65,	23.74,	72.28 }, { 0.893, 0.385 } },
                                              { "D1", { 70.19, -31.90,	 1.98 }, { 0.107, 0.155 } },
                                              { "D2", { 54.38,	 8.84, -25.71 }, { 0.264, 0.155 } },
                                              { "D3", { 42.03, -15.80,	22.93 }, { 0.421, 0.155 } },
                                              { "D4", { 48.82,	-5.11, -23.08 }, { 0.579, 0.155 } },
                                              { "D5", { 65.10,	18.14,	18.68 }, { 0.736, 0.155 } },
                                              { "D6", { 36.13,	14.15,	15.78 }, { 0.893, 0.155 } } } };


// dimensions between reference dots : 197 mm width × 135 mm height
// patch width : 26×26 mm
// outer gutter : 8 mm
// internal gutters (gap between patches) : 5 mm
dt_color_checker_t spyder_24_v2 = {  .name = "Datacolor SpyderCheckr 24 after 2018",
                                  .author = "Aurélien PIERRE",
                                  .date = "dec, 9 2016",
                                  .manufacturer = "DataColor",
                                  .type = COLOR_CHECKER_SPYDER_24_V2,
                                  .ratio = 2.f / 3.f,
                                  .radius = 0.035,
                                  .patches = 24,
                                  .size = { 4, 6 },
                                  .middle_grey = 03,
                                  .white = 00,
                                  .black = 05,
                                  .values = { { "A1", { 96.04,   2.16,   2.60 }, { 0.107, 0.844 } },
                                              { "A2", { 80.44,   1.17,   2.05 }, { 0.264, 0.844 } },
                                              { "A3", { 65.52,   0.69,   1.86 }, { 0.421, 0.844 } },
                                              { "A4", { 49.62,   0.58,   1.56 }, { 0.579, 0.844 } },
                                              { "A5", { 33.55,   0.35,   1.40 }, { 0.736, 0.844 } },
                                              { "A6", { 16.91,   1.43,  -0.81 }, { 0.893, 0.844 } },
                                              { "B1", { 47.12, -32.50, -28.75 }, { 0.107, 0.615 } },
                                              { "B2", { 50.49,  53.45, -13.55 }, { 0.264, 0.615 } },
                                              { "B3", { 83.61,   3.36,  87.02 }, { 0.421, 0.615 } },
                                              { "B4", { 41.05,  60.75,  31.17 }, { 0.579, 0.615 } },
                                              { "B5", { 54.14, -40.80,  34.75 }, { 0.736, 0.615 } },
                                              { "B6", { 24.75,  13.78, -49.48 }, { 0.893, 0.615 } },
                                              { "C1", { 60.94,  38.21,  61.31 }, { 0.107, 0.385 } },
                                              { "C2", { 37.80,   7.30, -43.04 }, { 0.264, 0.385 } },
                                              { "C3", { 49.81,  48.50,  15.76 }, { 0.421, 0.385 } },
                                              { "C4", { 28.88,  19.36, -24.48 }, { 0.579, 0.385 } },
                                              { "C5", { 72.45, -23.57,  60.47 }, { 0.736, 0.385 } },
                                              { "C6", { 71.65,  23.74,  72.28 }, { 0.893, 0.385 } },
                                              { "D1", { 70.19, -31.85,   1.98 }, { 0.107, 0.155 } },
                                              { "D2", { 54.38,   8.84, -25.71 }, { 0.264, 0.155 } },
                                              { "D3", { 42.03, -15.78,  22.93 }, { 0.421, 0.155 } },
                                              { "D4", { 48.82,  -5.11, -23.08 }, { 0.579, 0.155 } },
                                              { "D5", { 65.10,  18.14,  18.68 }, { 0.736, 0.155 } },
                                              { "D6", { 36.13,  14.15,  15.78 }, { 0.893, 0.155 } } } };


// dimensions between reference dots : 297 mm width × 197 mm height
// patch width : 26×26 mm
// outer gutter : 8 mm
// internal gutters (gap between patches) : 5 mm
dt_color_checker_t spyder_48 = {  .name = "Datacolor SpyderCheckr 48 before 2018",
                                  .author = "Aurélien PIERRE",
                                  .date = "dec, 9 2016",
                                  .manufacturer = "DataColor",
                                  .type = COLOR_CHECKER_SPYDER_48,
                                  .ratio = 2.f / 3.f,
                                  .radius = 0.035,
                                  .patches = 48,
                                  .size = { 8, 6 },
                                  .middle_grey = 21,
                                  .white = 24,
                                  .black = 29,
                                  .values = { { "A1", { 61.35,  34.81,  18.38 }, { 0.071, 0.107 } },
                                              { "A2", { 75.50 ,  5.84,  50.42 }, { 0.071, 0.264 } },
                                              { "A3", { 66.82,	-25.1,	23.47 }, { 0.071, 0.421 } },
                                              { "A4", { 60.53,	-22.6, -20.40 }, { 0.071, 0.579 } },
                                              { "A5", { 59.66,	-2.03, -28.46 }, { 0.071, 0.736 } },
                                              { "A6", { 59.15,	30.83,  -5.72 }, { 0.071, 0.893 } },
                                              { "B1", { 82.68,	 5.03,	 3.02 }, { 0.175, 0.107 } },
                                              { "B2", { 82.25,	-2.42,	 3.78 }, { 0.175, 0.264 } },
                                              { "B3", { 82.29,	 2.20,	-2.04 }, { 0.175, 0.421 } },
                                              { "B4", { 24.89,	 4.43,	 0.78 }, { 0.175, 0.579 } },
                                              { "B5", { 25.16,	-3.88,	 2.13 }, { 0.175, 0.736 } },
                                              { "B6", { 26.13,	 2.61,	-5.03 }, { 0.175, 0.893 } },
                                              { "C1", { 85.42,	 9.41,	14.49 }, { 0.279, 0.107 } },
                                              { "C2", { 74.28,	 9.05,	27.21 }, { 0.279, 0.264 } },
                                              { "C3", { 64.57,	12.39,	37.24 }, { 0.279, 0.421 } },
                                              { "C4", { 44.49,	17.23,	26.24 }, { 0.279, 0.579 } },
                                              { "C5", { 25.29,	 7.95,	 8.87 }, { 0.279, 0.736 } },
                                              { "C6", { 22.67,	 2.11,	-1.10 }, { 0.279, 0.893 } },
                                              { "D1", { 92.72,	 1.89,	 2.76 }, { 0.384, 0.107 } },
                                              { "D2", { 88.85,	 1.59,	 2.27 }, { 0.384, 0.264 } },
                                              { "D3", { 73.42,	 0.99,	 1.89 }, { 0.384, 0.421 } },
                                              { "D4", { 57.15,	 0.57,	 1.19 }, { 0.384, 0.579 } },
                                              { "D5", { 41.57,	 0.24,	 1.45 }, { 0.384, 0.736 } },
                                              { "D6", { 25.65,	 1.24,	 0.05 }, { 0.384, 0.893 } },
                                              { "E1", { 96.04,	 2.16,	 2.60 }, { 0.616, 0.107 } },
                                              { "E2", { 80.44,	 1.17,	 2.05 }, { 0.616, 0.264 } },
                                              { "E3", { 65.52,	 0.69,	 1.86 }, { 0.616, 0.421 } },
                                              { "E4", { 49.62,	 0.58,	 1.56 }, { 0.616, 0.579 } },
                                              { "E5", { 33.55,	 0.35,	 1.40 }, { 0.616, 0.736 } },
                                              { "E6", { 16.91,	 1.43,	-0.81 }, { 0.616, 0.893 } },
                                              { "F1", { 47.12, -32.50, -28.75 }, { 0.721, 0.107 } },
                                              { "F2", { 50.49,	53.45, -13.55 }, { 0.721, 0.264 } },
                                              { "F3", { 83.61,	 3.36,	87.02 }, { 0.721, 0.421 } },
                                              { "F4", { 41.05,	60.75,	31.17 }, { 0.721, 0.579 } },
                                              { "F5", { 54.14, -40.80,	34.75 }, { 0.721, 0.736 } },
                                              { "F6", { 24.75,	13.78, -49.48 }, { 0.721, 0.893 } },
                                              { "G1", { 60.94,	38.21,	61.31 }, { 0.825, 0.107 } },
                                              { "G2", { 37.80,	 7.30, -43.04 }, { 0.825, 0.264 } },
                                              { "G3", { 49.81,	48.50,	15.76 }, { 0.825, 0.421 } },
                                              { "G4", { 28.88,	19.36, -24.48 }, { 0.825, 0.579 } },
                                              { "G5", { 72.45, -23.60,	60.47 }, { 0.825, 0.736 } },
                                              { "G6", { 71.65,	23.74,	72.28 }, { 0.825, 0.893 } },
                                              { "H1", { 70.19, -31.90,	 1.98 }, { 0.929, 0.107 } },
                                              { "H2", { 54.38,	 8.84, -25.71 }, { 0.929, 0.264 } },
                                              { "H3", { 42.03, -15.80,	22.93 }, { 0.929, 0.421 } },
                                              { "H4", { 48.82,	-5.11, -23.08 }, { 0.929, 0.579 } },
                                              { "H5", { 65.10,	18.14,	18.68 }, { 0.929, 0.736 } },
                                              { "H6", { 36.13,	14.15,	15.78 }, { 0.929, 0.893 } } } };


// dimensions between reference dots : 297 mm width × 197 mm height
// patch width : 26×26 mm
// outer gutter : 8 mm
// internal gutters (gap between patches) : 5 mm
dt_color_checker_t spyder_48_v2 = {  .name = "Datacolor SpyderCheckr 48 after 2018",
                                  .author = "Aurélien PIERRE",
                                  .date = "dec, 9 2016",
                                  .manufacturer = "DataColor",
                                  .type = COLOR_CHECKER_SPYDER_48_V2,
                                  .ratio = 2.f / 3.f,
                                  .radius = 0.035,
                                  .patches = 48,
                                  .size = { 8, 6 },
                                  .middle_grey = 21,
                                  .white = 24,
                                  .black = 29,
                                  .values = { { "A1", { 61.35,  34.81,  18.38 }, { 0.071, 0.107 } },
                                              { "A2", { 75.50 ,  5.84,  50.42 }, { 0.071, 0.264 } },
                                              { "A3", { 66.82,  -25.1,  23.47 }, { 0.071, 0.421 } },
                                              { "A4", { 60.53, -22.62, -20.40 }, { 0.071, 0.579 } },
                                              { "A5", { 59.66,  -2.03, -28.46 }, { 0.071, 0.736 } },
                                              { "A6", { 59.15,  30.83,  -5.72 }, { 0.071, 0.893 } },
                                              { "B1", { 82.68,   5.03,   3.02 }, { 0.175, 0.107 } },
                                              { "B2", { 82.25,  -2.42,   3.78 }, { 0.175, 0.264 } },
                                              { "B3", { 82.29,   2.20,  -2.04 }, { 0.175, 0.421 } },
                                              { "B4", { 24.89,   4.43,   0.78 }, { 0.175, 0.579 } },
                                              { "B5", { 25.16,  -3.88,   2.13 }, { 0.175, 0.736 } },
                                              { "B6", { 26.13,   2.61,  -5.03 }, { 0.175, 0.893 } },
                                              { "C1", { 85.42,   9.41,  14.49 }, { 0.279, 0.107 } },
                                              { "C2", { 74.28,   9.05,  27.21 }, { 0.279, 0.264 } },
                                              { "C3", { 64.57,  12.39,  37.24 }, { 0.279, 0.421 } },
                                              { "C4", { 44.49,  17.23,  26.24 }, { 0.279, 0.579 } },
                                              { "C5", { 25.29,   7.95,   8.87 }, { 0.279, 0.736 } },
                                              { "C6", { 22.67,   2.11,  -1.10 }, { 0.279, 0.893 } },
                                              { "D1", { 92.72,   1.89,   2.76 }, { 0.384, 0.107 } },
                                              { "D2", { 88.85,   1.59,   2.27 }, { 0.384, 0.264 } },
                                              { "D3", { 73.42,   0.99,   1.89 }, { 0.384, 0.421 } },
                                              { "D4", { 57.15,   0.57,   1.19 }, { 0.384, 0.579 } },
                                              { "D5", { 41.57,   0.24,   1.45 }, { 0.384, 0.736 } },
                                              { "D6", { 25.65,   1.24,   0.05 }, { 0.384, 0.893 } },
                                              { "E1", { 96.04,   2.16,   2.60 }, { 0.616, 0.107 } },
                                              { "E2", { 80.44,   1.17,   2.05 }, { 0.616, 0.264 } },
                                              { "E3", { 65.52,   0.69,   1.86 }, { 0.616, 0.421 } },
                                              { "E4", { 49.62,   0.58,   1.56 }, { 0.616, 0.579 } },
                                              { "E5", { 33.55,   0.35,   1.40 }, { 0.616, 0.736 } },
                                              { "E6", { 16.91,   1.43,  -0.81 }, { 0.616, 0.893 } },
                                              { "F1", { 47.12, -32.52, -28.75 }, { 0.721, 0.107 } },
                                              { "F2", { 50.49,  53.45, -13.55 }, { 0.721, 0.264 } },
                                              { "F3", { 83.61,   3.36,  87.02 }, { 0.721, 0.421 } },
                                              { "F4", { 41.05,  60.75,  31.17 }, { 0.721, 0.579 } },
                                              { "F5", { 54.14, -40.76,  34.75 }, { 0.721, 0.736 } },
                                              { "F6", { 24.75,  13.78, -49.48 }, { 0.721, 0.893 } },
                                              { "G1", { 60.94,  38.21,  61.31 }, { 0.825, 0.107 } },
                                              { "G2", { 37.80,   7.30, -43.04 }, { 0.825, 0.264 } },
                                              { "G3", { 49.81,  48.50,  15.76 }, { 0.825, 0.421 } },
                                              { "G4", { 28.88,  19.36, -24.48 }, { 0.825, 0.579 } },
                                              { "G5", { 72.45, -23.57,  60.47 }, { 0.825, 0.736 } },
                                              { "G6", { 71.65,  23.74,  72.28 }, { 0.825, 0.893 } },
                                              { "H1", { 70.19, -31.85,   1.98 }, { 0.929, 0.107 } },
                                              { "H2", { 54.38,   8.84, -25.71 }, { 0.929, 0.264 } },
                                              { "H3", { 42.03, -15.78,  22.93 }, { 0.929, 0.421 } },
                                              { "H4", { 48.82,  -5.11, -23.08 }, { 0.929, 0.579 } },
                                              { "H5", { 65.10,  18.14,  18.68 }, { 0.929, 0.736 } },
                                              { "H6", { 36.13,  14.15,  15.78 }, { 0.929, 0.893 } } } };


// dimensions between reference dots : 150 mm width × 116 mm height
// patch width : 12.5×12.5 mm
// outer gutter : 4 mm
// internal gutters (gap between patches) : 2.5 mm
dt_color_checker_t spyder_photo = {  .name = "Datacolor SpyderCheckr Photo",
                                  .author = "Daniel Hauck",
                                  .date = "dec, 20 2022",
                                  .manufacturer = "DataColor",
                                  .type = COLOR_CHECKER_SPYDER_PHOTO,
                                  .ratio = 106.f / 150.f,
                                  .radius = 0.059,
                                  .patches = 48,
                                  .size = { 8, 6 },
                                  .middle_grey = 24,
                                  .white = 21,
                                  .black = 29,
                                  .values = { { "A1", { 61.35,  34.81,  18.38 }, { 0.068, 0.146 } },
                                              { "A2", { 75.50 ,  5.84,  50.42 }, { 0.068, 0.288 } },
                                              { "A3", { 66.82,  -25.1,  23.47 }, { 0.068, 0.429 } },
                                              { "A4", { 60.53, -22.62, -20.40 }, { 0.068, 0.571 } },
                                              { "A5", { 59.66,  -2.03, -28.46 }, { 0.068, 0.712 } },
                                              { "A6", { 59.15,  30.83,  -5.72 }, { 0.068, 0.854 } },
                                              { "B1", { 82.68,   5.03,   3.02 }, { 0.168, 0.146 } },
                                              { "B2", { 82.25,  -2.42,   3.78 }, { 0.168, 0.288 } },
                                              { "B3", { 82.29,   2.20,  -2.04 }, { 0.168, 0.429 } },
                                              { "B4", { 24.89,   4.43,   0.78 }, { 0.168, 0.571 } },
                                              { "B5", { 25.16,  -3.88,   2.13 }, { 0.168, 0.712 } },
                                              { "B6", { 26.13,   2.61,  -5.03 }, { 0.168, 0.854 } },
                                              { "C1", { 85.42,   9.41,  14.49 }, { 0.268, 0.146 } },
                                              { "C2", { 74.28,   9.05,  27.21 }, { 0.268, 0.288 } },
                                              { "C3", { 64.57,  12.39,  37.24 }, { 0.268, 0.429 } },
                                              { "C4", { 44.49,  17.23,  26.24 }, { 0.268, 0.571 } },
                                              { "C5", { 25.29,   7.95,   8.87 }, { 0.268, 0.712 } },
                                              { "C6", { 22.67,   2.11,  -1.10 }, { 0.268, 0.854 } },
                                              { "D1", { 92.72,   1.89,   2.76 }, { 0.368, 0.146 } },
                                              { "D2", { 88.85,   1.59,   2.27 }, { 0.368, 0.288 } },
                                              { "D3", { 73.42,   0.99,   1.89 }, { 0.368, 0.429 } },
                                              { "D4", { 57.15,   0.57,   1.19 }, { 0.368, 0.571 } },
                                              { "D5", { 41.57,   0.24,   1.45 }, { 0.368, 0.712 } },
                                              { "D6", { 25.65,   1.24,   0.05 }, { 0.368, 0.854 } },
                                              { "E1", { 96.04,   2.16,   2.60 }, { 0.632, 0.146 } },
                                              { "E2", { 80.44,   1.17,   2.05 }, { 0.632, 0.288 } },
                                              { "E3", { 65.52,   0.69,   1.86 }, { 0.632, 0.429 } },
                                              { "E4", { 49.62,   0.58,   1.56 }, { 0.632, 0.571 } },
                                              { "E5", { 33.55,   0.35,   1.40 }, { 0.632, 0.712 } },
                                              { "E6", { 16.91,   1.43,  -0.81 }, { 0.632, 0.854 } },
                                              { "F1", { 47.12, -32.52, -28.75 }, { 0.732, 0.146 } },
                                              { "F2", { 50.49,  53.45, -13.55 }, { 0.732, 0.288 } },
                                              { "F3", { 83.61,   3.36,  87.02 }, { 0.732, 0.429 } },
                                              { "F4", { 41.05,  60.75,  31.17 }, { 0.732, 0.571 } },
                                              { "F5", { 54.14, -40.76,  34.75 }, { 0.732, 0.712 } },
                                              { "F6", { 24.75,  13.78, -49.48 }, { 0.732, 0.854 } },
                                              { "G1", { 60.94,  38.21,  61.31 }, { 0.832, 0.146 } },
                                              { "G2", { 37.80,   7.30, -43.04 }, { 0.832, 0.288 } },
                                              { "G3", { 49.81,  48.50,  15.76 }, { 0.832, 0.429 } },
                                              { "G4", { 28.88,  19.36, -24.48 }, { 0.832, 0.571 } },
                                              { "G5", { 72.45, -23.57,  60.47 }, { 0.832, 0.712 } },
                                              { "G6", { 71.65,  23.74,  72.28 }, { 0.832, 0.854 } },
                                              { "H1", { 70.19, -31.85,   1.98 }, { 0.932, 0.146 } },
                                              { "H2", { 54.38,   8.84, -25.71 }, { 0.932, 0.288 } },
                                              { "H3", { 42.03, -15.78,  22.93 }, { 0.932, 0.429 } },
                                              { "H4", { 48.82,  -5.11, -23.08 }, { 0.932, 0.571 } },
                                              { "H5", { 65.10,  18.14,  18.68 }, { 0.932, 0.712 } },
                                              { "H6", { 36.13,  14.15,  15.78 }, { 0.932, 0.854 } } } };

dt_color_checker_t * dt_get_color_checker(const dt_color_checker_targets target_type)
{
  switch(target_type)
  {
    case COLOR_CHECKER_XRITE_24_2000:
      return &xrite_24_2000;

    case COLOR_CHECKER_XRITE_24_2014:
      return &xrite_24_2014;

    case COLOR_CHECKER_SPYDER_24:
      return &spyder_24;

    case COLOR_CHECKER_SPYDER_24_V2:
      return &spyder_24_v2;

    case COLOR_CHECKER_SPYDER_48:
      return &spyder_48;

    case COLOR_CHECKER_SPYDER_48_V2:
      return &spyder_48_v2;

    case COLOR_CHECKER_SPYDER_PHOTO:
      return &spyder_photo;

    case COLOR_CHECKER_LAST:
      return &xrite_24_2014;
  }

  return &xrite_24_2014;
}

/**
 * helper functions
 */

// get a patch index in the list of values from the coordinates of the patch in the checker array
static inline size_t dt_color_checker_get_index(const dt_color_checker_t *const target_checker, const size_t coordinates[2])
{
  // patches are stored column-major
  const size_t height = target_checker->size[1];
  return CLAMP(height * coordinates[0] + coordinates[1], 0, target_checker->patches - 1);
}

// get a a patch coordinates of in the checker array from the patch index in the list of values
static inline void dt_color_checker_get_coordinates(const dt_color_checker_t *const target_checker, size_t *coordinates, const size_t index)
{
  // patches are stored column-major
  const size_t idx = CLAMP(index, 0, target_checker->patches - 1);
  const size_t height = target_checker->size[1];
  const size_t num_col = idx / height;
  const size_t num_lin = idx - num_col * height;
  coordinates[0] = CLAMP(num_col, 0, target_checker->size[0] - 1);
  coordinates[1] = CLAMP(num_lin, 0, target_checker->size[1] - 1);
}

/* ── darktable: src/iop/gaussian_elimination.h ── */
// Gaussian elimination with partial vivoting
// after function call the square matrix A is triangular
// vector p keeps track of row swaps
// returns 0 if matrix A is singular
// matrix elements are stored in row-major order
static int gauss_make_triangular(double *A, int *p, int n)
{
  p[n - 1] = n - 1; // we never swap from the last row
  for(int k = 0; k < n; ++k)
  {
    // find pivot element for row swap
    int m = k;
    for(int i = k + 1; i < n; ++i)
      if(fabs(A[k + n * i]) > fabs(A[k + n * m])) m = i;
    p[k] = m; // rows k and m are swapped
    // eliminate elements and swap rows
    double t1 = A[k + n * m];
    A[k + n * m] = A[k + n * k];
    A[k + n * k] = t1; // new diagonal elements are (implicitly) one, store scaling factors on diagonal
    if(t1 != 0)
    {
      for(int i = k + 1; i < n; ++i) A[k + n * i] /= -t1;
      // swap rows
      if(k != m)
        for(int i = k + 1; i < n; ++i)
        {
          double t2 = A[i + n * m];
          A[i + n * m] = A[i + n * k];
          A[i + n * k] = t2;
        }
      for(int j = k + 1; j < n; ++j)
        for(int i = k + 1; i < n; ++i) A[i + n * j] += A[k + j * n] * A[i + k * n];
    }
    else
      // the matrix is singular
      return 0;
  }
  return 1;
}

// backward substritution after Gaussian elimination
static void gauss_solve_triangular(const double *A, const int *p, double *b, int n)
{
  // permute and rescale elements of right-hand-side
  for(int k = 0; k < n - 1; ++k)
  {
    int m = p[k];
    double t = b[m];
    b[m] = b[k];
    b[k] = t;
    for(int i = k + 1; i < n; ++i) b[i] += A[k + n * i] * t;
  }
  // perform backward substritution
  for(int k = n - 1; k > 0; --k)
  {
    b[k] /= A[k + n * k];
    double t = b[k];
    for(int i = 0; i < k; ++i) b[i] -= A[k + n * i] * t;
  }
  b[0] /= A[0 + 0 * n];
}

static int gauss_solve(double *A, double *b, int n)
{
  int *p = malloc(n * sizeof(*p));
  int err_code = 1;
  if((err_code = gauss_make_triangular(A, p, n))) gauss_solve_triangular(A, p, b, n);
  free(p);
  return err_code;
}


/* ── darktable: src/chart/common.c ── */
// using SVD to solve the system with h[8] also being 0 would be better, but this seems to be good enough
int get_homography(const point_t *source, const point_t *target, float *h)
{
  // Use double precision internally when solving for the homography
  // to avoid numerical instabilities.
  const double x1 = source[0].x;
  const double y1 = source[0].y;
  const double x2 = source[1].x;
  const double y2 = source[1].y;
  const double x3 = source[2].x;
  const double y3 = source[2].y;
  const double x4 = source[3].x;
  const double y4 = source[3].y;

  const double x_1 = target[0].x;
  const double y_1 = target[0].y;
  const double x_2 = target[1].x;
  const double y_2 = target[1].y;
  const double x_3 = target[2].x;
  const double y_3 = target[2].y;
  const double x_4 = target[3].x;
  const double y_4 = target[3].y;

  double P[9*9] = { -x1, -y1, -1.0, 0.0, 0.0,  0.0, x1 * x_1, y1 * x_1, x_1,
                    0.0, 0.0,  0.0, -x1, -y1, -1.0, x1 * y_1, y1 * y_1, y_1,
                    -x2, -y2, -1.0, 0.0, 0.0,  0.0, x2 * x_2, y2 * x_2, x_2,
                    0.0, 0.0,  0.0, -x2, -y2, -1.0, x2 * y_2, y2 * y_2, y_2,
                    -x3, -y3, -1.0, 0.0, 0.0,  0.0, x3 * x_3, y3 * x_3, x_3,
                    0.0, 0.0,  0.0, -x3, -y3, -1.0, x3 * y_3, y3 * y_3, y_3,
                    -x4, -y4, -1.0, 0.0, 0.0,  0.0, x4 * x_4, y4 * x_4, x_4,
                    0.0, 0.0,  0.0, -x4, -y4, -1.0, x4 * y_4, y4 * y_4, y_4,
                    0.0, 0.0,  0.0, 0.0, 0.0,  0.0,      0.0,      0.0, 1.0};

  double h_tmp[9];
  for(int i = 0; i < 8; i++) h_tmp[i] = 0.0;
  h_tmp[8] = 1.0;

  int err_code = gauss_solve(P, h_tmp, 9);
  if(err_code) for(int i = 0; i < 9; i++) h[i] = h_tmp[i];
  return err_code;
}

point_t apply_homography(point_t p, const float *h)
{
  const float s =  p.x * h[2 * 3 + 0] + p.y * h[2 * 3 + 1] + h[2 * 3 + 2];
  const float x = (p.x * h[0 * 3 + 0] + p.y * h[0 * 3 + 1] + h[0 * 3 + 2]) / s;
  const float y = (p.x * h[1 * 3 + 0] + p.y * h[1 * 3 + 1] + h[1 * 3 + 2]) / s;

  const point_t result = {.x=x, .y=y};

  return result;
}

float apply_homography_scaling(point_t p, const float *h)
{
  // The local scaling of areas by the homography mapping is given by
  // the absolute value of its Jacobian determinant at point p.
  const float x = p.x * h[0 * 3 + 0] + p.y * h[0 * 3 + 1] + h[0 * 3 + 2];
  const float y = p.x * h[1 * 3 + 0] + p.y * h[1 * 3 + 1] + h[1 * 3 + 2];
  const float s = p.x * h[2 * 3 + 0] + p.y * h[2 * 3 + 1] + h[2 * 3 + 2];

  // Components of the Jacobian matrix, without division by s^2, which is factored
  // out and done for the whole determinant.
  const float J00 = h[0 * 3 + 0] * s - h[2 * 3 + 0] * x;
  const float J01 = h[0 * 3 + 1] * s - h[2 * 3 + 1] * x;
  const float J10 = h[1 * 3 + 0] * s - h[2 * 3 + 0] * y;
  const float J11 = h[1 * 3 + 1] * s - h[2 * 3 + 1] * y;
  const float s2 = s * s;
  return fabsf(J00 * J11 - J01 * J10) / (s2 * s2);
}


/* ── darktable: src/common/math.h (scalar_product, dot_product) ── */
static inline float scalar_product(const dt_aligned_pixel_t v_1,
                                   const dt_aligned_pixel_t v_2)
{
  // specialized 3×1 dot products 2 4×1 RGB-alpha pixels.  v_2 needs
  // to be uniform along loop increments, e.g. independent from
  // current pixel values we force an order of computation similar to
  // SSE4 _mm_dp_ps() hoping the compiler will get the clue
  float acc = 0.f;

  DT_OMP_SIMD(aligned(v_1, v_2:16) reduction(+:acc))
  for(size_t c = 0; c < 3; c++)
    acc += v_1[c] * v_2[c];

  return acc;
}


DT_OMP_DECLARE_SIMD(uniform(M) aligned(M:64) aligned(v_in, v_out:16))
static inline void dot_product(const dt_aligned_pixel_t v_in,
                               const dt_colormatrix_t M,
                               dt_aligned_pixel_t v_out)
{
  // specialized 3×4 dot products of 4×1 RGB-alpha pixels
  DT_OMP_SIMD(aligned(M:64) aligned(v_in, v_out:16))
  for(size_t i = 0; i < 3; ++i)
    v_out[i] = scalar_product(v_in, M[i]);
}

static inline float sqf(const float x)
{
  return x * x;
}

static inline float dt_fast_hypotf(const float x, const float y)
{
  return hypotf(x, y);
}

/* ── darktable: src/common/math.h (deg2radf, rad2degf) ── */
static inline float deg2radf(const float deg)
{
  return deg * M_PI_F / 180.f;
}

static inline float rad2degf(const float radians)
{
  return radians / M_PI_F * 180.f;
}

/* ── darktable: src/common/colorspaces_inline_conversions.h (dt_XYZ_to_Lab) ── */
static const dt_aligned_pixel_t d50 = { 0.9642f, 1.0f, 0.8249f };
static const dt_aligned_pixel_t d50_inv = { 1.0f/0.9642f, 1.0f, 1.0f/0.8249f };

DT_OMP_DECLARE_SIMD(aligned(Lab, XYZ:16) uniform(Lab, XYZ))
static inline void dt_XYZ_to_Lab(const dt_aligned_pixel_t XYZ, dt_aligned_pixel_t Lab)
{
  const float epsilon = 216.0f / 24389.0f;
  const float kappa = 24389.0f / 27.0f;
  dt_aligned_pixel_t f;
  for_each_channel(i)
  {
    const float x = XYZ[i] * d50_inv[i];
    f[i] = x > epsilon ? cbrtf(x) : (kappa * x + 16.0f) / 116.0f;
  }
//  Lab[0] = 116.0f * f[1] - 16.0f;
//  Lab[1] = 500.0f * (f[0] - f[1]);
//  Lab[2] = -200.0f * (f[2] - f[1]);
  static const dt_aligned_pixel_t coeff = { 116.0f, 500.0f, -200.0f, 0.0f };
  static const dt_aligned_pixel_t offset = { 16.0f, 0.0f, 0.0f, 0.0f };
  static const dt_aligned_pixel_t zero = { 0.0f, 0.0f, 0.0f, 0.0f };
  // compiler uses permute instruction if we copy ALL elements
  // unused fourth element will be zeroed by the multiplication
  const dt_aligned_pixel_t tmp1 = { f[1], f[0], f[2], f[3] };
#if defined(__GNUC__) && !defined(__clang__)
  // convince the compiler to use shuffle/permute instructions instead
  // of building the result in RAM
  typedef float v4sf __attribute__((vector_size(16)));
  typedef int v4si __attribute__((vector_size(16)));
  const v4si mask = { 5, 1, 1, 5 }; // zero[0], f[1], f[1], zero[0]
  dt_aligned_pixel_t tmp2;
  *((v4sf*)tmp2) =  __builtin_shuffle(*((v4sf*)f), *((v4sf*)zero), mask);
#else
  const dt_aligned_pixel_t tmp2 = { zero[0], f[1], f[1], zero[0] };
#endif
  for_each_channel(c)
    Lab[c] = (coeff[c] * (tmp1[c] - tmp2[c])) - offset[c];
}


/* ── darktable: src/iop/colorchecker.c (_delta_E_2000) ── */
static inline float _delta_E_2000(const float Lab_ref[3], const float Lab_test[3])
{
  const float DL = Lab_ref[0] - Lab_test[0];
  const float L_avg = (Lab_ref[0] + Lab_test[0]) / 2.f;
  const float C_ref = dt_fast_hypotf(Lab_ref[1], Lab_ref[2]);
  const float C_test = dt_fast_hypotf(Lab_test[1], Lab_test[2]);
  const float C_avg = (C_ref + C_test) / 2.f;
  // guard against perfectly neutral colours (a=b=0) so the C_avg^7 term
  // below does not turn into 0/0 = NaN and poison the whole delta E
  const float C_avg_safe = MAX(C_avg, 1e-6f);
  float C_avg_7 = C_avg * C_avg; // C_avg²
  C_avg_7 *= C_avg_7;            // C_avg⁴
  C_avg_7 *= C_avg_7;            // C_avg⁸
  C_avg_7 /= C_avg_safe;         // C_avg⁷
  // 25⁷ = 6103515625
  const float C_avg_7_ratio_sqrt = sqrtf(C_avg_7 / (C_avg_7 + 6103515625.f));
  const float a_ref_prime = Lab_ref[1] * (1.f + 0.5f * (1.f - C_avg_7_ratio_sqrt));
  const float a_test_prime = Lab_test[1] * (1.f + 0.5f * (1.f - C_avg_7_ratio_sqrt));
  const float C_ref_prime = dt_fast_hypotf(a_ref_prime, Lab_ref[2]);
  const float C_test_prime = dt_fast_hypotf(a_test_prime, Lab_test[2]);
  const float DC_prime = C_ref_prime - C_test_prime;
  const float C_avg_prime = (C_ref_prime + C_test_prime) / 2.f;
  float h_ref_prime = atan2f(Lab_ref[2], a_ref_prime);
  float h_test_prime = atan2f(Lab_test[2], a_test_prime);

  if(C_ref_prime == 0.f) h_ref_prime = 0.f;
  if(C_test_prime == 0.f) h_test_prime = 0.f;
  if(h_ref_prime < 0.f) h_ref_prime = DT_2PI_F - h_ref_prime;
  if(h_test_prime < 0.f) h_test_prime = DT_2PI_F - h_test_prime;
  h_ref_prime = rad2degf(h_ref_prime);
  h_test_prime = rad2degf(h_test_prime);

  float Dh_prime = h_test_prime - h_ref_prime;
  float Dh_prime_abs = fabsf(Dh_prime);
  if(C_test_prime == 0.f || C_ref_prime == 0.f)
    Dh_prime = 0.f;
  else if(Dh_prime_abs <= 180.f)
    ;
  else if(Dh_prime_abs > 180.f && (h_test_prime <= h_ref_prime))
    Dh_prime += 360.f;
  else if(Dh_prime_abs > 180.f && (h_test_prime > h_ref_prime))
    Dh_prime -= 360.f;

  Dh_prime_abs = fabsf(Dh_prime);

  const float DH_prime =
    2.f * sqrtf(C_test_prime * C_ref_prime) * sinf(deg2radf(Dh_prime) / 2.f);

  float H_avg_prime = h_ref_prime + h_test_prime;
  if(C_test_prime == 0.f || C_ref_prime == 0.f)
    ;
  else if(Dh_prime_abs <= 180.f)
    H_avg_prime /= 2.f;
  else if(Dh_prime_abs > 180.f && (H_avg_prime < 360.f))
    H_avg_prime = (H_avg_prime + 360.f) / 2.f;
  else if(Dh_prime_abs > 180.f && (H_avg_prime >= 360.f))
    H_avg_prime = (H_avg_prime - 360.f) / 2.f;

  const float T = 1.f
                  - 0.17f * cosf(deg2radf(H_avg_prime - 30))
                  + 0.24f * cosf(2.f * deg2radf(H_avg_prime))
                  + 0.32f * cosf(3.f * deg2radf(H_avg_prime) + deg2radf(6.f))
                  - 0.20f * cosf(4.f * deg2radf(H_avg_prime) - deg2radf(63.f));

  const float S_L = 1.f + (0.015f * sqf(L_avg - 50.f)) / sqrtf(20.f + sqf(L_avg - 50.f));
  const float S_C = 1.f + 0.045f * C_avg_prime;
  const float S_H = 1.f + 0.015f * C_avg_prime * T;
  const float R_T = -2.f * C_avg_7_ratio_sqrt
                    * sinf(deg2radf(60.f) * expf(-sqf((H_avg_prime - 275.f) / 25.f)));

  return sqrtf(sqf(DL / S_L) + sqf(DC_prime / S_C) + sqf(DH_prime / S_H)
               + R_T * (DC_prime / S_C) * (DH_prime / S_H));
}

/* ── darktable: src/iop/colorchecker.c (_extract_patches) ── */
// Extract the mean color of every chart patch from the module input and store
// it (in CIE Lab) as the "source" color for the spline. The reference chart
// values are used as "target".
static void _extract_patches(const float *const restrict in,
                             const dt_iop_roi_t *const roi_in,
                             dt_iop_module_t *self,
                             dt_iop_colorchecker_gui_data_t *g,
                             const dt_iop_order_iccprofile_info_t *const work_profile)
{
  // the module input is always scene-linear RGB, so the measured patches must
  // always be converted to CIE XYZ (then Lab) with the work profile
  const gboolean convert = work_profile
                           && dt_is_valid_colormatrix(work_profile->matrix_in[0][0]);
  const size_t width = roi_in->width;
  const size_t height = roi_in->height;
  const float radius_x =
    g->checker->radius * hypotf(1.f, g->checker->ratio) * g->safety_margin;
  const float radius_y = radius_x / g->checker->ratio;

  if(!g->measured_lab)
    g->measured_lab = dt_alloc_align_float(3 * MAX_PATCHES);
  if(!g->measured_XYZ)
    g->measured_XYZ = dt_alloc_align_float(3 * MAX_PATCHES);
  if(!g->delta_E_in)
    g->delta_E_in = dt_alloc_align_float(MAX_PATCHES);

  // remember whether this extraction pass could convert with a valid work
  // profile: commit_params() only trusts the cached measured_XYZ when that
  // still holds, so it never reuses a cache computed under a different (or
  // invalid) work profile.
  g->measured_xyz_valid = convert;

  for(size_t k = 0; k < g->checker->patches; k++)
  {
    const point_t center = { g->checker->values[k].x, g->checker->values[k].y };
    const point_t corners[4] = { {center.x - radius_x, center.y - radius_y},
                                 {center.x + radius_x, center.y - radius_y},
                                 {center.x + radius_x, center.y + radius_y},
                                 {center.x - radius_x, center.y + radius_y} };

    point_t new_corners[4];
    size_t x_min = width - 1, x_max = 0, y_min = height - 1, y_max = 0;
    for(size_t c = 0; c < 4; c++)
    {
      new_corners[c] = apply_homography(corners[c], g->homography);
      x_min = MIN(x_min, (size_t)floorf(new_corners[c].x));
      x_max = MAX(x_max, (size_t)ceilf(new_corners[c].x));
      y_min = MIN(y_min, (size_t)floorf(new_corners[c].y));
      y_max = MAX(y_max, (size_t)ceilf(new_corners[c].y));
    }
    x_min = CLAMP(x_min, 0, width - 1);
    x_max = CLAMP(x_max, 0, width - 1);
    y_min = CLAMP(y_min, 0, height - 1);
    y_max = CLAMP(y_max, 0, height - 1);

    dt_aligned_pixel_t mean = { 0.f, 0.f, 0.f, 0.f };
    size_t num = 0;
    for(size_t j = y_min; j < y_max; j++)
      for(size_t i = x_min; i < x_max; i++)
      {
        point_t current_point = { i + 0.5f, j + 0.5f };
        current_point = apply_homography(current_point, g->inverse_homography);
        current_point.x -= center.x;
        current_point.y -= center.y;
        if(current_point.x < radius_x && current_point.x > -radius_x &&
           current_point.y < radius_y && current_point.y > -radius_y)
        {
          for_three_channels(c)
            mean[c] += in[(j * width + i) * 4 + c];
          num++;
        }
      }

    dt_aligned_pixel_t lab = { 0.f, 0.f, 0.f, 0.f };
    dt_aligned_pixel_t XYZ = { 0.f, 0.f, 0.f, 0.f };
    if(num > 0)
    {
      for_three_channels(c) mean[c] /= (float)num;
      if(convert)
      {
        dot_product(mean, work_profile->matrix_in, XYZ);
        dt_XYZ_to_Lab(XYZ, lab);
      }
      else
      {
        // no valid work profile: the measured RGB cannot be converted to Lab,
        // keep it as-is (commit_params() will not reuse the XYZ cache)
        copy_pixel(lab, mean);
      }
    }

    g->measured_lab[3 * k + 0] = lab[0];
    g->measured_lab[3 * k + 1] = lab[1];
    g->measured_lab[3 * k + 2] = lab[2];
    // cached alongside the Lab value so commit_params() can reuse it
    // directly in XYZ mode instead of converting Lab -> XYZ a second time
    g->measured_XYZ[3 * k + 0] = XYZ[0];
    g->measured_XYZ[3 * k + 1] = XYZ[1];
    g->measured_XYZ[3 * k + 2] = XYZ[2];
    g->delta_E_in[k] = _delta_E_2000(g->checker->values[k].Lab, lab);
  }
}

/* ── shim: the accuracy readout, from _update_delta_E_label ──────────────
   The loop and the thresholds are copied from darktable 5.6.1's
   src/iop/colorchecker.c; the GTK label around them is left out. */
static const char *summarise(const float *delta_E_in, const size_t patches, float *avg_out, float *max_out, int *worst_out)
{
  float avg = 0.f, max = 0.f;
  int worst = 0;
  for(size_t k = 0; k < patches; k++)
  {
    avg += delta_E_in[k];
    if(delta_E_in[k] > max)
    {
      max = delta_E_in[k];
      worst = (int)k;
    }
  }
  avg /= (float)patches;

  const char *diag = "bad";
  if(avg <= 1.2f)
    diag = "very good";
  else if(avg <= 2.3f)
    diag = "good";
  else if(avg <= 3.4f)
    diag = "passable";
  *avg_out = avg;
  *max_out = max;
  *worst_out = worst;
  return diag;
}

/* ── driver ─────────────────────────────────────────────────────────── */

static uint32_t rng_state = 2463534242u;
static uint32_t rng(void)
{
  rng_state ^= rng_state << 13;
  rng_state ^= rng_state >> 17;
  rng_state ^= rng_state << 5;
  return rng_state;
}
static float rnd(const float lo, const float hi)
{
  return lo + (hi - lo) * ((rng() >> 8) / 16777216.0f);
}

static void pf(const float v) { printf("%.9g", (double)v); }
static void pd(const double v) { printf("%.17g", v); }
static void pfa(const float *v, const int n)
{
  printf("[");
  for(int i = 0; i < n; i++) { if(i) printf(","); pf(v[i]); }
  printf("]");
}
static void ppt(const point_t p) { printf("["); pf(p.x); printf(","); pf(p.y); printf("]"); }

static const dt_color_checker_t *chart_at(const int i) { return dt_get_color_checker((dt_color_checker_targets)i); }

static void print_charts(void)
{
  printf("\"charts\":[");
  for(int c = 0; c <= COLOR_CHECKER_LAST; c++)
  {
    const dt_color_checker_t *t = chart_at(c);
    if(c) printf(",");
    printf("{\"name\":\"%s\",\"ratio\":", t->name);
    pf(t->ratio);
    printf(",\"radius\":");
    pf(t->radius);
    printf(",\"patches\":%zu,\"size\":[%zu,%zu],\"middle_grey\":%zu,\"white\":%zu,\"black\":%zu,\"values\":[",
           t->patches, t->size[0], t->size[1], t->middle_grey, t->white, t->black);
    for(size_t k = 0; k < t->patches; k++)
    {
      if(k) printf(",");
      printf("{\"name\":\"%s\",\"Lab\":", t->values[k].name);
      pfa(t->values[k].Lab, 3);
      printf(",\"x\":");
      pf(t->values[k].x);
      printf(",\"y\":");
      pf(t->values[k].y);
      printf("}");
    }
    printf("]}");
  }
  printf("]");
}

static const point_t IDEAL[4] = { {0.f, 0.f}, {1.f, 0.f}, {1.f, 1.f}, {0.f, 1.f} };

static void print_homography_case(const point_t *src, const point_t *dst, const int first)
{
  float h[9] = { 0 };
  const int ok = get_homography(src, dst, h);
  if(!first) printf(",");
  printf("{\"source\":[");
  for(int i = 0; i < 4; i++) { if(i) printf(","); ppt(src[i]); }
  printf("],\"target\":[");
  for(int i = 0; i < 4; i++) { if(i) printf(","); ppt(dst[i]); }
  printf("],\"ok\":%d,\"h\":", ok);
  pfa(h, 9);
  printf(",\"points\":[");
  if(ok)
  {
    int n = 0;
    for(int j = 0; j <= 4; j++)
      for(int i = 0; i <= 4; i++)
      {
        const point_t p = { i * 0.25f + 0.013f * j, j * 0.25f - 0.007f * i };
        const point_t q = apply_homography(p, h);
        if(n++) printf(",");
        printf("{\"p\":");
        ppt(p);
        printf(",\"out\":");
        ppt(q);
        printf(",\"scaling\":");
        pf(apply_homography_scaling(p, h));
        printf("}");
      }
  }
  printf("]}");
}

static void print_homographies(void)
{
  const point_t axis[4] = { {10.f, 10.f}, {310.f, 10.f}, {310.f, 210.f}, {10.f, 210.f} };
  const point_t persp[4] = { {41.5f, 22.25f}, {287.75f, 61.125f}, {261.5f, 198.f}, {19.f, 170.375f} };
  const point_t tilted[4] = { {105.f, 7.f}, {403.25f, 91.5f}, {318.f, 355.75f}, {-12.5f, 270.f} };
  const point_t tiny[4] = { {0.0625f, 0.125f}, {0.5f, 0.0625f}, {0.6875f, 0.5625f}, {0.125f, 0.625f} };
  const point_t line[4] = { {0.f, 0.f}, {1.f, 1.f}, {2.f, 2.f}, {3.f, 3.f} };
  const point_t same[4] = { {5.f, 5.f}, {5.f, 5.f}, {5.f, 5.f}, {5.f, 5.f} };

  printf("\"homography\":[");
  print_homography_case(IDEAL, axis, 1);
  print_homography_case(axis, IDEAL, 0);
  print_homography_case(IDEAL, persp, 0);
  print_homography_case(persp, IDEAL, 0);
  print_homography_case(IDEAL, tilted, 0);
  print_homography_case(tilted, IDEAL, 0);
  print_homography_case(IDEAL, tiny, 0);
  print_homography_case(tiny, persp, 0);
  print_homography_case(IDEAL, line, 0);
  print_homography_case(same, IDEAL, 0);
  printf("]");
}

static void print_de_case(const float *a, const float *b, const int first)
{
  if(!first) printf(",");
  printf("{\"ref\":");
  pfa(a, 3);
  printf(",\"test\":");
  pfa(b, 3);
  printf(",\"de\":");
  pf(_delta_E_2000(a, b));
  printf("}");
}

static void print_delta_e(void)
{
  printf("\"deltaE\":[");
  int first = 1;
  const float special[][6] = {
    { 50, 0, 0, 50, 0, 0 },          { 0, 0, 0, 0, 0, 0 },           { 50, 0, 0, 60, 0, 0 },
    { 50, 2.5f, 0, 50, 0, -2.5f },   { 50, 0, 0, 50, 0, 3 },         { 50, -3, -3, 50, 3, 3 },
    { 50, -40, -40, 55, -35, -45 },  { 50, 20, -1, 50, 20, 1 },      { 60, 30, 0.001f, 60, 30, -0.001f },
    { 100, 0, 0, 0, 0, 0 },          { 70, 80, 60, 70, -80, -60 },   { 20, 0, 0, 20, 1e-5f, 0 },
    { 50, 10, 10, 50, 10, -10 },     { 50, -10, 10, 50, -10, -10 },  { 80, 0.3f, -0.2f, 80.5f, 0.1f, 0.2f },
  };
  for(size_t i = 0; i < sizeof(special) / sizeof(special[0]); i++)
  {
    print_de_case(special[i], special[i] + 3, first);
    first = 0;
  }
  /* every chart's reference colours against a nudged copy of themselves */
  for(int c = 0; c < COLOR_CHECKER_LAST; c++)
  {
    const dt_color_checker_t *t = chart_at(c);
    for(size_t k = 0; k < t->patches; k++)
    {
      const float test[3] = { t->values[k].Lab[0] + rnd(-6.f, 6.f), t->values[k].Lab[1] + rnd(-8.f, 8.f),
                              t->values[k].Lab[2] + rnd(-8.f, 8.f) };
      print_de_case(t->values[k].Lab, test, 0);
    }
  }
  /* and unrelated colours across the whole gamut */
  for(int i = 0; i < 400; i++)
  {
    const float a[3] = { rnd(0.f, 100.f), rnd(-90.f, 90.f), rnd(-90.f, 90.f) };
    const float b[3] = { rnd(0.f, 100.f), rnd(-90.f, 90.f), rnd(-90.f, 90.f) };
    print_de_case(a, b, 0);
  }
  printf("]");
}

static uint32_t hash3(const uint32_t x, const uint32_t y, const uint32_t c)
{
  uint32_t h = x * 73856093u ^ y * 19349663u ^ c * 83492791u;
  h ^= h >> 13;
  h *= 0x5bd1e995u;
  h ^= h >> 15;
  return h;
}

/* A chart photographed through the box: every pixel is taken back through the
   inverse homography, and gets colour k where it lands in patch k (at its full
   size), a dim ramp elsewhere, plus a little noise. All values are dyadic, so
   the frame is exact and the TypeScript test rebuilds the same one. */
static float *make_frame(const dt_color_checker_t *chart, const int width, const int height, const float *inv)
{
  float *frame = calloc((size_t)width * height * 4, sizeof(float));
  const float rx = chart->radius * hypotf(1.f, chart->ratio);
  const float ry = rx / chart->ratio;
  for(int j = 0; j < height; j++)
    for(int i = 0; i < width; i++)
    {
      const point_t p = apply_homography((point_t){ i + 0.5f, j + 0.5f }, inv);
      int hit = -1;
      for(size_t k = 0; k < chart->patches && hit < 0; k++)
        if(fabsf(p.x - chart->values[k].x) < rx && fabsf(p.y - chart->values[k].y) < ry) hit = (int)k;
      for(int c = 0; c < 3; c++)
      {
        const float base = hit >= 0 ? (float)((hit * 53 + c * 97) % 251 + 2) / 256.f : (float)(c + 1) / 32.f;
        frame[((size_t)j * width + i) * 4 + c] = base + (float)(hash3(i, j, c) & 15) / 4096.f;
      }
      frame[((size_t)j * width + i) * 4 + 3] = 1.f;
    }
  return frame;
}

/* upstream keeps only the XYZ and Lab of a patch. The mean RGB and the pixel
   count are the same loop as in _extract_patches above, repeated here so the
   driver can print them; main checks the mean against the XYZ upstream kept. */
static void patch_stats(const float *in, const int width, const int height, const dt_iop_colorchecker_gui_data_t *g,
                        const size_t k, float *mean, size_t *count)
{
  const float radius_x = g->checker->radius * hypotf(1.f, g->checker->ratio) * g->safety_margin;
  const float radius_y = radius_x / g->checker->ratio;
  const point_t center = { g->checker->values[k].x, g->checker->values[k].y };
  const point_t corners[4] = { {center.x - radius_x, center.y - radius_y},
                               {center.x + radius_x, center.y - radius_y},
                               {center.x + radius_x, center.y + radius_y},
                               {center.x - radius_x, center.y + radius_y} };
  point_t new_corners[4];
  size_t x_min = width - 1, x_max = 0, y_min = height - 1, y_max = 0;
  for(size_t c = 0; c < 4; c++)
  {
    new_corners[c] = apply_homography(corners[c], g->homography);
    x_min = MIN(x_min, (size_t)floorf(new_corners[c].x));
    x_max = MAX(x_max, (size_t)ceilf(new_corners[c].x));
    y_min = MIN(y_min, (size_t)floorf(new_corners[c].y));
    y_max = MAX(y_max, (size_t)ceilf(new_corners[c].y));
  }
  x_min = CLAMP(x_min, 0, width - 1);
  x_max = CLAMP(x_max, 0, width - 1);
  y_min = CLAMP(y_min, 0, height - 1);
  y_max = CLAMP(y_max, 0, height - 1);
  mean[0] = mean[1] = mean[2] = 0.f;
  size_t num = 0;
  for(size_t j = y_min; j < y_max; j++)
    for(size_t i = x_min; i < x_max; i++)
    {
      point_t current_point = { i + 0.5f, j + 0.5f };
      current_point = apply_homography(current_point, g->inverse_homography);
      current_point.x -= center.x;
      current_point.y -= center.y;
      if(current_point.x < radius_x && current_point.x > -radius_x &&
         current_point.y < radius_y && current_point.y > -radius_y)
      {
        for_three_channels(c)
          mean[c] += in[(j * width + i) * 4 + c];
        num++;
      }
    }
  if(num > 0)
    for_three_channels(c) mean[c] /= (float)num;
  *count = num;
}

static void print_measure_case(const int chart_index, const int width, const int height, const point_t *box,
                               const float safety, const int first)
{
  const dt_color_checker_t *chart = chart_at(chart_index);
  dt_iop_colorchecker_gui_data_t g = { 0 };
  g.checker = chart;
  g.safety_margin = safety;
  const int ok1 = get_homography(IDEAL, box, g.homography);
  const int ok2 = get_homography(box, IDEAL, g.inverse_homography);

  if(!first) printf(",");
  printf("{\"chart\":%d,\"width\":%d,\"height\":%d,\"safety\":", chart_index, width, height);
  pf(safety);
  printf(",\"box\":[");
  for(int i = 0; i < 4; i++) { if(i) printf(","); ppt(box[i]); }
  printf("],\"ok\":%d", ok1 && ok2);
  if(!(ok1 && ok2)) { printf("}"); return; }

  float *frame = make_frame(chart, width, height, g.inverse_homography);
  dt_iop_roi_t roi = { width, height };
  dt_iop_module_t self = { 0 };
  /* the work profile matrix: linear Rec.709 to XYZ D50, as the extension holds it */
  dt_iop_order_iccprofile_info_t profile = { {
    { 0.4360747f, 0.3850649f, 0.1430804f, 0.f },
    { 0.2225045f, 0.7168786f, 0.0606169f, 0.f },
    { 0.0139322f, 0.0971045f, 0.7141733f, 0.f },
    { 0.f, 0.f, 0.f, 0.f } } };
  _extract_patches(frame, &roi, &self, &g, &profile);

  printf(",\"h\":");
  pfa(g.homography, 9);
  printf(",\"inv\":");
  pfa(g.inverse_homography, 9);
  printf(",\"patches\":[");
  for(size_t k = 0; k < chart->patches; k++)
  {
    if(k) printf(",");
    float mean[4] = { 0 };
    size_t num = 0;
    patch_stats(frame, width, height, &g, k, mean, &num);
    if(num > 0)
    {
      dt_aligned_pixel_t xyz;
      dot_product(mean, profile.matrix_in, xyz);
      if(memcmp(xyz, g.measured_XYZ + 3 * k, 3 * sizeof(float)) != 0)
      {
        fprintf(stderr, "patch_stats disagrees with _extract_patches at patch %zu\n", k);
        exit(3);
      }
    }
    printf("{\"rgb\":");
    pfa(mean, 3);
    printf(",\"count\":%zu,\"xyz\":", num);
    pfa(g.measured_XYZ + 3 * k, 3);
    printf(",\"lab\":");
    pfa(g.measured_lab + 3 * k, 3);
    printf(",\"de\":");
    pf(g.delta_E_in[k]);
    printf("}");
  }
  float avg, max;
  int worst;
  const char *diag = summarise(g.delta_E_in, chart->patches, &avg, &max, &worst);
  printf("],\"summary\":{\"avg\":");
  pf(avg);
  printf(",\"max\":");
  pf(max);
  printf(",\"worst\":%d,\"rating\":\"%s\"}", worst, diag);

  /* the overlay geometry, as the expose function in colorchecker.c computes it */
  const float radius_x = chart->radius * hypotf(1.f, chart->ratio) * safety;
  const float radius_y = radius_x / chart->ratio;
  printf(",\"outlines\":[");
  for(size_t k = 0; k < chart->patches; k++)
  {
    const point_t center = { chart->values[k].x, chart->values[k].y };
    const point_t corners[4] = { {center.x - radius_x, center.y - radius_y},
                                 {center.x + radius_x, center.y - radius_y},
                                 {center.x + radius_x, center.y + radius_y},
                                 {center.x - radius_x, center.y + radius_y} };
    const point_t new_center = apply_homography(center, g.homography);
    const float scaling = sqrtf(apply_homography_scaling(center, g.homography));
    if(k) printf(",");
    printf("{\"corners\":[");
    for(int c = 0; c < 4; c++)
    {
      if(c) printf(",");
      ppt(apply_homography(corners[c], g.homography));
    }
    printf("],\"centre\":");
    ppt(new_center);
    printf(",\"dot\":");
    pd(0.25 * (radius_x + radius_y) * scaling);
    printf("}");
  }
  printf("]}");
  free(frame);
  free(g.measured_lab);
  free(g.measured_XYZ);
  free(g.delta_E_in);
}

static void print_measures(void)
{
  const point_t axis[4] = { {10.f, 10.f}, {230.f, 10.f}, {230.f, 150.f}, {10.f, 150.f} };
  const point_t persp[4] = { {21.5f, 12.25f}, {221.75f, 31.125f}, {207.5f, 148.f}, {14.f, 128.375f} };
  const point_t tilted[4] = { {60.f, 6.5f}, {231.25f, 61.5f}, {150.f, 158.75f}, {8.5f, 90.f} };
  const point_t spill[4] = { {-14.5f, 9.f}, {200.f, 4.f}, {246.f, 140.f}, {-6.f, 152.f} };
  const point_t high[4] = { {10.f, 10.f}, {500.f, 10.f}, {500.f, 400.f}, {10.f, 400.f} };
  const point_t flat[4] = { {0.f, 0.f}, {1.f, 1.f}, {2.f, 2.f}, {3.f, 3.f} };

  printf("\"measure\":[");
  print_measure_case(1, 240, 160, axis, 0.5f, 1);
  print_measure_case(1, 240, 160, axis, 0.8f, 0);
  print_measure_case(1, 240, 160, axis, 1.f, 0);
  print_measure_case(0, 240, 160, persp, 0.8f, 0);
  print_measure_case(4, 240, 160, persp, 0.75f, 0);
  print_measure_case(6, 240, 160, tilted, 0.8f, 0);
  print_measure_case(2, 240, 160, tilted, 1.25f, 0);
  print_measure_case(5, 240, 160, axis, 0.9f, 0);
  print_measure_case(3, 200, 140, axis, 0.8f, 0);
  print_measure_case(1, 240, 160, spill, 0.8f, 0);
  print_measure_case(1, 240, 160, high, 0.8f, 0);
  print_measure_case(1, 240, 160, flat, 0.8f, 0);
  printf("]");
}

static void print_summaries(void)
{
  const float sets[][4] = {
    { 0.f, 0.f, 0.f, 0.f },       { 1.2f, 1.2f, 1.2f, 1.2f },   { 1.2000001f, 1.2f, 1.2f, 1.2f },
    { 2.3f, 2.3f, 2.3f, 2.3f },   { 2.3000002f, 2.3f, 2.3f, 2.3f },
    { 3.4f, 3.4f, 3.4f, 3.4f },   { 3.4000003f, 3.4f, 3.4f, 3.4f },
    { 0.5f, 7.25f, 0.25f, 7.25f }, { 9.f, 1.f, 2.f, 3.f },      { 0.1f, 0.2f, 0.3f, 0.7f },
  };
  printf("\"summary\":[");
  for(size_t s = 0; s < sizeof(sets) / sizeof(sets[0]); s++)
  {
    float avg, max;
    int worst;
    const char *diag = summarise(sets[s], 4, &avg, &max, &worst);
    if(s) printf(",");
    printf("{\"deltas\":");
    pfa(sets[s], 4);
    printf(",\"avg\":");
    pf(avg);
    printf(",\"max\":");
    pf(max);
    printf(",\"worst\":%d,\"rating\":\"%s\"}", worst, diag);
  }
  printf("]");
}

int main(void)
{
  printf("{");
  print_charts();
  printf(",");
  print_homographies();
  printf(",");
  print_delta_e();
  printf(",");
  print_measures();
  printf(",");
  print_summaries();
  printf("}\n");
  return 0;
}
