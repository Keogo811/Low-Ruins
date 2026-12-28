# Les monstres sculptés

Chaque monstre est modelé par un script : de vrais corps humains (ceux de Ruins Wrath), que l'on coupe, étire, creuse et recoud.

1. `gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC sdf.c -o sdf.so -lm`
2. `MODELES=<dossier modeles de Ruins Wrath> CHARGEUR=<chargeur.js> python3 cou.py` (de même `couseuse.py`, `sonneur.py`, `crieur.py`)
3. Copier les `.bin` obtenus dans `modeles/`.

`voir.py` en montre une image, sous plusieurs angles.
