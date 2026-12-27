@echo off
cd /d "%~dp0"
echo Toute la commune de Marseille (environ 1 Go), puis les communes voisines. Fermer la fenetre arrete ; relancer reprend.
python game\tools\v79_marseille_install.py commune
if errorlevel 1 goto fin
python game\tools\v79_marseille_install.py voisines
:fin
pause
