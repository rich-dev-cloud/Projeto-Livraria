@echo off
title Iniciando Projeto Livraria - Front + Back

echo ============================================
echo  INICIANDO BACKEND (Node + Express + SQLite)
echo ============================================
cd backend
start cmd /k "npm install && npm start"
cd ..

echo ============================================
echo  INICIANDO FRONTEND (React)
echo ============================================
cd frontend
start cmd /k "npm install && npm start"
cd ..

echo ============================================
echo  TUDO PRONTO!
echo  Abra no navegador:
echo  Frontend: http://localhost:3000
echo  Backend:  http://localhost:4000
echo ============================================

pause
