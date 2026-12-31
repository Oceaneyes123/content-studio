import unittest

import numpy as np

from voice.sentence_pitch import edges, sentences


class SentencePitchTest(unittest.TestCase):
    def test_grouping(self):
        words = [{"word": w} for w in 'Linggo, tanghali. “Bakit?” Kaya… Pero'.split()]
        self.assertEqual([len(g) for g in sentences(words)], [2, 1, 1, 1])

    def test_edges_exclude_silence_and_neighbors(self):
        hz = np.repeat([300, 0, 150, 0, 100, 250], 30)
        self.assertEqual(edges(np.arange(len(hz)), hz, 30, 150), (150, 100))
        self.assertTrue(np.isnan(edges(np.arange(len(hz)), hz, 50, 70)).all())
