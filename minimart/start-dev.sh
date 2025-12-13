#!/bin/bash

# Bash script to start both backend and frontend
# Usage: ./start-dev.sh

echo "🚀 Starting development servers..."
echo ""

# Start backend
echo "📦 Starting backend server..."
cd backend
npm run dev &
BACKEND_PID=$!
cd ..

# Wait for backend to be ready
echo -n "⏳ Waiting for backend to start"
BACKEND_READY=false
MAX_RETRIES=30
RETRY_COUNT=0

while [ $RETRY_COUNT -lt $MAX_RETRIES ] && [ "$BACKEND_READY" = false ]; do
    sleep 1
    echo -n "."
    
    if curl -s http://localhost:4000/api/health > /dev/null 2>&1; then
        BACKEND_READY=true
    fi
    
    RETRY_COUNT=$((RETRY_COUNT + 1))
done

if [ "$BACKEND_READY" = false ]; then
    echo ""
    echo "❌ Backend failed to start after $MAX_RETRIES seconds"
    kill $BACKEND_PID 2>/dev/null
    exit 1
fi

echo ""
echo "✅ Backend is ready!"
echo ""

# Start frontend
echo "🎨 Starting frontend server..."
cd frontend
npm run dev &
FRONTEND_PID=$!
cd ..

echo ""
echo "✅ Both servers are running!"
echo "Press Ctrl+C to stop both servers"
echo ""

# Function to cleanup on exit
cleanup() {
    echo ""
    echo "🛑 Shutting down servers..."
    kill $BACKEND_PID 2>/dev/null
    kill $FRONTEND_PID 2>/dev/null
    echo "✅ Servers stopped"
    exit 0
}

# Trap Ctrl+C
trap cleanup INT TERM

# Wait for processes
wait

