/* MeshSplitter 3D 1d01328, compiled original selection modules (TypeScript ES2022). */
(function(root){'use strict';const m=[function(module,exports,require){"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildAdjacency = buildAdjacency;
exports.getFaceNormal = getFaceNormal;
exports.angleBetweenFaces = angleBetweenFaces;
const POSITION_WELD_EPSILON = 1e-4;
function canonicalizeVertices(mesh) {
    const vertexCount = mesh.positions.length / 3;
    const canon = new Uint32Array(vertexCount);
    const seen = new Map();
    const inv = 1 / POSITION_WELD_EPSILON;
    for (let v = 0; v < vertexCount; v++) {
        const x = mesh.positions[v * 3] ?? 0;
        const y = mesh.positions[v * 3 + 1] ?? 0;
        const z = mesh.positions[v * 3 + 2] ?? 0;
        const key = `${Math.round(x * inv)}:${Math.round(y * inv)}:${Math.round(z * inv)}`;
        const existing = seen.get(key);
        if (existing === undefined) {
            seen.set(key, v);
            canon[v] = v;
        }
        else {
            canon[v] = existing;
        }
    }
    return canon;
}
function buildAdjacency(mesh) {
    const faceCount = mesh.faceCount;
    const neighbors = new Int32Array(faceCount * 3).fill(-1);
    const normals = new Float32Array(faceCount * 3);
    const canon = canonicalizeVertices(mesh);
    const edgeMap = new Map();
    let degenerateFaces = 0;
    for (let face = 0; face < faceCount; face++) {
        const i0 = mesh.indices[face * 3];
        const i1 = mesh.indices[face * 3 + 1];
        const i2 = mesh.indices[face * 3 + 2];
        if (i0 === undefined || i1 === undefined || i2 === undefined)
            continue;
        if (computeFaceNormal(mesh, i0, i1, i2, normals, face))
            degenerateFaces++;
        const c0 = canon[i0];
        const c1 = canon[i1];
        const c2 = canon[i2];
        const verts = [
            [c0, c1],
            [c1, c2],
            [c2, c0],
        ];
        for (let slot = 0; slot < 3; slot++) {
            const [a, b] = verts[slot];
            const key = a < b ? `${a}:${b}` : `${b}:${a}`;
            let refs = edgeMap.get(key);
            if (!refs) {
                refs = [];
                edgeMap.set(key, refs);
            }
            refs.push({ face, slot });
        }
    }
    let nonManifoldEdges = 0;
    for (const refs of edgeMap.values()) {
        if (refs.length === 2) {
            const [r0, r1] = refs;
            neighbors[r0.face * 3 + r0.slot] = r1.face;
            neighbors[r1.face * 3 + r1.slot] = r0.face;
        }
        else if (refs.length > 2) {
            nonManifoldEdges++;
            const [r0, r1] = refs;
            neighbors[r0.face * 3 + r0.slot] = r1.face;
            neighbors[r1.face * 3 + r1.slot] = r0.face;
        }
    }
    return { faceCount, neighbors, normals, nonManifoldEdges, degenerateFaces };
}
function computeFaceNormal(mesh, i0, i1, i2, out, face) {
    const p0x = mesh.positions[i0 * 3] ?? 0;
    const p0y = mesh.positions[i0 * 3 + 1] ?? 0;
    const p0z = mesh.positions[i0 * 3 + 2] ?? 0;
    const p1x = mesh.positions[i1 * 3] ?? 0;
    const p1y = mesh.positions[i1 * 3 + 1] ?? 0;
    const p1z = mesh.positions[i1 * 3 + 2] ?? 0;
    const p2x = mesh.positions[i2 * 3] ?? 0;
    const p2y = mesh.positions[i2 * 3 + 1] ?? 0;
    const p2z = mesh.positions[i2 * 3 + 2] ?? 0;
    const ax = p1x - p0x;
    const ay = p1y - p0y;
    const az = p1z - p0z;
    const bx = p2x - p0x;
    const by = p2y - p0y;
    const bz = p2z - p0z;
    let nx = ay * bz - az * by;
    let ny = az * bx - ax * bz;
    let nz = ax * by - ay * bx;
    const len = Math.hypot(nx, ny, nz);
    let degenerate = false;
    if (len > 1e-12) {
        nx /= len;
        ny /= len;
        nz /= len;
    }
    else {
        nx = 0;
        ny = 0;
        nz = 0;
        degenerate = true;
    }
    out[face * 3] = nx;
    out[face * 3 + 1] = ny;
    out[face * 3 + 2] = nz;
    return degenerate;
}
function getFaceNormal(adj, face) {
    return [adj.normals[face * 3] ?? 0, adj.normals[face * 3 + 1] ?? 0, adj.normals[face * 3 + 2] ?? 0];
}
function angleBetweenFaces(adj, faceA, faceB) {
    const ax = adj.normals[faceA * 3] ?? 0;
    const ay = adj.normals[faceA * 3 + 1] ?? 0;
    const az = adj.normals[faceA * 3 + 2] ?? 0;
    const bx = adj.normals[faceB * 3] ?? 0;
    const by = adj.normals[faceB * 3 + 1] ?? 0;
    const bz = adj.normals[faceB * 3 + 2] ?? 0;
    if ((ax === 0 && ay === 0 && az === 0) || (bx === 0 && by === 0 && bz === 0)) {
        return Infinity;
    }
    const dot = ax * bx + ay * by + az * bz;
    const clamped = Math.min(1, Math.max(-1, dot));
    return (Math.acos(clamped) * 180) / Math.PI;
}
},
function(module,exports,require){"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.prepareShapeAnalysis = prepareShapeAnalysis;
const vertex_adjacency_js_1 = require(2);
const smoothing_js_1 = require(3);
const DEFAULT_SMOOTHING_LEVELS = [0, 5, 10, 20, 30, 45, 60];
function prepareShapeAnalysis(mesh, adj, opts) {
    const levels = Array.from(new Set(opts?.smoothingLevels ?? DEFAULT_SMOOTHING_LEVELS)).sort((a, b) => a - b);
    const vertexAdj = (0, vertex_adjacency_js_1.buildVertexAdjacency)(mesh);
    const vertexCount = mesh.positions.length / 3;
    const originalPositions = Float32Array.from(mesh.positions);
    const indices = Uint32Array.from(mesh.indices);
    const positions = [];
    const normals = [];
    let previousIterations = 0;
    let previousPositions = originalPositions;
    for (const level of levels) {
        const deltaIterations = level - previousIterations;
        const levelPositions = deltaIterations > 0
            ? (0, smoothing_js_1.laplacianSmooth)(previousPositions, originalPositions, vertexAdj, deltaIterations)
            : Float32Array.from(previousPositions);
        positions.push(levelPositions);
        normals.push(computeFaceNormals(indices, mesh.faceCount, levelPositions));
        previousPositions = levelPositions;
        previousIterations = level;
    }
    return {
        faceCount: adj.faceCount,
        vertexCount,
        indices,
        originalPositions,
        vertexNeighborOffsets: vertexAdj.offsets,
        vertexNeighborIndices: vertexAdj.neighbors,
        levels,
        positions,
        normals,
    };
}
function computeFaceNormals(indices, faceCount, positions) {
    const normals = new Float32Array(faceCount * 3);
    for (let face = 0; face < faceCount; face++) {
        const i0 = indices[face * 3];
        const i1 = indices[face * 3 + 1];
        const i2 = indices[face * 3 + 2];
        const p0x = positions[i0 * 3];
        const p0y = positions[i0 * 3 + 1];
        const p0z = positions[i0 * 3 + 2];
        const p1x = positions[i1 * 3];
        const p1y = positions[i1 * 3 + 1];
        const p1z = positions[i1 * 3 + 2];
        const p2x = positions[i2 * 3];
        const p2y = positions[i2 * 3 + 1];
        const p2z = positions[i2 * 3 + 2];
        const ax = p1x - p0x;
        const ay = p1y - p0y;
        const az = p1z - p0z;
        const bx = p2x - p0x;
        const by = p2y - p0y;
        const bz = p2z - p0z;
        let nx = ay * bz - az * by;
        let ny = az * bx - ax * bz;
        let nz = ax * by - ay * bx;
        const len = Math.hypot(nx, ny, nz);
        if (len > 1e-12) {
            nx /= len;
            ny /= len;
            nz /= len;
        }
        else {
            nx = 0;
            ny = 0;
            nz = 0;
        }
        normals[face * 3] = nx;
        normals[face * 3 + 1] = ny;
        normals[face * 3 + 2] = nz;
    }
    return normals;
}
},
function(module,exports,require){"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildVertexAdjacency = buildVertexAdjacency;
function buildVertexAdjacency(mesh) {
    const vertexCount = mesh.positions.length / 3;
    const neighborSets = new Array(vertexCount);
    for (let v = 0; v < vertexCount; v++)
        neighborSets[v] = new Set();
    const edgeFaceCount = new Map();
    for (let face = 0; face < mesh.faceCount; face++) {
        const i0 = mesh.indices[face * 3];
        const i1 = mesh.indices[face * 3 + 1];
        const i2 = mesh.indices[face * 3 + 2];
        const edges = [
            [i0, i1],
            [i1, i2],
            [i2, i0],
        ];
        for (const [a, b] of edges) {
            neighborSets[a].add(b);
            neighborSets[b].add(a);
            const key = a < b ? `${a}:${b}` : `${b}:${a}`;
            edgeFaceCount.set(key, (edgeFaceCount.get(key) ?? 0) + 1);
        }
    }
    const boundary = new Uint8Array(vertexCount);
    for (const [key, count] of edgeFaceCount) {
        if (count !== 1)
            continue;
        const sep = key.indexOf(':');
        boundary[Number(key.slice(0, sep))] = 1;
        boundary[Number(key.slice(sep + 1))] = 1;
    }
    const offsets = new Uint32Array(vertexCount + 1);
    for (let v = 0; v < vertexCount; v++) {
        offsets[v + 1] = offsets[v] + neighborSets[v].size;
    }
    const neighbors = new Uint32Array(offsets[vertexCount]);
    for (let v = 0; v < vertexCount; v++) {
        let idx = offsets[v];
        for (const n of neighborSets[v])
            neighbors[idx++] = n;
    }
    return { offsets, neighbors, boundary };
}
},
function(module,exports,require){"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.laplacianSmooth = laplacianSmooth;
function laplacianSmooth(start, original, vertexAdj, iterations) {
    if (iterations <= 0)
        return Float32Array.from(start);
    const vertexCount = start.length / 3;
    let current = Float32Array.from(start);
    let next = new Float32Array(start.length);
    for (let iter = 0; iter < iterations; iter++) {
        for (let v = 0; v < vertexCount; v++) {
            if (vertexAdj.boundary[v]) {
                next[v * 3] = original[v * 3];
                next[v * 3 + 1] = original[v * 3 + 1];
                next[v * 3 + 2] = original[v * 3 + 2];
                continue;
            }
            const start3 = vertexAdj.offsets[v];
            const end3 = vertexAdj.offsets[v + 1];
            const degree = end3 - start3;
            if (degree === 0) {
                next[v * 3] = current[v * 3];
                next[v * 3 + 1] = current[v * 3 + 1];
                next[v * 3 + 2] = current[v * 3 + 2];
                continue;
            }
            let sx = 0;
            let sy = 0;
            let sz = 0;
            for (let k = start3; k < end3; k++) {
                const n = vertexAdj.neighbors[k];
                sx += current[n * 3];
                sy += current[n * 3 + 1];
                sz += current[n * 3 + 2];
            }
            next[v * 3] = sx / degree;
            next[v * 3 + 1] = sy / degree;
            next[v * 3 + 2] = sz / degree;
        }
        const tmp = current;
        current = next;
        next = tmp;
    }
    return current;
}
},
function(module,exports,require){"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.areaCandidates = areaCandidates;
const errors_js_1 = require(5);
const fills_js_1 = require(6);
const candidates_js_1 = require(8);
const dedup_js_1 = require(12);
const gap_bridge_js_1 = require(15);
const DEFAULT_MAX_LEVEL = 30;
const ANGLE_FILL_FALLBACK_THRESHOLDS_DEG = [8, 15, 25, 40, 60, 85];
const GAP_BRIDGE_TOTAL_FACE_BUDGET = 400_000;
function restrictToLevel(analysis, maxLevel) {
    const keepIndices = [];
    analysis.levels.forEach((level, index) => {
        if (level <= maxLevel)
            keepIndices.push(index);
    });
    if (keepIndices.length === 0 || keepIndices.length === analysis.levels.length)
        return analysis;
    return {
        ...analysis,
        levels: keepIndices.map((i) => analysis.levels[i]),
        positions: keepIndices.map((i) => analysis.positions[i]),
        normals: keepIndices.map((i) => analysis.normals[i]),
    };
}
function areaCandidates(adj, mesh, analysis, labels, regions, seedFace, opts) {
    if (!Number.isInteger(seedFace) || seedFace < 0 || seedFace >= adj.faceCount) {
        throw new errors_js_1.RegionError('UNKNOWN_FACE', `Face ${seedFace} liegt ausserhalb des Meshes (faceCount=${adj.faceCount})`);
    }
    const raw = [];
    const shapeOpts = { level: 0 };
    if (opts?.concaveThresholdDeg !== undefined)
        shapeOpts.concaveThresholdDeg = opts.concaveThresholdDeg;
    if (opts?.planeTolerance !== undefined)
        shapeOpts.planeTolerance = opts.planeTolerance;
    const coreAnalysis = restrictToLevel(analysis, DEFAULT_MAX_LEVEL);
    shapeOpts.level = coreAnalysis.levels[0];
    let shapes = (0, candidates_js_1.shapeCandidates)(adj, mesh, coreAnalysis, seedFace, shapeOpts);
    if (coreAnalysis !== analysis && !shapes.some((c) => c.method === 'concavity')) {
        shapeOpts.level = analysis.levels[0];
        shapes = (0, candidates_js_1.shapeCandidates)(adj, mesh, analysis, seedFace, shapeOpts);
    }
    let sawShape = false;
    for (const candidate of shapes) {
        if (candidate.method === 'plane') {
            raw.push({ kind: 'plane', faceIds: candidate.faceIds, faceCount: candidate.faceCount, label: 'Fläche' });
        }
        else {
            raw.push({
                kind: 'shape',
                level: candidate.level,
                faceIds: candidate.faceIds,
                faceCount: candidate.faceCount,
                label: sawShape ? 'Form (grob)' : 'Form (fein)',
            });
            sawShape = true;
        }
    }
    const shellFaceIds = (0, fills_js_1.fillConnected)(adj, seedFace);
    if (shapes.length === 0) {
        let previousFaceCount = 1;
        for (const thresholdDeg of ANGLE_FILL_FALLBACK_THRESHOLDS_DEG) {
            const angleFaces = (0, fills_js_1.fillByAngle)(adj, mesh, seedFace, thresholdDeg);
            if (angleFaces.length > 1 && angleFaces.length > previousFaceCount) {
                raw.push({ kind: 'shape', faceIds: angleFaces, faceCount: angleFaces.length, label: 'Form (Winkel)' });
                previousFaceCount = angleFaces.length;
            }
            if (angleFaces.length >= shellFaceIds.length)
                break;
        }
    }
    if (labels) {
        const componentIndex = labels.labels[seedFace] ?? -1;
        if (componentIndex >= 0) {
            const patchFaces = [];
            for (let face = 0; face < labels.labels.length; face++) {
                if (labels.labels[face] === componentIndex)
                    patchFaces.push(face);
            }
            const patchFaceIds = Uint32Array.from(patchFaces);
            raw.push({ kind: 'color-patch', faceIds: patchFaceIds, faceCount: patchFaceIds.length, label: 'Farbfleck' });
            const component = labels.components.find((entry) => entry.index === componentIndex);
            const region = component ? regions.find((r) => r.id === component.regionId) : undefined;
            if (region) {
                raw.push({ kind: 'color', faceIds: region.faceIds, faceCount: region.faceIds.length, label: 'Ganze Farbe' });
            }
        }
    }
    raw.push({ kind: 'shell', faceIds: shellFaceIds, faceCount: shellFaceIds.length, label: 'Ganze Schale' });
    const natural = sortAndDedup(raw);
    const gaps = [];
    for (let i = 1; i < natural.length; i++) {
        const smaller = natural[i - 1];
        const larger = natural[i];
        if ((0, gap_bridge_js_1.gapBridgeTargets)(smaller.faceCount, larger.faceCount).length === 0)
            continue;
        gaps.push({ smaller, larger, cost: larger.faceCount - smaller.faceCount });
    }
    gaps.sort((a, b) => a.cost - b.cost);
    const bridged = [];
    let remainingBudget = GAP_BRIDGE_TOTAL_FACE_BUDGET;
    for (const gap of gaps) {
        if (gap.cost > remainingBudget)
            continue;
        const targets = (0, gap_bridge_js_1.gapBridgeTargets)(gap.smaller.faceCount, gap.larger.faceCount);
        const snapshots = (0, gap_bridge_js_1.ringBridge)(adj, gap.smaller.faceIds, targets, gap.larger.faceCount);
        for (const faceIds of snapshots) {
            bridged.push({ kind: 'shape', faceIds, faceCount: faceIds.length, label: 'Form (Übergang)', bridged: true });
        }
        remainingBudget -= gap.cost;
    }
    return sortAndDedup([...natural, ...bridged]);
}
function sortAndDedup(raw) {
    const sorted = [...raw].sort((a, b) => a.faceCount - b.faceCount);
    const result = [];
    for (const candidate of sorted) {
        const duplicateAt = result.findIndex((existing) => (0, dedup_js_1.facesNearlyEqual)(existing.faceIds, candidate.faceIds));
        if (duplicateAt >= 0) {
            const existing = result[duplicateAt];
            if (existing.bridged === true && candidate.bridged !== true)
                result.splice(duplicateAt, 1);
            else
                continue;
        }
        const entry = {
            kind: candidate.kind,
            faceIds: candidate.faceIds,
            faceCount: candidate.faceCount,
            label: candidate.label,
        };
        if (candidate.level !== undefined)
            entry.level = candidate.level;
        if (candidate.bridged === true)
            entry.bridged = true;
        result.push(entry);
    }
    return result;
}
},
function(module,exports,require){"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RegionError = void 0;
class RegionError extends Error {
    code;
    constructor(code, message) {
        super(message);
        this.name = 'RegionError';
        this.code = code;
    }
}
exports.RegionError = RegionError;
},
function(module,exports,require){"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.fillConnected = fillConnected;
exports.fillByAngle = fillByAngle;
exports.growByAdjacentAngle = growByAdjacentAngle;
exports.fillByColor = fillByColor;
const adjacency_js_1 = require(0);
const errors_js_1 = require(5);
const visited_scratch_js_1 = require(7);
function assertValidFace(adj, face) {
    if (!Number.isInteger(face) || face < 0 || face >= adj.faceCount) {
        throw new errors_js_1.RegionError('UNKNOWN_FACE', `Face ${face} liegt ausserhalb des Meshes (faceCount=${adj.faceCount})`);
    }
}
function toSortedFaceIds(faces) {
    return Uint32Array.from(Array.from(faces).sort((a, b) => a - b));
}
let fillConnectedCache = null;
function fillConnected(adj, seedFace) {
    assertValidFace(adj, seedFace);
    if (fillConnectedCache && fillConnectedCache.adj === adj && fillConnectedCache.seedFace === seedFace) {
        return fillConnectedCache.result;
    }
    const visited = (0, visited_scratch_js_1.acquireVisitedScratch)(adj.faceCount);
    const stack = [seedFace];
    visited[seedFace] = 1;
    const result = [];
    while (stack.length > 0) {
        const face = stack.pop();
        result.push(face);
        for (let slot = 0; slot < 3; slot++) {
            const n = adj.neighbors[face * 3 + slot];
            if (n === undefined || n < 0 || visited[n])
                continue;
            visited[n] = 1;
            stack.push(n);
        }
    }
    (0, visited_scratch_js_1.resetVisited)(visited, result);
    const faceIds = toSortedFaceIds(result);
    fillConnectedCache = { adj, seedFace, result: faceIds };
    return faceIds;
}
function fillByAngle(adj, mesh, seedFace, maxAngleDeg) {
    assertValidFace(adj, seedFace);
    void mesh;
    const visited = new Uint8Array(adj.faceCount);
    const stack = [seedFace];
    visited[seedFace] = 1;
    const result = [];
    while (stack.length > 0) {
        const face = stack.pop();
        result.push(face);
        for (let slot = 0; slot < 3; slot++) {
            const n = adj.neighbors[face * 3 + slot];
            if (n === undefined || n < 0 || visited[n])
                continue;
            if ((0, adjacency_js_1.angleBetweenFaces)(adj, seedFace, n) <= maxAngleDeg) {
                visited[n] = 1;
                stack.push(n);
            }
        }
    }
    return toSortedFaceIds(result);
}
function growByAdjacentAngle(adj, seedFace, maxAngleDeg, blocked) {
    assertValidFace(adj, seedFace);
    if (blocked[seedFace])
        return new Uint32Array(0);
    const stack = [seedFace];
    blocked[seedFace] = 1;
    const result = [];
    while (stack.length > 0) {
        const face = stack.pop();
        result.push(face);
        for (let slot = 0; slot < 3; slot++) {
            const n = adj.neighbors[face * 3 + slot];
            if (n === undefined || n < 0 || blocked[n])
                continue;
            if ((0, adjacency_js_1.angleBetweenFaces)(adj, face, n) <= maxAngleDeg) {
                blocked[n] = 1;
                stack.push(n);
            }
        }
    }
    return toSortedFaceIds(result);
}
function fillByColor(adj, regions, seedFace) {
    assertValidFace(adj, seedFace);
    const owner = new Map();
    regions.forEach((region, index) => {
        for (const faceId of region.faceIds)
            owner.set(faceId, index);
    });
    const seedRegion = owner.get(seedFace) ?? -1;
    const visited = new Uint8Array(adj.faceCount);
    const stack = [seedFace];
    visited[seedFace] = 1;
    const result = [];
    while (stack.length > 0) {
        const face = stack.pop();
        result.push(face);
        for (let slot = 0; slot < 3; slot++) {
            const n = adj.neighbors[face * 3 + slot];
            if (n === undefined || n < 0 || visited[n])
                continue;
            const nRegion = owner.get(n) ?? -1;
            if (nRegion === seedRegion) {
                visited[n] = 1;
                stack.push(n);
            }
        }
    }
    return toSortedFaceIds(result);
}
},
function(module,exports,require){"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.acquireVisitedScratch = acquireVisitedScratch;
exports.resetVisited = resetVisited;
let sharedVisited = null;
function acquireVisitedScratch(size) {
    if (!sharedVisited || sharedVisited.length < size) {
        sharedVisited = new Uint8Array(size);
    }
    return sharedVisited;
}
function resetVisited(visited, touchedIndices) {
    for (const index of touchedIndices)
        visited[index] = 0;
}
},
function(module,exports,require){"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.shapeCandidates = shapeCandidates;
const fills_js_1 = require(6);
const concavity_js_1 = require(9);
const concavity_search_js_1 = require(11);
const dedup_js_1 = require(12);
const plane_fit_js_1 = require(13);
const SMALL_COMPONENT_THRESHOLD = 50_000;
function shapeCandidates(adj, mesh, analysis, seedFace, opts) {
    const levelIndex = analysis.levels.indexOf(opts.level);
    if (levelIndex === -1) {
        throw new Error(`shapeCandidates: Glaettungsstufe ${opts.level} ist nicht Teil dieser ShapeAnalysis (verfuegbar: ${analysis.levels.join(', ')}).`);
    }
    const raw = [];
    const plane = (0, plane_fit_js_1.planeFitGrow)(adj, mesh, seedFace, { tolerance: opts.planeTolerance });
    if (!plane.flooded && plane.faceCount > 1) {
        raw.push({ method: 'plane', level: opts.level, faceIds: plane.faceIds, faceCount: plane.faceCount, boundaryLength: plane.boundaryLength });
    }
    const componentSize = (0, fills_js_1.fillConnected)(adj, seedFace).length;
    const maxFaces = Math.ceil(componentSize * 0.6);
    function concavityAt(level) {
        if (opts.concaveThresholdDeg !== undefined) {
            const selection = (0, concavity_js_1.concavityGrow)(adj, analysis, seedFace, { level, concaveThresholdDeg: opts.concaveThresholdDeg, maxFaces });
            return selection.flooded ? null : selection;
        }
        const stableSeed = (0, concavity_js_1.stabilizeConcavitySeed)(adj, analysis, level, seedFace);
        return (0, concavity_search_js_1.findStableConcavitySelection)(adj, analysis, stableSeed, level, maxFaces);
    }
    const levelsToTry = analysis.levels.slice(levelIndex);
    let foundConcavity = false;
    for (const level of levelsToTry) {
        const selection = concavityAt(level);
        if (!selection)
            continue;
        foundConcavity = true;
        raw.push({ method: 'concavity', level, faceIds: selection.faceIds, faceCount: selection.faceCount, boundaryLength: selection.boundaryLength });
    }
    const finestLevel = analysis.levels[0];
    const shouldTryFinest = !levelsToTry.includes(finestLevel) && (componentSize < SMALL_COMPONENT_THRESHOLD || !foundConcavity);
    if (shouldTryFinest) {
        const selection = concavityAt(finestLevel);
        if (selection) {
            raw.push({ method: 'concavity', level: finestLevel, faceIds: selection.faceIds, faceCount: selection.faceCount, boundaryLength: selection.boundaryLength });
        }
    }
    raw.sort((a, b) => a.faceCount - b.faceCount);
    const result = [];
    for (const candidate of raw) {
        const isDuplicate = result.some((existing) => (0, dedup_js_1.facesNearlyEqual)(existing.faceIds, candidate.faceIds));
        if (isDuplicate)
            continue;
        result.push({
            method: candidate.method,
            level: candidate.level,
            faceIds: candidate.faceIds,
            faceCount: candidate.faceCount,
            boundaryLength: candidate.boundaryLength,
        });
    }
    return result;
}
},
function(module,exports,require){"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.concavityGrow = concavityGrow;
exports.stabilizeConcavitySeed = stabilizeConcavitySeed;
exports.internalSignedDihedralDegForTests = signedDihedralDeg;
const errors_js_1 = require(5);
const fills_js_1 = require(6);
const visited_scratch_js_1 = require(7);
const boundary_js_1 = require(10);
function assertValidFace(faceCount, face) {
    if (!Number.isInteger(face) || face < 0 || face >= faceCount) {
        throw new errors_js_1.RegionError('UNKNOWN_FACE', `Face ${face} liegt ausserhalb des Meshes (faceCount=${faceCount})`);
    }
}
function signedDihedralDeg(indices, positions, normals, faceA, slot, faceB) {
    const va = indices[faceA * 3 + slot];
    const vb = indices[faceA * 3 + ((slot + 1) % 3)];
    let ex = positions[vb * 3] - positions[va * 3];
    let ey = positions[vb * 3 + 1] - positions[va * 3 + 1];
    let ez = positions[vb * 3 + 2] - positions[va * 3 + 2];
    const elen = Math.hypot(ex, ey, ez);
    if (elen < 1e-12)
        return 0;
    ex /= elen;
    ey /= elen;
    ez /= elen;
    const nax = normals[faceA * 3];
    const nay = normals[faceA * 3 + 1];
    const naz = normals[faceA * 3 + 2];
    const nbx = normals[faceB * 3];
    const nby = normals[faceB * 3 + 1];
    const nbz = normals[faceB * 3 + 2];
    const crossx = nay * nbz - naz * nby;
    const crossy = naz * nbx - nax * nbz;
    const crossz = nax * nby - nay * nbx;
    const sinAngle = crossx * ex + crossy * ey + crossz * ez;
    const cosAngle = nax * nbx + nay * nby + naz * nbz;
    return (Math.atan2(sinAngle, cosAngle) * 180) / Math.PI;
}
function concavityGrow(adj, analysis, seedFace, opts) {
    assertValidFace(adj.faceCount, seedFace);
    const levelIndex = analysis.levels.indexOf(opts.level);
    if (levelIndex === -1) {
        throw new Error(`concavityGrow: Glaettungsstufe ${opts.level} ist nicht Teil dieser ShapeAnalysis (verfuegbar: ${analysis.levels.join(', ')}). ` +
            'Das ist ein Aufrufer-Fehler (kein RegionError-Code im Vertrag vorgesehen), siehe docs/log/regions-2026-09-06.md.');
    }
    const concaveThresholdDeg = opts.concaveThresholdDeg ?? 8;
    const maxFaces = opts.maxFaces ?? Math.ceil((0, fills_js_1.fillConnected)(adj, seedFace).length * 0.6);
    const positions = analysis.positions[levelIndex];
    const normals = analysis.normals[levelIndex];
    const indices = analysis.indices;
    const visited = (0, visited_scratch_js_1.acquireVisitedScratch)(adj.faceCount);
    const touched = [seedFace];
    visited[seedFace] = 1;
    const stack = [seedFace];
    const selected = [];
    let flooded = false;
    while (stack.length > 0) {
        const face = stack.pop();
        selected.push(face);
        if (selected.length >= maxFaces) {
            flooded = true;
            break;
        }
        for (let slot = 0; slot < 3; slot++) {
            const neighbor = adj.neighbors[face * 3 + slot];
            if (neighbor === undefined || neighbor < 0 || visited[neighbor])
                continue;
            const angleDeg = signedDihedralDeg(indices, positions, normals, face, slot, neighbor);
            if (angleDeg >= -concaveThresholdDeg) {
                visited[neighbor] = 1;
                touched.push(neighbor);
                stack.push(neighbor);
            }
        }
    }
    (0, visited_scratch_js_1.resetVisited)(visited, touched);
    const faceIds = Uint32Array.from(selected.sort((a, b) => a - b));
    const boundaryLength = (0, boundary_js_1.computeBoundaryLength)(indices, analysis.originalPositions, adj, faceIds);
    return { faceIds, faceCount: faceIds.length, boundaryLength, flooded };
}
function stabilizeConcavitySeed(adj, analysis, level, seedFace) {
    const levelIndex = analysis.levels.indexOf(level);
    if (levelIndex === -1)
        return seedFace;
    assertValidFace(adj.faceCount, seedFace);
    const positions = analysis.positions[levelIndex];
    const normals = analysis.normals[levelIndex];
    const indices = analysis.indices;
    function minEdgeAngleDeg(face) {
        let minAngle = Infinity;
        for (let slot = 0; slot < 3; slot++) {
            const neighbor = adj.neighbors[face * 3 + slot];
            if (neighbor === undefined || neighbor < 0)
                continue;
            const angle = signedDihedralDeg(indices, positions, normals, face, slot, neighbor);
            if (angle < minAngle)
                minAngle = angle;
        }
        return minAngle;
    }
    let best = seedFace;
    let bestScore = minEdgeAngleDeg(seedFace);
    for (let slot = 0; slot < 3; slot++) {
        const neighbor = adj.neighbors[seedFace * 3 + slot];
        if (neighbor === undefined || neighbor < 0)
            continue;
        const score = minEdgeAngleDeg(neighbor);
        if (score > bestScore) {
            bestScore = score;
            best = neighbor;
        }
    }
    return best;
}
},
function(module,exports,require){"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.computeBoundaryLength = computeBoundaryLength;
function computeBoundaryLength(indices, positions, adj, faceIds) {
    const inSelection = new Uint8Array(adj.faceCount);
    for (const face of faceIds)
        inSelection[face] = 1;
    let length = 0;
    for (const face of faceIds) {
        for (let slot = 0; slot < 3; slot++) {
            const neighbor = adj.neighbors[face * 3 + slot];
            if (neighbor !== undefined && neighbor >= 0 && inSelection[neighbor])
                continue;
            const va = indices[face * 3 + slot];
            const vb = indices[face * 3 + ((slot + 1) % 3)];
            const dx = positions[vb * 3] - positions[va * 3];
            const dy = positions[vb * 3 + 1] - positions[va * 3 + 1];
            const dz = positions[vb * 3 + 2] - positions[va * 3 + 2];
            length += Math.hypot(dx, dy, dz);
        }
    }
    return length;
}
},
function(module,exports,require){"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MIN_MEANINGFUL_FACES = exports.PLATEAU_STREAK_TO_STOP = exports.PLATEAU_GROWTH_RATIO = exports.AVALANCHE_MIN_ABSOLUTE_GAIN = exports.AVALANCHE_RATIO = exports.CONCAVITY_THRESHOLD_SWEEP_DEG = void 0;
exports.findStableConcavitySelection = findStableConcavitySelection;
const fills_js_1 = require(6);
const concavity_js_1 = require(9);
exports.CONCAVITY_THRESHOLD_SWEEP_DEG = [3, 5, 7, 9, 11, 14, 18, 23, 30];
exports.AVALANCHE_RATIO = 3;
exports.AVALANCHE_MIN_ABSOLUTE_GAIN = 15;
exports.PLATEAU_GROWTH_RATIO = 1.15;
exports.PLATEAU_STREAK_TO_STOP = 2;
exports.MIN_MEANINGFUL_FACES = 8;
function findStableConcavitySelection(adj, analysis, seedFace, level, maxFaces) {
    const effectiveMaxFaces = maxFaces ?? Math.ceil((0, fills_js_1.fillConnected)(adj, seedFace).length * 0.6);
    let previous = null;
    let stableStreak = 0;
    for (const threshold of exports.CONCAVITY_THRESHOLD_SWEEP_DEG) {
        const iterationMaxFaces = previous && previous.faceCount >= exports.MIN_MEANINGFUL_FACES
            ? Math.min(effectiveMaxFaces, previous.faceCount * exports.AVALANCHE_RATIO + exports.AVALANCHE_MIN_ABSOLUTE_GAIN + 1)
            : effectiveMaxFaces;
        const selection = (0, concavity_js_1.concavityGrow)(adj, analysis, seedFace, { level, concaveThresholdDeg: threshold, maxFaces: iterationMaxFaces });
        if (selection.flooded) {
            return previous && previous.faceCount >= exports.MIN_MEANINGFUL_FACES ? previous : null;
        }
        if (previous) {
            const growthRatio = selection.faceCount / Math.max(previous.faceCount, 1);
            const absoluteGain = selection.faceCount - previous.faceCount;
            if (growthRatio > exports.AVALANCHE_RATIO && absoluteGain > exports.AVALANCHE_MIN_ABSOLUTE_GAIN) {
                if (previous.faceCount >= exports.MIN_MEANINGFUL_FACES)
                    return previous;
                previous = selection;
                stableStreak = 0;
                continue;
            }
            if (growthRatio < exports.PLATEAU_GROWTH_RATIO) {
                stableStreak++;
                if (stableStreak >= exports.PLATEAU_STREAK_TO_STOP && selection.faceCount >= exports.MIN_MEANINGFUL_FACES) {
                    return selection;
                }
            }
            else {
                stableStreak = 0;
            }
        }
        previous = selection;
    }
    return previous && previous.faceCount >= exports.MIN_MEANINGFUL_FACES ? previous : null;
}
},
function(module,exports,require){"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.facesNearlyEqual = facesNearlyEqual;
function facesNearlyEqual(a, b) {
    const larger = Math.max(a.length, b.length, 1);
    if (Math.abs(a.length - b.length) / larger >= 0.02)
        return false;
    let i = 0;
    let j = 0;
    let diff = 0;
    while (i < a.length && j < b.length) {
        const av = a[i];
        const bv = b[j];
        if (av === bv) {
            i++;
            j++;
        }
        else if (av < bv) {
            diff++;
            i++;
        }
        else {
            diff++;
            j++;
        }
    }
    diff += a.length - i + (b.length - j);
    const maxSize = Math.max(a.length, b.length, 1);
    return diff / maxSize < 0.02;
}
},
function(module,exports,require){"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.planeFitGrow = planeFitGrow;
const adjacency_js_1 = require(0);
const errors_js_1 = require(5);
const boundary_js_1 = require(10);
const rings_js_1 = require(14);
function assertValidFace(faceCount, face) {
    if (!Number.isInteger(face) || face < 0 || face >= faceCount) {
        throw new errors_js_1.RegionError('UNKNOWN_FACE', `Face ${face} liegt ausserhalb des Meshes (faceCount=${faceCount})`);
    }
}
function fitPlaneLeastSquares(mesh, faceIds) {
    const vertexIds = new Set();
    for (const face of faceIds) {
        vertexIds.add(mesh.indices[face * 3]);
        vertexIds.add(mesh.indices[face * 3 + 1]);
        vertexIds.add(mesh.indices[face * 3 + 2]);
    }
    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (const v of vertexIds) {
        cx += mesh.positions[v * 3];
        cy += mesh.positions[v * 3 + 1];
        cz += mesh.positions[v * 3 + 2];
    }
    const n = Math.max(vertexIds.size, 1);
    cx /= n;
    cy /= n;
    cz /= n;
    let xx = 0;
    let xy = 0;
    let xz = 0;
    let yy = 0;
    let yz = 0;
    let zz = 0;
    for (const v of vertexIds) {
        const dx = mesh.positions[v * 3] - cx;
        const dy = mesh.positions[v * 3 + 1] - cy;
        const dz = mesh.positions[v * 3 + 2] - cz;
        xx += dx * dx;
        xy += dx * dy;
        xz += dx * dz;
        yy += dy * dy;
        yz += dy * dz;
        zz += dz * dz;
    }
    const normal = smallestEigenvector(xx, xy, xz, yy, yz, zz);
    return { origin: [cx, cy, cz], normal };
}
function smallestEigenvector(xx, xy, xz, yy, yz, zz) {
    const trace = xx + yy + zz;
    const q = trace / 3;
    const dxx = xx - q;
    const dyy = yy - q;
    const dzz = zz - q;
    const p2 = dxx * dxx + dyy * dyy + dzz * dzz + 2 * (xy * xy + xz * xz + yz * yz);
    const p = Math.sqrt(Math.max(p2, 0) / 6);
    if (p < 1e-12) {
        return [0, 0, 1];
    }
    const inv = 1 / p;
    const bxx = dxx * inv;
    const byy = dyy * inv;
    const bzz = dzz * inv;
    const bxy = xy * inv;
    const bxz = xz * inv;
    const byz = yz * inv;
    const det = bxx * (byy * bzz - byz * byz) - bxy * (bxy * bzz - byz * bxz) + bxz * (bxy * byz - byy * bxz);
    const r = Math.min(1, Math.max(-1, det / 2));
    const phi = Math.acos(r) / 3;
    const lambdaMin = q + 2 * p * Math.cos(phi + (2 * Math.PI) / 3);
    const rxx = xx - lambdaMin;
    const ryy = yy - lambdaMin;
    const rzz = zz - lambdaMin;
    const rows = [
        [rxx, xy, xz],
        [xy, ryy, yz],
        [xz, yz, rzz],
    ];
    let best = [0, 0, 1];
    let bestLenSq = -1;
    for (let i = 0; i < 3; i++) {
        for (let j = i + 1; j < 3; j++) {
            const a = rows[i];
            const b = rows[j];
            const cx = a[1] * b[2] - a[2] * b[1];
            const cy = a[2] * b[0] - a[0] * b[2];
            const cz = a[0] * b[1] - a[1] * b[0];
            const lenSq = cx * cx + cy * cy + cz * cz;
            if (lenSq > bestLenSq) {
                bestLenSq = lenSq;
                best = [cx, cy, cz];
            }
        }
    }
    if (bestLenSq < 1e-20)
        return [0, 0, 1];
    const len = Math.sqrt(bestLenSq);
    return [best[0] / len, best[1] / len, best[2] / len];
}
function faceCentroid(mesh, face) {
    const i0 = mesh.indices[face * 3];
    const i1 = mesh.indices[face * 3 + 1];
    const i2 = mesh.indices[face * 3 + 2];
    return [
        (mesh.positions[i0 * 3] + mesh.positions[i1 * 3] + mesh.positions[i2 * 3]) / 3,
        (mesh.positions[i0 * 3 + 1] + mesh.positions[i1 * 3 + 1] + mesh.positions[i2 * 3 + 1]) / 3,
        (mesh.positions[i0 * 3 + 2] + mesh.positions[i1 * 3 + 2] + mesh.positions[i2 * 3 + 2]) / 3,
    ];
}
function faceMatchesPlane(mesh, adj, face, plane, tolerance, maxNormalDeg) {
    const c = faceCentroid(mesh, face);
    const dist = Math.abs((c[0] - plane.origin[0]) * plane.normal[0] + (c[1] - plane.origin[1]) * plane.normal[1] + (c[2] - plane.origin[2]) * plane.normal[2]);
    if (dist > tolerance)
        return false;
    const n = (0, adjacency_js_1.getFaceNormal)(adj, face);
    const dot = n[0] * plane.normal[0] + n[1] * plane.normal[1] + n[2] * plane.normal[2];
    const angleDeg = (Math.acos(Math.min(1, Math.max(-1, Math.abs(dot)))) * 180) / Math.PI;
    return angleDeg <= maxNormalDeg;
}
function growAlongPlane(mesh, adj, seedFace, plane, tolerance, maxNormalDeg, maxFaces) {
    const visited = new Uint8Array(adj.faceCount);
    visited[seedFace] = 1;
    const stack = [seedFace];
    const selected = [];
    let flooded = false;
    while (stack.length > 0) {
        const face = stack.pop();
        selected.push(face);
        if (selected.length >= maxFaces) {
            flooded = true;
            break;
        }
        for (let slot = 0; slot < 3; slot++) {
            const n = adj.neighbors[face * 3 + slot];
            if (n === undefined || n < 0 || visited[n])
                continue;
            if (!faceMatchesPlane(mesh, adj, n, plane, tolerance, maxNormalDeg))
                continue;
            visited[n] = 1;
            stack.push(n);
        }
    }
    return { faceIds: Uint32Array.from(selected.sort((a, b) => a - b)), flooded };
}
function averageFaceNormal(adj, faceIds) {
    let sx = 0;
    let sy = 0;
    let sz = 0;
    for (const face of faceIds) {
        const n = (0, adjacency_js_1.getFaceNormal)(adj, face);
        sx += n[0];
        sy += n[1];
        sz += n[2];
    }
    return [sx, sy, sz];
}
function planeFitGrow(adj, mesh, seedFace, opts) {
    assertValidFace(adj.faceCount, seedFace);
    const tolerance = opts?.tolerance ?? 0.3;
    const maxNormalDeg = opts?.maxNormalDeg ?? 20;
    const maxFaces = adj.faceCount;
    const seedNormal = (0, adjacency_js_1.getFaceNormal)(adj, seedFace);
    const candidateNeighborhood = (0, rings_js_1.growRing)(adj, Uint32Array.from([seedFace]), 2);
    const filtered = [];
    for (const face of candidateNeighborhood) {
        const n = (0, adjacency_js_1.getFaceNormal)(adj, face);
        const dot = n[0] * seedNormal[0] + n[1] * seedNormal[1] + n[2] * seedNormal[2];
        if (dot > Math.SQRT1_2)
            filtered.push(face);
    }
    const seedNeighborhood = filtered.length >= 3 ? Uint32Array.from(filtered) : Uint32Array.from([seedFace]);
    let plane = fitPlaneLeastSquares(mesh, seedNeighborhood);
    let grown = growAlongPlane(mesh, adj, seedFace, plane, tolerance, maxNormalDeg, maxFaces);
    if (grown.faceIds.length >= 3) {
        plane = fitPlaneLeastSquares(mesh, grown.faceIds);
        grown = growAlongPlane(mesh, adj, seedFace, plane, tolerance, maxNormalDeg, maxFaces);
    }
    const orientation = averageFaceNormal(adj, grown.faceIds);
    const alignment = orientation[0] * plane.normal[0] + orientation[1] * plane.normal[1] + orientation[2] * plane.normal[2];
    const normal = alignment < 0 ? [-plane.normal[0], -plane.normal[1], -plane.normal[2]] : plane.normal;
    const boundaryLength = (0, boundary_js_1.computeBoundaryLength)(mesh.indices, mesh.positions, adj, grown.faceIds);
    return {
        faceIds: grown.faceIds,
        faceCount: grown.faceIds.length,
        boundaryLength,
        flooded: grown.flooded,
        plane: { origin: plane.origin, normal },
    };
}
},
function(module,exports,require){"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.growRing = growRing;
exports.shrinkRing = shrinkRing;
function sortedUnique(faces) {
    return Uint32Array.from(Array.from(faces).sort((a, b) => a - b));
}
function growRing(adj, faceIds, rings) {
    let current = new Set(faceIds);
    for (let r = 0; r < rings; r++) {
        const next = new Set(current);
        for (const face of current) {
            for (let slot = 0; slot < 3; slot++) {
                const n = adj.neighbors[face * 3 + slot];
                if (n !== undefined && n >= 0)
                    next.add(n);
            }
        }
        current = next;
    }
    return sortedUnique(current);
}
function shrinkRing(adj, faceIds, rings) {
    const current = new Set(faceIds);
    for (let r = 0; r < rings; r++) {
        const boundary = [];
        for (const face of current) {
            let isBoundary = false;
            for (let slot = 0; slot < 3; slot++) {
                const n = adj.neighbors[face * 3 + slot];
                if (n === undefined || n < 0 || !current.has(n)) {
                    isBoundary = true;
                    break;
                }
            }
            if (isBoundary)
                boundary.push(face);
        }
        for (const face of boundary)
            current.delete(face);
    }
    return sortedUnique(current);
}
},
function(module,exports,require){"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GAP_BRIDGE_MAX_STEPS_PER_GAP = exports.GAP_BRIDGE_FACTOR = void 0;
exports.ringBridge = ringBridge;
exports.gapBridgeTargets = gapBridgeTargets;
const visited_scratch_js_1 = require(7);
function ringBridge(adj, seedFaceIds, targetCounts, largerFaceCount) {
    if (targetCounts.length === 0)
        return [];
    const visited = (0, visited_scratch_js_1.acquireVisitedScratch)(adj.faceCount);
    const touched = new Uint32Array(adj.faceCount);
    let touchedLen = 0;
    const queue = [];
    for (const face of seedFaceIds) {
        if (!visited[face]) {
            visited[face] = 1;
            touched[touchedLen] = face;
            touchedLen++;
            queue.push(face);
        }
    }
    const results = [];
    let nextTargetIndex = 0;
    let head = 0;
    while (nextTargetIndex < targetCounts.length && touchedLen < largerFaceCount && head < queue.length) {
        const face = queue[head];
        head++;
        for (let slot = 0; slot < 3; slot++) {
            const n = adj.neighbors[face * 3 + slot];
            if (n === undefined || n < 0 || visited[n])
                continue;
            visited[n] = 1;
            touched[touchedLen] = n;
            touchedLen++;
            queue.push(n);
            while (nextTargetIndex < targetCounts.length && touchedLen >= targetCounts[nextTargetIndex]) {
                const snapshot = touched.slice(0, touchedLen);
                snapshot.sort();
                results.push(snapshot);
                nextTargetIndex++;
            }
            if (touchedLen >= largerFaceCount)
                break;
        }
    }
    for (let i = 0; i < touchedLen; i++)
        visited[touched[i]] = 0;
    return results;
}
exports.GAP_BRIDGE_FACTOR = 1.6;
exports.GAP_BRIDGE_MAX_STEPS_PER_GAP = 10;
function gapBridgeTargets(smallerFaceCount, largerFaceCount) {
    const ratio = largerFaceCount / smallerFaceCount;
    if (ratio <= exports.GAP_BRIDGE_FACTOR)
        return [];
    const steps = Math.min(exports.GAP_BRIDGE_MAX_STEPS_PER_GAP, Math.ceil(Math.log(ratio) / Math.log(exports.GAP_BRIDGE_FACTOR)) - 1);
    if (steps < 1)
        return [];
    const targets = [];
    for (let s = 1; s <= steps; s++) {
        const target = Math.round(smallerFaceCount * Math.pow(ratio, s / (steps + 1)));
        if (target > smallerFaceCount && target < largerFaceCount)
            targets.push(target);
    }
    return targets;
}
},
function(module,exports,require){"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AreaCandidateCache = exports.AreaStepDebounce = exports.AREA_STEP_NONE_LABEL = exports.AREA_6C_MIN_RATIO = exports.AREA_PLATEAU_FACTOR = exports.AREA_ZERO_MAX_RATIO = exports.AREA_NOISE_RATIO_WHOLE_MESH = exports.AREA_WHOLE_MESH_RATIO = exports.AREA_NOISE_RATIO = exports.AREA_NONE_TEXT = exports.AreaAnalyzingRetry = exports.AREA_UNAVAILABLE_TEXT = exports.AREA_ANALYZING_MAX_MS = exports.AREA_ANALYZING_MAX_RETRIES = exports.AREA_ANALYZING_RETRY_MS = exports.AREA_ANALYZING_TEXT = exports.AREA_REQUEST_TIMEOUT = exports.AREA_REQUEST_WATCHDOG_MS = exports.AREA_REQUEST_TIMEOUT_MS = exports.AREA_STEP_APPLY_MS = exports.AREA_STEP_WHEEL_STEP = exports.DEFAULT_AREA_STEP = exports.AREA_HOVER_DEBOUNCE_MS = void 0;
exports.componentLabelsOf = componentLabelsOf;
exports.withAreaRequestTimeout = withAreaRequestTimeout;
exports.areaEnvironment = areaEnvironment;
exports.areaNoiseFloor = areaNoiseFloor;
exports.areaZeroCap = areaZeroCap;
exports.areaZeroIndex = areaZeroIndex;
exports.roundAreaStep = roundAreaStep;
exports.clampAreaStep = clampAreaStep;
exports.areaIndexForStep = areaIndexForStep;
exports.candidateAtStep = candidateAtStep;
exports.areaStepLabel = areaStepLabel;
exports.formatFaceCount = formatFaceCount;
exports.areaStatusText = areaStatusText;
exports.areaWheelAction = areaWheelAction;
exports.areaTwoFingerAction = areaTwoFingerAction;
function componentLabelsOf(lookup, meshId) {
    if (!lookup)
        return undefined;
    if (lookup instanceof Map)
        return lookup.get(meshId);
    return lookup[meshId];
}
exports.AREA_HOVER_DEBOUNCE_MS = 60;
exports.DEFAULT_AREA_STEP = 0;
exports.AREA_STEP_WHEEL_STEP = 1;
exports.AREA_STEP_APPLY_MS = 180;
exports.AREA_REQUEST_TIMEOUT_MS = 5_000;
exports.AREA_REQUEST_WATCHDOG_MS = exports.AREA_REQUEST_TIMEOUT_MS * 2 + 1_000;
exports.AREA_REQUEST_TIMEOUT = Symbol('area-request-timeout');
function withAreaRequestTimeout(promise, timeoutMs = exports.AREA_REQUEST_TIMEOUT_MS) {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => resolve(exports.AREA_REQUEST_TIMEOUT), timeoutMs);
        promise.then((value) => {
            clearTimeout(timer);
            resolve(value);
        }, (error) => {
            clearTimeout(timer);
            reject(error);
        });
    });
}
exports.AREA_ANALYZING_TEXT = 'Bereiche werden analysiert …';
exports.AREA_ANALYZING_RETRY_MS = 400;
exports.AREA_ANALYZING_MAX_RETRIES = 25;
exports.AREA_ANALYZING_MAX_MS = 10_000;
exports.AREA_UNAVAILABLE_TEXT = 'Bereichsanalyse nicht verfügbar – Maus bewegen für einen neuen Versuch';
class AreaAnalyzingRetry {
    intervalMs;
    maxAttempts;
    maxTotalMs;
    nextAt = null;
    deadline = null;
    inFlight = false;
    attempts = 0;
    constructor(intervalMs = exports.AREA_ANALYZING_RETRY_MS, maxAttempts = exports.AREA_ANALYZING_MAX_RETRIES, maxTotalMs = exports.AREA_ANALYZING_MAX_MS) {
        this.intervalMs = intervalMs;
        this.maxAttempts = maxAttempts;
        this.maxTotalMs = maxTotalMs;
    }
    get active() {
        return this.nextAt !== null;
    }
    start(now) {
        this.attempts = 0;
        this.inFlight = false;
        this.nextAt = now + this.intervalMs;
        this.deadline = now + this.maxTotalMs;
    }
    again(now) {
        if (this.nextAt === null) {
            this.start(now);
            return;
        }
        this.inFlight = false;
        this.nextAt = now + this.intervalMs;
    }
    due(now) {
        if (this.nextAt === null)
            return null;
        if (this.deadline !== null && now >= this.deadline) {
            this.clear();
            return 'give-up';
        }
        if (this.inFlight || now < this.nextAt)
            return null;
        if (this.attempts >= this.maxAttempts) {
            this.clear();
            return 'give-up';
        }
        this.attempts++;
        this.inFlight = true;
        return 'retry';
    }
    clear() {
        this.nextAt = null;
        this.deadline = null;
        this.inFlight = false;
        this.attempts = 0;
    }
}
exports.AreaAnalyzingRetry = AreaAnalyzingRetry;
exports.AREA_NONE_TEXT = 'Keine Form erkannt – Bereich zeichnen';
const FINE_SHAPE_LABEL = 'Form (fein)';
exports.AREA_NOISE_RATIO = 0.05;
exports.AREA_WHOLE_MESH_RATIO = 0.95;
exports.AREA_NOISE_RATIO_WHOLE_MESH = 0.005;
exports.AREA_ZERO_MAX_RATIO = 0.25;
exports.AREA_PLATEAU_FACTOR = 2;
exports.AREA_6C_MIN_RATIO = 0.0025;
function areaTotalFaces(candidates, totalFaceCount) {
    if (typeof totalFaceCount === 'number' && totalFaceCount > 0)
        return totalFaceCount;
    return candidates.length > 0 ? candidates[candidates.length - 1].faceCount : 0;
}
function areaEnvironment(candidates, totalFaceCount) {
    const total = areaTotalFaces(candidates, totalFaceCount);
    for (const candidate of candidates) {
        if (candidate.kind !== 'color-patch' && candidate.kind !== 'color' && candidate.kind !== 'shell')
            continue;
        if (total > 0 && candidate.faceCount >= total * exports.AREA_WHOLE_MESH_RATIO)
            continue;
        return candidate.faceCount;
    }
    return 0;
}
function areaNoiseFloor(candidates, totalFaceCount) {
    const environment = areaEnvironment(candidates, totalFaceCount);
    if (environment > 0)
        return environment * exports.AREA_NOISE_RATIO;
    return areaTotalFaces(candidates, totalFaceCount) * exports.AREA_NOISE_RATIO_WHOLE_MESH;
}
function areaZeroCap(candidates, totalFaceCount) {
    const total = areaTotalFaces(candidates, totalFaceCount);
    if (areaEnvironment(candidates, totalFaceCount) > 0)
        return total;
    return total * exports.AREA_ZERO_MAX_RATIO;
}
function confirmedShapeIndex(candidates, group) {
    for (let k = 0; k < group.length; k++) {
        const faces = candidates[group[k]].faceCount;
        const previous = k > 0 ? candidates[group[k - 1]].faceCount : 0;
        const next = k + 1 < group.length ? candidates[group[k + 1]].faceCount : 0;
        const confirmedBelow = previous > 0 && faces <= previous * exports.AREA_PLATEAU_FACTOR;
        const confirmedAbove = next > 0 && next <= faces * exports.AREA_PLATEAU_FACTOR;
        if (confirmedBelow || confirmedAbove)
            return group[k];
    }
    return -1;
}
function areaZeroIndex(candidates, totalFaceCount) {
    const n = candidates.length;
    if (n === 0)
        return -1;
    const floor = areaNoiseFloor(candidates, totalFaceCount);
    const cap = areaZeroCap(candidates, totalFaceCount);
    const shapes = [];
    const fineShapes = [];
    const others = [];
    for (let i = 0; i < n; i++) {
        const candidate = candidates[i];
        if (candidate.bridged === true)
            continue;
        if (candidate.faceCount < floor)
            continue;
        if (candidate.kind !== 'shape')
            others.push(i);
        else if (candidate.label === FINE_SHAPE_LABEL)
            fineShapes.push(i);
        else
            shapes.push(i);
    }
    const underCap = (group) => group.filter((i) => candidates[i].faceCount <= cap);
    const shapesUnderCap = underCap(shapes);
    const confirmedUnderCap = confirmedShapeIndex(candidates, shapesUnderCap);
    if (confirmedUnderCap >= 0)
        return confirmedUnderCap;
    if (shapesUnderCap.length > 0)
        return shapesUnderCap[0];
    const confirmed = confirmedShapeIndex(candidates, shapes);
    if (confirmed >= 0)
        return confirmed;
    if (shapes.length > 0)
        return shapes[0];
    const fineUnderCap = underCap(fineShapes);
    if (fineUnderCap.length > 0)
        return fineUnderCap[0];
    if (fineShapes.length > 0)
        return fineShapes[0];
    const belowFloorShapes = [];
    for (let i = 0; i < n; i++) {
        const candidate = candidates[i];
        if (candidate.bridged === true)
            continue;
        if (candidate.kind !== 'shape' || candidate.label === FINE_SHAPE_LABEL)
            continue;
        belowFloorShapes.push(i);
    }
    const confirmedBelowFloor = confirmedShapeIndex(candidates, underCap(belowFloorShapes));
    if (confirmedBelowFloor >= 0)
        return confirmedBelowFloor;
    const minFaces = areaTotalFaces(candidates, totalFaceCount) * exports.AREA_6C_MIN_RATIO;
    for (let k = 0; k < belowFloorShapes.length; k++) {
        const i = belowFloorShapes[k];
        const faces = candidates[i].faceCount;
        if (faces > cap || faces < minFaces)
            continue;
        for (let j = i - 1; j >= 0; j--) {
            const c = candidates[j];
            if (c.bridged === true)
                continue;
            if (c.kind === 'shape' && c.label === FINE_SHAPE_LABEL && faces <= c.faceCount * exports.AREA_PLATEAU_FACTOR)
                return i;
            break;
        }
    }
    const othersUnderCap = underCap(others);
    if (othersUnderCap.length > 0)
        return othersUnderCap[0];
    for (let i = n - 1; i >= 0; i--) {
        const candidate = candidates[i];
        if (candidate.bridged !== true && candidate.faceCount <= cap)
            return i;
    }
    for (let i = 0; i < n; i++) {
        if (candidates[i].bridged !== true)
            return i;
    }
    return n - 1;
}
function roundAreaStep(value) {
    if (!Number.isFinite(value))
        return exports.DEFAULT_AREA_STEP;
    return Math.round(Number(value));
}
function clampAreaStep(candidates, step, totalFaceCount) {
    const value = roundAreaStep(step);
    const n = candidates.length;
    if (n === 0)
        return value;
    const zero = areaZeroIndex(candidates, totalFaceCount);
    if (zero < 0)
        return value;
    return Math.min(Math.max(value, -zero), n - 1 - zero);
}
function areaIndexForStep(candidates, step, totalFaceCount) {
    const n = candidates.length;
    if (n === 0)
        return -1;
    const zero = areaZeroIndex(candidates, totalFaceCount);
    if (zero < 0)
        return -1;
    return Math.min(Math.max(zero + roundAreaStep(step), 0), n - 1);
}
function candidateAtStep(candidates, step, totalFaceCount) {
    const index = areaIndexForStep(candidates, step, totalFaceCount);
    return index < 0 ? null : (candidates[index] ?? null);
}
function areaStepLabel(candidates, step, totalFaceCount) {
    const index = areaIndexForStep(candidates, step, totalFaceCount);
    if (index < 0)
        return exports.AREA_STEP_NONE_LABEL;
    const candidate = candidates[index];
    const zero = areaZeroIndex(candidates, totalFaceCount);
    const offset = index - zero;
    const name = AREA_KIND_LABEL[candidate.kind];
    if (candidate.kind !== 'shape' && candidate.kind !== 'plane')
        return name;
    if (offset === 0)
        return name;
    return `${name} ${offset > 0 ? '+' : '−'}${Math.abs(offset)}`;
}
const AREA_KIND_LABEL = {
    plane: 'Fläche',
    shape: 'Form',
    'color-patch': 'Farbfleck',
    color: 'ganze Farbe',
    shell: 'ganze Schale',
};
exports.AREA_STEP_NONE_LABEL = '–';
function formatFaceCount(count) {
    const digits = String(Math.max(0, Math.trunc(count)));
    let out = '';
    for (let i = 0; i < digits.length; i++) {
        if (i > 0 && (digits.length - i) % 3 === 0)
            out += ' ';
        out += digits[i];
    }
    return out;
}
function areaStatusText(candidate, stepLabel) {
    if (!candidate)
        return `Bereich: – · ${stepLabel}`;
    const faces = `${formatFaceCount(candidate.faceCount)} Fläche${candidate.faceCount === 1 ? '' : 'n'}`;
    return `Bereich: ${candidate.label} · ${faces} · ${stepLabel}`;
}
function areaWheelAction(input) {
    if (input.ctrlKey || input.metaKey || input.altKey || input.shiftKey)
        return { kind: 'zoom' };
    if (input.deltaY === 0)
        return { kind: 'ignore' };
    if (!input.hitsModel)
        return { kind: 'zoom' };
    return { kind: 'step', direction: input.deltaY > 0 ? 1 : -1 };
}
function areaTwoFingerAction(hitsModel, step) {
    if (!hitsModel)
        return { kind: 'camera' };
    if (step.mode === 'zoom')
        return { kind: 'zoom', scale: step.zoomScale };
    if (step.mode === 'level')
        return { kind: 'step', steps: step.levelSteps };
    return { kind: 'camera' };
}
class AreaStepDebounce {
    pendingAt = null;
    requests = 0;
    fires = 0;
    request(now) {
        this.requests++;
        this.pendingAt = now;
    }
    get pending() {
        return this.pendingAt !== null;
    }
    due(now, waitMs = exports.AREA_STEP_APPLY_MS) {
        if (this.pendingAt === null)
            return false;
        if (now - this.pendingAt < waitMs)
            return false;
        this.pendingAt = null;
        this.fires++;
        return true;
    }
    clear() {
        this.pendingAt = null;
    }
}
exports.AreaStepDebounce = AreaStepDebounce;
class AreaCandidateCache {
    limit;
    entries = new Map();
    hits = 0;
    misses = 0;
    constructor(limit = 16) {
        this.limit = limit;
    }
    static key(meshId, faceId) {
        return `${meshId}:${faceId}`;
    }
    get(meshId, faceId) {
        const key = AreaCandidateCache.key(meshId, faceId);
        const found = this.entries.get(key);
        if (found === undefined) {
            this.misses++;
            return undefined;
        }
        this.entries.delete(key);
        this.entries.set(key, found);
        this.hits++;
        return found;
    }
    set(meshId, faceId, candidates) {
        const key = AreaCandidateCache.key(meshId, faceId);
        this.entries.delete(key);
        this.entries.set(key, candidates);
        while (this.entries.size > this.limit) {
            const oldest = this.entries.keys().next();
            if (oldest.done)
                break;
            this.entries.delete(oldest.value);
        }
    }
    get size() {
        return this.entries.size;
    }
    clear() {
        this.entries.clear();
        this.hits = 0;
        this.misses = 0;
    }
}
exports.AreaCandidateCache = AreaCandidateCache;
}],cache=[];function req(i){if(cache[i])return cache[i].exports;let module={exports:{}};cache[i]=module;m[i](module,module.exports,req);return module.exports;}root.MeshSplitterOriginal={...req(0),...req(1),...req(4),...req(16)};})(globalThis);
