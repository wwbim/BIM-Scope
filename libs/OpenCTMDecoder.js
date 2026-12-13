/**
 * Offline OpenCTM v5 (RAW / MG1 / MG2) + Pure-JS LZMA1 Decoder for Bentley 3MX (.3mxb)
 * Zero external dependencies; runs cleanly on main thread or inside CSP-safe Blob Web Workers.
 */
(function (global) {
  'use strict';

  function createDecoderCoreCode() {
    // --- Minimal Pure-JS LZMA1 Range Decoder (Single-call exact uncompressedSize) ---
    function decompressLZMA(props, src, srcOffset, srcLen, outLen) {
      if (outLen === 0) return new Uint8Array(0);
      const prop0 = props[0];
      if (prop0 >= 225) throw new Error('Invalid LZMA properties byte');
      const lc = prop0 % 9;
      const rem = (prop0 / 9) | 0;
      const lp = rem % 5;
      const pb = (rem / 5) | 0;

      // Range Decoder State
      let srcPos = srcOffset;
      const srcEnd = srcOffset + srcLen;
      let range = 0xFFFFFFFF; // unsigned treated via >>> 0
      let code = 0;

      // Skip first byte (always 0x00 in LZMA stream) and load 4 bytes into code
      srcPos++;
      for (let i = 0; i < 4; i++) {
        code = ((code << 8) | (srcPos < srcEnd ? src[srcPos++] : 0)) >>> 0;
      }

      const normalize = () => {
        if ((range >>> 0) < 0x01000000) {
          range = (range << 8) >>> 0;
          code = ((code << 8) | (srcPos < srcEnd ? src[srcPos++] : 0)) >>> 0;
        }
      };

      const decodeBit = (probs, idx) => {
        const prob = probs[idx];
        const bound = ((range >>> 11) * prob) >>> 0;
        if ((code >>> 0) < bound) {
          range = bound;
          probs[idx] = (prob + ((2048 - prob) >>> 5)) & 0xFFFF;
          if ((range >>> 0) < 0x01000000) {
            range = (range << 8) >>> 0;
            code = ((code << 8) | (srcPos < srcEnd ? src[srcPos++] : 0)) >>> 0;
          }
          return 0;
        } else {
          range = (range - bound) >>> 0;
          code = (code - bound) >>> 0;
          probs[idx] = (prob - (prob >>> 5)) & 0xFFFF;
          if ((range >>> 0) < 0x01000000) {
            range = (range << 8) >>> 0;
            code = ((code << 8) | (srcPos < srcEnd ? src[srcPos++] : 0)) >>> 0;
          }
          return 1;
        }
      };

      const initProbs = (size) => {
        const arr = new Uint16Array(size);
        arr.fill(1024);
        return arr;
      };

      const decodeBitTree = (probs, baseOffset, numBits) => {
        let m = 1;
        for (let i = 0; i < numBits; i++) {
          m = (m << 1) | decodeBit(probs, baseOffset + m);
        }
        return m - (1 << numBits);
      };

      const decodeBitTreeReverse = (probs, baseOffset, numBits) => {
        let m = 1;
        let symbol = 0;
        for (let i = 0; i < numBits; i++) {
          const bit = decodeBit(probs, baseOffset + m);
          m = (m << 1) | bit;
          symbol |= (bit << i);
        }
        return symbol;
      };

      const decodeDirectBits = (numBits) => {
        let res = 0;
        for (let i = numBits; i !== 0; i--) {
          range = range >>> 1;
          const t = ((code - range) >>> 31);
          code = (code - (range & (t - 1))) >>> 0;
          res = (res << 1) | (1 - t);
          if ((range >>> 0) < 0x01000000) {
            range = (range << 8) >>> 0;
            code = ((code << 8) | (srcPos < srcEnd ? src[srcPos++] : 0)) >>> 0;
          }
        }
        return res;
      };

      const createLenDecoder = () => ({
        choice: initProbs(2),
        low: initProbs(16 << 3),  // max 16 posStates * 8
        mid: initProbs(16 << 3),  // max 16 posStates * 8
        high: initProbs(256)      // 1 << 8
      });

      const decodeLen = (ld, posState) => {
        if (decodeBit(ld.choice, 0) === 0) {
          return decodeBitTree(ld.low, posState << 3, 3);
        }
        if (decodeBit(ld.choice, 1) === 0) {
          return 8 + decodeBitTree(ld.mid, posState << 3, 3);
        }
        return 16 + decodeBitTree(ld.high, 0, 8);
      };

      // Probability Tables
      const posStateMask = (1 << pb) - 1;
      const literalPosMask = (1 << lp) - 1;
      const literalProbs = initProbs(0x300 << (lc + lp));

      const isMatch = initProbs(12 << 4);
      const isRep = initProbs(12);
      const isRepG0 = initProbs(12);
      const isRepG1 = initProbs(12);
      const isRepG2 = initProbs(12);
      const isRep0Long = initProbs(12 << 4);

      const posSlotDecoder = initProbs(4 << 6); // 4 lenToPosStates * 64
      const posDecoders = initProbs(115);       // kNumFullDistances(128) - kEndPosModelIndex(14) + 1
      const posAlignDecoder = initProbs(16);    // 1 << 4

      const lenDecoder = createLenDecoder();
      const repLenDecoder = createLenDecoder();

      const out = new Uint8Array(outLen);
      let outPos = 0;
      let state = 0;
      let rep0 = 0;
      let rep1 = 0;
      let rep2 = 0;
      let rep3 = 0;

      while (outPos < outLen) {
        const posState = outPos & posStateMask;
        if (decodeBit(isMatch, (state << 4) + posState) === 0) {
          const prevByte = outPos > 0 ? out[outPos - 1] : 0;
          const litIdx = (((outPos & literalPosMask) << lc) + (prevByte >>> (8 - lc))) * 0x300;
          let symbol = 1;
          if (state >= 7) {
            let matchByte = outPos > rep0 ? out[outPos - rep0 - 1] : 0;
            do {
              const matchBit = (matchByte >>> 7) & 1;
              matchByte = (matchByte << 1) & 0xFF;
              const bit = decodeBit(literalProbs, litIdx + ((1 + matchBit) << 8) + symbol);
              symbol = (symbol << 1) | bit;
              if (matchBit !== bit) break;
            } while (symbol < 0x100);
          }
          while (symbol < 0x100) {
            symbol = (symbol << 1) | decodeBit(literalProbs, litIdx + symbol);
          }
          out[outPos++] = symbol & 0xFF;
          if (state < 4) state = 0;
          else if (state < 10) state -= 3;
          else state -= 6;
        } else {
          let len;
          if (decodeBit(isRep, state) !== 0) {
            if (decodeBit(isRepG0, state) === 0) {
              if (decodeBit(isRep0Long, (state << 4) + posState) === 0) {
                state = state < 7 ? 9 : 11;
                out[outPos] = out[outPos - rep0 - 1];
                outPos++;
                continue;
              }
            } else {
              let dist;
              if (decodeBit(isRepG1, state) === 0) {
                dist = rep1;
              } else {
                if (decodeBit(isRepG2, state) === 0) {
                  dist = rep2;
                } else {
                  dist = rep3;
                  rep3 = rep2;
                }
                rep2 = rep1;
              }
              rep1 = rep0;
              rep0 = dist;
            }
            len = decodeLen(repLenDecoder, posState) + 2;
            state = state < 7 ? 8 : 11;
          } else {
            rep3 = rep2;
            rep2 = rep1;
            rep1 = rep0;
            len = decodeLen(lenDecoder, posState) + 2;
            state = state < 7 ? 7 : 10;
            const lenToPosState = len - 2 < 4 ? len - 2 : 3;
            const posSlot = decodeBitTree(posSlotDecoder, lenToPosState << 6, 6);
            if (posSlot >= 4) {
              const numDirectBits = (posSlot >> 1) - 1;
              rep0 = (2 | (posSlot & 1)) << numDirectBits;
              if (posSlot < 14) {
                rep0 += decodeBitTreeReverse(posDecoders, rep0 - posSlot - 1, numDirectBits);
              } else {
                rep0 += (decodeDirectBits(numDirectBits - 4) << 4);
                rep0 += decodeBitTreeReverse(posAlignDecoder, 0, 4);
                if (rep0 === 0xFFFFFFFF || rep0 === -1) break;
              }
            } else {
              rep0 = posSlot;
            }
          }

          let copyLen = len;
          if (outPos + copyLen > outLen) copyLen = outLen - outPos;
          const distBack = rep0 + 1;
          for (let i = 0; i < copyLen; i++) {
            out[outPos] = out[outPos - distBack];
            outPos++;
          }
        }
      }

      normalize();
      return out;
    }

    // --- OpenCTM v5 Unpacking Helpers ---
    const scratchBuf = new ArrayBuffer(4);
    const scratchView = new DataView(scratchBuf);

    function uninterleaveInts(raw, count, size, isSigned) {
      const N = count * size;
      const out = isSigned ? new Int32Array(N) : new Uint32Array(N);
      const p1 = N;
      const p2 = N * 2;
      const p3 = N * 3;
      for (let i = 0; i < count; i++) {
        for (let c = 0; c < size; c++) {
          const k = c * count + i;
          const u = ((raw[k] << 24) | (raw[k + p1] << 16) | (raw[k + p2] << 8) | raw[k + p3]) >>> 0;
          if (isSigned) {
            out[i * size + c] = (u & 1) ? -((u >>> 1) + 1) : (u >>> 1);
          } else {
            out[i * size + c] = u;
          }
        }
      }
      return out;
    }

    function uninterleaveFloats(raw, count, size) {
      const N = count * size;
      const out = new Float32Array(N);
      const p1 = N;
      const p2 = N * 2;
      const p3 = N * 3;
      for (let i = 0; i < count; i++) {
        for (let c = 0; c < size; c++) {
          const k = c * count + i;
          const u = ((raw[k] << 24) | (raw[k + p1] << 16) | (raw[k + p2] << 8) | raw[k + p3]) >>> 0;
          scratchView.setUint32(0, u, false);
          out[i * size + c] = scratchView.getFloat32(0, false);
        }
      }
      return out;
    }

    function restoreIndices(indices, triangleCount) {
      const total = triangleCount * 3;
      for (let i = 0; i < total; i += 3) {
        if (i >= 3) {
          indices[i] = (indices[i] + indices[i - 3]) >>> 0;
        }
        if (i >= 3 && indices[i] === indices[i - 3]) {
          indices[i + 1] = (indices[i + 1] + indices[i - 2]) >>> 0;
        } else {
          indices[i + 1] = (indices[i + 1] + indices[i]) >>> 0;
        }
        indices[i + 2] = (indices[i + 2] + indices[i]) >>> 0;
      }
    }

    function restoreNormalsMG2(intNormals, vertices, indices, vertexCount, triangleCount, normalPrecision) {
      const smooth = new Float32Array(vertexCount * 3);
      for (let t = 0; t < triangleCount; t++) {
        const i0 = indices[t * 3];
        const i1 = indices[t * 3 + 1];
        const i2 = indices[t * 3 + 2];
        const ax = vertices[i1 * 3] - vertices[i0 * 3];
        const ay = vertices[i1 * 3 + 1] - vertices[i0 * 3 + 1];
        const az = vertices[i1 * 3 + 2] - vertices[i0 * 3 + 2];
        const bx = vertices[i2 * 3] - vertices[i0 * 3];
        const by = vertices[i2 * 3 + 1] - vertices[i0 * 3 + 1];
        const bz = vertices[i2 * 3 + 2] - vertices[i0 * 3 + 2];
        const nx = ay * bz - az * by;
        const ny = az * bx - ax * bz;
        const nz = ax * by - ay * bx;
        smooth[i0 * 3] += nx; smooth[i0 * 3 + 1] += ny; smooth[i0 * 3 + 2] += nz;
        smooth[i1 * 3] += nx; smooth[i1 * 3 + 1] += ny; smooth[i1 * 3 + 2] += nz;
        smooth[i2 * 3] += nx; smooth[i2 * 3 + 1] += ny; smooth[i2 * 3 + 2] += nz;
      }

      const normals = new Float32Array(vertexCount * 3);
      for (let i = 0; i < vertexCount; i++) {
        const sx = smooth[i * 3];
        const sy = smooth[i * 3 + 1];
        const sz = smooth[i * 3 + 2];
        const sLen = Math.hypot(sx, sy, sz);
        let nx = 0, ny = 0, nz = 1;
        if (sLen > 1e-10) {
          nx = sx / sLen; ny = sy / sLen; nz = sz / sLen;
        }
        // Orthonormal basis around smooth normal
        let tx, ty, tz;
        if (Math.abs(nx) < Math.abs(ny) && Math.abs(nx) < Math.abs(nz)) {
          tx = 0; ty = -nz; tz = ny;
        } else if (Math.abs(ny) < Math.abs(nz)) {
          tx = -nz; ty = 0; tz = nx;
        } else {
          tx = -ny; ty = nx; tz = 0;
        }
        const tLen = Math.hypot(tx, ty, tz) || 1;
        tx /= tLen; ty /= tLen; tz /= tLen;
        const bx = ny * tz - nz * ty;
        const by = nz * tx - nx * tz;
        const bz = nx * ty - ny * tx;

        const magn = intNormals[i * 3] * normalPrecision;
        const theta = magn * Math.PI * 0.5;
        const phi = intNormals[i * 3 + 1] * normalPrecision * Math.PI;
        const sinTheta = Math.sin(theta);
        const cosTheta = Math.cos(theta);
        const u = Math.cos(phi) * sinTheta;
        const v = Math.sin(phi) * sinTheta;
        normals[i * 3] = tx * u + bx * v + nx * cosTheta;
        normals[i * 3 + 1] = ty * u + by * v + ny * cosTheta;
        normals[i * 3 + 2] = tz * u + bz * v + nz * cosTheta;
      }
      return normals;
    }

    function decodeCTM(input) {
      const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
      if (bytes.byteLength < 36) {
        throw new Error('Truncated OpenCTM buffer');
      }
      const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      let pos = 0;

      const magic = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
      if (magic !== 'OCTM') throw new Error(`Invalid OpenCTM magic: ${magic}`);
      pos += 4;

      const version = dv.getUint32(pos, true); pos += 4;
      if (version !== 5) throw new Error(`Unsupported OpenCTM version: ${version}`);

      const method = String.fromCharCode(bytes[pos], bytes[pos + 1], bytes[pos + 2]);
      pos += 4;

      const vertexCount = dv.getUint32(pos, true); pos += 4;
      const triangleCount = dv.getUint32(pos, true); pos += 4;
      const uvMapCount = dv.getUint32(pos, true); pos += 4;
      const attrMapCount = dv.getUint32(pos, true); pos += 4;
      const flags = dv.getUint32(pos, true); pos += 4;

      const readString = () => {
        const len = dv.getUint32(pos, true);
        pos += 4;
        if (len === 0) return '';
        let str = '';
        if (typeof TextDecoder !== 'undefined') {
          str = new TextDecoder('utf-8').decode(bytes.subarray(pos, pos + len));
        } else {
          for (let i = 0; i < len; i++) str += String.fromCharCode(bytes[pos + i]);
        }
        pos += len;
        return str;
      };

      const readTag = () => {
        const tag = String.fromCharCode(bytes[pos], bytes[pos + 1], bytes[pos + 2], bytes[pos + 3]);
        pos += 4;
        return tag;
      };

      const readLZMABlock = (expectedLen) => {
        const packedSize = dv.getUint32(pos, true);
        pos += 4;
        const props = bytes.subarray(pos, pos + 5);
        pos += 5;
        const raw = decompressLZMA(props, bytes, pos, packedSize, expectedLen);
        pos += packedSize;
        return raw;
      };

      const comment = readString();
      const hasNormals = (flags & 1) !== 0;

      let indices = null;
      let vertices = null;
      let normals = null;
      let uvs = null;

      if (method === 'RAW') {
        while (pos < bytes.byteLength) {
          const tag = readTag();
          if (tag === 'INDX') {
            indices = new Uint32Array(triangleCount * 3);
            for (let i = 0; i < indices.length; i++) {
              indices[i] = dv.getUint32(pos, true);
              pos += 4;
            }
          } else if (tag === 'VERT') {
            vertices = new Float32Array(vertexCount * 3);
            for (let i = 0; i < vertices.length; i++) {
              vertices[i] = dv.getFloat32(pos, true);
              pos += 4;
            }
          } else if (tag === 'NORM') {
            normals = new Float32Array(vertexCount * 3);
            for (let i = 0; i < normals.length; i++) {
              normals[i] = dv.getFloat32(pos, true);
              pos += 4;
            }
          } else if (tag === 'TEXC') {
            readString();
            readString();
            const uv = new Float32Array(vertexCount * 2);
            for (let i = 0; i < uv.length; i++) {
              uv[i] = dv.getFloat32(pos, true);
              pos += 4;
            }
            if (!uvs) uvs = uv;
          } else if (tag === 'ATTR') {
            readString();
            pos += vertexCount * 4 * 4;
          } else {
            break;
          }
        }
      } else if (method === 'MG1') {
        while (pos < bytes.byteLength) {
          const tag = readTag();
          if (tag === 'INDX') {
            const raw = readLZMABlock(triangleCount * 3 * 4);
            indices = uninterleaveInts(raw, triangleCount, 3, false);
            restoreIndices(indices, triangleCount);
          } else if (tag === 'VERT') {
            const raw = readLZMABlock(vertexCount * 3 * 4);
            vertices = uninterleaveFloats(raw, vertexCount * 3, 1);
          } else if (tag === 'NORM') {
            const raw = readLZMABlock(vertexCount * 3 * 4);
            normals = uninterleaveFloats(raw, vertexCount, 3);
          } else if (tag === 'TEXC') {
            readString();
            readString();
            const raw = readLZMABlock(vertexCount * 2 * 4);
            const uv = uninterleaveFloats(raw, vertexCount, 2);
            if (!uvs) uvs = uv;
          } else if (tag === 'ATTR') {
            readString();
            readLZMABlock(vertexCount * 4 * 4);
          } else {
            break;
          }
        }
      } else if (method === 'MG2') {
        const mg2Tag = readTag();
        if (mg2Tag !== 'MG2H') throw new Error(`Expected MG2H header, got ${mg2Tag}`);
        const vertexPrecision = dv.getFloat32(pos, true); pos += 4;
        const normalPrecision = dv.getFloat32(pos, true); pos += 4;
        const lbX = dv.getFloat32(pos, true); pos += 4;
        const lbY = dv.getFloat32(pos, true); pos += 4;
        const lbZ = dv.getFloat32(pos, true); pos += 4;
        const ubX = dv.getFloat32(pos, true); pos += 4;
        const ubY = dv.getFloat32(pos, true); pos += 4;
        const ubZ = dv.getFloat32(pos, true); pos += 4;
        const divX = dv.getUint32(pos, true); pos += 4;
        const divY = dv.getUint32(pos, true); pos += 4;
        const divZ = dv.getUint32(pos, true); pos += 4;

        const sizeX = (ubX - lbX) / (divX || 1);
        const sizeY = (ubY - lbY) / (divY || 1);
        const sizeZ = (ubZ - lbZ) / (divZ || 1);

        let gridIndices = null;
        let intNormalsPending = null;

        while (pos < bytes.byteLength) {
          const tag = readTag();
          if (tag === 'INDX') {
            const raw = readLZMABlock(triangleCount * 3 * 4);
            indices = uninterleaveInts(raw, triangleCount, 3, false);
            restoreIndices(indices, triangleCount);
          } else if (tag === 'GIDX') {
            const raw = readLZMABlock(vertexCount * 4);
            gridIndices = uninterleaveInts(raw, vertexCount, 1, false);
            for (let i = 1; i < vertexCount; i++) {
              gridIndices[i] = (gridIndices[i] + gridIndices[i - 1]) >>> 0;
            }
          } else if (tag === 'VERT') {
            const raw = readLZMABlock(vertexCount * 3 * 4);
            const vInt = uninterleaveInts(raw, vertexCount, 3, true);
            vertices = new Float32Array(vertexCount * 3);
            let prevGridIdx = 0x7FFFFFFF;
            let prevDeltaX = 0;
            for (let i = 0; i < vertexCount; i++) {
              const gIdx = gridIndices ? gridIndices[i] : i;
              const gz = Math.floor(gIdx / (divX * divY));
              const rem = gIdx - gz * divX * divY;
              const gy = Math.floor(rem / divX);
              const gx = rem - gy * divX;
              const ox = lbX + gx * sizeX;
              const oy = lbY + gy * sizeY;
              const oz = lbZ + gz * sizeZ;
              let dx = vInt[i * 3];
              if (gIdx === prevGridIdx) {
                dx += prevDeltaX;
              }
              prevGridIdx = gIdx;
              prevDeltaX = dx;
              vertices[i * 3] = ox + dx * vertexPrecision;
              vertices[i * 3 + 1] = oy + vInt[i * 3 + 1] * vertexPrecision;
              vertices[i * 3 + 2] = oz + vInt[i * 3 + 2] * vertexPrecision;
            }
          } else if (tag === 'NORM') {
            const raw = readLZMABlock(vertexCount * 3 * 4);
            intNormalsPending = uninterleaveInts(raw, vertexCount, 3, true);
          } else if (tag === 'TEXC') {
            const uvPrecision = dv.getFloat32(pos, true); pos += 4;
            readString();
            readString();
            const raw = readLZMABlock(vertexCount * 2 * 4);
            const tInt = uninterleaveInts(raw, vertexCount, 2, true);
            const uv = new Float32Array(vertexCount * 2);
            for (let i = 0; i < vertexCount; i++) {
              const uVal = (i > 0 ? tInt[(i - 1) * 2] : 0) + tInt[i * 2];
              const vVal = (i > 0 ? tInt[(i - 1) * 2 + 1] : 0) + tInt[i * 2 + 1];
              tInt[i * 2] = uVal;
              tInt[i * 2 + 1] = vVal;
              uv[i * 2] = uVal * uvPrecision;
              uv[i * 2 + 1] = vVal * uvPrecision;
            }
            if (!uvs) uvs = uv;
          } else if (tag === 'ATTR') {
            const attrPrecision = dv.getFloat32(pos, true); pos += 4;
            readString();
            readLZMABlock(vertexCount * 4 * 4);
            void attrPrecision;
          } else {
            break;
          }
        }

        if (hasNormals && intNormalsPending && vertices && indices) {
          normals = restoreNormalsMG2(intNormalsPending, vertices, indices, vertexCount, triangleCount, normalPrecision);
        }
      } else {
        throw new Error(`Unsupported OpenCTM compression method: ${method}`);
      }

      return {
        vertexCount,
        triangleCount,
        uvMapCount,
        attrMapCount,
        comment,
        indices,
        vertices,
        normals,
        uvs
      };
    }

    return decodeCTM;
  }

  const decodeSync = createDecoderCoreCode();

  // --- CSP-Safe Blob Worker Pool for Non-Blocking Multi-Core CTM Decoding ---
  let workerPool = null;
  let workerPoolFailed = false;
  let nextJobId = 1;
  const pendingJobs = new Map();
  let roundRobin = 0;

  function ensureWorkerPool() {
    if (workerPoolFailed || typeof Worker === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined') {
      return null;
    }
    if (workerPool) return workerPool;
    try {
      const workerScript = `'use strict';
const decodeCTM = (${createDecoderCoreCode.toString()})();
self.onmessage = function(e) {
  const { id, buffer } = e.data;
  try {
    const res = decodeCTM(new Uint8Array(buffer));
    const transfers = [];
    if (res.indices) transfers.push(res.indices.buffer);
    if (res.vertices) transfers.push(res.vertices.buffer);
    if (res.normals) transfers.push(res.normals.buffer);
    if (res.uvs) transfers.push(res.uvs.buffer);
    self.postMessage({ id, ok: true, result: res }, transfers);
  } catch (err) {
    self.postMessage({ id, ok: false, error: err && err.message ? err.message : String(err) });
  }
};`;
      const blobUrl = URL.createObjectURL(new Blob([workerScript], { type: 'application/javascript' }));
      const count = Math.min(4, Math.max(2, (typeof navigator !== 'undefined' && navigator.hardwareConcurrency ? navigator.hardwareConcurrency - 1 : 2)));
      const pool = [];
      for (let i = 0; i < count; i++) {
        const w = new Worker(blobUrl);
        w.onmessage = (e) => {
          const { id, ok, result, error } = e.data || {};
          const job = pendingJobs.get(id);
          if (!job) return;
          pendingJobs.delete(id);
          if (ok) job.resolve(result);
          else job.reject(new Error(error || 'OpenCTM worker decode failed'));
        };
        w.onerror = () => {
          workerPoolFailed = true;
        };
        pool.push(w);
      }
      workerPool = pool;
      return workerPool;
    } catch (e) {
      workerPoolFailed = true;
      return null;
    }
  }

  function decodeAsync(sliceBytes) {
    const bytes = sliceBytes instanceof Uint8Array ? sliceBytes : new Uint8Array(sliceBytes);
    const pool = ensureWorkerPool();
    if (!pool || pool.length === 0) {
      return Promise.resolve().then(() => decodeSync(bytes));
    }
    const copy = bytes.slice();
    const id = nextJobId++;
    const worker = pool[roundRobin % pool.length];
    roundRobin++;
    return new Promise((resolve, reject) => {
      pendingJobs.set(id, { resolve, reject });
      try {
        worker.postMessage({ id, buffer: copy.buffer }, [copy.buffer]);
      } catch (err) {
        pendingJobs.delete(id);
        try {
          resolve(decodeSync(bytes));
        } catch (syncErr) {
          reject(syncErr);
        }
      }
    });
  }

  global.OpenCTMDecoder = {
    decode: decodeSync,
    decodeAsync
  };
})(typeof window !== 'undefined' ? window : globalThis);
