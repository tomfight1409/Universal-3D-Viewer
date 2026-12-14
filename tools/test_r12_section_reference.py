import unittest
import numpy as np
from r12_section_reference import fit_sections, evaluate, locked_vertices, propose, guard


class SectionReferenceTests(unittest.TestCase):
    def setUp(self):
        self.z = np.linspace(0, 4, 22)
        self.theta = np.linspace(-np.pi, np.pi, 180, endpoint=False)
        self.r = 0.6 + 0.03*np.cos(2*self.theta)[None, :] + 0.02*self.z[:, None]
        self.models = fit_sections(self.z, self.theta, self.r)

    def test_independent_smooth_profiles(self):
        zz = np.repeat(self.z, len(self.theta))
        tt = np.tile(self.theta, len(self.z))
        np.testing.assert_allclose(evaluate(zz, tt, self.z, self.models),
                                   np.repeat(self.r.ravel()[:, None], 2, axis=1), atol=1e-10)
        with self.assertRaises(ValueError):
            evaluate(np.array([-0.01]), np.array([0.]), self.z, self.models)

    def test_missing_section_refused(self):
        r = self.r.copy()
        r[3, 5] = np.nan
        with self.assertRaises(ValueError):
            fit_sections(self.z, self.theta, r)

    def test_end_faces_and_both_color_seams_locked(self):
        v = np.array([[0,0,0],[1,0,1],[0,1,1],[1,1,2],[0,2,2],[2,2,2]],float)
        f = np.array([[0,1,2],[1,3,2],[2,3,4],[3,4,5]])
        lock = locked_vertices(v,f,[1,1,1,1],[1,1,2,2],.5,3.)
        np.testing.assert_array_equal(lock,[True,True,True,True,False,False])

    def test_outward_proposal_and_unselected_neighbor(self):
        # Known synthetic contour, with a depression in measured radii.
        z = self.z; t = self.theta; r = self.r.copy()
        r[9:13,88:93] -= .05
        p = np.array([[self.r[10,90]-.05,0,z[10]], [2,0,z[10]]])
        ids,d = propose(p,[0],np.zeros(2,bool),z,t,np.zeros((len(z),2)),r,self.models,
                         max_shift=.035,max_agreement=.025,surface_tol=.022,radial_range=(.2,.9),taper_width=.45)
        np.testing.assert_array_equal(ids,[0]);self.assertGreater(d[0,0],.02)
        self.assertEqual(d[0,2],0.)

    def test_guard_does_not_move_unselected(self):
        v=np.array([[0.,0.,0.],[1,0,0],[0,1,0],[3,0,0]],float)
        f=np.array([[0,1,2]])
        out=guard(v,f,np.array([0]),np.array([[.02,.02,.02]]))
        np.testing.assert_array_equal(out[1:],v[1:]);self.assertGreater(out[0,2],0)


if __name__ == '__main__':
    unittest.main()
