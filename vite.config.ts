import { defineConfig } from 'vite';
export default defineConfig(({mode})=>({
  server:{proxy:{'/api':'http://127.0.0.1:3001'}},
  build:mode==='paper-doll-windows'?{rollupOptions:{input:{
    game:'index.html',
    menu:'tools/paper-doll/windows.html',
    pilot:'tools/paper-doll/index.html',
  }}}:undefined,
}));
