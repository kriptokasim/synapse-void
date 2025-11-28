const esbuild = require('esbuild');

const watch = process.argv.includes('--watch');

const ctx = esbuild.context({
    entryPoints: ['src/index.tsx'],
    bundle: true,
    outfile: 'dist/main.js',
    minify: true,
    sourcemap: true,
    loader: { '.tsx': 'tsx', '.ts': 'ts' },
    define: { 'process.env.NODE_ENV': '"production"' },
}).then(ctx => {
    if (watch) {
        ctx.watch();
        console.log('Watching...');
    } else {
        ctx.rebuild().then(() => {
            console.log('Build complete');
            ctx.dispose();
        });
    }
});
