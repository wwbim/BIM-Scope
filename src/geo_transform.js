/**
 * Double-Precision Geodetic & Coordinate Transform Engine (WGS84 / ECEF / ENU / SVY21 / SGeoid09)
 * Uses Float64Array / JS number (IEEE-754 float64) throughout matrix chains so ~6,378 km
 * ECEF planetary coordinates rebase cleanly into local meters with zero WebGL Float32 jitter.
 */
(function (global) {
  'use strict';

  // WGS84 Ellipsoid Constants
  const WGS84_A = 6378137.0;
  const WGS84_F = 1.0 / 298.257223563;
  const WGS84_B = WGS84_A * (1.0 - WGS84_F);
  const WGS84_E2 = 2.0 * WGS84_F - WGS84_F * WGS84_F;
  const WGS84_EP2 = WGS84_E2 / (1.0 - WGS84_E2);

  // SVY21 (EPSG:3414) Official SLA Transverse Mercator Constants
  const SVY21_LAT0_DEG = 1.0 + 22.0 / 60.0;        // 1° 22' 00" N
  const SVY21_LON0_DEG = 103.0 + 50.0 / 60.0;      // 103° 50' 00" E
  const SVY21_LAT0_RAD = (SVY21_LAT0_DEG * Math.PI) / 180.0;
  const SVY21_LON0_RAD = (SVY21_LON0_DEG * Math.PI) / 180.0;
  const SVY21_FALSE_N = 38744.572;
  const SVY21_FALSE_E = 28001.642;
  const SVY21_K = 1.0;

  // SGeoid09 Official SLA Analytical Normalization Constants
  const SGEOID09_E_ORIGIN = 4813.123;
  const SGEOID09_E_SCALE = 43462.405;
  const SGEOID09_N_ORIGIN = 25542.573;
  const SGEOID09_N_SCALE = 24037.684;

  const DEG2RAD = Math.PI / 180.0;
  const RAD2DEG = 180.0 / Math.PI;

  // --- Float64 Column-Major 4x4 Matrix Utilities ---
  function mat4Identity() {
    const out = new Float64Array(16);
    out[0] = 1.0;
    out[5] = 1.0;
    out[10] = 1.0;
    out[15] = 1.0;
    return out;
  }

  function mat4Clone(m) {
    return new Float64Array(m);
  }

  function mat4FromArray(arr) {
    if (!arr || arr.length < 16) return mat4Identity();
    const out = new Float64Array(16);
    for (let i = 0; i < 16; i++) out[i] = Number(arr[i]) || 0.0;
    return out;
  }

  function mat4Multiply(a, b) {
    const out = new Float64Array(16);
    const a00 = a[0], a10 = a[1], a20 = a[2], a30 = a[3];
    const a01 = a[4], a11 = a[5], a21 = a[6], a31 = a[7];
    const a02 = a[8], a12 = a[9], a22 = a[10], a32 = a[11];
    const a03 = a[12], a13 = a[13], a23 = a[14], a33 = a[15];

    for (let col = 0; col < 4; col++) {
      const idx = col * 4;
      const b0 = b[idx], b1 = b[idx + 1], b2 = b[idx + 2], b3 = b[idx + 3];
      out[idx]     = a00 * b0 + a01 * b1 + a02 * b2 + a03 * b3;
      out[idx + 1] = a10 * b0 + a11 * b1 + a12 * b2 + a13 * b3;
      out[idx + 2] = a20 * b0 + a21 * b1 + a22 * b2 + a23 * b3;
      out[idx + 3] = a30 * b0 + a31 * b1 + a32 * b2 + a33 * b3;
    }
    return out;
  }

  function mat4Translation(x, y, z) {
    const out = mat4Identity();
    out[12] = x;
    out[13] = y;
    out[14] = z;
    return out;
  }

  function mat4RotationX(rad) {
    const out = mat4Identity();
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    out[5] = c;
    out[6] = s;
    out[9] = -s;
    out[10] = c;
    return out;
  }

  function mat4RotationY(rad) {
    const out = mat4Identity();
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    out[0] = c;
    out[2] = -s;
    out[8] = s;
    out[10] = c;
    return out;
  }

  function mat4RotationZ(rad) {
    const out = mat4Identity();
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    out[0] = c;
    out[1] = s;
    out[4] = -s;
    out[5] = c;
    return out;
  }

  function mat4TransformPoint(m, x, y, z) {
    return [
      m[0] * x + m[4] * y + m[8] * z + m[12],
      m[1] * x + m[5] * y + m[9] * z + m[13],
      m[2] * x + m[6] * y + m[10] * z + m[14]
    ];
  }

  function mat4ToThree(m64, targetMatrix4) {
    const mat = targetMatrix4 || new THREE.Matrix4();
    mat.fromArray(m64);
    return mat;
  }

  // --- WGS84 <-> ECEF ---
  function geodeticToEcef(latDeg, lonDeg, heightM = 0) {
    const lat = latDeg * DEG2RAD;
    const lon = lonDeg * DEG2RAD;
    const sinLat = Math.sin(lat);
    const cosLat = Math.cos(lat);
    const sinLon = Math.sin(lon);
    const cosLon = Math.cos(lon);
    const N = WGS84_A / Math.sqrt(1.0 - WGS84_E2 * sinLat * sinLat);
    return [
      (N + heightM) * cosLat * cosLon,
      (N + heightM) * cosLat * sinLon,
      (N * (1.0 - WGS84_E2) + heightM) * sinLat
    ];
  }

  function ecefToGeodetic(x, y, z) {
    const p = Math.hypot(x, y);
    if (p < 1e-10) {
      const latSign = z >= 0 ? 90.0 : -90.0;
      return { latDeg: latSign, lonDeg: 0.0, heightM: Math.abs(z) - WGS84_B };
    }
    const lon = Math.atan2(y, x);
    let lat = Math.atan2(z, p * (1.0 - WGS84_E2));
    let N = WGS84_A;
    for (let i = 0; i < 10; i++) {
      const sinLat = Math.sin(lat);
      N = WGS84_A / Math.sqrt(1.0 - WGS84_E2 * sinLat * sinLat);
      const nextLat = Math.atan2(z + WGS84_E2 * N * sinLat, p);
      if (Math.abs(nextLat - lat) < 1e-13) {
        lat = nextLat;
        break;
      }
      lat = nextLat;
    }
    const sinLat = Math.sin(lat);
    const cosLat = Math.cos(lat);
    N = WGS84_A / Math.sqrt(1.0 - WGS84_E2 * sinLat * sinLat);
    const h = Math.abs(cosLat) > 1e-6 ? (p / cosLat - N) : (Math.abs(z) / Math.abs(sinLat) - N * (1.0 - WGS84_E2));
    return {
      latDeg: lat * RAD2DEG,
      lonDeg: lon * RAD2DEG,
      heightM: h
    };
  }

  /**
   * Builds a Float64 4x4 matrix converting ECEF coordinates into a local right-handed
   * Three.js Y-up basis (X = East, Y = Up, Z = -North) centered at (latDeg, lonDeg, heightM).
   * If convergenceRad !== 0, rotates around local Y (Up) by +convergenceRad so axes align
   * with Transverse Mercator Grid East / Grid North.
   */
  function buildEcefToThreeYupMatrix(latDeg, lonDeg, heightM = 0, convergenceRad = 0) {
    const [ox, oy, oz] = geodeticToEcef(latDeg, lonDeg, heightM);
    const lat = latDeg * DEG2RAD;
    const lon = lonDeg * DEG2RAD;
    const sinLat = Math.sin(lat);
    const cosLat = Math.cos(lat);
    const sinLon = Math.sin(lon);
    const cosLon = Math.cos(lon);

    // Local unit basis vectors expressed in ECEF:
    // East  = (-sinLon, cosLon, 0)
    // Up    = (cosLat*cosLon, cosLat*sinLon, sinLat)
    // -North = (sinLat*cosLon, sinLat*sinLon, -cosLat)
    // Rotation R_ecef_to_yup has these as rows.
    const r = mat4Identity();
    // Row 0 (East)
    r[0] = -sinLon;
    r[4] = cosLon;
    r[8] = 0.0;
    // Row 1 (Up)
    r[1] = cosLat * cosLon;
    r[5] = cosLat * sinLon;
    r[9] = sinLat;
    // Row 2 (-North)
    r[2] = sinLat * cosLon;
    r[6] = sinLat * sinLon;
    r[10] = -cosLat;

    // Combine with translation by -origin: R * T(-ox, -oy, -oz)
    const trans = mat4Translation(-ox, -oy, -oz);
    let ecefToYup = mat4Multiply(r, trans);
    if (convergenceRad !== 0) {
      ecefToYup = mat4Multiply(mat4RotationY(convergenceRad), ecefToYup);
    }
    return ecefToYup;
  }

  // --- SVY21 (EPSG:3414) Forward & Inverse ---
  function computeMeridianDistance(latRad) {
    const e2 = WGS84_E2;
    const e4 = e2 * e2;
    const e6 = e4 * e2;
    const A0 = 1.0 - e2 / 4.0 - (3.0 * e4) / 64.0 - (5.0 * e6) / 256.0;
    const A2 = (3.0 / 8.0) * (e2 + e4 / 4.0 + (15.0 * e6) / 128.0);
    const A4 = (15.0 / 256.0) * (e4 + (3.0 * e6) / 4.0);
    const A6 = (35.0 * e6) / 3072.0;
    return WGS84_A * (
      A0 * latRad -
      A2 * Math.sin(2.0 * latRad) +
      A4 * Math.sin(4.0 * latRad) -
      A6 * Math.sin(6.0 * latRad)
    );
  }

  const SVY21_M0 = computeMeridianDistance(SVY21_LAT0_RAD);

  function wgs84ToSvy21(latDeg, lonDeg) {
    const lat = latDeg * DEG2RAD;
    const lon = lonDeg * DEG2RAD;
    const sinLat = Math.sin(lat);
    const cosLat = Math.cos(lat);
    const tanLat = Math.tan(lat);
    const t2 = tanLat * tanLat;
    const t4 = t2 * t2;
    const t6 = t4 * t2;

    const nu = WGS84_A / Math.sqrt(1.0 - WGS84_E2 * sinLat * sinLat);
    const rho = (WGS84_A * (1.0 - WGS84_E2)) / Math.pow(1.0 - WGS84_E2 * sinLat * sinLat, 1.5);
    const psi = nu / rho;
    const psi2 = psi * psi;
    const psi3 = psi2 * psi;
    const psi4 = psi3 * psi;

    const w = lon - SVY21_LON0_RAD;
    const w2 = w * w;
    const w3 = w2 * w;
    const w4 = w2 * w2;
    const w5 = w4 * w;
    const w6 = w4 * w2;
    const w7 = w6 * w;

    const cos2 = cosLat * cosLat;
    const cos3 = cos2 * cosLat;
    const cos4 = cos2 * cos2;
    const cos5 = cos4 * cosLat;
    const cos7 = cos5 * cos2;

    const M = computeMeridianDistance(lat);

    const nTerm1 = (w2 / 2.0) * nu * sinLat * cosLat;
    const nTerm2 = (w4 / 24.0) * nu * sinLat * cos3 * (4.0 * psi2 + psi - t2);
    const nTerm3 = (w6 / 720.0) * nu * sinLat * cos5 * (
      8.0 * psi4 * (11.0 - 24.0 * t2) -
      28.0 * psi3 * (1.0 - 6.0 * t2) +
      psi2 * (1.0 - 32.0 * t2) -
      psi * 2.0 * t2 +
      t4
    );
    const nTerm4 = (w4 * w4 / 40320.0) * nu * sinLat * cos5 * cos2 * (1385.0 - 3111.0 * t2 + 543.0 * t4 - t6);
    const northing = SVY21_FALSE_N + SVY21_K * ((M - SVY21_M0) + nTerm1 + nTerm2 + nTerm3 + nTerm4);

    const eTerm1 = w * nu * cosLat;
    const eTerm2 = (w3 / 6.0) * nu * cos3 * (psi - t2);
    const eTerm3 = (w5 / 120.0) * nu * cos5 * (4.0 * psi3 * (1.0 - 6.0 * t2) + psi2 * (1.0 + 8.0 * t2) - psi * 2.0 * t2 + t4);
    const eTerm4 = (w7 / 5040.0) * nu * cos7 * (61.0 - 479.0 * t2 + 179.0 * t4 - t6);
    const easting = SVY21_FALSE_E + SVY21_K * (eTerm1 + eTerm2 + eTerm3 + eTerm4);

    const convTerm1 = w * sinLat;
    const convTerm2 = (w3 / 3.0) * sinLat * cos2 * (2.0 * psi2 - psi);
    const convTerm3 = (w5 / 15.0) * sinLat * cos4 * (
      psi4 * (11.0 - 24.0 * t2) +
      psi3 * (11.0 - 36.0 * t2) +
      2.0 * psi2 * (1.0 - 7.0 * t2) +
      psi * t2
    );
    const convergenceRad = convTerm1 + convTerm2 + convTerm3;

    return { easting, northing, convergenceRad };
  }

  function svy21ToWgs84(easting, northing) {
    const nPrime = (northing - SVY21_FALSE_N) / SVY21_K;
    const mPrime = SVY21_M0 + nPrime;

    const e1 = (1.0 - Math.sqrt(1.0 - WGS84_E2)) / (1.0 + Math.sqrt(1.0 - WGS84_E2));
    const e1_2 = e1 * e1;
    const e1_3 = e1_2 * e1;
    const e1_4 = e1_2 * e1_2;

    const G = WGS84_A * (1.0 - WGS84_E2) * (1.0 + 0.75 * WGS84_E2 + (45.0 / 64.0) * WGS84_E2 * WGS84_E2 + (175.0 / 256.0) * Math.pow(WGS84_E2, 3));
    // Standard Rectifying latitude sigma:
    const e2 = WGS84_E2;
    const e4 = e2 * e2;
    const e6 = e4 * e2;
    const sigma = mPrime / (WGS84_A * (1.0 - e2 / 4.0 - (3.0 * e4) / 64.0 - (5.0 * e6) / 256.0));
    const latPrime =
      sigma +
      ((3.0 * e1) / 2.0 - (27.0 * e1_3) / 32.0) * Math.sin(2.0 * sigma) +
      ((21.0 * e1_2) / 16.0 - (55.0 * e1_4) / 32.0) * Math.sin(4.0 * sigma) +
      ((151.0 * e1_3) / 96.0) * Math.sin(6.0 * sigma) +
      ((1097.0 * e1_4) / 512.0) * Math.sin(8.0 * sigma);

    const sinLp = Math.sin(latPrime);
    const cosLp = Math.cos(latPrime);
    const tanLp = Math.tan(latPrime);
    const t2 = tanLp * tanLp;
    const t4 = t2 * t2;
    const t6 = t4 * t2;

    const nuPrime = WGS84_A / Math.sqrt(1.0 - e2 * sinLp * sinLp);
    const rhoPrime = (WGS84_A * (1.0 - e2)) / Math.pow(1.0 - e2 * sinLp * sinLp, 1.5);
    const psiPrime = nuPrime / rhoPrime;
    const psi2 = psiPrime * psiPrime;
    const psi3 = psi2 * psiPrime;
    const psi4 = psi3 * psiPrime;

    const ePrime = easting - SVY21_FALSE_E;
    const x = ePrime / (SVY21_K * nuPrime);
    const x2 = x * x;
    const x3 = x2 * x;
    const x5 = x3 * x2;
    const x7 = x5 * x2;

    const latTerm1 = (tanLp / (SVY21_K * rhoPrime)) * ((ePrime * x) / 2.0);
    const latTerm2 = (tanLp / (SVY21_K * rhoPrime)) * ((ePrime * x3) / 24.0) * (-4.0 * psi2 + 9.0 * psiPrime * (1.0 - t2) + 12.0 * t2);
    const latTerm3 = (tanLp / (SVY21_K * rhoPrime)) * ((ePrime * x5) / 720.0) * (
      8.0 * psi4 * (11.0 - 24.0 * t2) -
      12.0 * psi3 * (21.0 - 71.0 * t2) +
      15.0 * psi2 * (15.0 - 98.0 * t2 + 15.0 * t4) +
      180.0 * psiPrime * (5.0 * t2 - 3.0 * t4) +
      360.0 * t4
    );
    const latTerm4 = (tanLp / (SVY21_K * rhoPrime)) * ((ePrime * x7) / 40320.0) * (1385.0 + 3633.0 * t2 + 4095.0 * t4 + 1575.0 * t6);
    const latRad = latPrime - latTerm1 + latTerm2 - latTerm3 + latTerm4;

    const secLp = 1.0 / cosLp;
    const lonTerm1 = x * secLp;
    const lonTerm2 = (x3 * secLp / 6.0) * (psiPrime + 2.0 * t2);
    const lonTerm3 = (x5 * secLp / 120.0) * (-4.0 * psi3 * (1.0 - 6.0 * t2) + psi2 * (9.0 - 68.0 * t2) + 72.0 * psiPrime * t2 + 24.0 * t4);
    const lonTerm4 = (x7 * secLp / 5040.0) * (61.0 + 662.0 * t2 + 1320.0 * t4 + 720.0 * t6);
    const lonRad = SVY21_LON0_RAD + lonTerm1 - lonTerm2 + lonTerm3 - lonTerm4;

    return {
      latDeg: latRad * RAD2DEG,
      lonDeg: lonRad * RAD2DEG,
      _gUnused: G
    };
  }

  function isPointInSvy21Range(easting, northing) {
    return (
      Number.isFinite(easting) &&
      Number.isFinite(northing) &&
      easting >= 1000.0 &&
      easting <= 65000.0 &&
      northing >= 15000.0 &&
      northing <= 60000.0
    );
  }

  /**
   * Official SLA SGeoid09 Analytical Formula (H_SHD = h_WGS84 - GM).
   * Enforces a strict Singapore SVY21 geographic guard because the E^6*N polynomial term
   * diverges sharply outside Singapore.
   */
  function computeSGeoid09(easting, northing) {
    const eNorm = (easting - SGEOID09_E_ORIGIN) / SGEOID09_E_SCALE;
    const nNorm = (northing - SGEOID09_N_ORIGIN) / SGEOID09_N_SCALE;
    const inSingapore = (
      Number.isFinite(eNorm) &&
      Number.isFinite(nNorm) &&
      eNorm >= -0.08 &&
      eNorm <= 1.08 &&
      nNorm >= -0.08 &&
      nNorm <= 1.08
    );

    if (!inSingapore) {
      return {
        inSingapore: false,
        easting,
        northing,
        eNorm,
        nNorm,
        gm: null
      };
    }

    const gm =
      8.94184 +
      2.08529 * eNorm -
      0.16502 * nNorm -
      0.661429 * eNorm * eNorm -
      0.139884 * nNorm * nNorm +
      0.232462 * Math.pow(eNorm, 6) * nNorm;

    return {
      inSingapore: true,
      easting,
      northing,
      eNorm,
      nNorm,
      gm
    };
  }

  function computeSGeoid09FromLatLon(latDeg, lonDeg) {
    if (
      !Number.isFinite(latDeg) ||
      !Number.isFinite(lonDeg) ||
      latDeg < 0.8 ||
      latDeg > 1.8 ||
      lonDeg < 103.3 ||
      lonDeg > 104.4
    ) {
      return {
        inSingapore: false,
        easting: null,
        northing: null,
        eNorm: null,
        nNorm: null,
        gm: null,
        convergenceRad: 0.0
      };
    }
    const svy = wgs84ToSvy21(latDeg, lonDeg);
    const res = computeSGeoid09(svy.easting, svy.northing);
    res.convergenceRad = svy.convergenceRad;
    return res;
  }

  global.BIMGeoTransform = {
    WGS84_A,
    WGS84_F,
    WGS84_B,
    WGS84_E2,
    WGS84_EP2,
    SVY21_LAT0_DEG,
    SVY21_LON0_DEG,
    SVY21_FALSE_N,
    SVY21_FALSE_E,
    mat4Identity,
    mat4Clone,
    mat4FromArray,
    mat4Multiply,
    mat4Translation,
    mat4RotationX,
    mat4RotationY,
    mat4RotationZ,
    mat4TransformPoint,
    mat4ToThree,
    geodeticToEcef,
    ecefToGeodetic,
    buildEcefToThreeYupMatrix,
    wgs84ToSvy21,
    svy21ToWgs84,
    isPointInSvy21Range,
    computeSGeoid09,
    computeSGeoid09FromLatLon
  };
})(typeof window !== 'undefined' ? window : globalThis);
