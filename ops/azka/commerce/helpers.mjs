import {stripTypeScriptTypes} from 'node:module';
import {readFileSync, writeFileSync} from 'node:fs';
writeFileSync(new URL('./xpay.mjs',import.meta.url),stripTypeScriptTypes(readFileSync(new URL('../../../supabase/functions/_shared/xpay.ts',import.meta.url),'utf8')));
