import unittest
import numpy as np
from r12_edge_refinement import refine,quality

class EdgeTests(unittest.TestCase):
    def setUp(self):
        self.v=np.array([[0,0,0],[2,0,0],[2,1,0],[.2,.3,0]],float)
        self.f=np.array([[0,1,2],[0,2,3]])
        self.ok=np.ones(4,bool)
    def test_flip_keeps_boundary_and_improves_quality(self):
        # Synthetic comparator tests arbitration, not actual radial heights.
        g=refine(self.v,self.f,self.ok,[1,1],lambda a,b:[.001])
        self.assertFalse(np.array_equal(g,self.f))
        self.assertGreater(min(quality(self.v[g])[0]),min(quality(self.v[self.f])[0]))
        np.testing.assert_array_equal(self.f,[[0,1,2],[0,2,3]])
    def test_protection_and_color(self):
        for mask,colors in [(self.ok,[1,2]),(np.array([1,1,1,0],bool),[1,1])]:
            np.testing.assert_array_equal(refine(self.v,self.f,mask,colors,lambda a,b:[.001]),self.f)
    def test_failed_comparison(self):
        for evidence in [None,[-.001,.003],[float('nan')],[]]:
            np.testing.assert_array_equal(refine(self.v,self.f,self.ok,[1,1],lambda a,b:evidence),self.f)

if __name__=='__main__':unittest.main()
