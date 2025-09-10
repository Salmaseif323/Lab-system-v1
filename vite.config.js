// export default defineConfig({
//   resolve: {
//     alias: {
//       '~pages': '/src/pages', // Maps "@/" to the src directory
//     },
//   },
// });

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
});