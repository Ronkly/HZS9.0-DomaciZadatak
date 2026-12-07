#!/bin/bash
cd frontend
npm i
npm i react-router
npm run dev &
cd ..
cd backend
python3 main.py