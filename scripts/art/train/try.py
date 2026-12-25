"""Küçük deneme çekimi: python try.py CIKTI.png parça [ppu örnek]"""
from rail import *
def main():
    out, what = sys.argv[1:3]; ppu = float(sys.argv[3]) if len(sys.argv) > 3 else 80; n = int(sys.argv[4]) if len(sys.argv) > 4 else 12
    begin(n); shadow(); daylight(); 
    if what == 'engine':
        engine(); cabin()
        for x, r in ((-1.62, .34), (-.62, .55), (.62, .55), (1.5, .34)):
            with G(x, -.62, r): wheel(r, '#D8413A', 10)
        with G(1.05, .02, 1.06, 0, .62): driver('smile', Rr=(.8, -.3, 1.5), reach=.95)
        with G(2.5): wagon(LIVERY['blue'])
        [((lambda x: (G(x, -.6, .38).__enter__(),))(0)) for _ in ()]
        for x in (3.12, 8.88):
            with G(x, -.62, .38): wheel()
        snap(out, -3.2, 10, -.7, 4.2, ppu)
main()
