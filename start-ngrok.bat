@echo off
echo Starting ngrok tunnel for iOS testing...
echo.
echo Make sure the server is running first (npm start)
echo.
ngrok http 3005
pause


