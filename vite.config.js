import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

function isBackgroundDep(id) {
    return (
        id.includes('src/extension') ||
        id.includes('src\\extension') ||
        id.includes('src/ai') ||
        id.includes('src\\ai') ||
        id.includes('node_modules/zod')
    )
}

// https://vite.dev/config/
export default defineConfig({
    plugins: [react()],
    build: {
        rollupOptions: {
            input: {
                main: resolve(__dirname, 'index.html'),
                background: resolve(__dirname, 'src/extension/background.js'),
            },
            output: {
                entryFileNames: (chunkInfo) => {
                    if (chunkInfo.name === 'background') {
                        return 'functions/background.js';
                    }
                    return 'assets/[name]-[hash].js';
                },
                chunkFileNames: (chunkInfo) => {
                    if (chunkInfo.name === 'background-deps') {
                        return 'functions/background-deps.js';
                    }
                    return 'assets/[name]-[hash].js';
                },
                manualChunks: (id) => {
                    if (isBackgroundDep(id)) {
                        return 'background-deps';
                    }
                },
            },
        },
    },
})
