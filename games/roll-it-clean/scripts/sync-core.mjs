import { cpSync, mkdirSync } from 'node:fs';
mkdirSync('cocos/assets/scripts/core', { recursive: true });
cpSync('src/core', 'cocos/assets/scripts/core', { recursive: true });
cpSync('src/copy.ts', 'cocos/assets/scripts/copy.ts');
