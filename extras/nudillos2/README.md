# Nudillos (rehecho 24 dic 2026)

Misma voz que el original (enigmia-lab-media rama claude/project-thread-ri4ilo voces/vo_nudillos.mp3, atempo 1.2).
Mano izquierda de BodyParts3D (CC BY 4.0) con esqueleto de dedos: `python3 prep_hand.py` en extras/anatomia3d (necesita models/ de ashemag/human-atlas) genera hand/*.bin + skel.json; piel = envolvente implícita (marching cubes). La mano derecha es la izquierda reflejada en JS (geometría reflejada, sin escala negativa: con escala negativa + desplazamiento el skinning desaparece).
Render: 3× `node rendn.cjs A B outn/c_A.mp4` (0/498/996/1492), luego final.sh.
