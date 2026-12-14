"""Offline R12 reference experiment, not a browser repair or release gate.
Requires NumPy and SciPy. Inputs are preclassified sections of ONE closed
outer contour, a private vertex selection and the original face colors.
Do not infer that a radial deficit is damage or use this on unclassified
openings. Collision and independent section checks are caller responsibilities.
"""
import numpy as np
from scipy.interpolate import CubicSpline, RegularGridInterpolator


def basis(z, theta):
    z, theta = np.asarray(z), np.asarray(theta)
    a = np.column_stack([np.ones(len(z)), *[f(k*theta) for k in range(1, 5)
                                            for f in (np.cos, np.sin)]])
    return np.concatenate([a, a*z[:, None], a*z[:, None]**2], axis=1)


def fit_sections(z, theta, radii, noise=.035):
    """Two independent alternating-section robust fits, in physical units."""
    z, theta, radii = map(np.asarray, (z, theta, radii))
    if (z.ndim != 1 or theta.ndim != 1 or len(z) < 10 or len(theta) < 16
            or radii.shape != (len(z), len(theta)) or not np.isfinite(radii).all()
            or not np.isfinite(z).all() or not np.isfinite(theta).all()
            or np.any(radii <= 0) or np.any(np.diff(z) <= 0) or noise <= 0):
        raise ValueError('Insufficient or invalid section evidence')
    x = basis(np.repeat((z-z.mean())/(np.ptp(z)/2), len(theta)),
              np.tile(theta, len(z)))
    y = radii.ravel()
    models = []
    for parity in (0, 1):
        train = np.repeat(np.arange(len(z)) % 2 == parity, len(theta))
        xx, yy = x[train], y[train]
        if np.linalg.matrix_rank(xx) != xx.shape[1]:
            raise ValueError('Rank-deficient contour fit')
        w = np.ones(len(yy))
        for _ in range(10):
            b = np.linalg.lstsq(xx*np.sqrt(w[:, None]), yy*np.sqrt(w), rcond=None)[0]
            err = yy-xx@b
            w = np.where(err < 0, .20, 1)/(1+(err/noise)**2)
        models.append(b)
    return np.asarray(models)


def evaluate(z, theta, section_z, models):
    """Return both predictions; never extrapolate past observed sections."""
    z, section_z = np.asarray(z), np.asarray(section_z)
    if np.any(z < section_z[0]) or np.any(z > section_z[-1]):
        raise ValueError('Extrapolation forbidden')
    return basis((z-section_z.mean())/(np.ptp(section_z)/2), theta)@models.T


def locked_vertices(vertices, faces, current, original, zlo, zhi):
    """Fix both color streams at seams and complete end-section face fans.
    Caller uses one packed flat RGB per face, sentinel 0xffffffff for mixed.
    """
    n = len(vertices)
    locked = np.zeros(n, bool)
    for colors in (current, original):
        colors = np.asarray(colors, dtype=np.uint32)
        if colors.shape != (len(faces),):
            raise ValueError('Invalid face colors')
        lo = np.full(n, 0xffffffff, np.uint32)
        hi = np.zeros(n, np.uint32)
        np.minimum.at(lo, faces.ravel(), np.repeat(colors, 3))
        np.maximum.at(hi, faces.ravel(), np.repeat(colors, 3))
        locked |= (lo != hi) | (hi == 0xffffffff)
    fz = vertices[faces, 2]
    end = ((fz.min(1) <= zlo) & (fz.max(1) >= zlo)) | ((fz.min(1) <= zhi) & (fz.max(1) >= zhi))
    locked[np.unique(faces[end])] = True
    return locked


def propose(vertices, eligible, locked, z, theta, centers, radii, models,
            *, max_shift, max_agreement, surface_tol, radial_range, taper_width,
            reserve=.007, end_margin=.05):
    """Only outward radial lifts on the selected, separately tracked contour.
    All thresholds use the coordinate units of the supplied mesh.
    """
    if min(max_shift, max_agreement, surface_tol, taper_width, reserve) <= 0:
        raise ValueError('Invalid displacement controls')
    ids = np.asarray(eligible, dtype=np.int64)
    if np.any(ids < 0) or np.any(ids >= len(vertices)) or len(np.unique(ids)) != len(ids):
        raise ValueError('Invalid selection')
    ids = ids[(vertices[ids, 2] > z[0]+end_margin) &
              (vertices[ids, 2] < z[-1]-end_margin) & ~locked[ids]]
    p = vertices[ids]
    xy = p[:, :2]-CubicSpline(z, centers, axis=0)(p[:, 2])
    r = np.linalg.norm(xy, axis=1)
    a = np.arctan2(xy[:, 1], xy[:, 0])
    pred = evaluate(p[:, 2], a, z, models)
    agreement = np.ptp(pred, axis=1)
    observed = RegularGridInterpolator((z, np.r_[theta, np.pi]),
                 np.c_[radii, radii[:, 0]], bounds_error=False, fill_value=np.nan)(np.c_[p[:, 2], a])
    taper = np.clip(np.minimum(p[:, 2]-z[0], z[-1]-p[:, 2])/taper_width, 0, 1)
    taper = taper*taper*(3-2*taper)
    move = np.maximum(0, np.minimum(pred.min(1)-r-np.maximum(reserve, agreement*.65), max_shift))*taper
    move[(~np.isfinite(observed)) | (np.abs(r-observed)>surface_tol) |
         (agreement>max_agreement) | (r<radial_range[0]) | (r>radial_range[1])] = 0
    keep = move > 0
    return ids[keep], np.c_[xy[keep]/r[keep, None], np.zeros(keep.sum())]*move[keep, None]


def guard(vertices, faces, ids, delta):
    """Exact Float32 final positions; back off entire offending face fans.
    Reject if the final guard fails. This is not a self-intersection proof.
    """
    ids, delta = np.asarray(ids), np.asarray(delta)
    out = vertices.copy()
    if not len(ids):
        return out
    shifts = np.zeros_like(vertices)
    shifts[ids] = delta
    ff = faces[np.any(np.isin(faces, ids), axis=1)]
    old = vertices[ff]
    n = np.cross(old[:, 1]-old[:, 0], old[:, 2]-old[:, 0])
    area = np.linalg.norm(n, axis=1)
    if np.any(area < 1e-12):
        raise ValueError('Degenerate original incident face')
    q0 = 2*np.sqrt(3)*area/np.sum((old-np.roll(old, -1, axis=1))**2, axis=(1, 2))
    def checked():
        out[ids] = (vertices[ids]+shifts[ids]).astype(np.float32)
        new = out[ff]
        nn = np.cross(new[:, 1]-new[:, 0], new[:, 2]-new[:, 0])
        a = np.linalg.norm(nn, axis=1)
        q = 2*np.sqrt(3)*a/np.sum((new-np.roll(new, -1, axis=1))**2, axis=(1, 2))
        cos = (nn*n).sum(1)/np.maximum(a*area, 1e-30)
        return (a<.7*area)|(a>1.45*area)|(cos<.90)|(q<.80*q0)|~np.isfinite(q)
    for _ in range(20):
        bad = checked()
        if not bad.any():
            return out
        shifts[np.unique(ff[bad])] *= .5
    shifts[np.unique(ff[bad])] = 0
    if checked().any():
        raise ValueError('No safe geometry under incident-face guard')
    return out
