@echo off
set DB_USERNAME=Manolo
set DB_PASSWORD=admin
echo INICIANDO Frontend Almacen.....
python -m http.server 5500 --bind 127.0.0.1
