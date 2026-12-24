# Anatomía 3D realista (sustituye al cuerpo «Michelle» de copa/gordo)

Datos: BodyParts3D 4.0 (© Database Center for Life Science, CC BY 4.0), en la versión
optimizada del repo público ashemag/human-atlas (public/models/atlas.json + body-*.bin).
Crédito obligatorio en la descripción: «Anatomía: BodyParts3D, © DBCLS, CC BY 4.0».

Montaje en un contenedor nuevo (~3 min):
    git clone --depth 1 https://github.com/ashemag/human-atlas /home/user/ashemag/human-atlas
    mkdir hv && cp extras/anatomia3d/* hv/ && cd hv && npm i three@0.170.0
    ln -s /home/user/ashemag/human-atlas/public/models models
    pip install scikit-image scipy && python3 prep.py      # assets/<grupo>.bin + pulmones generados
    python3 -m http.server 8765 &  node shot.cjs "" hero,chest,torso,head,heart out/v_

Grupos: skin (cristal fresnel), bone, heart, liver, gut, kidney, spleen, pancreas, adrenal,
brain, lungL/lungR (generados alrededor del árbol bronquial), bronchi, artery, vein, nerve, eye, muscle.
~3 s por fotograma 1080x1920 (GTAO + bloom). Planos en SHOTS de body.js.
