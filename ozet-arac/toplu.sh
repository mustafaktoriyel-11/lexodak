#!/bin/bash
# Tüm ölçüm setleri, oran 0.2 (ve 0.1): geri / isabet / F1; sonda ortalamalar
cd /home/claude/ozet-test
satir(){ # ad, json satırı
  python3 - "$1" "$2" <<'PY'
import sys,json,re
ad=sys.argv[1]; s=sys.argv[2]
m=re.search(r'\{.*\}',s); d=json.loads(m.group(0)) if m else {'geri':0,'isabet':0}
g,i=d['geri'],d['isabet']; f=2*g*i/(g+i) if g+i else 0
print(f"{ad:16s} geri {g:.3f} isabet {i:.3f} F1 {f:.3f}")
PY
}
O=${ORAN:-0.2}
{
satir hirsizlik "$(REF=referans-hirsizlik.txt node kosu.js kitap 28 2.0833 0.2 | grep "oran $O")"
for r in "sebepsiz sebepsiz/kitap1.pdf sebepsiz/kitap2.pdf" "sahtecilik sahtecilik/kitap.pdf" "mcneill mcneill/kitap.pdf" "idari idari/kitap.pdf" "cinsiyet cinsiyet/kitap.pdf" "guvenlik guvenlik/kitap.pdf" "hobsbawm hobsbawm/kitap.pdf" "donnelly donnelly/kitap.pdf" "mcneill-cizgi mcneill/kitap.pdf"; do
  set -- $r; satir $1 "$(REF=referans-$1.txt KES=1 node pdfkosu.mjs ${@:2} 2>&1 | grep "oran $O")"
done
} | tee /tmp/toplu.txt
awk '{g+=$3;i+=$5;f+=$7;n++} END{printf "ORTALAMA         geri %.3f isabet %.3f F1 %.3f\n",g/n,i/n,f/n}' /tmp/toplu.txt
