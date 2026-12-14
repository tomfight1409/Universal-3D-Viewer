"""Offline edge refinement for an already classified, closed contour.
Caller supplies a geometric paired-sample comparison and full post-validation.
No automatic damage classification, opening protection or collision guarantee.
"""
from collections import defaultdict
import numpy as np


def quality(t):
    n = np.cross(t[:, 1]-t[:, 0], t[:, 2]-t[:, 0])
    area = np.linalg.norm(n, axis=1)
    q = 2*np.sqrt(3)*area/np.sum((t-np.roll(t, -1, axis=1))**2, axis=(1, 2))
    return q, n, area


def refine(vertices, faces, eligible, material, compare):
    """One disjoint pass; compare(old,new) returns signed sample gains or None.

    Material keys must encode both color streams and all per-face paint data.
    Eligible mask must exclude unsupported geometry, ends, and protected points.
    Input arrays remain unchanged. Caller must independently check the final mesh.
    """
    v, f, eligible = np.asarray(vertices), np.asarray(faces), np.asarray(eligible, bool)
    if eligible.shape != (len(v),) or len(material) != len(f):
        raise ValueError('Invalid mask or material keys')
    adj = np.flatnonzero(eligible[f].any(1))
    local = np.flatnonzero(eligible[f].all(1))
    lock = np.zeros(len(v), bool)
    first, incidence = {}, defaultdict(int)
    for i in adj:
        for p in f[i]:
            if eligible[p]:
                if p in first and first[p] != material[i]:
                    lock[p] = True
                else:
                    first[p] = material[i]
        for a,b in zip(f[i], np.roll(f[i], -1)):
            incidence[tuple(sorted((int(a),int(b))))] += 1
    edges = defaultdict(list)
    for i in local[~lock[f[local]].any(1)]:
        t = f[i]
        for k in range(3):
            a,b,c = map(int,(t[k],t[(k+1)%3],t[(k+2)%3]))
            edges[tuple(sorted((a,b)))].append((int(i),a,b,c))
    candidates = []
    for key,pair in edges.items():
        if len(pair) != 2 or incidence[key] != 2:
            continue
        (i,a,b,c),(j,x,y,d) = pair
        if x != b or y != a or c == d or material[i] != material[j] or tuple(sorted((c,d))) in incidence:
            continue
        old = v[f[[i,j]]]; nf = np.array([[c,d,b],[d,c,a]]); new = v[nf]
        q,n,ar = quality(old); q2,n2,ar2 = quality(new)
        if not np.isfinite(np.r_[q,q2]).all() or min(ar)<=0 or min(ar2)<=0:
            continue
        if min(q2) < max(.18,1.12*min(q)) or min(q2)-min(q) < .025:
            continue
        normal = n.sum(0); normal /= max(np.linalg.norm(normal),1e-30)
        if (n2@normal < .94*ar2).any() or (n@normal < .8*ar).any() or not .9 <= ar2.sum()/ar.sum() <= 1.12:
            continue
        gain = compare(old,new)
        if gain is None:
            continue
        gain = np.asarray(gain)
        if not gain.size or not np.isfinite(gain).all() or gain.min() < -.0005 or gain.max() < .0003 or gain.mean() < .00005:
            continue
        candidates.append((float(gain.mean()),float(min(q2)-min(q)),i,j,nf,(a,b,c,d)))
    candidates.sort(key=lambda c:(c[0],c[1]),reverse=True)
    out = f.copy(); used = set()
    for _,_,i,j,nf,points in candidates:
        if any(p in used for p in points):
            continue
        out[[i,j]] = nf; used.update(points)
    return out
