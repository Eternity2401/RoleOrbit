#!/bin/sh
set -eu
printf '%s\n' "import {createClient} from '@supabase/supabase-js'; window.supabase={createClient};" | ./node_modules/.bin/esbuild --bundle --minify --outfile=docs/supabase.js
