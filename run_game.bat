@echo off
echo ===================================================
echo   BOLT N NUT - 3D Engineering Comedy Browser Game
echo   "Tight aakkan nokki, life thanne loose aayi!"
echo ===================================================
echo Starting local web server at http://localhost:8080 ...
start "" "http://localhost:8080/index.html"
python -m http.server 8080
pause
