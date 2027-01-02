"""Squish! cümleleri: Supertonic 2, ses 5 (öğretmenin seçimi). Kayıt yöntemi paper_book.py ile aynıdır.
 VOICE_MODELS=... python scripts/voices/squish.py KAYIT_KLASORU [record|pack]"""
import os, sys
import paper_book as p
LINES = ['Squish!', 'Make him strong!', 'Make him weak!', 'Make her hair curly!', 'Make her hair straight!', 'He is strong.', 'He is weak.', 'She has curly hair.', 'She has straight hair.',
  'Look! What does he look like?', 'Look! What does she look like?', 'Try again!', 'Well done!']
p.GAME = os.path.join(p.HERE, '../../games/squish'); p.clips = lambda: (('main', t, [t]) for t in LINES)
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); p.pack(out) if 'pack' in sys.argv else p.record(out)
