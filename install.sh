#!/bin/bash
sudo cp nginx.conf /etc/nginx/sites-available/default
sudo systemctl restart nginx
cd backend
pip install -r requirements.txt --break-system-packages 
#if you are too smart and like venv, install that shit manually