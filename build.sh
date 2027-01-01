#!/bin/sh
set -eu
printf '%s\n' "import {createClient} from '@supabase/supabase-js'; window.supabase={createClient};" | ./node_modules/.bin/esbuild --bundle --minify --outfile=docs/supabase.js
node -e "const {PROJECT_URL:url,PUBLISHABLE_KEY:publishableKey,GOOGLE_LOGIN}=process.env;if(!url?.startsWith('https://')||!publishableKey?.startsWith('sb_publishable_'))throw Error('Expected public client settings');require('fs').writeFileSync('docs/config.js','window.orbitConfig='+JSON.stringify({url,publishableKey,google:GOOGLE_LOGIN==='true'}))"
