#!/bin/bash
# kullanım: hazirla.sh <ad> <pdf>  -> <ad>/ klasörü, referans-<ad>.txt
set -e
cd /home/claude/ozet-test; mkdir -p $1; cp "$2" $1/kitap.pdf; cd $1
pdftoppm -r 150 -png kitap.pdf c
for f in c-*.png; do n=${f#c-}; n=${n%.png}; tesseract $f t-$n -l tur tsv >/dev/null 2>&1 & done; wait
python3 ../alticizili.py . > ../referans-$1.txt
